import * as turf from '@turf/turf';

// Заглушка для получения соседних территорий пользователя
export async function getNeighborTerritoriesByUser(
  userId: string, 
  base: turf.Feature<turf.Polygon>, 
  opts: {radiusMeters: number} = {radiusMeters: 50}
): Promise<turf.Feature<turf.Polygon>[]> {
  // TODO: Реализовать запрос к БД
  // SELECT * FROM territories WHERE user_id = ? AND ST_DWithin(geometry, ?, ?)
  console.log(`🔍 Getting neighbors for user ${userId} in radius ${opts.radiusMeters}m`);
  
  // Заглушка: возвращаем пустой массив
  return [];
}

// Заглушка для сохранения объединенных территорий
export async function saveMergedTerritories(
  userId: string,
  parts: turf.Feature<turf.Polygon>[],
  oldNeighbors: turf.Feature<turf.Polygon>[]
): Promise<{territories: any[]}> {
  // TODO: Реализовать транзакцию в БД
  // 1. Пометить oldNeighbors как merged/deleted
  // 2. Вставить каждую часть из parts как новую территорию
  // 3. Записать merged_from информацию
  
  console.log(`💾 Saving ${parts.length} territories for user ${userId}`);
  console.log(`📊 Parts areas: ${parts.map(p => turf.area(p).toFixed(0)).join(', ')} m²`);
  
  const territories = parts.map((part, index) => ({
    id: `territory_${userId}_${Date.now()}_${index}`,
    userId,
    geometry: part.geometry,
    area: turf.area(part),
    mergedFrom: oldNeighbors.length > 0 ? oldNeighbors.map(n => n.properties?.id).filter(Boolean) : [],
    createdAt: new Date().toISOString(),
  }));
  
  return { territories };
}