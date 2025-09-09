/**
 * Утилиты для безопасной работы с ошибками в TypeScript
 */

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Unknown error';
}

export function getErrorStack(error: unknown): string | undefined {
  if (error instanceof Error) {
    return error.stack;
  }
  return undefined;
}

export function isPrismaError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as any).code === 'string' &&
    (error as any).code.startsWith('P')
  );
}

export function getPrismaErrorCode(error: unknown): string | undefined {
  if (isPrismaError(error)) {
    return (error as any).code;
  }
  return undefined;
}

export function isConnectionError(error: unknown): boolean {
  const code = getPrismaErrorCode(error);
  return (
    code === 'P1001' || // Connection error
    code === 'P1002' || // Connection timed out
    getErrorMessage(error).toLowerCase().includes('connection')
  );
}

