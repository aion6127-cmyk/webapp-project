import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

@Module({
  imports: [PrismaModule, JwtModule.register({ secret: process.env.JWT_SECRET, signOptions:{ expiresIn:'7d' } })],
  controllers:[AuthController],
  providers:[AuthService],
  exports:[AuthService],
})
export class AuthModule {}
