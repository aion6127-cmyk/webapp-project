import * as fs from 'fs';
import { spawn } from 'child_process';
import fetch from 'node-fetch';

const SHAPE_URL = process.env.SHAPE_SERVICE_URL || 'http://localhost:3003';
const MOCK = String(process.env.MOCK_SHAPE || '').toLowerCase() === 'true';

export async function computeTerritoryFromGpx(gpxPath: string) {
  try {
    if (!MOCK) {
      const fd = new (require('form-data'))();
      fd.append('file', fs.createReadStream(gpxPath));
      const r = await fetch(`${SHAPE_URL}/api/shape/territory`, { method: 'POST', body: fd as any });
      if (!r.ok) throw new Error(`shape ${r.status}`);
      return await r.json(); // ожидаем Feature|FeatureCollection
    }
    throw new Error('mock enabled');
  } catch (e) {
    // MOCK: делаем небольшой квадрат вокруг первой точки из GPX
    try {
      const xml = fs.readFileSync(gpxPath, 'utf8');
      const m = xml.match(/<trkpt[^>]*lat="([^"]+)"[^>]*lon="([^"]+)"/i);
      const lat = m ? parseFloat(m[1]) : 54.687;
      const lon = m ? parseFloat(m[2]) : 25.279;
      const d = 0.003; // ~300 м
      return {
        type: "Feature",
        properties: { mock: true, name: "Mock Territory" },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]
          ]]
        }
      };
    } catch (readError) {
      // Fallback если не удалось прочитать GPX
      return {
        type: "Feature",
        properties: { mock: true, name: "Fallback Territory" },
        geometry: {
          type: "Polygon",
          coordinates: [[
            [25.276, 54.684], [25.282, 54.684], [25.282, 54.690], [25.276, 54.690], [25.276, 54.684]
          ]]
        }
      };
    }
  }
}

// Функция для создания территории из координат (используется в main-routes.ts)
export async function buildTerritoryFromCoords(coords: number[][], options: { userId: string; name: string; color: string }) {
  if (coords.length < 3) {
    throw new Error('Need at least 3 coordinates');
  }

  // Создаем простой полигон вокруг координат
  const lats = coords.map(c => c[0]);
  const lons = coords.map(c => c[1]);
  
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  
  // Добавляем небольшой отступ
  const padding = 0.001;
  
  return {
    type: "Feature",
    properties: {
      name: options.name,
      userId: options.userId,
      color: options.color,
      mock: true
    },
    geometry: {
      type: "Polygon",
      coordinates: [[
        [minLon - padding, minLat - padding],
        [maxLon + padding, minLat - padding],
        [maxLon + padding, maxLat + padding],
        [minLon - padding, maxLat + padding],
        [minLon - padding, minLat - padding]
      ]]
    }
  };
}

