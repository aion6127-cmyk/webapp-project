import polyline from '@mapbox/polyline';
import { XMLParser } from 'fast-xml-parser';
import type { LngLat } from './types';

export function decodeGooglePolyline(encoded: string): LngLat[] {
  // polyline.decode -> [ [lat, lng], ... ] → переворачиваем в [lng, lat]
  return polyline.decode(encoded).map(([lat, lng]) => [lng, lat]);
}

export function parseGPXtoPoints(gpxXml: string): LngLat[] {
  const parser = new XMLParser({ ignoreAttributes: false });
  const json = parser.parse(gpxXml);
  const trk = json.gpx?.trk;
  const segs = Array.isArray(trk?.trkseg) ? trk.trkseg : [trk?.trkseg].filter(Boolean);
  const out: LngLat[] = [];
  for (const seg of segs) {
    const pts = Array.isArray(seg?.trkpt) ? seg.trkpt : [seg?.trkpt].filter(Boolean);
    for (const p of pts) {
      const lat = parseFloat(p['@_lat']); const lng = parseFloat(p['@_lon']);
      if (isFinite(lat) && isFinite(lng)) out.push([lng, lat]);
    }
  }
  return out;
}

