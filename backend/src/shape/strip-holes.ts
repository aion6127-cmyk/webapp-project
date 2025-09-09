import rewind from '@turf/rewind';
import * as turf from '@turf/helpers';

// Определяем типы вручную
type Geometry = {
  type: string;
  coordinates: any;
};

type Polygon = {
  type: 'Polygon';
  coordinates: number[][][];
};

type MultiPolygon = {
  type: 'MultiPolygon';
  coordinates: number[][][][];
};

type Feature<T = any> = {
  type: 'Feature';
  geometry: T;
  properties: Record<string, any>;
  id?: string | number;
};

type FeatureCollection = {
  type: 'FeatureCollection';
  features: Feature[];
};

type AnyFeat = Feature<Geometry>;
type AnyFC = FeatureCollection;

function closeRing(ring: number[][]): number[][] {
  if (ring.length === 0) return ring;
  const first = ring[0], last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) return ring;
  return [...ring, [...first]];
}

function stripHolesPolygon(poly: Polygon): Polygon {
  const rings = poly.coordinates;
  const exterior = rings.length > 0 ? closeRing(rings[0]) : [];
  return { type: 'Polygon', coordinates: exterior.length ? [exterior] : [] };
}

function stripHolesMultiPolygon(mpoly: MultiPolygon): MultiPolygon {
  const out: number[][][][] = [];
  for (const poly of mpoly.coordinates) {
    if (!poly?.length) continue;
    const exterior = closeRing(poly[0]);
    if (exterior.length) out.push([exterior]);
  }
  return { type: 'MultiPolygon', coordinates: out };
}

export function stripHolesGeometry(geom: Geometry): Geometry {
  if (geom.type === 'Polygon') return stripHolesPolygon(geom as Polygon);
  if (geom.type === 'MultiPolygon') return stripHolesMultiPolygon(geom as MultiPolygon);
  return geom; // LineString/Point и т.д. — как есть
}

export function stripHolesFeature<T extends Geometry = Geometry>(f: Feature<T>): Feature<Geometry> {
  const cleaned = stripHolesGeometry(f.geometry);
  // Приводим ориентацию колец к RFC 7946 (наружное CCW), чтобы движки не чудили:
  const rewound = (cleaned.type === 'Polygon' || cleaned.type === 'MultiPolygon')
    ? rewind(turf.feature(cleaned as any, f.properties || {}) as any, { reverse: false })
    : turf.feature(cleaned as any, f.properties || {});
  // сохраняем id если был
  if (f.id !== undefined) (rewound as any).id = f.id;
  return rewound as Feature<Geometry>;
}

export function stripHolesFC(fc: AnyFC): AnyFC {
  return {
    type: 'FeatureCollection',
    features: (fc.features ?? []).map(stripHolesFeature) as any[],
  };
}
