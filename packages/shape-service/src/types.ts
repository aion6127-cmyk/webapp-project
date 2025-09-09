export type LngLat = [number, number]; // [lng, lat]

export type BuildOptions = {
  lineSimplifyTolM?: number;    // допуск упрощения линии
  bufferWidthM?: number;        // ширина коридора
  polygonSimplifyTolM?: number; // допуск упрощения полигона
  targetVertices?: 3 | 4 | null;// «сжать» до N вершин
  minHoleAreaM2?: number;       // минимальная площадь дыр для удаления
};

