import { Controller, Get, HttpCode, HttpStatus, Query, ValidationPipe } from '@nestjs/common';
import { MapService } from './map.service';
import { TerritoriesQueryDto } from './dto/territories-query.dto';

@Controller('map')
export class MapController {
  constructor(private readonly mapService: MapService) {}

  /**
   * Получает территории для карты с поддержкой BBOX, zoom и since фильтров
   * 
   * @param query - Параметры запроса (bbox, zoom, since, ownerId)
   * @returns GeoJSON FeatureCollection с территориями
   */
  @Get('territories')
  @HttpCode(HttpStatus.OK)
  async getTerritories(@Query(ValidationPipe) query: TerritoriesQueryDto) {
    try {
      const result = await this.mapService.getTerritories(query);
      
      return {
        success: true,
        data: result,
        message: 'Territories retrieved successfully'
      };
    } catch (error) {
      console.error('Ошибка получения территорий для карты:', error);
      
      return {
        success: false,
        message: 'Failed to retrieve territories',
        error: error.message,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR
      };
    }
  }

  /**
   * Получает статистику изменений территорий с определенного времени
   * 
   * @param since - Временная метка в ISO формате
   * @returns Статистика изменений
   */
  @Get('territories/changes')
  @HttpCode(HttpStatus.OK)
  async getTerritoriesChanges(@Query('since') since: string) {
    if (!since) {
      return {
        success: false,
        message: 'Parameter "since" is required',
        statusCode: HttpStatus.BAD_REQUEST
      };
    }

    try {
      const result = await this.mapService.getTerritoriesChanges(since);
      
      return {
        success: true,
        data: result,
        message: 'Changes statistics retrieved successfully'
      };
    } catch (error) {
      console.error('Ошибка получения статистики изменений:', error);
      
      return {
        success: false,
        message: 'Failed to retrieve changes statistics',
        error: error.message,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR
      };
    }
  }
}

