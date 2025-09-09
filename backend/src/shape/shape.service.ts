import { Injectable } from '@nestjs/common';
import * as turf from '@turf/turf';

export interface BuildOptions {
  lineSimplifyTolM?: number;
  bufferWidthM?: number;
  polygonSimplifyTolM?: number;
  targetVertices?: 3 | 4;
  minHoleAreaM2?: number;
}

export interface LngLat {
  lng: number;
  lat: number;
}

@Injectable()
export class ShapeService {
  
  // Конвертируем полилинию в полигон и линию
  async convertPolylineToShape(
    polyline: string, 
    options?: BuildOptions
  ): Promise<any> {
    try {
      const pts = this.decodeGooglePolyline(polyline);
      const { polygon, line } = this.buildAreaFromTrack(pts, options);
      
      return {
        type: 'FeatureCollection',
        features: [polygon, line]
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to convert polyline: ${errorMessage}`);
    }
  }

  // Конвертируем GPX координаты в полигон
  async fromGpx(
    coordinates: string, 
    options?: BuildOptions
  ): Promise<any> {
    try {
      console.log(`🔍 ShapeService.fromGpx: обработка координат длиной ${coordinates.length}`);
      
      // Парсим координаты из формата "lat,lon; lat,lon; ..."
      const pts = this.parseGpxCoordinates(coordinates);
      console.log(`🔍 Парсинг GPX: получено ${pts.length} точек`);
      
      if (pts.length < 3) {
        throw new Error(`Недостаточно точек для создания полигона: ${pts.length}`);
      }
      
      const { polygon, line } = this.buildAreaFromTrack(pts, options);
      
      console.log(`🔍 Создан полигон с ${polygon.geometry.coordinates[0].length} вершинами`);
      
      return polygon;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error(`❌ Ошибка в ShapeService.fromGpx:`, errorMessage);
      throw new Error(`Failed to convert GPX: ${errorMessage}`);
    }
  }

  // Парсим GPX координаты
  private parseGpxCoordinates(coordinates: string): LngLat[] {
    return coordinates
      .split(';')
      .map(coord => coord.trim())
      .filter(coord => coord.length > 0)
      .map(coord => {
        const [lat, lng] = coord.split(',').map(Number);
        if (isNaN(lat) || isNaN(lng)) {
          throw new Error(`Неверный формат координат: ${coord}`);
        }
        return { lng, lat };
      });
  }

  // Декодируем Google Polyline
  private decodeGooglePolyline(encoded: string): LngLat[] {
    const poly = [];
    let index = 0, len = encoded.length;
    let lat = 0, lng = 0;

    while (index < len) {
      let b, shift = 0, result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      let dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lat += dlat;

      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      let dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lng += dlng;

      poly.push({ lng: lng / 1E5, lat: lat / 1E5 });
    }
    return poly;
  }

  // Строим полигон из трека
  private buildAreaFromTrack(ptsRaw: LngLat[], options?: BuildOptions) {
    const {
      lineSimplifyTolM = 8,
      bufferWidthM = 40,
      polygonSimplifyTolM = 12,
      targetVertices = null,
      minHoleAreaM2 = 1200,
    } = options || {};

    if (!ptsRaw || ptsRaw.length < 2) {
      throw new Error('Not enough points');
    }

    // 1) Чистим и упрощаем линию
    const pts = this.dedupeConsecutive(ptsRaw);
    const line = turf.lineString(pts.map(p => [p.lng, p.lat])) as any;
    const lineSimplified = turf.simplify(line, {
      tolerance: this.metersToDeg(lineSimplifyTolM, pts[0].lat),
      highQuality: false,
      mutate: false,
    }) as any;

    // 2) Буфер вокруг линии
    const bufferedRaw = turf.buffer(lineSimplified, bufferWidthM / 1000, { units: 'kilometers' }) as any;

    // 3) Нормализуем и чистим
    let poly = this.normalizeToLargestPolygon(bufferedRaw);
    poly = turf.cleanCoords(poly) as any;
    poly = this.removeTinyHoles(poly, minHoleAreaM2);

    // 4) Упрощаем контур
    const centerLat = turf.center(poly).geometry.coordinates[1];
    poly = turf.simplify(poly, {
      tolerance: this.metersToDeg(polygonSimplifyTolM, centerLat),
      highQuality: true,
      mutate: false,
    }) as any;

    // 5) По желанию - доводим до 3/4 вершин
    if (targetVertices && (targetVertices === 3 || targetVertices === 4)) {
      poly = this.forceMaxVertices(poly, targetVertices);
    }

    return { polygon: poly, line: lineSimplified };
  }

  // Вспомогательные функции
  private dedupeConsecutive(points: LngLat[]): LngLat[] {
    const out: LngLat[] = [];
    for (const p of points) {
      if (!out.length || (p.lng !== out[out.length-1].lng || p.lat !== out[out.length-1].lat)) {
        out.push(p);
      }
    }
    return out;
  }

  private metersToDeg(m: number, lat: number): number {
    const degLat = m / 111_320;
    const degLng = degLat / Math.cos((lat * Math.PI) / 180);
    return (degLat + degLng) / 2;
  }

  private normalizeToLargestPolygon(geom: any): any {
    if (geom.geometry.type === 'Polygon') return geom;
    const polys = (geom.geometry.coordinates as any[]).map(coords => turf.polygon(coords));
    const largest = polys.sort((a, b) => turf.area(b) - turf.area(a))[0];
    return largest;
  }

  private removeTinyHoles(poly: any, minHoleAreaM2: number): any {
    const [outer, ...holes] = poly.geometry.coordinates;
    if (!holes?.length) return poly;
    const kept = holes.filter((ring: any) => {
      const area = Math.abs(turf.area(turf.polygon([ring])));
      return area >= minHoleAreaM2;
    });
    return turf.polygon([outer, ...kept]);
  }

  private forceMaxVertices(poly: any, maxN: 3 | 4): any {
    const centerLat = turf.center(poly).geometry.coordinates[1];
    let tol = 10;
    const maxTol = 150;
    let best = poly;
    const extLen = (p: any) => p.geometry.coordinates[0].length - 1;

    while (extLen(best) > maxN && tol <= maxTol) {
      const p = turf.simplify(best, {
        tolerance: this.metersToDeg(tol, centerLat),
        highQuality: true,
        mutate: false,
      });
      best = p;
      tol += 10;
    }

    if (extLen(best) > maxN) {
      const hull = turf.convex(best);
      if (hull) {
        const p = turf.simplify(hull, {
          tolerance: this.metersToDeg(25, centerLat),
          highQuality: true,
          mutate: false,
        });
        return p;
      }
    }
    return best;
  }
}
