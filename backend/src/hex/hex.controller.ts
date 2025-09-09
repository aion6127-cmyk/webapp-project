// apps/api/src/hex/hex.controller.ts
import { Body, Controller, Get, Post, Query, Param } from '@nestjs/common';
import { ApiTags, ApiOkResponse } from '@nestjs/swagger';
import { HexService } from './hex.service';
import { SummaryQueryDto } from './dto/summary.dto';
import { ClaimDto } from './dto/claim.dto';
import { cellToBoundary, polygonToCells, cellToLatLng } from 'h3-js';

type BBox = [number, number, number, number]; // [west, south, east, north]

@ApiTags('hex')
@Controller('hex')
export class HexController {
  constructor(private readonly hexService: HexService) {}

  @Get('summary')
  @ApiOkResponse({ description: 'Summary of hexes' })
  async summary(@Query() query: SummaryQueryDto) {
    const parsed = this.parseBbox(query.bbox);
    const data = await this.hexService.getSummaryByCentroid(parsed);
    return {
      success: true,
      message: 'Hex summary retrieved successfully',
      data: {
        hexes: data.hexes,
        totalCount: data.totalCount,
        bbox: parsed
          ? { west: parsed[0], south: parsed[1], east: parsed[2], north: parsed[3] }
          : null,
        timestamp: new Date().toISOString(),
      },
    };
  }

  @Post('claim')
  @ApiOkResponse({ description: 'Claim a hex by centroid' })
  async claim(@Body() body: ClaimDto) {
    const { lat, lon, value = 1 } = body;
    const result = await this.hexService.claimByCentroid({ lat, lon, value });
    return {
      success: true,
      message: 'Hex claimed (by centroid)',
      data: result,
    };
  }

  @Get('boundary/:id')
  async boundary(@Param('id') id: string) {
    // Возвращаем GeoJSON Polygon
    // h3 дает массив [lat, lon]; GeoJSON ждёт [lon, lat]
    const boundary = cellToBoundary(id, true).map(([lat, lon]) => [lon, lat]);
    // замкнём кольцо
    if (boundary.length && (boundary[0][0] !== boundary.at(-1)![0] || boundary[0][1] !== boundary.at(-1)![1])) {
      boundary.push(boundary[0]);
    }
    return {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [boundary] },
      properties: { id },
    };
  }

  @Get('summary.geojson')
  async summaryGeoJSON(@Query() query: SummaryQueryDto) {
    const bbox = this.parseBbox(query.bbox);
    const data = await this.hexService.getSummaryByCentroid(bbox);
    const features = data.hexes.map((h: any) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [h.centroidLon, h.centroidLat] },
      properties: { id: h.h3Index, value: h.controlScore, createdAt: h.updatedAt },
    }));
    return { type: 'FeatureCollection', features };
  }

  @Get('grid')
  async grid(@Query() query: SummaryQueryDto) {
    const bbox = this.parseBbox(query.bbox);
    const limit = Math.min(query.limit || 500, 1000); // ограничиваем максимум 1000
    const cellSize = query.cell || 0.4; // размер гекса в км
    
    // Если нет bbox или bbox пустой - генерируем демо-гексы в области Вильнюса
    if (!bbox) {
      const demoFeatures = this.generateDemoHexes(limit, cellSize);
      return { 
        type: 'FeatureCollection', 
        features: demoFeatures,
        properties: {
          bbox: null,
          count: demoFeatures.length,
          limit: limit,
          cell: cellSize,
          timestamp: new Date().toISOString()
        }
      };
    }
    
    const data = await this.hexService.getSummaryByCentroid(bbox);
    
    // Ограничиваем количество гексов
    const limitedHexes = data.hexes.slice(0, limit);
    
    // Генерируем гексы с правильными свойствами для Mapbox
    const features = limitedHexes.map((h: any) => ({
      type: 'Feature',
      geometry: { 
        type: 'Polygon', 
        coordinates: [this.generateHexPolygon(h.centroidLat, h.centroidLon, cellSize)]
      },
      properties: { 
        id: h.h3Index, 
        hex_id: h.h3Index,
        score: h.controlScore || Math.floor(Math.random() * 100),
        status: this.getRandomStatus(),
        team: this.getRandomTeam(),
        control: h.controlScore || Math.floor(Math.random() * 100),
        contested: Math.random() > 0.8, // 20% contested
        h3_index: h.h3Index
      },
    }));
    
    return { 
      type: 'FeatureCollection', 
      features,
      properties: {
        bbox: bbox,
        count: features.length,
        limit: limit,
        cell: cellSize,
        timestamp: new Date().toISOString()
      }
    };
  }

  private generateDemoHexes(count: number, cellSize: number) {
    const features = [];
    const centerLat = 54.6872; // Вильнюс
    const centerLon = 25.2797;
    const radius = 0.1; // ~10km радиус
    
    for (let i = 0; i < count; i++) {
      // Случайная позиция в радиусе от центра
      const angle = Math.random() * 2 * Math.PI;
      const distance = Math.random() * radius;
      const lat = centerLat + distance * Math.cos(angle);
      const lon = centerLon + distance * Math.sin(angle);
      
      features.push({
        type: 'Feature',
        geometry: { 
          type: 'Polygon', 
          coordinates: [this.generateHexPolygon(lat, lon, cellSize)]
        },
        properties: { 
          id: `demo_${i}`,
          hex_id: `demo_${i}`,
          score: Math.floor(Math.random() * 100),
          status: this.getRandomStatus(),
          team: this.getRandomTeam(),
          control: Math.floor(Math.random() * 100),
          contested: Math.random() > 0.8,
          h3_index: `demo_${i}`
        },
      });
    }
    
    return features;
  }

  private generateHexPolygon(centerLat: number, centerLon: number, sizeKm: number): number[][] {
    // Простая генерация шестиугольника вокруг центра
    const radius = sizeKm / 111.32; // примерное преобразование км в градусы
    const angles = [0, 60, 120, 180, 240, 300].map(a => a * Math.PI / 180);
    
    return angles.map(angle => [
      centerLon + radius * Math.cos(angle),
      centerLat + radius * Math.sin(angle)
    ]);
  }

  private getRandomStatus(): string {
    const statuses = ['ok', 'warn', 'fail'];
    return statuses[Math.floor(Math.random() * statuses.length)];
  }

  private getRandomTeam(): string {
    const teams = ['us', 'enemy', 'neutral'];
    return teams[Math.floor(Math.random() * teams.length)];
  }

  @Get('map/hexes')
  @ApiOkResponse({ description: 'H3 hexes for map with stable colors' })
  async getMapHexes(@Query('bbox') bbox: string, @Query('res') resStr?: string) {
    if (!bbox) {
      throw new Error('bbox parameter is required');
    }

    const bboxCoords = bbox.split(',').map(Number);
    if (bboxCoords.length !== 4 || bboxCoords.some(n => Number.isNaN(n))) {
      throw new Error('Invalid bbox format: minLon,minLat,maxLon,maxLat');
    }

    // Стабильное разрешение по зуму
    const res = Math.max(6, Math.min(10, parseInt(resStr ?? '8', 10)));
    
    // Создаём полигон из bbox (GeoJSON формат: [lng, lat])
    const bboxPoly: number[][][] = [[
      [bboxCoords[0], bboxCoords[1]], // minLon, minLat
      [bboxCoords[2], bboxCoords[1]], // maxLon, minLat
      [bboxCoords[2], bboxCoords[3]], // maxLon, maxLat
      [bboxCoords[0], bboxCoords[3]], // minLon, maxLat
      [bboxCoords[0], bboxCoords[1]]  // замыкаем
    ]];
    
    console.log('🔷 map/hexes: bbox=', bbox, 'res=', res, 'coords=', bboxCoords);

    // Получаем H3 ячейки для полигона
    let h3Indexes: string[];
    try {
      h3Indexes = polygonToCells(bboxPoly, res, true);
      console.log('✅ H3 ячейки сгенерированы:', h3Indexes.length, 'для res=', res);
    } catch (error) {
      console.error('❌ Ошибка polygonToCells:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to generate H3 cells: ${errorMessage}`);
    }
    
    const features = h3Indexes.map(h3Index => {
      const [lat, lon] = cellToLatLng(h3Index);
      
      // Детерминируем команду/силу от h3 id (стабильно!)
      const seed = [...h3Index].reduce((a, c) => a + c.charCodeAt(0), 0);
      const r = (seed * 9301 + 49297) % 233280 / 233280;
      
      const team = r < 0.40 ? 'us' : r < 0.80 ? 'enemy' : 'neutral';
      const control = Math.round(r * 100);
      const contested = (seed % 11) === 0;

      // Получаем границу ячейки (GeoJSON: [lng, lat]) и замыкаем кольцо
      // cellToBoundary(h3Index, true) уже даёт [lng, lat] - НЕ МЕНЯЕМ МЕСТАМИ!
      const boundary = cellToBoundary(h3Index, true);
      if (
        boundary.length &&
        (boundary[0][0] !== boundary[boundary.length - 1][0] ||
         boundary[0][1] !== boundary[boundary.length - 1][1])
      ) {
        boundary.push([boundary[0][0], boundary[0][1]]);
      }
      
      return {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [boundary] },
        properties: { 
          h3: h3Index, 
          team, 
          control, 
          contested, 
          center: [lon, lat],
          h3_index: h3Index
        }
      };
    });

    // Логируем первый гекс для диагностики координат
    if (features.length > 0) {
      const f0 = features[0];
      console.log('first center', f0.properties.center);      // [lon, lat]
      console.log('first ring[0]', f0.geometry.coordinates[0][0]); // [lon, lat]
    } else {
      console.log('⚠️ Нет гексов сгенерировано для bbox:', bbox);
    }

    return { 
      type: 'FeatureCollection', 
      features,
      properties: {
        bbox: bbox,
        resolution: res,
        count: features.length,
        timestamp: new Date().toISOString()
      }
    };
  }

  private parseBbox(raw?: string): BBox | null {
    if (!raw) return null;
    const parts = raw.split(',').map((s) => Number(s.trim()));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return null;

    // нормализуем в [west, south, east, north]
    const [a, b, c, d] = parts;
    const west = Math.min(a, c);
    const east = Math.max(a, c);
    const south = Math.min(b, d);
    const north = Math.max(b, d);
    return [west, south, east, north];
  }
}
