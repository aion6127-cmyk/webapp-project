import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('GlobalExceptionFilter');

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal Server Error';
    let errorName = 'UnknownError';
    let details = undefined;

    // Извлекаем информацию о запросе для лучшего логирования
    const { method, url, body, headers } = request;
    const requestInfo = {
      method,
      url,
      body: this.sanitizeBody(body),
      contentType: headers['content-type'],
      userAgent: headers['user-agent'],
    };

    try {
      // Если это HTTP исключение от NestJS
      if (exception instanceof HttpException) {
        status = exception.getStatus();
        const exceptionResponse = exception.getResponse();
        
        if (typeof exceptionResponse === 'object') {
          message = (exceptionResponse as any).message || message;
          errorName = exception.name || errorName;
        } else if (typeof exceptionResponse === 'string') {
          message = exceptionResponse;
        }

      } 
      // Если это ошибка Prisma
      else if (exception.code && typeof exception.code === 'string' && exception.code.startsWith('P')) {
        status = HttpStatus.BAD_REQUEST;
        message = 'Database Error';
        errorName = 'PrismaError';
        details = {
          code: exception.code,
          meta: exception.meta,
          clientVersion: exception.clientVersion,
        };

        // Обработка некоторых известных ошибок Prisma для лучших сообщений
        if (exception.code === 'P2002') {
          message = `Unique constraint failed on field(s): ${exception.meta?.target?.join(', ')}`;
        } else if (exception.code === 'P2025') {
          message = 'Record not found';
          status = HttpStatus.NOT_FOUND;
        }
      }
      // Другие типы ошибок
      else if (exception instanceof Error) {
        errorName = exception.name;
        message = exception.message;
      }

      // Логирование ошибки с дополнительным контекстом
      const logMethod = status >= 500 ? 'error' : 'warn';
      this.logger[logMethod](
        `[${status}] ${errorName}: ${message}`,
        {
          request: requestInfo,
          details,
          stack: exception.stack,
          originalError: exception,
        }
      );

      // Формирование ответа клиенту
      const responseBody = {
        statusCode: status,
        error: errorName,
        message,
        path: request.url,
        timestamp: new Date().toISOString(),
      };

      // В режиме разработки добавляем больше деталей
      if (process.env.NODE_ENV !== 'production' && details) {
        (responseBody as any).details = details;
        if (exception.stack) {
          (responseBody as any).stack = exception.stack.split('\n').slice(0, 5).join('\n');
        }
      }

      response.status(status).json(responseBody);
    } catch (err) {
      // Если произошла ошибка при обработке ошибки, отправляем самый базовый ответ
      this.logger.error('Error in exception filter', err);
      response
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json({
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          error: 'Internal Server Error',
          message: 'An unexpected error occurred while processing the request',
          path: request.url,
          timestamp: new Date().toISOString(),
        });
    }
  }

  // Функция для безопасного логирования данных запроса (удаляет пароли и токены)
  private sanitizeBody(body: any): any {
    if (!body || typeof body !== 'object') return body;

    const sanitized = { ...body };
    const sensitiveFields = ['password', 'passwordHash', 'token', 'refreshToken', 'accessToken', 'secret'];

    for (const field of sensitiveFields) {
      if (field in sanitized) {
        sanitized[field] = '***';
      }
    }

    return sanitized;
  }
}

