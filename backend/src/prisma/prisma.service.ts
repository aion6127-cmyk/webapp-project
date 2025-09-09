import { INestApplication, Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private isConnected = false;
  private connectionRetries = 0;
  private readonly maxRetries = 5;
  private readonly retryDelay = 5000; // 5 секунд

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'info' },
        { emit: 'event', level: 'warn' },
      ],
    });

    // Настраиваем логирование важных событий Prisma
    (this as any).$on('error', (e: any) => {
      this.logger.error(`Prisma Client error: ${e.message}`, e);
    });

    (this as any).$on('warn', (e: any) => {
      this.logger.warn(`Prisma Client warning: ${e.message}`);
    });

    // Логируем только в режиме разработки
    if (process.env.NODE_ENV === 'development') {
      (this as any).$on('query', (e: any) => {
        this.logger.debug(`Query: ${e.query}`);
        this.logger.debug(`Duration: ${e.duration}ms`);
      });

      (this as any).$on('info', (e: any) => {
        this.logger.log(`Prisma Info: ${e.message}`);
      });
    }
  }

  async onModuleInit() {
    await this.connectWithRetry();
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Database connection closed');
  }

  async enableShutdownHooks(app: INestApplication) {
    (this as unknown as { $on: (event: string, cb: () => Promise<void>) => void }).$on('beforeExit', async () => {
      this.logger.log('Prisma beforeExit event received, closing application');
      await app.close();
    });
  }

  async connectWithRetry(): Promise<void> {
    try {
      if (!this.isConnected) {
        await this.$connect();
        this.isConnected = true;
        this.connectionRetries = 0;
        this.logger.log('Successfully connected to the database');
      }
    } catch (error) {
      this.isConnected = false;
      this.connectionRetries++;
      this.logger.error(
        `Failed to connect to database (attempt ${this.connectionRetries}/${this.maxRetries}): ${error.message}`,
        error.stack
      );

      // Если не превысили максимальное количество попыток, пробуем снова
      if (this.connectionRetries < this.maxRetries) {
        this.logger.log(`Retrying database connection in ${this.retryDelay / 1000} seconds...`);
        setTimeout(() => this.connectWithRetry(), this.retryDelay);
      } else {
        this.logger.error(`Maximum connection retries (${this.maxRetries}) exceeded. Giving up.`);
        throw new Error(`Could not connect to database after ${this.maxRetries} attempts`);
      }
    }
  }

  async executeWithRetry<T>(operation: () => Promise<T>): Promise<T> {
    let attempts = 0;
    const maxAttempts = 3;
    const baseDelay = 1000; // 1 секунда

    while (attempts < maxAttempts) {
      try {
        // Если соединение потеряно, пробуем восстановить
        if (!this.isConnected) {
          await this.connectWithRetry();
        }
        return await operation();
      } catch (error) {
        attempts++;
        const isConnectionError =
          error.code === 'P1001' || // Connection error
          error.code === 'P1002' || // Connection timed out
          error.message.includes('connection');

        if (isConnectionError) {
          this.isConnected = false;
          if (attempts < maxAttempts) {
            const delay = baseDelay * Math.pow(2, attempts - 1); // Exponential backoff
            this.logger.warn(
              `Database operation failed due to connection issue. Retrying in ${delay / 1000} seconds. Attempt ${attempts}/${maxAttempts}.`
            );
            await new Promise((resolve) => setTimeout(resolve, delay));
            continue;
          }
        }

        // Если это не ошибка соединения или превышено максимальное количество попыток, пробрасываем ошибку
        throw error;
      }
    }

    // Этот код не должен выполняться, но необходим для TypeScript
    throw new Error(`Failed to execute database operation after ${maxAttempts} attempts`);
  }
}