import { useEffect, useRef, useState, useCallback } from 'react';
import { useTerritories } from './useTerritories';

type Props = { styleUrl?: string; center?: [number, number]; zoom?: number };

declare global { interface Window { mapboxgl?: any } }

// ✅ jsDelivr вместо api.mapbox.com (AdBlock часто режет api.mapbox.com)
const CSS_URL = 'https://cdn.jsdelivr.net/npm/mapbox-gl@2.15.0/dist/mapbox-gl.css';
const JS_URL  = 'https://cdn.jsdelivr.net/npm/mapbox-gl@2.15.0/dist/mapbox-gl.js';

function loadCssOnce(href: string) {
  if ([...document.styleSheets].some(ss => (ss as CSSStyleSheet).href?.includes('mapbox-gl.css'))) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l);
}

function loadJsOnce(src: string) {
  // если уже есть глобал — считаем, что загружено
  if ((window as any).mapboxgl?.Map) return Promise.resolve();
  if ([...document.scripts].some(s => s.src.includes('mapbox-gl.js'))) return new Promise<void>(ok => {
    // дождёмся появления глобала (если AdBlock не блочит)
    const t = setInterval(() => {
      if ((window as any).mapboxgl?.Map) { clearInterval(t); ok(); }
    }, 50);
    setTimeout(() => { clearInterval(t); ok(); }, 1500);
  });
  return new Promise<void>((ok, err) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = () => ok();
    s.onerror = () => err(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

function waitForSize(el: HTMLElement, tries = 60): Promise<void> {
  return new Promise((res, rej) => {
    const tick = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (w > 0 && h > 0) return res();
      if (--tries <= 0) return rej(new Error('container has zero size'));
      requestAnimationFrame(tick);
    };
    tick();
  });
}

export default function MapInner({
  styleUrl,
  center = [25.2797, 54.6872],
  zoom = 11,
}: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const mapRef  = useRef<any>(null);
  const [err, setErr] = useState<string>('');
  const [phase, setPhase] = useState<'idle'|'loading'|'ready'|'error'>('idle');
  
  // Hook для управления территориями и WebSocket
  const { territories, loading, error, connected, loadTerritories, updateSubscription } = useTerritories();

  // Добавление источника территорий в карту
  const addTerritoriesSource = useCallback((map: any) => {
    if (!map || !territories) return;

    console.log('🗺️ Добавляем источник территорий:', territories.metadata.totalCount);
    console.log('🗺️ Данные территорий:', territories.features.slice(0, 2)); // показываем первые 2 для отладки

    // Добавляем источник с promoteId для быстрых обновлений
    if (!map.getSource('territories')) {
      map.addSource('territories', {
        type: 'geojson',
        data: territories,
        promoteId: 'id' // Ключевая настройка для дельта-обновлений
      });

      // Добавляем слой заливки территорий
      map.addLayer({
        id: 'territories-fill',
        type: 'fill',
        source: 'territories',
        paint: {
          'fill-color': [
            'case',
            ['has', 'ownerColor'],
            ['get', 'ownerColor'],
            '#1890ff'  // fallback цвет
          ],
          'fill-opacity': 0.3
        }
      });

      // Добавляем слой границ территорий
      map.addLayer({
        id: 'territories-outline',
        type: 'line',
        source: 'territories',
        paint: {
          'line-color': [
            'case',
            ['has', 'ownerColor'],
            ['get', 'ownerColor'],
            '#1890ff'  // fallback цвет
          ],
          'line-width': 2,
          'line-opacity': 0.8
        }
      });

      // Добавляем обработчики кликов
      map.on('click', 'territories-fill', (e: any) => {
        const feature = e.features[0];
        if (feature) {
          console.log('Территория:', feature.properties);
          // TODO: Показать popup с информацией о территории
        }
      });

      // Изменяем курсор при наведении
      map.on('mouseenter', 'territories-fill', () => {
        map.getCanvas().style.cursor = 'pointer';
      });

      map.on('mouseleave', 'territories-fill', () => {
        map.getCanvas().style.cursor = '';
      });
    }
  }, [territories]);

  // Обновление данных территорий без пересоздания источника
  const updateTerritoriesData = useCallback((map: any, newTerritories: any) => {
    if (!map || !newTerritories) return;

    const source = map.getSource('territories');
    if (source) {
      console.log('🔄 Обновляем данные территорий:', newTerritories.metadata.totalCount);
      console.log('🔄 Образец данных для обновления:', newTerritories.features.slice(0, 1));
      source.setData(newTerritories);
    } else {
      console.log('⚠️ Источник territories не найден, добавляем его');
      // Если источника нет, добавляем его
      addTerritoriesSource(map);
    }
  }, [addTerritoriesSource]);

  // Обработчик движения карты для обновления подписки
  const handleMapMove = useCallback((map: any) => {
    const bounds = map.getBounds();
    const zoom = map.getZoom();
    
    const bbox = `${bounds.getWest()},${bounds.getSouth()},${bounds.getEast()},${bounds.getNorth()}`;
    
    console.log('🗺️ Карта переместилась:', { bbox, zoom: Math.round(zoom) });
    
    // Обновляем подписку на события для новой области
    updateSubscription(bbox, Math.round(zoom));
    
    // Загружаем территории для новой области  
    loadTerritories(bbox, Math.round(zoom));
  }, [updateSubscription, loadTerritories]);

  // Инициализация слоев после загрузки карты
  const initializeMapLayers = useCallback((map: any) => {
    console.log('🗺️ Инициализация слоев карты');
    
    // Добавляем источник территорий если есть данные
    if (territories) {
      addTerritoriesSource(map);
    }

    // Добавляем обработчик движения карты (с дебаунсом)
    let moveTimeout: number;
    map.on('moveend', () => {
      clearTimeout(moveTimeout);
      moveTimeout = setTimeout(() => handleMapMove(map), 300);
    });

    // Загружаем начальные данные
    const bounds = map.getBounds();
    const zoom = map.getZoom();
    const bbox = `${bounds.getWest()},${bounds.getSouth()},${bounds.getEast()},${bounds.getNorth()}`;
    
    loadTerritories(bbox, Math.round(zoom));
  }, [territories, addTerritoriesSource, handleMapMove, loadTerritories]);

  // Обновление данных территорий при их изменении
  useEffect(() => {
    const map = mapRef.current;
    if (map && territories && phase === 'ready') {
      updateTerritoriesData(map, territories);
    }
  }, [territories, updateTerritoriesData, phase]);

  // Отображение ошибок территорий
  useEffect(() => {
    if (error) {
      setErr(error);
    }
  }, [error]);

  useEffect(() => {
    let destroyed = false;

    const boot = async () => {
      const el = wrapRef.current!;
      if (!el) return;

      const token =
        import.meta.env.MAPBOX_ACCESS_TOKEN ??
        import.meta.env.VITE_MAPBOX_TOKEN;

      setPhase('loading');


      if (!token) {
        setErr('Нет MAPBOX_ACCESS_TOKEN / VITE_MAPBOX_TOKEN');
        setPhase('error');
        return;
      }

      const style =
        styleUrl ||
        import.meta.env.MAPBOX_STYLE ||
        import.meta.env.VITE_MAPBOX_STYLE ||
        'mapbox://styles/mapbox/streets-v12';

      try {
        await waitForSize(el);
        loadCssOnce(CSS_URL);
        await loadJsOnce(JS_URL);

        const mb = (window as any).mapboxgl;
        if (!mb || typeof mb.Map !== 'function') {
          throw new Error('Mapbox ctor not found (возможно, блокируется расширением)');
        }

        while (el.firstChild) el.removeChild(el.firstChild); // контейнер должен быть пустым

        const map = new mb.Map({
          container: el,
          style,
          center,
          zoom,
          attributionControl: false,
          accessToken: token,
        });

        if (destroyed) { map.remove(); return; }
        mapRef.current = map;
        setErr('');
        setPhase('ready');

        if (typeof mb.NavigationControl === 'function') {
          map.addControl(new mb.NavigationControl({ visualizePitch: true }), 'top-right');
        }
        const kick = () => { map.resize(); map.jumpTo({ center, zoom }); };
        requestAnimationFrame(() => requestAnimationFrame(kick));
        
        // Инициализируем слои после загрузки карты
        map.once('load', () => {
          kick();
          initializeMapLayers(map);
        });

        const ro = new ResizeObserver(kick);
        ro.observe(el);
        (map as any).__ro = ro;

        map.on('error', (e: any) => {
          const m = String(e?.error?.message || e?.message || e || 'Map error');

          setErr(m);
          setPhase('error');
        });
      } catch (e: any) {
        const m = e?.message || String(e);

        setErr(m);
        setPhase('error');
      }
    };

    boot();

    return () => {
      destroyed = true;
      try {
        const m: any = mapRef.current;
        (m?.__ro as ResizeObserver | undefined)?.disconnect?.();
        m?.remove();
      } catch {}
    };
    // зависимостей нет — инициализируем один раз
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <div
        ref={wrapRef}
        style={{ height: '100%', minHeight: 320, width: '100%', borderRadius: 12, overflow: 'hidden' }}
      />
      
      {/* Основное состояние загрузки карты */}
      {phase !== 'ready' && (
        <div
          className="card"
          style={{
            position: 'absolute', inset: 12, display: 'grid', placeItems: 'center',
            borderStyle: 'dashed', zIndex: 1, background: 'rgba(255,255,255,.92)', pointerEvents: 'none'
          }}
        >
          <div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>
              {phase === 'loading' ? 'Загрузка карты…' : 'Карта не загрузилась'}
            </div>
            {err && <div style={{ color: 'var(--text-weak)' }}>{err}</div>}
            <div className="hr" />
            <code>Проверь токен/стиль. Если стоит AdBlock — отключи для этого домена.</code>
          </div>
        </div>
      )}
      
      {/* Индикатор загрузки территорий */}
      {phase === 'ready' && loading && (
        <div style={{ 
          position: 'absolute', top: '16px', right: '16px', 
          backgroundColor: 'rgba(255,255,255,0.95)', 
          padding: '8px 12px', borderRadius: '4px', 
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)', 
          fontSize: '12px', zIndex: 10 
        }}>
          📍 Загрузка территорий...
        </div>
      )}
      
      {/* Индикатор состояния WebSocket и статистика */}
      {phase === 'ready' && (
        <div style={{ 
          position: 'absolute', bottom: '16px', right: '16px', 
          backgroundColor: 'rgba(255,255,255,0.95)', 
          padding: '6px 10px', borderRadius: '4px', 
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)', 
          fontSize: '11px', zIndex: 10,
          display: 'flex', alignItems: 'center', gap: '6px' 
        }}>
          <div style={{ 
            width: '8px', height: '8px', borderRadius: '50%', 
            backgroundColor: connected ? '#52c41a' : '#ff4d4f' 
          }}></div>
          <span>{connected ? 'Online' : 'Offline'}</span>
          {territories && (
            <span style={{ marginLeft: '4px', color: '#666', borderLeft: '1px solid #d9d9d9', paddingLeft: '8px' }}>
              {territories.metadata.totalCount} территорий
            </span>
          )}
        </div>
      )}
    </div>
  );
}
