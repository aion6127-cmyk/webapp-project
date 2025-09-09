import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { TerritoriesService } from '../territories/territories.service';
import { ShapeService } from '../shape/shape.service';

type FileMeta = { name: string; mime: string; size: number };

@Injectable()
export class RoutesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly http: HttpService,
    private readonly territoriesService: TerritoriesService,
    private readonly shapeService: ShapeService,
  ) {}

  async processGpx(userId: string, gpxBuffer: Buffer, meta: FileMeta, customId?: string) {
    // 1) Создаём запись маршрута (PROCESSING)
    const route = await this.prisma.run.create({
      data: {
        id: customId, // Используем короткий ID, если он предоставлен
        userId,
        startedAt: new Date(),
        status: 'processing',
        distanceM: 0,
        durationS: 0,
      },
    });

    try {
      // 2) Отправляем GPX в shape-service
      // Ожидаемый ответ shape-сервиса:
      // { type: "FeatureCollection", features: [{type: "Polygon", ...}, {type: "LineString", ...}] }
      const url = `http://shape:3003/api/shape/from-gpx`; // Docker shape service внутри сети
      
      const shapeRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/xml' },
        body: gpxBuffer.toString('utf-8')
      });
      
      if (!shapeRes.ok) {
        throw new Error(`Shape service returned ${shapeRes.status}: ${await shapeRes.text()}`);
      }
      
      const shapeData = await shapeRes.json();
      
      // Извлекаем полигон и линию из ответа
      const features = shapeData?.features || [];
      const polygon = features.find((f: any) => f.geometry?.type === 'Polygon');
      const line = features.find((f: any) => f.geometry?.type === 'LineString');
      
      if (!polygon || !line) {
        throw new Error('Shape service returned invalid data');
      }
      
      // Преобразуем координаты линии в строку для сохранения
      const coordsLine = line.geometry.coordinates
        .map((coord: [number, number]) => `${coord[1]},${coord[0]}`)
        .join(';');
      
      // Рассчитываем примерное расстояние
      const distanceM = this.calculateDistance(line.geometry.coordinates as [number, number][]) * 1000;

      console.log('🔍 Обработка GPX:', {
        routeId: route.id,
        coordsCount: line.geometry.coordinates.length,
        distanceM,
        coordsLine: coordsLine.substring(0, 100) + '...'
      });

      // Подготовка точек для записи в базу
      const pointsData = line.geometry.coordinates.map((coord: [number, number], idx: number) => ({
        ts: new Date(Date.now() + idx * 1000), // Примерное время
        lat: coord[1],
        lng: coord[0],
        accuracy: 10, // Примерная точность
      }));

      // Создаем строку координат для прямого сохранения в маршруте
      const simplifiedPoints = this.simplifyPoints(pointsData, 15);
      const coordinates = simplifiedPoints.map(p => `${p.lat},${p.lng}`).join('; ');

      // 3) Обновляем запись
      const updated = await this.prisma.run.update({
        where: { id: route.id },
        data: {
          status: 'finished',
          finishedAt: new Date(),
          distanceM: Math.round(distanceM),
          // Сохраняем координаты напрямую в поле coordsLine
          coordsLine: coordinates,
        },
      });

      // 4) Добавляем точки отдельно
      if (pointsData.length > 0) {
        console.log(`🔍 Сохраняем ${pointsData.length} точек для маршрута ${route.id}`);
        
        // Добавляем точки по одной для надежности
        for (const point of pointsData) {
          await this.prisma.runPoint.create({
            data: {
              ...point,
              runId: route.id
            }
          });
        }
      }

      // 4) Обновляем статистику пользователя
      await this.updateUserTerritoryStats(userId, meta.name, polygon);

      // 5) Создаем или объединяем территорию
      try {
        console.log(`🔍🔍🔍 Начинаем обработку территории для маршрута ${route.id}`);
        // Создаем полигон из координат маршрута, если ShapeService не вернул полигон
        let routePolygon = polygon;
        console.log(`🔍🔍🔍 Полигон из ShapeService:`, routePolygon ? 'получен' : 'не получен');
        
        if (!routePolygon && coordinates) {
          console.log(`🔍 ShapeService не вернул полигон, создаем из координат маршрута`);
          try {
            routePolygon = await this.shapeService.fromGpx(coordinates);
            console.log(`✅ Полигон создан из координат маршрута`);
          } catch (polygonError) {
            console.error(`❌ Ошибка создания полигона из координат:`, polygonError);
          }
        }
        
        if (routePolygon) {
          await this.territoriesService.saveRouteWithMerge(route.id, userId, routePolygon);
          console.log(`🗺️ Территория обработана для маршрута ${route.id}`);
        } else {
          console.warn(`⚠️ Не удалось создать полигон для маршрута ${route.id}`);
        }
      } catch (territoryError) {
        console.error(`⚠️ Ошибка при обработке территории для маршрута ${route.id}:`, territoryError);
        // Не прерываем выполнение, если территория не создалась
      }

      return updated;
    } catch (e: any) {
      await this.prisma.run.update({
        where: { id: route.id },
        data: { status: 'failed' },
      });
      throw new HttpException(`Shape service failed: ${e?.message || e}`, HttpStatus.BAD_GATEWAY);
    }
  }

  async getPolygon(userId: string, routeId: string) {
    const route = await this.prisma.run.findFirst({
      where: { id: routeId, userId },
      select: { id: true, userId: true, status: true },
    });
    if (!route) throw new HttpException('Route not found', HttpStatus.NOT_FOUND);
    return route;
  }
  
  async getRoute(userId: string, routeId: string) {
    const route = await this.prisma.run.findFirst({
      where: { id: routeId, userId },
      select: {
        id: true,
        userId: true,
        distanceM: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        coordsLine: true, // Добавляем поле coordsLine
        points: {
          select: {
            lat: true,
            lng: true,
            ts: true,
            accuracy: true,
            speed: true,
          },
          orderBy: {
            ts: 'asc',
          },
        },
      },
    });
    if (!route) throw new HttpException('Route not found', HttpStatus.NOT_FOUND);
    
    // Используем сохраненные координаты или генерируем новые
    let coordinates = route.coordsLine || '';
    
    if (!coordinates && route.points && route.points.length > 0) {
      // Упрощаем координаты - берем только ключевые точки (максимум 15)
      const simplifiedPoints = this.simplifyPoints(route.points, 15);
      coordinates = simplifiedPoints.map(p => `${p.lat},${p.lng}`).join('; ');
      
      // Обновляем маршрут с новыми координатами для будущих запросов
      await this.prisma.run.update({
        where: { id: routeId },
        data: { coordsLine: coordinates }
      });
    }
    
    console.log(`🔍 Маршрут ${routeId} имеет ${route.points?.length || 0} точек и упрощен до ${coordinates.split(';').length} точек`);
    
    return {
      ...route,
      coordinates
    };
  }

  async createRoute(userId: string, coordinates: string, options: { distanceKm?: number; source?: string; customId?: string } = {}) {
    // Разбираем строку координат
    const coordPairs = coordinates.split(';').map(pair => {
      const [lat, lng] = pair.trim().split(',').map(Number);
      return { lat, lng };
    }).filter(coord => !isNaN(coord.lat) && !isNaN(coord.lng));
    
    console.log(`🔍 Создание маршрута: userId=${userId}, координат: ${coordPairs.length}`);
    
    // Создаем запись маршрута
    const route = await this.prisma.run.create({
      data: {
        id: options.customId, // Используем короткий ID, если он предоставлен
        userId,
        startedAt: new Date(),
        finishedAt: new Date(),
        distanceM: Math.round((options.distanceKm || 0) * 1000),
        durationS: 0,
        status: 'finished',
        coordsLine: coordinates, // Сохраняем координаты напрямую
      },
      select: { id: true, userId: true, distanceM: true, createdAt: true, updatedAt: true, coordsLine: true }
    });
    
    // Добавляем точки маршрута
    if (coordPairs.length > 0) {
      console.log(`🔍 Сохраняем ${coordPairs.length} точек для маршрута ${route.id}`);
      
      // Добавляем точки
      for (let i = 0; i < coordPairs.length; i++) {
        const { lat, lng } = coordPairs[i];
        await this.prisma.runPoint.create({
          data: {
            runId: route.id,
            ts: new Date(Date.now() + i * 1000), // Примерное время
            lat,
            lng,
            accuracy: 10, // Примерная точность
          }
        });
      }
    }
    
    return {
      ...route,
      coordinates: route.coordsLine
    };
  }

  async getUserRoutes(userId: string) {
    console.log(`🔍 Запрос маршрутов пользователя: userId=${userId}`);
    
    const routes = await this.prisma.run.findMany({
      where: { userId },
      select: {
        id: true,
        userId: true,
        distanceM: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        coordsLine: true, // Добавляем поле coordsLine
        points: {
          select: {
            lat: true,
            lng: true
          },
          orderBy: {
            ts: 'asc'
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
    
    console.log(`🔍 Найдено ${routes.length} маршрутов`);
    
    // Transform routes to include a simplified coordinates string
    const processedRoutes = routes.map(route => {
      // Используем сохраненные координаты или генерируем новые
      let coordinates = route.coordsLine || '';
      
      if (!coordinates && route.points && route.points.length > 0) {
        // Упрощаем координаты - берем только ключевые точки (максимум 15)
        const simplifiedPoints = this.simplifyPoints(route.points, 15);
        coordinates = simplifiedPoints.map(p => `${p.lat},${p.lng}`).join('; ');
        console.log(`🔍 Маршрут ${route.id}: точек ${route.points.length}, упрощено до ${simplifiedPoints.length}`);
        
        // Обновляем маршрут с новыми координатами для будущих запросов
        this.prisma.run.update({
          where: { id: route.id },
          data: { coordsLine: coordinates }
        }).catch(e => console.error(`Failed to update coordsLine for route ${route.id}:`, e));
      } else if (coordinates) {
        console.log(`🔍 Маршрут ${route.id}: использованы сохраненные координаты`);
      } else {
        console.log(`🔍 Маршрут ${route.id}: точек нет`);
      }
      
      // Remove points from response to keep it clean
      const { points, coordsLine, ...routeWithoutPointsAndCoordsLine } = route;
      
      return {
        ...routeWithoutPointsAndCoordsLine,
        coordinates
      };
    });
    
    return processedRoutes;
  }
  
  async deleteRoute(userId: string, routeId: string) {
    // Проверяем существование маршрута
    const route = await this.prisma.run.findFirst({
      where: { id: routeId, userId },
      select: { id: true },
    });
    
    if (!route) {
      throw new HttpException('Route not found', HttpStatus.NOT_FOUND);
    }
    
    // Удаляем маршрут из территорий
    await this.territoriesService.removeRouteFromTerritories(routeId, userId);
    
    // Удаляем маршрут и все связанные точки (каскадное удаление)
    await this.prisma.run.delete({
      where: { id: routeId },
    });
    
    return true;
  }

  private async updateUserTerritoryStats(userId: string, routeName: string, polygon: any) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return;

    // Вычисляем площадь полигона (упрощенно)
    const area = this.calculatePolygonArea(polygon);
    
    // Получаем текущие последние территории
    const lastTerritories = Array.isArray(user.lastTerritories) ? user.lastTerritories as string[] : [];
    
    // Добавляем новую территорию в начало и оставляем только 3
    const updatedTerritories = [routeName, ...lastTerritories.filter(t => t !== routeName)].slice(0, 3);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        territoriesCount: user.territoriesCount + 1,
        territoriesArea: user.territoriesArea + area,
        lastTerritories: updatedTerritories.join(','),
      },
    });
  }

  private calculatePolygonArea(polygon: any): number {
    // Упрощенный расчет площади в км²
    // В реальности нужно использовать библиотеку для геометрических расчетов
    if (!polygon || !polygon.geometry || !polygon.geometry.coordinates || !polygon.geometry.coordinates[0]) return 0;
    
    // Возвращаем примерную площадь (в реальности нужно вычислять по формуле)
    return Math.random() * 10; // заглушка
  }
  
  // Расчет расстояния в километрах по координатам
  private calculateDistance(coordinates: [number, number][]): number {
    if (!coordinates || coordinates.length < 2) return 0;
    
    let totalDistance = 0;
    
    for (let i = 1; i < coordinates.length; i++) {
      const [lon1, lat1] = coordinates[i - 1];
      const [lon2, lat2] = coordinates[i];
      
      totalDistance += this.haversineDistance(lat1, lon1, lat2, lon2);
    }
    
    return totalDistance;
  }
  
  // Расчет расстояния между двумя точками по формуле гаверсинуса
  private haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Радиус Земли в км
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }
  
  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }
  
  // Упрощение точек маршрута с использованием алгоритма Рамера-Дугласа-Пекера
  private simplifyPoints(points: Array<{lat: number, lng: number}>, maxPoints: number = 15): Array<{lat: number, lng: number}> {
    if (!points || points.length <= maxPoints) {
      return points;
    }
    
    // Если точек слишком много, используем эвристику для выбора ключевых точек
    if (points.length > 1000) {
      // Для очень длинных маршрутов просто берем равномерно распределенные точки
      const result: Array<{lat: number, lng: number}> = [];
      const step = Math.floor(points.length / (maxPoints - 1));
      
      // Всегда берем первую и последнюю точки
      result.push(points[0]);
      
      // Берем промежуточные точки с равномерным шагом
      for (let i = step; i < points.length - step; i += step) {
        if (result.length < maxPoints - 1) {
          result.push(points[i]);
        }
      }
      
      // Добавляем последнюю точку
      result.push(points[points.length - 1]);
      
      return result;
    }
    
    // Для маршрутов средней длины используем алгоритм Рамера-Дугласа-Пекера
    // Начинаем с малой точности и увеличиваем её, пока не получим нужное количество точек
    let tolerance = 0.0001;
    let simplified = this.rdpSimplify(points, tolerance);
    
    while (simplified.length > maxPoints && tolerance < 0.1) {
      tolerance *= 2;
      simplified = this.rdpSimplify(points, tolerance);
    }
    
    return simplified;
  }
  
  // Алгоритм Рамера-Дугласа-Пекера для упрощения линии
  private rdpSimplify(points: Array<{lat: number, lng: number}>, tolerance: number): Array<{lat: number, lng: number}> {
    if (points.length <= 2) {
      return points;
    }
    
    // Находим точку с максимальным отклонением
    let maxDistance = 0;
    let index = 0;
    
    const firstPoint = points[0];
    const lastPoint = points[points.length - 1];
    
    for (let i = 1; i < points.length - 1; i++) {
      const distance = this.perpendicularDistance(points[i], firstPoint, lastPoint);
      if (distance > maxDistance) {
        maxDistance = distance;
        index = i;
      }
    }
    
    // Если максимальное отклонение больше допуска, рекурсивно упрощаем
    if (maxDistance > tolerance) {
      const firstHalf = this.rdpSimplify(points.slice(0, index + 1), tolerance);
      const secondHalf = this.rdpSimplify(points.slice(index), tolerance);
      
      // Объединяем результаты, исключая дублирование точки index
      return [...firstHalf.slice(0, -1), ...secondHalf];
    } else {
      // Если все точки находятся в пределах допуска, возвращаем только крайние
      return [firstPoint, lastPoint];
    }
  }
  
  // Расчет перпендикулярного расстояния от точки до линии
  private perpendicularDistance(point: {lat: number, lng: number}, lineStart: {lat: number, lng: number}, lineEnd: {lat: number, lng: number}): number {
    const x = point.lat;
    const y = point.lng;
    const x1 = lineStart.lat;
    const y1 = lineStart.lng;
    const x2 = lineEnd.lat;
    const y2 = lineEnd.lng;
    
    const A = x - x1;
    const B = y - y1;
    const C = x2 - x1;
    const D = y2 - y1;
    
    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = -1;
    
    if (lenSq !== 0) {
      param = dot / lenSq;
    }
    
    let xx, yy;
    
    if (param < 0) {
      xx = x1;
      yy = y1;
    } else if (param > 1) {
      xx = x2;
      yy = y2;
    } else {
      xx = x1 + param * C;
      yy = y1 + param * D;
    }
    
    const dx = x - xx;
    const dy = y - yy;
    
    return Math.sqrt(dx * dx + dy * dy);
  }

  async getAllRoutes(bbox?: string) {
    console.log(`🔍 Запрос всех маршрутов${bbox ? ` в области ${bbox}` : ""}`);
    
    const where: any = {};
    
    // TODO: Добавить фильтрацию по bbox если нужно
    
    const routes = await this.prisma.run.findMany({
      where,
      select: {
        id: true,
        userId: true,
        coordsLine: true,
        distanceM: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    
    console.log(`✅ Найдено ${routes.length} маршрутов`);
    return routes;
  }
}