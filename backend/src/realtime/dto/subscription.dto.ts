// Определения типов для системы подписок на события в реальном времени

/**
 * DTO для подписки на события реального времени
 */
export class SubscriptionDto {
  // Ограничивающий прямоугольник в формате 'minLon,minLat,maxLon,maxLat'
  bbox?: string;
  
  // Уровень зума карты
  zoom?: number;
  
  // ID пользователя для фильтрации событий
  ownerId?: string;
}

/**
 * Базовый интерфейс для всех событий реального времени
 */
export interface RealtimeEvent {
  type: string;
  data: any;
}

/**
 * Событие создания или обновления территории
 */
export interface TerritoryUpsertEvent extends RealtimeEvent {
  type: 'territories.upsert';
  data: {
    id: string;
    ownerId: string;
    ownerName: string;
    ownerColor: string;
    routes: any[];
    geometry: any;
    createdAt: string;
    updatedAt: string;
  };
}

/**
 * Событие удаления территории
 */
export interface TerritoryDeleteEvent extends RealtimeEvent {
  type: 'territories.delete';
  data: {
    id: string;
    ownerId: string;
  };
}

/**
 * Событие обновления контроля над гекс-клеткой
 */
export interface HexClaimsUpdateEvent extends RealtimeEvent {
  type: 'hex_claims.update';
  data: {
    h3Index: string;
    ownerUserId: string | null;
    ownerClanId: string | null;
    controlScore: number;
    centroidLat: number;
    centroidLon: number;
  };
}
