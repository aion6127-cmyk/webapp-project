// Получаем базовый URL из env переменной или используем https://runandclaim.ru
const baseUrl = (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE) || 'https://runandclaim.ru';

// Проверяем, содержит ли baseUrl уже /api/v1 в конце
const containsApiPrefix = baseUrl.endsWith('/api/v1');

export const API_CONFIG = {
  baseUrl: containsApiPrefix ? baseUrl.substring(0, baseUrl.length - 7) : baseUrl,
  apiPrefix: '/api/v1',
  getUrl: (path: string) => {
    const cleanPath = path.replace(/^\/|\/$/g, '');
    const url = `${API_CONFIG.baseUrl}${API_CONFIG.apiPrefix}/${cleanPath}`;
    // Логирование только при первом вызове для каждого эндпоинта
    if (!API_CONFIG._loggedUrls.has(cleanPath)) {
      console.log(`API URL configuration: ${url} (port: ${new URL(API_CONFIG.baseUrl || 'https://runandclaim.ru').port || 'default'})`);
      API_CONFIG._loggedUrls.add(cleanPath);
    }
    return url;
  },
  _loggedUrls: new Set<string>()
};

export const SHAPE_BASE =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SHAPE_BASE) ||
  '/shape';
