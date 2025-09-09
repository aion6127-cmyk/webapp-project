import { GeoPoint } from "./types";

export class TrackProcessor {
  /**
   * Фильтрует аномальные точки трека
   */
  static filterAnomalies(track: GeoPoint[]): GeoPoint[] {
    if (track.length < 3) return track;

    const filtered: GeoPoint[] = [track[0]];
    
    for (let i = 1; i < track.length - 1; i++) {
      const prev = track[i - 1];
      const current = track[i];
      const next = track[i + 1];
      
      // Проверяем скорость между точками
      const speed1 = this.calculateSpeed(prev, current);
      const speed2 = this.calculateSpeed(current, next);
      
      // Если скорость слишком высокая (> 5.5 м/с = ~20 км/ч), пропускаем точку
      if (speed1 > 5.5 || speed2 > 5.5) {
        continue;
      }
      
      // Проверяем на "телепорты" - слишком большие прыжки
      const distance1 = this.calculateDistance(prev, current);
      const distance2 = this.calculateDistance(current, next);
      
      if (distance1 > 1000 || distance2 > 1000) { // больше 1 км за 10 секунд
        continue;
      }
      
      filtered.push(current);
    }
    
    filtered.push(track[track.length - 1]);
    return filtered;
  }

  /**
   * Сглаживает трек с помощью простого фильтра Калмана
   */
  static smoothTrack(track: GeoPoint[]): GeoPoint[] {
    if (track.length < 3) return track;

    const smoothed: GeoPoint[] = [track[0]];
    const alpha = 0.3; // коэффициент сглаживания
    
    for (let i = 1; i < track.length - 1; i++) {
      const prev = smoothed[i - 1];
      const current = track[i];
      
      const smoothedLat = prev.lat + alpha * (current.lat - prev.lat);
      const smoothedLng = prev.lng + alpha * (current.lng - prev.lng);
      
      smoothed.push({
        ...current,
        lat: smoothedLat,
        lng: smoothedLng
      });
    }
    
    smoothed.push(track[track.length - 1]);
    return smoothed;
  }

  /**
   * Обрезает трек для приватности (убирает начало и конец)
   */
  static trimTrackForPrivacy(track: GeoPoint[], trimDistanceM: number = 300): GeoPoint[] {
    if (track.length < 3) return track;
    
    let startIndex = 0;
    let endIndex = track.length - 1;
    
    // Находим индекс начала после trimDistanceM метров
    let distance = 0;
    for (let i = 1; i < track.length; i++) {
      distance += this.calculateDistance(track[i - 1], track[i]);
      if (distance >= trimDistanceM) {
        startIndex = i;
        break;
      }
    }
    
    // Находим индекс конца за trimDistanceM метров до финиша
    distance = 0;
    for (let i = track.length - 2; i >= 0; i--) {
      distance += this.calculateDistance(track[i], track[i + 1]);
      if (distance >= trimDistanceM) {
        endIndex = i;
        break;
      }
    }
    
    return track.slice(startIndex, endIndex + 1);
  }

  /**
   * Рассчитывает общую дистанцию трека
   */
  static calculateTotalDistance(track: GeoPoint[]): number {
    let totalDistance = 0;
    
    for (let i = 1; i < track.length; i++) {
      totalDistance += this.calculateDistance(track[i - 1], track[i]);
    }
    
    return totalDistance;
  }

  /**
   * Рассчитывает средний темп
   */
  static calculateAveragePace(track: GeoPoint[]): number {
    if (track.length < 2) return 0;
    
    const totalDistance = this.calculateTotalDistance(track);
    const totalTime = (track[track.length - 1].timestamp - track[0].timestamp) / 1000; // в секундах
    
    if (totalTime === 0) return 0;
    
    const avgSpeed = totalDistance / totalTime; // м/с
    return avgSpeed * 3.6; // конвертируем в км/ч
  }

  /**
   * Рассчитывает дистанцию между двумя точками
   */
  private static calculateDistance(point1: GeoPoint, point2: GeoPoint): number {
    const R = 6371e3; // радиус Земли в метрах
    const lat1 = point1.lat * Math.PI / 180;
    const lat2 = point2.lat * Math.PI / 180;
    const deltaLat = (point2.lat - point1.lat) * Math.PI / 180;
    const deltaLng = (point2.lng - point1.lng) * Math.PI / 180;

    const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * Рассчитывает скорость между двумя точками
   */
  private static calculateSpeed(point1: GeoPoint, point2: GeoPoint): number {
    const distance = this.calculateDistance(point1, point2);
    const time = (point2.timestamp - point1.timestamp) / 1000; // в секундах
    
    if (time === 0) return 0;
    return distance / time; // м/с
  }
}
