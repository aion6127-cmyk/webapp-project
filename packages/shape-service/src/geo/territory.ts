import * as turf from '@turf/turf';

type LonLat = [number, number];

export function parseLonLat(input: string): LonLat[] {
  return input.split(';').map(s => {
    const [lat, lon] = s.trim().split(',').map(Number);
    return [lon, lat] as LonLat;
  });
}

function normalizeOuter(poly: turf.Feature<turf.Polygon>): turf.Feature<turf.Polygon> {
  const ring = poly.geometry.coordinates[0] as LonLat[];
  const out: LonLat[] = [];
  for (let i=0;i<ring.length;i++){
    const p = ring[i], prev = i? ring[i-1]: null;
    if (!prev || p[0]!==prev[0] || p[1]!==prev[1]) out.push(p);
  }
  if (out.length){
    const f=out[0], l=out[out.length-1];
    if (f[0]!==l[0] || f[1]!==l[1]) out.push([f[0],f[1]]);
  }
  // сделать clockwise
  let area2=0;
  for (let i=0;i<out.length-1;i++){
    const [x1,y1]=out[i], [x2,y2]=out[i+1];
    area2 += (x2-x1)*(y2+y1);
  }
  if (area2 >= 0) out.reverse();
  return turf.polygon([out]);
}

// 1) Территория из трека: concave -> smooth -> outer-only
export function territoryFromTrack(points: LonLat[], opts={maxEdge:250, smooth:6}) {
  const fc = turf.featureCollection(points.map(p=>turf.point(p)));
  const concave = turf.concave(fc, {maxEdge: opts.maxEdge, units:'meters'}) as turf.Feature<turf.Polygon>|null;
  const hull = concave ?? (turf.convex(fc) as turf.Feature<turf.Polygon>);
  const s = Math.max(0, opts.smooth ?? 0);
  const smoothed = s>0
    ? (turf.buffer(turf.buffer(hull, s, {units:'meters'}), -s, {units:'meters'}) as turf.Feature<turf.Polygon>)
    : hull;

  // flatten + union -> polygon
  const flat = turf.flatten(smoothed) as turf.FeatureCollection;
  let acc: turf.Feature|undefined;
  for (const f of flat.features) acc = acc ? (turf.union(acc, f) as turf.Feature) : f;
  return normalizeOuter((acc ?? smoothed) as turf.Feature<turf.Polygon>);
}

// Разрезание собственных перешейков: opening в метрах
export function splitSelfNecks(
  poly: turf.Feature<turf.Polygon>, 
  cut: number, 
  minArea: number
): turf.Feature<turf.Polygon>[] {
  console.log(`🔧 splitSelfNecks: cut=${cut}m, minArea=${minArea}m²`);
  
  // → метры
  const polyM = turf.toMercator(poly) as turf.Feature<turf.Polygon>;
  console.log(`🔧 Original area: ${Math.round(turf.area(polyM))}m²`);
  
  // opening: buffer(-cut) -> buffer(+cut)
  let opened = turf.buffer(polyM, -cut, {units:'meters'}) as turf.Feature;
  opened = turf.buffer(opened, +cut, {units:'meters'}) as turf.Feature;
  
  // разбор на полигоны
  const flat = turf.flatten(opened) as turf.FeatureCollection;
  const partsM = flat.features
    .filter(f => f.geometry.type === 'Polygon')
    .map(f => normalizeOuter(f as turf.Feature<turf.Polygon>))
    .filter(f => turf.area(f) >= minArea);
  
  // ← назад в WGS84
  const partsWgs = partsM.map(p => turf.toWgs84(p) as turf.Feature<turf.Polygon>);
  
  console.log(`🔧 splitSelfNecks result: ${partsWgs.length} parts, areas=[${partsM.map(p=>Math.round(turf.area(p))).join(', ')}]m²`);
  
  return partsWgs;
}

/**
 * dissolve + bridge-cut в МЕТРАХ:
 * toMercator -> buffer(+join) всех -> union -> buffer(-join) -> итеративный opening (2-3 раза) -> разобрать на полигоны -> normalizeOuter -> фильтр по площади -> toWgs84
 */
export function dissolveWithBridgeCut(
  basesWgs: turf.Feature<turf.Polygon>[],
  neighWgs: turf.Feature<turf.Polygon>[],
  opts = { join: 20, cut: 70, minArea: 150, openingIter: 2 }
): turf.Feature<turf.Polygon>[] {
  const {join, cut, minArea, openingIter} = opts;

  console.log(`🔧 dissolveWithBridgeCut: join=${join}m, cut=${cut}m, minArea=${minArea}m², openingIter=${openingIter}`);

  // → метры (WebMercator проекция)
  const basesM = basesWgs.map(b => turf.toMercator(b) as turf.Feature<turf.Polygon>);
  const neighM = neighWgs.map(n => turf.toMercator(n) as turf.Feature<turf.Polygon>);

  console.log(`🔧 Converted to Mercator: bases=${basesM.length}, neighbors=${neighM.length}`);

  // Проверяем, что есть хотя бы один базовый полигон
  if (basesM.length === 0) {
    console.log(`🔧 No base polygons, returning empty result`);
    return [];
  }

  // 1) union с join (в метрах)
  const buffered = [...basesM, ...neighM].map(f => turf.buffer(f, join, {units:'meters'}));
  console.log(`🔧 Buffered features: ${buffered.length}`);
  
  // Фильтруем валидные полигоны
  const validBuffered = buffered.filter(f => f && f.geometry && f.geometry.type === 'Polygon');
  console.log(`🔧 Valid buffered features: ${validBuffered.length}`);
  
  let merged: turf.Feature;
  
  if (validBuffered.length === 0) {
    console.log(`🔧 No valid buffered features, returning empty result`);
    return [];
  } else if (validBuffered.length === 1) {
    // Если только один элемент, просто делаем buffer(-join)
    merged = turf.buffer(validBuffered[0], -join, {units:'meters'}) as turf.Feature;
  } else if (validBuffered.length === 2) {
    // Если два элемента, делаем union между ними
    console.log(`🔧 Attempting union of 2 valid features`);
    try {
      const unionResult = turf.union(validBuffered[0], validBuffered[1]);
      if (!unionResult) {
        console.log(`🔧 Union failed, using first feature`);
        merged = turf.buffer(validBuffered[0], -join, {units:'meters'}) as turf.Feature;
      } else {
        merged = unionResult as turf.Feature;
        merged = turf.buffer(merged, -join, {units:'meters'}) as turf.Feature;
      }
    } catch (e) {
      console.log(`🔧 Union error: ${e}, using first feature`);
      merged = turf.buffer(validBuffered[0], -join, {units:'meters'}) as turf.Feature;
    }
  } else {
    // Если больше двух элементов, делаем union итеративно
    merged = validBuffered[0];
    for (let i=1;i<validBuffered.length;i++){
      try {
        const unionResult = turf.union(merged, validBuffered[i]);
        if (unionResult) {
          merged = unionResult as turf.Feature;
        }
      } catch (e) {
        console.log(`🔧 Union error at ${i}: ${e}`);
      }
    }
    merged = turf.buffer(merged, -join, {units:'meters'}) as turf.Feature;
  }

  console.log(`🔧 After merge: area=${Math.round(turf.area(merged))}m²`);

  // 2) итеративный bridge-cut (opening): режем шеи < 2*cut
  let opened = merged;
  for (let iter = 0; iter < openingIter; iter++) {
    opened = turf.buffer(opened, -cut, {units:'meters'}) as turf.Feature;
    opened = turf.buffer(opened, +cut, {units:'meters'}) as turf.Feature;
    console.log(`🔧 After opening iter ${iter + 1}: area=${Math.round(turf.area(opened))}m²`);
  }

  // 3) разбор на полигоны + чистка (в метрах)
  const flat = turf.flatten(opened) as turf.FeatureCollection;
  const polysM = flat.features
    .filter(f => f.geometry.type === 'Polygon')
    .map(f => {
      // наружное кольцо в метрах
      const normM = normalizeOuter(f as turf.Feature<turf.Polygon>);
      return normM;
    })
    .filter(f => turf.area(f) >= minArea); // m², т.к. в Mercator

  // ← назад в WGS84
  const polysWgs = polysM.map(p => turf.toWgs84(p) as turf.Feature<turf.Polygon>);
  
  // лог для дебага
  console.log(`🔧 bridgeCut result parts=${polysWgs.length}, areas_m2=[${polysM.map(p=>Math.round(turf.area(p))).join(', ')}]`);
  
  return polysWgs;
}