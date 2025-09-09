/**
 * Генератор коротких ID для использования в приложении
 */
export function generateShortId(): string {
  // Создаем короткий ID из 8 символов
  return Math.random().toString(36).substring(2, 10);
}