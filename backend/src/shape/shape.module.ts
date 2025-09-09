import { Module } from '@nestjs/common';
import { ShapeController } from './shape.controller';
import { ShapeService } from './shape.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ShapeController],
  providers: [ShapeService],
  exports: [ShapeService],
})
export class ShapeModule {}
