// apps/api/src/main.ts
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { GlobalExceptionFilter } from './middlewares/error-handler.middleware';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import getPort from 'get-port';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, { 
    cors: true,
    logger: ['error', 'warn', 'log', 'debug', 'verbose'], // Включаем все уровни логирования
  });
  
  // Грейсфул-шатдаун, чтобы процесс не зависал и освобождал порт
  app.enableShutdownHooks();

  // Включаем CORS для админки и мобильного приложения
  app.enableCors({ 
    origin: ['http://localhost:5173', 'http://localhost:8080', 'http://localhost:8081', 'http://localhost:8082', 'http://10.0.2.2:3001', 'http://10.0.2.2:*', '*'], 
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
  });

  // Используем именно порт 3001, как указано в .env
  const preferred = Number(process.env.API_PORT ?? 3001);
  // Используем строго указанный порт без поиска свободного
  const port = preferred;

  // Возвращаем глобальный префикс для простоты
  app.setGlobalPrefix('api/v1', { exclude: ['/health'] });
  app.useGlobalPipes(new ValidationPipe({ 
    whitelist: true, 
    forbidNonWhitelisted: true, 
    transform: true,
    transformOptions: { enableImplicitConversion: true },
    // Добавляем детальное логирование ошибок валидации
    exceptionFactory: (errors) => {
      const messages = errors.map(err => {
        return {
          property: err.property,
          constraints: err.constraints,
          value: err.value
        };
      });
      logger.error(`Validation failed: ${JSON.stringify(messages)}`);
      return new Error(`Validation failed: ${JSON.stringify(messages)}`);
    }
  }));

  // Добавляем глобальный обработчик ошибок
  app.useGlobalFilters(new GlobalExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle('Run & Claim API')
    .setDescription('Hex cells API')
    .setVersion('1.0.0')
    .build();
  const doc = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, doc);

  // Добавляем простой эндпоинт для проверки здоровья
  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get('/health', (req: any, res: any) => {
    res.status(200).send({ status: 'ok', timestamp: new Date().toISOString() });
  });

  await app.listen(port, '0.0.0.0');
  const url = `http://localhost:${port}`;
  logger.log(`🚀 API up on ${url} (preferred: ${preferred}${port !== preferred ? ' → picked free' : ''})`);
  
  // Сохраняем порт в env для других сервисов
  process.env.ACTUAL_API_PORT = port.toString();
}

// Чистое завершение процессов
process.on('SIGTERM', async () => {
  const logger = new Logger('Shutdown');
  logger.log('SIGTERM received, shutting down gracefully');
  try { 
    const appRef = await NestFactory.createApplicationContext(AppModule); 
    await appRef.close(); 
    logger.log('Application closed successfully');
  } catch (e) {
    logger.error(`Error during shutdown: ${e.message}`);
  }
  process.exit(0);
});

process.on('SIGINT', async () => {
  const logger = new Logger('Shutdown');
  logger.log('SIGINT received, shutting down gracefully');
  try { 
    const appRef = await NestFactory.createApplicationContext(AppModule); 
    await appRef.close(); 
    logger.log('Application closed successfully');
  } catch (e) {
    logger.error(`Error during shutdown: ${e.message}`);
  }
  process.exit(0);
});

// Обработка необработанных исключений
process.on('uncaughtException', (error) => {
  const logger = new Logger('UncaughtException');
  logger.error(`Uncaught Exception: ${error.message}`, error.stack);
});

// Обработка необработанных отклонений промисов
process.on('unhandledRejection', (reason, promise) => {
  const logger = new Logger('UnhandledRejection');
  logger.error(`Unhandled Rejection at: ${promise}, reason: ${reason}`);
});

bootstrap();