export interface RouteResponseDto {
  id: string;
  userId: string;
  coordsLine?: string;
  status: 'PROCESSING' | 'READY' | 'FAILED';
}

export interface RoutePolygonDto {
  id: string;
  userId: string;
  status: 'PROCESSING' | 'READY' | 'FAILED';
  polygon?: any; // GeoJSON
}
