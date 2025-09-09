import { apiClient } from '../../api/apiClient';

export interface Route {
  id: string;
  userId: string;
  name?: string;
  distance?: number;
  duration?: number;
  date?: string;
  [key: string]: any;
}

export const routesService = {
  getUserRoutes: (userId: string) => {
    return apiClient.get<Route[]>(`users/${userId}/routes`);
  },
  
  getRoute: (id: string) => {
    return apiClient.get<Route>(`routes/${id}`);
  },
  
  deleteRoute: (id: string) => {
    return apiClient.delete(`routes/${id}`);
  }
};

