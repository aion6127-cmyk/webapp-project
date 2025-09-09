import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { HexController } from './hex.controller';
import { HexService } from './hex.service';

@Module({
  imports: [PrismaModule],
  controllers: [HexController],
  providers: [HexService],
  exports: [HexService],
})
export class HexModule {}
