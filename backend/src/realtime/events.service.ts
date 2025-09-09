import { Injectable, Logger } from '@nestjs/common';
import { RealtimeEvent, SubscriptionDto, TerritoryUpsertEvent, TerritoryDeleteEvent, HexClaimsUpdateEvent } from './dto/subscription.dto';
import * as turf from '@turf/turf';
import booleanIntersects from '@turf/boolean-intersects';

interface ClientSubscription {
  clientId: string;
  subscription: SubscriptionDto;
}

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);
  private subscriptions = new Map<string, ClientSubscription>();
  private gateway: any; // Будет установлен через setGateway

  /**
   * Устанавливает ссылку на gateway для отправки событий
   */
  setGateway(gateway: any) {
    this.gateway = gateway;
  }

  /**
   * Добавляет подписку клиента на события
   */
  addSubscription(clientId: string, subscription: SubscriptionDto) {
    this.subscriptions.set(clientId, { clientId, subscription });
    this.logger.log(`Клиент ${clientId} подписался на события: bbox=${subscription.bbox}, zoom=${subscription.zoom}`);
  }

  /**
   * Удаляет подписку клиента
   */
  removeSubscription(clientId: string) {
    if (this.subscriptions.has(clientId)) {
      this.subscriptions.delete(clientId);
      this.logger.log(`Клиент ${clientId} отписался от событий`);
    }
  }

  /**
   * Получает список всех подписок
   */
  getSubscriptions(): ClientSubscription[] {
    return Array.from(this.subscriptions.values());
  }

  /**
   * Отправляет событие об изменении территории
   */
  async emitTerritoryUpsert(territory: any) {
    const event: TerritoryUpsertEvent = {
      type: 'territories.upsert',
      data: {
        id: territory.id,
        ownerId: territory.ownerId,
        ownerName: territory.owner?.name || territory.owner?.nickname || 'Unknown',
        ownerColor: territory.owner?.color || '#1890ff',
        routes: territory.routes || [],
        geometry: JSON.parse(territory.geom),
        createdAt: territory.createdAt?.toISOString() || new Date().toISOString(),
        updatedAt: territory.updatedAt?.toISOString() || new Date().toISOString()
      }
    };

    await this.broadcastToSubscribers(event);
  }

  /**
   * Отправляет событие об удалении территории
   */
  async emitTerritoryDelete(territoryId: string, ownerId: string) {
    const event: TerritoryDeleteEvent = {
      type: 'territories.delete',
      data: {
        id: territoryId,
        ownerId
      }
    };

    await this.broadcastToSubscribers(event);
  }

  /**
   * Отправляет событие об изменении контроля hex клеток
   */
  async emitHexClaimsUpdate(hexData: any) {
    const event: HexClaimsUpdateEvent = {
      type: 'hex_claims.update',
      data: {
        h3Index: hexData.h3Index,
        ownerUserId: hexData.ownerUserId,
        ownerClanId: hexData.ownerClanId,
        controlScore: hexData.controlScore,
        centroidLat: hexData.centroidLat,
        centroidLon: hexData.centroidLon
      }
    };

    await this.broadcastToSubscribers(event);
  }

  /**
   * Рассылает событие всем подходящим подписчикам
   */
  private async broadcastToSubscribers(event: RealtimeEvent) {
    if (!this.gateway) {
      this.logger.warn('Gateway не установлен, событие не отправлено');
      return;
    }

    const relevantClients = this.getRelevantClients(event);
    
    this.logger.debug(`Отправляем событие ${event.type} для ${relevantClients.length} клиентов`);

    for (const client of relevantClients) {
      try {
        this.gateway.server.to(client.clientId).emit('realtime-event', event);
      } catch (error) {
        this.logger.error(`Ошибка отправки события клиенту ${client.clientId}:`, error);
      }
    }
  }

  /**
   * Определяет, каким клиентам нужно отправить событие
   */
  private getRelevantClients(event: RealtimeEvent): ClientSubscription[] {
    return Array.from(this.subscriptions.values()).filter(subscription => {
      return this.isEventRelevantForSubscription(event, subscription.subscription);
    });
  }

  /**
   * Проверяет, подходит ли событие для конкретной подписки
   */
  private isEventRelevantForSubscription(event: RealtimeEvent, subscription: SubscriptionDto): boolean {
    // Фильтр по пользователю
    if (subscription.ownerId) {
      if (event.type === 'territories.upsert' || event.type === 'territories.delete') {
        if (event.data.ownerId !== subscription.ownerId) {
          return false;
        }
      }
    }

    // Фильтр по BBOX (только для территорий)
    if (subscription.bbox && (event.type === 'territories.upsert' || event.type === 'territories.delete')) {
      if (event.type === 'territories.upsert') {
        const eventGeometry = event.data.geometry;
        if (!this.isGeometryInBbox(eventGeometry, subscription.bbox)) {
          return false;
        }
      }
      // Для delete событий всегда отправляем, так как у нас нет геометрии
    }

    return true;
  }

  /**
   * Проверяет, пересекается ли геометрия с bbox
   */
  private isGeometryInBbox(geometry: any, bbox: string): boolean {
    try {
      const coords = bbox.split(',').map(Number);
      if (coords.length !== 4) return true; // Если bbox некорректный, отправляем событие

      const [minLon, minLat, maxLon, maxLat] = coords;
      
      const bboxPolygon = turf.polygon([[
        [minLon, minLat],
        [maxLon, minLat], 
        [maxLon, maxLat],
        [minLon, maxLat],
        [minLon, minLat]
      ]]);

      const feature = turf.feature(geometry, {});

      return booleanIntersects(feature, bboxPolygon);
    } catch (error) {
      this.logger.error('Ошибка проверки bbox:', error);
      return true; // При ошибке отправляем событие
    }
  }

  /**
   * Получает статистику подписок
   */
  getSubscriptionStats() {
    const subscriptions = Array.from(this.subscriptions.values());
    
    return {
      totalSubscriptions: subscriptions.length,
      withBbox: subscriptions.filter(s => s.subscription.bbox).length,
      withZoom: subscriptions.filter(s => s.subscription.zoom).length,
      withOwnerId: subscriptions.filter(s => s.subscription.ownerId).length,
      timestamp: new Date().toISOString()
    };
  }
}
