import { Controller, Get, HttpCode, HttpStatus, Post, Body, Param, Delete, Query } from '@nestjs/common';
import { TerritoriesService } from './territories.service';

@Controller('territories')
export class TerritoriesController {
  constructor(private readonly territoriesService: TerritoriesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async getTerritories(@Query('ownerId') ownerId?: string) {
    const territories = await this.territoriesService.getTerritories(ownerId);
    
    return {
      success: true,
      data: {
        territories,
        totalCount: territories.length,
        timestamp: new Date().toISOString(),
      },
      message: 'Territories retrieved successfully',
    };
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getTerritory(@Param('id') id: string) {
    const territory = await this.territoriesService.getTerritoryById(id);
    
    if (!territory) {
      return {
        success: false,
        message: 'Territory not found',
        statusCode: HttpStatus.NOT_FOUND,
      };
    }

    return {
      success: true,
      data: territory,
      message: 'Territory retrieved successfully',
    };
  }

  @Post('merge-route')
  @HttpCode(HttpStatus.OK)
  async mergeRoute(@Body() body: { runId: string; ownerId: string; polygon: any }) {
    const { runId, ownerId, polygon } = body;
    
    if (!runId || !ownerId || !polygon) {
      return {
        success: false,
        message: 'Missing required fields: runId, ownerId, polygon',
        statusCode: HttpStatus.BAD_REQUEST,
      };
    }

    try {
      const result = await this.territoriesService.saveRouteWithMerge(runId, ownerId, polygon);
      
      return {
        success: true,
        data: result,
        message: 'Route merged successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: error.message,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      };
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteTerritory(@Param('id') id: string, @Query('ownerId') ownerId: string) {
    if (!ownerId) {
      return {
        success: false,
        message: 'ownerId is required',
        statusCode: HttpStatus.BAD_REQUEST,
      };
    }

    try {
      await this.territoriesService.deleteTerritory(id, ownerId);
      
      return {
        success: true,
        message: 'Territory deleted successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: error.message,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      };
    }
  }
}
