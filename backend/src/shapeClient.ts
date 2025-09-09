import fetch from 'node-fetch';

// URL шейп‑сервиса: POST /shape/territory
// принимает FeatureCollection с LineString, возвращает Feature<Polygon> (без дыр)
const SHAPE_URL = process.env.SHAPE_URL || 'http://localhost:3003/api/shape/territory';

export async function buildTerritoryFromCoords(
  coords: number[][],
  props: Record<string, any>
) {
  const body = {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: coords },
    }],
  };

  const r = await fetch(SHAPE_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!r.ok) {
    const txt = await r.text().catch(()=> '');
    throw new Error(`Shape service ${r.status}: ${txt}`);
  }

  const feat: any = await r.json();
  // добавляем нужные props для фронта
  feat.properties = { ...(feat.properties||{}), ...props, kind: 'territory' };
  return feat;
}
