import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';

@Injectable()
export class AppConfig {
  constructor(private readonly config: NestConfigService) {}

  get databaseUrl(): string {
    return this.config.get<string>('DATABASE_URL') || 'postgresql://postgres:postgres@localhost:5432/runandclaim';
  }

  get redisUrl(): string {
    return this.config.get<string>('REDIS_URL') || 'redis://localhost:6379';
  }

  get jwtSecret(): string {
    return this.config.get<string>('JWT_SECRET') || 'dev-secret';
  }
}
















