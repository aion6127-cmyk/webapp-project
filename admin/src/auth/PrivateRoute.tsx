import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';


export default function PrivateRoute(){
  const { isAuthenticated, user, isLoading } = useAuth();
  const loc = useLocation();
  
  console.log('PrivateRoute checking auth:', { 
    isAuthenticated, 
    hasUser: !!user,
    userRole: user?.role || 'none',
    isLoading,
    userEmail: user?.email || 'none'
  });
  
  // Показываем загрузку пока проверяется аутентификация
  if (isLoading) {
    return <div>Loading...</div>;
  }
  
  // Если пользователь авторизован и имеет роль ADMIN
  if (isAuthenticated && user && user.role === 'ADMIN') {
    return <Outlet />;
  }
  
  // Иначе перенаправляем на страницу входа
  console.log('Redirecting to login from:', loc.pathname);
  return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
}
