import type { Feature, FeatureCollection, LineString, MultiLineString, Polygon, MultiPolygon } from '@turf/helpers';
import { featureCollection, lineString } from '@turf/helpers';
import polygonize from '@turf/polygonize';
import union from '@turf/union';
import simplify from '@turf/simplify';

/** Разбивает Multi/LineString на множество LineString */
function explodeLines(line: Feature<LineString | MultiLineString>): FeatureCollection<LineString> {
  if (line.geometry.type === 'LineString') {
    return featureCollection([line as Feature<LineString>]);
  }
  const parts = (line.geometry.coordinates as number[][][]).map(coords => lineString(coords));
  return featureCollection(parts);
}

/** Полигонализация + объединение граней → единый Polygon/MultiPolygon */
export function lineToArea(
  line: Feature<LineString | MultiLineString>
): Feature<Polygon | MultiPolygon> | null {
  try {
    const exploded = explodeLines(line);
    const polysFC = polygonize(exploded); // набор маленьких полигонов (грани)

    if (!polysFC.features.length) return null;

    // 👇 объединяем все куски в один (упрощённо)
    let merged: any = polysFC.features[0];
    for (let i = 1; i < polysFC.features.length; i++) {
      const result = union(merged, polysFC.features[i]);
      if (result) merged = result;
    }

    if (!merged) return null;

    // упрощаем границы, чтобы убрать «зубчики»
    const simplified = simplify(merged, { tolerance: 0.00005, highQuality: true });
    return simplified as Feature<Polygon | MultiPolygon>;
  } catch (error) {
    console.error('Error in lineToArea:', error);
    return null;
  }
}
