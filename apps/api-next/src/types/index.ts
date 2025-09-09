import { Request } from 'express';

export interface AuthUser {
  id: string;
  email: string | null;
  role: string;
}

export interface TokenPayload {
  sub: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface GoogleLoginCredentials {
  idToken: string;
}

export interface RefreshCredentials {
  refreshToken: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: UserInfo;
}

export interface RefreshResponse {
  token: string;
  refreshToken: string;
}

export interface UserInfo {
  id: string;
  email: string | null;
  name: string | null;
  role: string;
  status?: string;
  avatarUrl?: string | null;
  provider?: string;
  color?: string;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface UserFilterParams extends PaginationParams {
  search?: string;
  provider?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

export interface RequestWithUser extends Request {
  user?: AuthUser;
}

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  meta?: any;
}

