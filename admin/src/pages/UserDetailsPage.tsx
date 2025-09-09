import AdminLayout from '../ui/AdminLayout';
import { Card, Button, message, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import UserRoutesCard from '../components/users/UserRoutesCard';
import UserProfileCard from '../components/users/UserProfileCard';
import UserGameCard from '../components/users/UserGameCard';
import UserTerritoriesCard from '../components/users/UserTerritoriesCard';
import UserShoesCard from '../components/users/UserShoesCard';
import UserIntegrationsCard from '../components/users/UserIntegrationsCard';
import { api } from '../api/client';

const { Title, Text } = Typography;

type User = {
  id: string;
  email?: string;
  name?: string;
  nickname?: string;
  avatarUrl?: string;
  color?: string;
  level?: number;
  xp?: number;
  territoriesCount?: number;
  territoriesArea?: number;
  lastTerritories?: string[] | any;
  shoes?: any;
  integrations?: any;
  createdAt: string;
  updatedAt: string;
};

export default function UserDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);

  async function load() {
    if (!id) return;
    try {
      console.log('Загрузка данных пользователя:', id);
      const u = await api.getAdminUser(id) as User;
      console.log('Полученные данные пользователя:', u);
      if (!u) {
        message.error('Пользователь не найден');
        return;
      }
      setUser(u);
    } catch (e) {
      if ((e as Error).message !== 'not-found') {
        console.error('Load error:', e);
        message.error('Ошибка загрузки данных пользователя');
      }
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  const handleUpdate = async (data: any) => {
    try {
      console.log('Обновление данных пользователя:', data);
      const updatedUser = await api.updateAdminUser(id, data);
      console.log('Пользователь обновлен:', updatedUser);
      message.success('Данные пользователя обновлены');
      await load();
    } catch (e) {
      console.error('Ошибка обновления пользователя:', e);
      message.error('Ошибка обновления данных пользователя');
    }
  };

  const handleUpdateIntegrations = async (integrations: any) => {
    try {
      await api.updateAdminUser(id, { integrations });
      message.success('Интеграции обновлены');
      await load();
    } catch (e) {
      message.error('Ошибка обновления интеграций');
    }
  };

  if (!user) return <Card loading style={{ borderRadius: 16, margin: 24 }} />;

  return (
    <AdminLayout>
      <div style={{ width: '100%', padding: 24 }}>
        {/* Хедер */}
        <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
          <Button 
            icon={<ArrowLeftOutlined />} 
            onClick={() => navigate('/users')}
            style={{ flexShrink: 0 }}
          >
            Назад
          </Button>
          <div>
            <Title level={2} style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>
              {user.email || user.nickname || 'Пользователь'}
            </Title>
            <Text type="secondary" style={{ fontSize: 14, fontFamily: 'monospace' }}>
              ID: {user.id}
            </Text>
          </div>
        </div>

        {/* Сетка карточек */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', 
          gap: 24,
          marginBottom: 24
        }}>
          <UserProfileCard user={user} onUpdate={handleUpdate} />
          <UserGameCard user={user} onUpdate={handleUpdate} />
          <UserTerritoriesCard user={user} onUpdate={handleUpdate} />
          <UserShoesCard user={user} onUpdate={handleUpdate} />
          <UserIntegrationsCard 
            user={user} 
            onUpdateIntegrations={handleUpdateIntegrations}
          />
        </div>

        {/* Маршруты - полная ширина */}
        <UserRoutesCard userId={user.id} />
      </div>
    </AdminLayout>
  );
}
