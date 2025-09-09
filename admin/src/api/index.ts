import { apiClient } from './apiClient';

// Сначала импортируем сервисы
import { authService } from './services/authService';
import { usersService } from './services/usersService';
import { routesService } from './services/routesService';

// Экспортируем API для использования в приложении
export const api = {
  ...apiClient,
  auth: authService,
  users: usersService,
  routes: routesService
};