import { apiClient } from '../apiClient';

interface ListUsersParams {
  page: number;
  pageSize: number;
  search?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  provider?: string;
}

export interface User {
  id: string;
  email?: string;
  name?: string;
  role?: string;
  status?: string;
  color?: string;
  provider?: string;
  lastLoginAt?: string;
  createdAt: string;
  [key: string]: any;
}

interface ListResponse {
  items: User[];
  total: number;
  page: number;
  pageSize: number;
}

export const usersService = {
  listUsers: (params: ListUsersParams) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
    
    return apiClient.get<ListResponse>(`users?${queryParams.toString()}`);
  },
  
  getUser: (id: string) => {
    return apiClient.get<User>(`users/${id}`);
  },
  
  getAdminUser: (id: string) => {
    return apiClient.get<User>(`users/admin/${id}`);
  },
  
  updateUser: (id: string, data: Partial<User>) => {
    return apiClient.patch<User>(`users/${id}`, data);
  },
  
  updateAdminUser: (id: string, data: Partial<User>) => {
    return apiClient.patch<User>(`users/admin/${id}`, data);
  },
  
  createUser: (data: Partial<User>) => {
    return apiClient.post<User>('users', data);
  },
  
  deleteUser: (id: string) => {
    return apiClient.delete<{ success: boolean }>(`users/${id}`);
  },
  
  setUserPassword: (id: string, password: string) => {
    return apiClient.patch<User>(`users/admin/${id}/password`, { password });
  }
};