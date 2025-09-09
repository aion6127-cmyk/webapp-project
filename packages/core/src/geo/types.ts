export type HexId = string;

export interface Point2D {
  x: number;
  y: number;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RunPoint {
  ts: number;
  lat: number;
  lng: number;
  accuracy?: number;
  speed?: number;
  cadence?: number;
  elevation?: number;
}

export interface HexCell {
  h3Index: HexId;
  baseCost: number;
  flags: Record<string, any>;
  ownerUserId?: string;
  ownerClanId?: string;
  controlScore: number;
  updatedAt: Date;
}

export interface Viewport {
  origin: Point2D;
  scale: number;
}

export interface BoundingBox {
  north: number;
  south: number;
  east: number;
  west: number;
}



