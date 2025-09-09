import { Controller, Post, Body, Get } from '@nestjs/common';
import { ShapeService, BuildOptions } from './shape.service';

@Controller('shape')
export class ShapeController {
  constructor(private readonly shapeService: ShapeService) {}

  @Post('from-polyline')
  async convertPolylineToShape(
    @Body() body: { polyline: string; options?: BuildOptions }
  ) {
    const { polyline, options } = body;
    if (!polyline) {
      throw new Error('polyline required');
    }
    
    return await this.shapeService.convertPolylineToShape(polyline, options);
  }

  @Get('health')
  health() {
    return { ok: true, ts: new Date().toISOString() };
  }
}
