import { API_CONFIG } from '../config';
import { auth } from '../auth/auth';
import { message } from 'antd';

// Время ожидания запроса в мс (10 секунд)
const API_TIMEOUT = 10000;

const getAuthHeaders = () => {
  const token = auth.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {} as Record<string, string>;
};

const handleUnauthorized = () => {
  auth.clear();
  window.location.href = '/login';
};

// Функция для создания запроса с таймаутом
const fetchWithTimeout = async (url: string, options: RequestInit, timeout: number): Promise<Response> => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    return response;
  } catch (error) {
    if ((error as any)?.name === 'AbortError') {
      throw new Error(`Request timeout after ${timeout}ms`);
    }
    throw error;
  } finally {
    clearTimeout(id);
  }
};

// Счетчик ошибок подключения для повторных попыток
let connectionErrorCount = 0;
// Максимальное количество ошибок подключения перед показом уведомления
const MAX_CONNECTION_ERRORS = 3;

export const apiClient = {
  // Получение базового URL API
  getBaseUrl: () => API_CONFIG.getUrl('').replace(/\/+$/, ''),
  
  async fetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = API_CONFIG.getUrl(endpoint);
    const headers = {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
      ...getAuthHeaders()
    };
    
    console.log(`API request to: ${url}`);
    if (options?.method) console.log('Method:', options.method);
    if (options?.body) console.log('Request body:', options.body);
    
    try {
      // Используем fetchWithTimeout вместо обычного fetch
      const response = await fetchWithTimeout(url, { ...options, headers }, API_TIMEOUT);
      console.log(`Response status: ${response.status} ${response.statusText}`);
      
      if (!response.ok) {
        if (response.status === 401) {
          console.log('Unauthorized response - redirecting to login');
          handleUnauthorized();
        }
        
        let errorMessage;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.error || 'Unknown error';
        } catch {
          // Если не удалось распарсить JSON, получаем текст ошибки
          errorMessage = await response.text();
        }
        
        console.error(`API error (${response.status}): ${errorMessage}`);
        throw new Error(errorMessage);
      }
      
      // Обрабатываем случай, когда нет данных
      if (response.status === 204) {
        return {} as T;
      }
      
      // Сбрасываем счетчик ошибок при успешном запросе
      connectionErrorCount = 0;
      
      // Безопасно парсим JSON
      try {
        const data = await response.json();
        return data as T;
      } catch (jsonError) {
        console.error('Error parsing JSON response:', jsonError);
        throw new Error('Invalid JSON response');
      }
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      
      // Обрабатываем ошибки подключения
      if (
        error instanceof TypeError || 
        (error as Error).message.includes('Failed to fetch') ||
        (error as Error).message.includes('Network') ||
        (error as Error).message.includes('timeout')
      ) {
        connectionErrorCount++;
        
        if (connectionErrorCount >= MAX_CONNECTION_ERRORS) {
          message.error('Не удается подключиться к серверу API. Проверьте соединение или настройки сервера.');
          connectionErrorCount = 0;
        }
      }
      
      throw error;
    }
  },
  
  get<T>(endpoint: string): Promise<T> {
    return this.fetch<T>(endpoint, { method: 'GET' });
  },
  
  post<T>(endpoint: string, data: any): Promise<T> {
    return this.fetch<T>(endpoint, { 
      method: 'POST', 
      body: JSON.stringify(data)
    });
  },
  
  patch<T>(endpoint: string, data: any): Promise<T> {
    return this.fetch<T>(endpoint, { 
      method: 'PATCH', 
      body: JSON.stringify(data)
    });
  },
  
  delete<T>(endpoint: string): Promise<T> {
    return this.fetch<T>(endpoint, { method: 'DELETE' });
  }
};