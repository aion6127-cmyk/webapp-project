import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

interface Territory {
  type: 'Feature';
  id: string;
  properties: {
    id: string;
    ownerId: string;
    ownerName: string;
    ownerColor: string;
    routes: string[];
    routesCount: number;
    createdAt: string;
    updatedAt: string;
  };
  geometry: any;
}

interface TerritoriesCollection {
  type: 'FeatureCollection';
  features: Territory[];
  metadata: {
    totalCount: number;
    bbox: string | null;
    zoom: number | null;
    since: string | null;
    timestamp: string;
  };
}

interface RealtimeEvent {
  type: 'territories.upsert' | 'territories.delete' | 'hex_claims.update';
  data: any;
}

export function useTerritories() {
  const [territories, setTerritories] = useState<TerritoriesCollection | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [connected, setConnected] = useState(false);
  
  const socketRef = useRef<Socket | null>(null);
  const currentBboxRef = useRef<string>('');
  const currentZoomRef = useRef<number>(0);

  // Подключение к WebSocket
  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_BASE || 'http://localhost:3002';
    const socket = io(`${apiUrl}/realtime`, {
      transports: ['websocket', 'polling']
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🔌 WebSocket подключен');
      setConnected(true);
      setError('');
    });

    socket.on('disconnect', () => {
      console.log('🔌 WebSocket отключен');
      setConnected(false);
    });

    socket.on('connected', (data) => {
      console.log('✅ Подтверждение подключения:', data);
    });

    socket.on('realtime-event', (event: RealtimeEvent) => {
      console.log('📡 Получено событие:', event);
      handleRealtimeEvent(event);
    });

    socket.on('subscription-confirmed', (data) => {
      console.log('✅ Подписка подтверждена:', data);
    });

    socket.on('subscription-error', (error) => {
      console.error('❌ Ошибка подписки:', error);
      setError(`Subscription error: ${error.error}`);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  // Обработка real-time событий
  const handleRealtimeEvent = useCallback((event: RealtimeEvent) => {
    setTerritories(current => {
      if (!current) return current;

      const features = [...current.features];

      switch (event.type) {
        case 'territories.upsert': {
          const { data } = event;
          const feature: Territory = {
            type: 'Feature',
            id: data.id,
            properties: {
              id: data.id,
              ownerId: data.ownerId,
              ownerName: data.ownerName,
              ownerColor: data.ownerColor,
              routes: data.routes,
              routesCount: data.routes?.length || 0,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt
            },
            geometry: data.geometry
          };

          // Обновляем или добавляем территорию
          const existingIndex = features.findIndex(f => f.id === data.id);
          if (existingIndex >= 0) {
            features[existingIndex] = feature;
          } else {
            features.push(feature);
          }
          break;
        }

        case 'territories.delete': {
          const { data } = event;
          const index = features.findIndex(f => f.id === data.id);
          if (index >= 0) {
            features.splice(index, 1);
          }
          break;
        }

        case 'hex_claims.update': {
          // TODO: Обработка событий hex клеток
          console.log('Hex claims update:', event.data);
          break;
        }
      }

      return {
        ...current,
        features,
        metadata: {
          ...current.metadata,
          totalCount: features.length,
          timestamp: new Date().toISOString()
        }
      };
    });
  }, []);

  // Загрузка территорий с сервера
  const loadTerritories = useCallback(async (bbox?: string, zoom?: number, since?: string) => {
    setLoading(true);
    setError('');

    try {
      const apiUrl = import.meta.env.VITE_API_BASE || 'http://localhost:3002';
      const params = new URLSearchParams();
      
      if (bbox) params.append('bbox', bbox);
      if (zoom !== undefined) params.append('zoom', zoom.toString());
      if (since) params.append('since', since);

      const response = await fetch(`${apiUrl}/api/v1/map/territories?${params}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to load territories');
      }

      console.log('📍 Загружено территорий:', result.data.metadata.totalCount);
      setTerritories(result.data);

      // Сохраняем текущие параметры для подписки
      currentBboxRef.current = bbox || '';
      currentZoomRef.current = zoom || 0;

      // Подписываемся на события для текущей области
      if (socketRef.current?.connected) {
        subscribeToUpdates(bbox, zoom);
      }

    } catch (error) {
      console.error('Ошибка загрузки территорий:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  // Подписка на обновления для текущей области
  const subscribeToUpdates = useCallback((bbox?: string, zoom?: number, ownerId?: string) => {
    if (!socketRef.current?.connected) return;

    const subscription = {
      bbox,
      zoom,
      ownerId
    };

    console.log('📡 Подписываемся на обновления:', subscription);
    socketRef.current.emit('subscribe-territories', subscription);
  }, []);

  // Отписка от обновлений
  const unsubscribe = useCallback(() => {
    if (!socketRef.current?.connected) return;

    console.log('📡 Отписываемся от обновлений');
    socketRef.current.emit('unsubscribe');
  }, []);

  // Обновление подписки при изменении области карты
  const updateSubscription = useCallback((bbox?: string, zoom?: number) => {
    currentBboxRef.current = bbox || '';
    currentZoomRef.current = zoom || 0;
    
    if (socketRef.current?.connected) {
      subscribeToUpdates(bbox, zoom);
    }
  }, [subscribeToUpdates]);

  return {
    territories,
    loading,
    error,
    connected,
    loadTerritories,
    updateSubscription,
    unsubscribe
  };
}

