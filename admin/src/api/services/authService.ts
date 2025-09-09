import { apiClient } from '../apiClient';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: any;
}

export const authService = {
  login: async (credentials: LoginCredentials) => {
    console.log('authService.login called with:', { email: credentials.email });
    try {
      const response = await apiClient.post<LoginResponse>('auth/login', credentials);
      console.log('authService.login response:', response);
      return response;
    } catch (error) {
      console.error('authService.login error:', error);
      throw error;
    }
  },
  
  logout: () => {
    // Будущая имплементация для серверного logout при необходимости
  }
};
