import { Module } from '@nestjs/common';
import { UserRoutesController } from './routes.controller';
import { RoutesService } from './routes.service';
import { PrismaService } from '../prisma/prisma.service';
import { HttpModule } from '@nestjs/axios';
import { TerritoriesModule } from '../territories/territories.module';
import { ShapeModule } from '../shape/shape.module';

@Module({
  imports: [HttpModule, TerritoriesModule, ShapeModule],
  controllers: [UserRoutesController],
  providers: [RoutesService, PrismaService],
})
export class RoutesModule {}