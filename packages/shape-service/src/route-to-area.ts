import * as turf from '@turf/turf';
import type { Feature, LineString, Polygon, MultiPolygon, FeatureCollection, Position } from 'geojson';
import type { LngLat, BuildOptions } from './types';

function dedupeConsecutive(points: LngLat[]): LngLat[] {
  const out: LngLat[] = [];
  for (const p of points) {
    if (!out.length || (p[0] !== out[out.length-1][0] || p[1] !== out[out.length-1][1])) out.push(p);
  }
  return out;
}

// Удаляем крошечные дырки в полигоне (по площади)
function removeTinyHoles(poly: Feature<Polygon>, minHoleAreaM2: number): Feature<Polygon> {
  const [outer, ...holes] = poly.geometry.coordinates;
  if (!holes?.length) return poly;
  const kept = holes.filter(ring => {
    const area = Math.abs(turf.area(turf.polygon([ring])));
    return area >= minHoleAreaM2;
  });
  return turf.polygon([outer, ...kept]) as Feature<Polygon>;
}

// MultiPolygon → крупнейший Polygon
function normalizeToLargestPolygon(geom: Feature<Polygon | MultiPolygon>): Feature<Polygon> {
  if (geom.geometry.type === 'Polygon') return geom as Feature<Polygon>;
  const polys = (geom.geometry.coordinates as Position[][][]).map(coords => turf.polygon(coords)) as Feature<Polygon>[];
  const largest = polys.sort((a, b) => turf.area(b) - turf.area(a))[0];
  return largest;
}

// +++ вставь рядом с остальными хелперами
function dissolveParts(fc: FeatureCollection): Feature<Polygon> {
  const polys = fc.features.filter(f => f.geometry.type === 'Polygon') as Feature<Polygon>[];
  if (!polys.length) throw new Error('No polygon pieces after unkink');

  let acc = polys[0];
  for (let i = 1; i < polys.length; i++) {
    const u = turf.union(turf.featureCollection([acc, polys[i]]));
    if (u && (u.geometry.type === 'Polygon' || u.geometry.type === 'MultiPolygon')) {
      acc = (u.geometry.type === 'Polygon') ? (u as Feature<Polygon>) : normalizeToLargestPolygon(u as Feature<MultiPolygon>);
    }
  }
  // чистим координаты и приводим ориентацию
  // @ts-ignore
  acc = turf.rewind(turf.cleanCoords(acc), { reverse: false }) as Feature<Polygon>;
  return acc;
}

function ensureRenderablePolygon(poly: Feature<Polygon>): Feature<Polygon> {
  // если есть самопересечения — разрезаем и склеиваем
  const k = turf.kinks(poly);
  if (k.features.length) {
    const pieces = turf.unkinkPolygon(poly); // FeatureCollection<Polygon>
    return dissolveParts(pieces);
  }
  
  // Проверяем и исправляем все кольца (внешнее и внутренние)
  const rings = poly.geometry.coordinates;
  const fixedRings = rings.map(ring => {
    const [fx, fy] = ring[0]; 
    const [lx, ly] = ring[ring.length - 1];
    // Замыкаем кольцо если нужно
    if (fx !== lx || fy !== ly) {
      return [...ring, [fx, fy]];
    }
    return ring;
  });
  
  // Создаем новый полигон с исправленными кольцами
  const fixedPoly = turf.polygon(fixedRings);
  
  // @ts-ignore
  return turf.rewind(turf.cleanCoords(fixedPoly), { reverse: false }) as Feature<Polygon>;
}

function metersToDeg(m: number, lat: number) {
  // 1° широты ~ 111.32 км; для долготы — умножаем на cos(lat)
  const degLat = m / 111_320;
  const degLng = degLat / Math.cos((lat * Math.PI) / 180);
  return (degLat + degLng) / 2;
}

function forceMaxVertices(poly: Feature<Polygon>, maxN: 3 | 4): Feature<Polygon> {
  const centerLat = turf.center(poly).geometry.coordinates[1];
  let tol = 10;          // м
  const maxTol = 150;    // стоп‑кран
  let best = poly;
  const extLen = (p: Feature<Polygon>) => p.geometry.coordinates[0].length - 1;

  while (extLen(best) > maxN && tol <= maxTol) {
    const p = turf.simplify(best, {
      tolerance: metersToDeg(tol, centerLat),
      highQuality: true,
      mutate: false,
    }) as Feature<Polygon>;
    best = p;
    tol += 10;
  }

  if (extLen(best) > maxN) {
    const hull = turf.convex(best);
    if (hull) {
      const p = turf.simplify(hull as Feature<Polygon>, {
        tolerance: metersToDeg(25, centerLat),
        highQuality: true,
        mutate: false,
      }) as Feature<Polygon>;
      return p;
    }
  }
  return best;
}

export function buildAreaFromTrack(
  ptsRaw: LngLat[],
  options?: BuildOptions
) {
  const {
    lineSimplifyTolM = 8,
    bufferWidthM = 40,
    polygonSimplifyTolM = 12,
    targetVertices = null,
    minHoleAreaM2 = 1200, // ~35x35 м
  } = options || {};

  if (!ptsRaw || ptsRaw.length < 2) throw new Error('Not enough points');

  // 1) чистим и упрощаем линию
  const pts = dedupeConsecutive(ptsRaw);
  const line = turf.lineString(pts) as Feature<LineString>;
  const lineSimplified = turf.simplify(line, {
    tolerance: metersToDeg(lineSimplifyTolM, pts[0][1]),
    highQuality: false,
    mutate: false,
  }) as Feature<LineString>;

  // 2) буфер вокруг линии
  const bufferedRaw = turf.buffer(lineSimplified, bufferWidthM / 1000, { units: 'kilometers' }) as Feature<Polygon | MultiPolygon>;

  // 3) нормализуем и чистим
  let poly = normalizeToLargestPolygon(bufferedRaw);
  poly = turf.cleanCoords(poly) as Feature<Polygon>;
  poly = removeTinyHoles(poly, minHoleAreaM2);

  // 3.5) УДАЛЯЕМ ВСЕ ВНУТРЕННИЕ КОЛЬЦА ДЛЯ ПРЕДОТВРАЩЕНИЯ "БАНТОВ"
  console.log('🔍 Количество колец до удаления:', poly.geometry.coordinates.length);
  if (poly.geometry.coordinates.length > 1) {
    const outer = poly.geometry.coordinates[0];
    console.log('🔍 Удаляем внутренние кольца для предотвращения самопересечений');
    poly = turf.polygon([outer]);
    console.log('🔍 Количество колец после удаления:', poly.geometry.coordinates.length);
  }

  // 👇 ДОБАВЬ ЭТО: внешнее кольцо CCW, внутренние CW
  // (устраняет «инвертированную» заливку на некоторых стилях)
  // @ts-ignore
  poly = turf.rewind(poly, { reverse: false }) as Feature<Polygon>;

  // гарантируем замкнутость внешнего кольца
  try {
    const ring = (poly.geometry.coordinates[0] as unknown as number[][]);
    if (ring.length >= 2) {
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        ring.push([first[0], first[1]]);
      }
    }
  } catch (_) {}

  // 4) упрощаем контур
  const centerLat = turf.center(poly).geometry.coordinates[1];
  poly = turf.simplify(poly, {
    tolerance: metersToDeg(polygonSimplifyTolM, centerLat),
    highQuality: true,
    mutate: false,
  }) as Feature<Polygon>;

  // 5) по желанию — доводим до 3/4 вершин
  if (targetVertices) poly = forceMaxVertices(poly, targetVertices);

  // 6) запасной вариант
  if (turf.kinks(poly).features.length) {
    const hull = turf.convex(poly);
    if (hull) poly = hull as Feature<Polygon>;
  }

  // Удаляем все внутренние кольца для предотвращения "бантов"
  // Внутренние кольца часто создают самопересечения при рендеринге
  console.log('🔍 Количество колец до удаления:', poly.geometry.coordinates.length);
  if (poly.geometry.coordinates.length > 1) {
    const outer = poly.geometry.coordinates[0];
    console.log('🔍 Удаляем внутренние кольца для предотвращения самопересечений');
    poly = turf.polygon([outer]);
    console.log('🔍 Количество колец после удаления:', poly.geometry.coordinates.length);
  }

  // 7) ФИНАЛЬНАЯ НОРМАЛИЗАЦИЯ - гарантируем валидность полигона перед отдачей
  poly = ensureRenderablePolygon(poly);
  
  // Гарантируем правильную ориентацию колец (внешнее - против часовой, внутренние - по часовой)
  // @ts-ignore
  poly = turf.rewind(poly, { reverse: false }) as Feature<Polygon>;
  
  // Чистим координаты от дублей и мусора
  poly = turf.cleanCoords(poly) as Feature<Polygon>;

  // Логируем координаты для отладки (после всех обработок)
  console.log('🔍 Final polygon coords:', JSON.stringify(poly.geometry.coordinates));
  console.log('🔍 Line coords:', JSON.stringify(lineSimplified.geometry.coordinates));
  
  const fc: FeatureCollection = turf.featureCollection([poly, lineSimplified]);
  return { polygon: poly, line: lineSimplified, collection: fc };
}

