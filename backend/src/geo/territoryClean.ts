const rewind = require('@turf/rewind').default;
const area = require('@turf/area').default;

// Определяем типы вручную, так как @turf/helpers не экспортирует их как типы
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

export function closeRing(ring: number[][]): number[][] {
  if (!ring.length) return ring;
  const [fx, fy] = ring[0], [lx, ly] = ring[ring.length - 1];
  return (fx === lx && fy === ly) ? ring : [...ring, [fx, fy]];
}

export function stripHolesGeometry(geom: Geometry): Geometry {
  if (geom.type === 'Polygon') {
    const rings = geom.coordinates as number[][][]; 
    const ext = rings.length ? closeRing(rings[0]) : [];
    return { type: 'Polygon', coordinates: ext.length ? [ext] : [] };
  }
  if (geom.type === 'MultiPolygon') {
    const polys = geom.coordinates as number[][][][];
    const out: number[][][][] = [];
    for (const poly of polys) if (poly?.length) out.push([closeRing(poly[0])]);
    return { type: 'MultiPolygon', coordinates: out };
  }
  return geom;
}

export function pickLargestPolygon(geom: Geometry): Polygon | null {
  if (geom.type === 'Polygon') {
    const rings = geom.coordinates as number[][][]; 
    if (!rings.length) return null;
    return { type: 'Polygon', coordinates: [closeRing(rings[0])] };
  }
  if (geom.type === 'MultiPolygon') {
    let best: number[][] | null = null, bestA = -1;
    for (const poly of (geom.coordinates as number[][][][])) {
      if (!poly?.length) continue;
      const ext = closeRing(poly[0]);
      const a = area({ type:'Feature', properties:{}, geometry:{ type:'Polygon', coordinates:[ext] } } as any);
      if (a > bestA) { bestA = a; best = ext; }
    }
    return best ? { type:'Polygon', coordinates:[best] } : null;
  }
  return null;
}

export function toSingleTerritoryFeature(geom: Geometry, baseProps: Record<string, any> = {}): Feature<Polygon> {
  const noHoles = stripHolesGeometry(geom);
  const poly = pickLargestPolygon(noHoles) ?? { type:'Polygon', coordinates:[] };
  const feat: Feature<Polygon> = {
    type: 'Feature',
    properties: { ...baseProps, kind: 'territory', name: baseProps?.name ?? 'территория' },
    geometry: poly,
  };
  return rewind(feat, { reverse: false }) as Feature<Polygon>;
}

module.exports = {
  closeRing,
  stripHolesGeometry,
  pickLargestPolygon,
  toSingleTerritoryFeature
};
