import { Module } from '@nestjs/common';
import { TerritoriesController } from './territories.controller';
import { TerritoriesService } from './territories.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ShapeModule } from '../shape/shape.module';

@Module({
  imports: [PrismaModule, ShapeModule],
  controllers: [TerritoriesController],
  providers: [TerritoriesService],
  exports: [TerritoriesService],
})
export class TerritoriesModule {}
