import { Routes, Route } from 'react-router-dom';
import MapPage from '../pages/MapPage';
import UsersPage from '../pages/UsersPage';
import UserDetailsPage from '../pages/UserDetailsPage';
import SettingsPage from '../pages/SettingsPage';

export default function AppShell(){
  // Рендерим страницы через роутинг, AdminLayout уже внутри каждой страницы
  return (
    <Routes>
      <Route path="/" element={<MapPage />} />
      <Route path="/map" element={<MapPage />} />
      <Route path="/users" element={<UsersPage />} />
      <Route path="/users/:id" element={<UserDetailsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Routes>
  );
}
