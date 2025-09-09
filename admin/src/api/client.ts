import { auth } from '../auth/auth';
import { API_CONFIG } from '../config';

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  // Убедимся, что путь всегда начинается с /api/v1
  const apiPath = path.startsWith('/api/v1/') 
    ? path 
    : path.startsWith('/') 
      ? `/api/v1${path}` 
      : `/api/v1/${path}`;
  
  // Добавим проверку базового URL
  const baseUrl = API_CONFIG.baseUrl || 'https://runandclaim.ru';
                 
  console.log(`Making API request to: ${baseUrl + apiPath}`);
  
  try {
    const r = await fetch(baseUrl + apiPath, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
        ...(auth.getToken() ? { Authorization: `Bearer ${auth.getToken()}` } : {}),
      },
    });
    
    if (r.status === 401) { 
      auth.clear(); 
      window.location.href = '/login'; 
      throw new Error('unauthorized'); 
    }
    
    if (!r.ok) {
      const errorText = await r.text();
      console.error(`API error (${r.status}): ${errorText}`);
      throw new Error(errorText);
    }
    
    const data = await r.json();
    console.log(`API response from ${apiPath}:`, data);
    return data;
  } catch (error) {
    console.error(`API request failed for ${apiPath}:`, error);
    throw error;
  }
}

export const api = {
  login: (email: string, password: string) => 
    req<{accessToken: string; user: any}>('/auth/login', {method: 'POST', body: JSON.stringify({email, password})}),
  
  // Используем правильный путь для списка пользователей
  listUsers: (p: { page: number; pageSize: number; search?: string; sort?: 'email'|'name'|'createdAt'; order?: 'asc'|'desc'; provider?: 'any'|'google'|'local'|'mixed' }) =>
    req<{ items: any[]; total: number; page: number; pageSize: number }>(
      `/users?page=${p.page}&pageSize=${p.pageSize}`
      + (p.search ? `&search=${encodeURIComponent(p.search)}` : '')
      + (p.sort ? `&sort=${p.sort}` : '')
      + (p.order ? `&order=${p.order}` : '')
      + (p.provider && p.provider !== 'any' ? `&provider=${p.provider}` : '')
    ),
    
  // Используем правильные пути для админских функций
  createUser: (body: { email: string; name?: string; role: 'ADMIN'|'USER'; color?: string; password?: string }) =>
    req('/admin/users', { method: 'POST', body: JSON.stringify(body) }),
    
  setUserPassword: (id: string, password: string) =>
    req(`/admin/users/${id}/password`, { method: 'PATCH', body: JSON.stringify({ password }) }),
    
  getUser: (id: string) => req(`/users/${id}`),
  
  updateUser: (id: string, body: any) => req(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  
  // Поправим путь к админскому API пользователя
  getAdminUser: (id: string) => req(`/users/admin/${id}`),
  
  updateAdminUser: (id: string, body: any) => req(`/users/admin/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  
  deleteUser: (id: string) => req(`/users/${id}`, { method: 'DELETE' }),
  
  uploadGpx: async (userId: string, file: File, customId?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    
    if (customId) {
      formData.append('customId', customId);
    }

    console.log(`Uploading GPX for user ${userId}${customId ? ` with custom ID: ${customId}` : ''}`);
    
    try {
      const r = await fetch(API_CONFIG.getUrl(`users/${userId}/routes/gpx`), {
        method: 'POST',
        headers: {
          ...(auth.getToken() ? { Authorization: `Bearer ${auth.getToken()}` } : {}),
        },
        body: formData,
      });

      if (r.status === 401) { 
        auth.clear(); 
        window.location.href = '/login'; 
        throw new Error('unauthorized'); 
      }
      
      if (!r.ok) {
        const errorText = await r.text();
        console.error(`API error (${r.status}): ${errorText}`);
        throw new Error(errorText);
      }
      
      const data = await r.json();
      console.log(`GPX upload response:`, data);
      return data;
    } catch (error) {
      console.error(`GPX upload failed:`, error);
      throw error;
    }
  },

  // Методы для работы с территориями
  get: (path: string) => req(path),
  delete: (path: string) => req(path, { method: 'DELETE' }),
};