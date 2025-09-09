import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { HexModule } from './hex/hex.module';
import { RoutesModule } from './routes/routes.module';
import { TerritoriesModule } from './territories/territories.module';
import { MapModule } from './map/map.module';
// import { RealtimeModule } from './realtime/realtime.module';
import { AdminModule } from './admin/admin.module';
import { AppController } from './app.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, AuthModule, UsersModule, HexModule, RoutesModule, TerritoriesModule, MapModule, AdminModule],
  controllers: [AppController],
})
export class AppModule {}

