import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TerritoriesQueryDto } from './dto/territories-query.dto';
import * as turf from '@turf/turf';
import booleanIntersects from '@turf/boolean-intersects';

@Injectable()
export class MapService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Получает территории с фильтрацией по BBOX, упрощением по zoom и временной меткой
   */
  async getTerritories(query: TerritoriesQueryDto) {
    const { bbox, zoom, since, ownerId } = query;

    // Базовый запрос
    const where: any = {};
    
    if (ownerId) {
      where.ownerId = ownerId;
    }

    if (since) {
      where.updatedAt = {
        gt: new Date(since)
      };
    }

    // Получаем территории из базы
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
      orderBy: { updatedAt: 'desc' }
    });

    console.log(`🗺️ Найдено ${territories.length} территорий`);

    // Преобразуем в GeoJSON features
    let features = territories.map(territory => {
      const geom = JSON.parse(territory.geom);
      return {
        type: 'Feature',
        id: territory.id,
        properties: {
          id: territory.id,
          ownerId: territory.ownerId,
          ownerName: territory.owner.name || territory.owner.nickname,
          ownerColor: territory.owner.color || '#1890ff',
          routes: territory.routes,
          routesCount: territory.routes.length,
          createdAt: territory.createdAt.toISOString(),
          updatedAt: territory.updatedAt.toISOString()
        },
        geometry: geom.geometry || geom
      };
    });

    // Фильтрация по BBOX
    if (bbox) {
      const bboxCoords = this.parseBbox(bbox);
      if (bboxCoords) {
        features = this.filterByBbox(features, bboxCoords);
        console.log(`🗺️ После фильтрации по BBOX: ${features.length} территорий`);
      }
    }

    // Упрощение по zoom уровню
    if (zoom !== undefined && zoom > 0) {
      features = this.simplifyByZoom(features, zoom);
      console.log(`🗺️ После упрощения по zoom ${zoom}: ${features.length} территорий`);
    }

    const featureCollection = {
      type: 'FeatureCollection',
      features,
      metadata: {
        totalCount: features.length,
        bbox: bbox || null,
        zoom: zoom || null,
        since: since || null,
        timestamp: new Date().toISOString()
      }
    };

    return featureCollection;
  }

  /**
   * Парсит строку bbox в массив координат
   */
  private parseBbox(bbox: string): [number, number, number, number] | null {
    try {
      const coords = bbox.split(',').map(Number);
      if (coords.length !== 4 || coords.some(isNaN)) {
        throw new Error('Invalid bbox format');
      }
      return coords as [number, number, number, number];
    } catch (error) {
      console.error('Ошибка парсинга bbox:', error);
      return null;
    }
  }

  /**
   * Фильтрует features по bounding box
   */
  private filterByBbox(features: any[], bboxCoords: [number, number, number, number]): any[] {
    const [minLon, minLat, maxLon, maxLat] = bboxCoords;
    
    // Создаем полигон из bbox
    const bboxPolygon = turf.polygon([[
      [minLon, minLat],
      [maxLon, minLat],
      [maxLon, maxLat],
      [minLon, maxLat],
      [minLon, minLat]
    ]]);

    return features.filter(feature => {
      try {
        // Проверяем пересечение с bbox
        return booleanIntersects(feature, bboxPolygon);
      } catch (error) {
        console.error('Ошибка проверки пересечения:', error);
        return false;
      }
    });
  }

  /**
   * Упрощает геометрию в зависимости от уровня zoom
   */
  private simplifyByZoom(features: any[], zoom: number): any[] {
    // Рассчитываем tolerance для упрощения на основе zoom
    // Чем меньше zoom, тем больше упрощение
    const tolerance = this.calculateTolerance(zoom);
    
    if (tolerance <= 0) {
      return features; // Нет упрощения для высоких zoom уровней
    }

    return features.map(feature => {
      try {
        // Упрощаем геометрию
        const simplified = turf.simplify(feature, {
          tolerance,
          highQuality: false
        });
        
        return simplified;
      } catch (error) {
        console.error('Ошибка упрощения геометрии:', error);
        return feature; // Возвращаем оригинал при ошибке
      }
    });
  }

  /**
   * Рассчитывает tolerance для упрощения на основе zoom уровня
   */
  private calculateTolerance(zoom: number): number {
    // Zoom 1-5: сильное упрощение
    // Zoom 6-10: среднее упрощение  
    // Zoom 11-15: слабое упрощение
    // Zoom 16+: без упрощения
    
    if (zoom <= 5) {
      return 0.01; // Сильное упрощение
    } else if (zoom <= 10) {
      return 0.005; // Среднее упрощение
    } else if (zoom <= 15) {
      return 0.001; // Слабое упрощение
    } else {
      return 0; // Без упрощения
    }
  }

  /**
   * Получает статистику изменений территорий с определенной временной метки
   */
  async getTerritoriesChanges(since: string) {
    const sinceDate = new Date(since);
    
    const [created, updated, deleted] = await Promise.all([
      // Созданные территории
      this.prisma.territory.count({
        where: {
          createdAt: { gt: sinceDate }
        }
      }),
      
      // Обновленные территории  
      this.prisma.territory.count({
        where: {
          updatedAt: { gt: sinceDate },
          createdAt: { lte: sinceDate }
        }
      }),
      
      // Для удаленных территорий нужно будет добавить логику отслеживания
      0 // TODO: Добавить отслеживание удаленных территорий
    ]);

    return {
      since: since,
      changes: {
        created,
        updated, 
        deleted
      },
      total: created + updated + deleted,
      timestamp: new Date().toISOString()
    };
  }
}
