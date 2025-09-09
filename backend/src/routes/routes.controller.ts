import {
  Controller, Post, Param, UploadedFile, UseInterceptors, Get, HttpException, HttpStatus, Body, Delete
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { RoutesService } from './routes.service';
import { generateShortId } from '../utils/id-generator';

@Controller()
export class UserRoutesController {
  constructor(private readonly routesService: RoutesService) {}

  @Post('users/:userId/routes/gpx')
  @UseInterceptors(FileInterceptor('file', {
    storage: memoryStorage(),
    limits: { fileSize: 20 * 1024 * 1024 },
  }))
  async uploadGpx(
    @Param('userId') userId: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new HttpException('No GPX file', HttpStatus.BAD_REQUEST);
    }
    // принимаем .gpx (text/xml или application/gpx+xml)
    const mime = file.mimetype || 'application/gpx+xml';
    const name = file.originalname || 'route.gpx';

    // Генерируем короткий ID для маршрута
    const customId = generateShortId();
    
    const route = await this.routesService.processGpx(userId, file.buffer, { name, mime, size: file.size }, customId);
    return {
      id: route.id,
      userId: route.userId,
      coordsLine: null,
      status: route.status,
    };
  }

  // получить GPX файл маршрута
  @Get('users/:userId/routes/gpx')
  async getGpxRoutes(@Param('userId') userId: string) {
    const routes = await this.routesService.getUserRoutes(userId);
    return routes;
  }

  // тестовый эндпоинт для проверки работы контроллера
  @Get('users/:userId/routes/test')
  async testRoute(@Param('userId') userId: string) {
    return { message: 'UserRoutesController is working!', userId, timestamp: new Date().toISOString() };
  }

  // создать маршрут из обработанных координат
  @Post('users/:userId/routes')
  async createRoute(
    @Param('userId') userId: string,
    @Body() body: { coordinates: string; distanceKm?: number; source?: string }
  ) {
    // Генерируем короткий ID для маршрута
    const customId = generateShortId();
    
    const route = await this.routesService.createRoute(userId, body.coordinates, {
      distanceKm: body.distanceKm,
      source: body.source || 'manual',
      customId
    });
    return route;
  }

  // получить все маршруты пользователя
  @Get('users/:userId/routes')
  async getUserRoutes(@Param('userId') userId: string) {
    const routes = await this.routesService.getUserRoutes(userId);
    return routes;
  }

  // для мобилки: получить полигон по routeId
  @Get('users/:userId/routes/:routeId/polygon')
  async getPolygon(@Param('userId') userId: string, @Param('routeId') routeId: string) {
    const data = await this.routesService.getPolygon(userId, routeId);
    return data; // { id, userId, status, polygon? }
  }
  
  // получить конкретный маршрут по id
  @Get('users/:userId/routes/:routeId')
  async getRoute(@Param('userId') userId: string, @Param('routeId') routeId: string) {
    console.log(`🔍 Запрос маршрута: userId=${userId}, routeId=${routeId}`);
    const route = await this.routesService.getRoute(userId, routeId);
    console.log(`🔍 Маршрут найден: ${route.id}, точек: ${route.points?.length || 0}`);
    return route;
  }
  
  // удалить маршрут
  @Delete('users/:userId/routes/:routeId')
  async deleteRoute(@Param('userId') userId: string, @Param('routeId') routeId: string) {
    await this.routesService.deleteRoute(userId, routeId);
    return { success: true };
  }
}