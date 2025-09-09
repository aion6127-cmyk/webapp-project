import { Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './auth/PrivateRoute';
import UsersPage from './pages/UsersPage';
import UserDetailsPage from './pages/UserDetailsPage';
import LoginPage from './pages/LoginPage';
import MapPage from './pages/MapPage';
import SettingsPage from './pages/SettingsPage';


export default function App(){
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage/>} />
        <Route element={<PrivateRoute/>}>
          <Route path="/" element={<Navigate to="/map" replace/>} />
          <Route path="/map" element={<MapPage/>} />
          <Route path="/users" element={<UsersPage/>} />
          <Route path="/users/:id" element={<UserDetailsPage/>} />

          <Route path="/settings" element={<SettingsPage/>} />
        </Route>
        <Route path="*" element={<Navigate to="/map" replace/>} />
      </Routes>
      
      {/* Маячок-сборки */}
      <div style={{
        position:'fixed', right:10, bottom:10, zIndex:9999,
        fontSize:11, color:'#94a3b8', background:'rgba(255,255,255,.8)',
        border:'1px solid #e2e8f0', borderRadius:8, padding:'4px 8px'
      }}>
        build: {new Date().toLocaleString()}
      </div>
    </>
  );
}
