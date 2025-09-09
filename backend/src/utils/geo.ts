/**
 * Calculate distance between two points using Haversine formula
 * @param a First point with lat/lng
 * @param b Second point with lat/lng
 * @returns Distance in meters
 */
export function haversine(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (a.lat * Math.PI) / 180;
  const φ2 = (b.lat * Math.PI) / 180;
  const Δφ = ((b.lat - a.lat) * Math.PI) / 180;
  const Δλ = ((b.lng - a.lng) * Math.PI) / 180;

  const a1 =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a1), Math.sqrt(1 - a1));

  return R * c;
}

/**
 * Calculate pace from distance and duration
 * @param distanceM Distance in meters
 * @param durationS Duration in seconds
 * @returns Pace in minutes per kilometer
 */
export function paceFrom(distanceM: number, durationS: number): number {
  if (distanceM <= 0 || durationS <= 0) return 0;
  
  const distanceKm = distanceM / 1000;
  const durationMin = durationS / 60;
  
  return durationMin / distanceKm;
}

/**
 * Check if a given date/time is within night hours
 * @param localDate Local date object
 * @param start Start time in HH:MM format (default: "22:00")
 * @param end End time in HH:MM format (default: "06:00")
 * @param tz Timezone (default: "UTC")
 * @returns true if within night hours
 */
export function isNight(
  localDate: Date,
  start: string = "22:00",
  end: string = "06:00",
  tz: string = "UTC"
): boolean {
  const hours = localDate.getUTCHours();
  const minutes = localDate.getUTCMinutes();
  const currentTime = hours * 60 + minutes;

  const [startHour, startMin] = start.split(":").map(Number);
  const [endHour, endMin] = end.split(":").map(Number);
  
  const startTime = startHour * 60 + startMin;
  const endTime = endHour * 60 + endMin;

  // Handle overnight periods (e.g., 22:00 to 06:00)
  if (startTime > endTime) {
    // Night spans midnight
    return currentTime >= startTime || currentTime <= endTime;
  } else {
    // Night within same day
    return currentTime >= startTime && currentTime <= endTime;
  }
}

/**
 * Convert H3 index to center coordinates
 * @param h3Index H3 index string
 * @returns Center point {lat, lng}
 */
export function h3ToCenter(h3Index: string): { lat: number; lng: number } {
  // This is a placeholder - in real implementation, use h3-js
  // const [lat, lng] = h3.cellToLatLng(h3Index);
  // return { lat, lng };
  
  // For now, return a mock center (this should be replaced with real h3-js)
  return { lat: 54.6830, lng: 25.2850 };
}

/**
 * Convert lat/lng to H3 index
 * @param lat Latitude
 * @param lng Longitude
 * @param resolution H3 resolution (default: 7)
 * @returns H3 index string
 */
export function latLngToH3(
  lat: number,
  lng: number,
  resolution: number = 7
): string {
  // This is a placeholder - in real implementation, use h3-js
  // return h3.latLngToCell(lat, lng, resolution);
  
  // For now, return a mock H3 index (this should be replaced with real h3-js)
  return `87283472${Math.floor(Math.random() * 10)}ffffff`;
}
















