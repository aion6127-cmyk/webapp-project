import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ShapeService } from '../shape/shape.service';
// import { EventsService } from '../realtime/events.service';
import * as turf from '@turf/turf';
import booleanIntersects from '@turf/boolean-intersects';

@Injectable()
export class TerritoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shapeService: ShapeService,
    // @Inject(forwardRef(() => EventsService))
    // private readonly eventsService: EventsService,
  ) {}

  async saveRouteWithMerge(runId: string, ownerId: string, polygonNew: any) {
    try {
      console.log(`🔍 saveRouteWithMerge ВЫЗВАН: runId=${runId}, ownerId=${ownerId}`);
      console.log(`🔍 Тип полигона:`, typeof polygonNew);
      console.log(`🔍 Полигон:`, JSON.stringify(polygonNew).substring(0, 200) + '...');
      
      // Получаем bbox нового полигона
      const bbox = turf.bbox(polygonNew);
      console.log(`🔍 Bbox нового полигона:`, bbox);
      
      // Находим все территории пользователя в bbox
      const userTerritories = await this.prisma.territory.findMany({
        where: {
          ownerId,
          // TODO: Добавить пространственный индекс для оптимизации
        }
      });
      
      console.log(`🔍 Найдено территорий пользователя: ${userTerritories.length}`);
      console.log(`🔍 ID территорий:`, userTerritories.map(t => t.id));

      // Проверяем пересечения с существующими территориями
      for (const territory of userTerritories) {
        try {
          console.log(`🔍 Проверяем территорию ${territory.id} с ${territory.routes.length} маршрутами`);
          
          const territoryGeom = JSON.parse(territory.geom);
          console.log(`🔍 Территория ${territory.id} геометрия:`, JSON.stringify(territoryGeom).substring(0, 200) + '...');
          
          // Проверяем пересечение
          console.log(`🔍 Вызываем booleanIntersects...`);
          const intersects = booleanIntersects(territoryGeom, polygonNew);
          console.log(`🔍 Пересечение территории ${territory.id} с новым маршрутом: ${intersects}`);
          
          if (intersects) {
            console.log(`🔄 Объединяем территорию ${territory.id} с маршрутом ${runId}`);
            // Объединяем полигоны
            console.log(`🔍 Вызываем turf.union...`);
            const merged = turf.union(territoryGeom, polygonNew);
            console.log(`🔍 Результат объединения:`, merged ? 'успешно' : 'неудача');
            
            // Проверяем, действительно ли произошло объединение
            const mergedCoords = JSON.stringify(merged);
            const territoryCoords = JSON.stringify(territoryGeom);
            const newCoords = JSON.stringify(polygonNew);
            console.log(`🔍 Длина строки территории: ${territoryCoords.length}, новой: ${newCoords.length}, объединенной: ${mergedCoords.length}`);
            
            // Если merged равен territoryGeom, значит объединение не произошло
            const isReallyMerged = mergedCoords.length > Math.max(territoryCoords.length, newCoords.length);
            console.log(`🔍 Реальное объединение: ${isReallyMerged}`);
            
            // Если объединение не произошло, используем альтернативный метод
            const finalMerged = isReallyMerged ? merged : this.alternativeMerge(territoryGeom, polygonNew);
            console.log(`🔍 Использован ${isReallyMerged ? 'стандартный' : 'альтернативный'} метод объединения`);
            
            if (finalMerged) {
              console.log(`🔍 Обновляем территорию в базе данных...`);
              // Обновляем территорию
              const updated = await this.prisma.territory.update({
                where: { id: territory.id },
                data: {
                  geom: JSON.stringify(finalMerged),
                  routes: {
                    push: runId
                  }
                }
              });
              
              console.log(`✅ Объединена территория ${territory.id} с маршрутом ${runId}`);
              
              // Отправляем real-time событие об обновлении территории
              const updatedWithOwner = await this.prisma.territory.findUnique({
                where: { id: updated.id },
                include: { owner: true }
              });
              
              if (updatedWithOwner) {
                // this.eventsService.emitTerritoryUpsert(updatedWithOwner);
              }
              
              return updated;
            }
          }
        } catch (error) {
          console.error(`Ошибка при обработке территории ${territory.id}:`, error);
          continue;
        }
      }

      // Если пересечений нет, создаем новую территорию
      const newTerritory = await this.prisma.territory.create({
        data: {
          ownerId,
          geom: JSON.stringify(polygonNew),
          routes: [runId]
        },
        include: { owner: true }
      });

      console.log(`🆕 Создана новая территория ${newTerritory.id} для маршрута ${runId}`);
      
      // Отправляем real-time событие о создании новой территории
      // this.eventsService.emitTerritoryUpsert(newTerritory);
      
      return newTerritory;

    } catch (error) {
      console.error('Ошибка в saveRouteWithMerge:', error);
      throw new Error(`Failed to save route with merge: ${error.message}`);
    }
  }

  async getTerritories(ownerId?: string) {
    const where = ownerId ? { ownerId } : {};
    
    const territories = await this.prisma.territory.findMany({
      where,
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            nickname: true,
            color: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return territories.map(territory => ({
      ...territory,
      routesCount: territory.routes.length,
      routesDisplay: territory.routes.length > 1 
        ? `{${territory.routes.join(', ')}}` 
        : territory.routes[0] || ''
    }));
  }

  async getTerritoryById(id: string) {
    return this.prisma.territory.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            nickname: true,
            color: true
          }
        }
      }
    });
  }

  async deleteTerritory(id: string, ownerId: string) {
    const result = await this.prisma.territory.deleteMany({
      where: {
        id,
        ownerId
      }
    });
    
    // Отправляем real-time событие об удалении территории
    if (result.count > 0) {
      // this.eventsService.emitTerritoryDelete(id, ownerId);
    }
    
    return result;
  }

  // Альтернативный метод объединения полигонов
  private alternativeMerge(poly1: any, poly2: any): any {
    try {
      console.log(`🔍 Запуск альтернативного объединения полигонов`);
      
      // Проверяем, что оба полигона имеют правильную структуру
      if (!poly1?.geometry?.coordinates?.[0] || !poly2?.geometry?.coordinates?.[0]) {
        console.error('❌ Неверная структура полигонов для объединения');
        return null;
      }
      
      // Создаем новый полигон с объединенными координатами
      const coords1 = poly1.geometry.coordinates[0];
      const coords2 = poly2.geometry.coordinates[0];
      
      // Создаем мультиполигон из двух полигонов
      const multiPolygon = {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'MultiPolygon',
          coordinates: [
            [coords1],
            [coords2]
          ]
        }
      };
      
      // Пытаемся упростить мультиполигон, создав выпуклую оболочку
      try {
        // Извлекаем все точки из обоих полигонов
        const points = [...coords1, ...coords2];
        
        // Создаем FeatureCollection из точек
        const pointsCollection = turf.featureCollection(
          points.map(coord => turf.point(coord))
        );
        
        // Создаем выпуклую оболочку
        const convexHull = turf.convex(pointsCollection);
        console.log(`🔍 Создан выпуклый hull для объединения`);
        return convexHull;
      } catch (error) {
        console.error('❌ Ошибка создания выпуклого hull:', error);
        
        // Если не удалось создать выпуклый hull, просто возвращаем мультиполигон
        return multiPolygon;
      }
    } catch (error) {
      console.error('❌ Ошибка альтернативного объединения:', error);
      return null;
    }
  }

  async removeRouteFromTerritories(routeId: string, ownerId: string) {
    console.log(`🔍 removeRouteFromTerritories: routeId=${routeId}, ownerId=${ownerId}`);
    
    // Находим все территории пользователя, содержащие данный маршрут
    const territories = await this.prisma.territory.findMany({
      where: {
        ownerId,
        routes: {
          has: routeId
        }
      }
    });

    console.log(`🔍 Найдено ${territories.length} территорий с маршрутом ${routeId}`);

    for (const territory of territories) {
      // Удаляем маршрут из массива routes
      const updatedRoutes = territory.routes.filter(id => id !== routeId);
      console.log(`🔍 Территория ${territory.id}: было ${territory.routes.length} маршрутов, стало ${updatedRoutes.length}`);

      if (updatedRoutes.length === 0) {
        // Если в территории не осталось маршрутов, удаляем её
        console.log(`🔍 Удаляем пустую территорию ${territory.id}`);
        await this.prisma.territory.delete({
          where: { id: territory.id }
        });
        
        // Отправляем real-time событие об удалении территории
        // this.eventsService.emitTerritoryDelete(territory.id, ownerId);
      } else if (updatedRoutes.length === 1) {
        // Если в территории остался только один маршрут, то это уже не территория
        // Просто обновляем список маршрутов, но в UI это будет отображаться как обычный маршрут
        console.log(`🔍 В территории ${territory.id} остался только один маршрут: ${updatedRoutes[0]}`);
        console.log(`🔍 Это уже не территория, а просто маршрут. Обновляем...`);
        
        const updated = await this.prisma.territory.update({
          where: { id: territory.id },
          data: {
            routes: updatedRoutes,
            updatedAt: new Date()
          },
          include: { owner: true }
        });
        
        // Отправляем real-time событие об обновлении территории
        // this.eventsService.emitTerritoryUpsert(updated);
      } else {
        // Обновляем список маршрутов в территории
        console.log(`🔍 Обновляем территорию ${territory.id} с маршрутами: ${updatedRoutes.join(', ')}`);
        const updated = await this.prisma.territory.update({
          where: { id: territory.id },
          data: {
            routes: updatedRoutes,
            updatedAt: new Date()
          },
          include: { owner: true }
        });
        
        // Отправляем real-time событие об обновлении территории
        // this.eventsService.emitTerritoryUpsert(updated);
      }
    }

    return territories.length;
  }
}
