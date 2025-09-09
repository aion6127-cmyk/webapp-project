import { h3ToLatLng, latLngToCell, cellToBoundary, getResolution, getHexagonArea } from "h3-js";
import { point, polygon, booleanPointInPolygon, area } from "@turf/turf";
import { GeoPoint, HexCell } from "./types";

export class HexGridManager {
  private resolution: number;
  private regionPolygon: any;

  constructor(resolution: number = 9) {
    this.resolution = resolution;
  }

  /**
   * Конвертирует координаты в H3 индекс
   */
  latLngToH3Index(lat: number, lng: number): string {
    return latLngToCell(lat, lng, this.resolution);
  }

  /**
   * Получает границы гекса по H3 индексу
   */
  getHexBoundary(h3Index: string): number[][] {
    const boundary = cellToBoundary(h3Index);
    return boundary.map(coord => [coord[1], coord[0]]); // swap lat/lng for turf
  }

  /**
   * Проверяет, находится ли точка внутри гекса
   */
  isPointInHex(point: GeoPoint, h3Index: string): boolean {
    const hexPolygon = polygon([this.getHexBoundary(h3Index)]);
    const pointFeature = point([point.lng, point.lat]);
    return booleanPointInPolygon(pointFeature, hexPolygon);
  }

  /**
   * Маппит трек в список посещенных гексов с временем
   */
  mapTrackToHexes(track: GeoPoint[]): Array<{ h3Index: string; timeInHex: number }> {
    const hexMap = new Map<string, number>();
    
    for (let i = 0; i < track.length; i++) {
      const point = track[i];
      const h3Index = this.latLngToH3Index(point.lat, point.lng);
      
      if (hexMap.has(h3Index)) {
        hexMap.set(h3Index, hexMap.get(h3Index)! + 1);
      } else {
        hexMap.set(h3Index, 1);
      }
    }

    return Array.from(hexMap.entries()).map(([h3Index, timeInHex]) => ({
      h3Index,
      timeInHex: timeInHex * 10 // предполагаем 10 секунд между точками
    }));
  }

  /**
   * Рассчитывает вес захвата на основе темпа
   */
  calculatePaceWeight(pace: number): number {
    // pace в км/ч, оптимальный диапазон 6-15 км/ч
    if (pace >= 6 && pace <= 15) {
      return 1.0;
    } else if (pace >= 4 && pace < 6) {
      return 0.7;
    } else if (pace > 15 && pace <= 20) {
      return 0.8;
    }
    return 0; // слишком медленно или быстро
  }

  /**
   * Рассчитывает стоимость захвата гекса
   */
  calculateCaptureCost(
    h3Index: string,
    timeInHex: number,
    pace: number,
    streak: number = 1,
    modifiers: {
      popularity?: number;
      terrain?: number;
      timeOfDay?: number;
    } = {}
  ): number {
    const baseCost = 100;
    const paceWeight = this.calculatePaceWeight(pace);
    const timeWeight = Math.min(timeInHex / 60, 2); // максимум 2x за время
    const streakWeight = Math.min(streak, 5); // максимум 5x за серию
    
    let totalModifier = 1;
    if (modifiers.popularity) totalModifier *= modifiers.popularity;
    if (modifiers.terrain) totalModifier *= modifiers.terrain;
    if (modifiers.timeOfDay) totalModifier *= modifiers.timeOfDay;

    return Math.floor(baseCost * paceWeight * timeWeight * streakWeight * totalModifier);
  }

  /**
   * Получает площадь гекса в квадратных метрах
   */
  getHexArea(h3Index: string): number {
    return getHexagonArea(h3Index, "m2");
  }

  /**
   * Получает разрешение гекса
   */
  getHexResolution(h3Index: string): number {
    return getResolution(h3Index);
  }
}
