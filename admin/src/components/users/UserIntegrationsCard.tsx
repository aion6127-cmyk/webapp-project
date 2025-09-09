import { Card, Typography, Divider, Switch, Tag } from 'antd';
import { ApiOutlined, GoogleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Text } = Typography;

type Props = {
  user: {
    integrations?: {
      google?: {
        enabled?: boolean;
        syncDate?: string;
      };
      strava?: {
        enabled?: boolean;
        syncDate?: string;
      };
    } | any;
  };
  onUpdateIntegrations?: (integrations: any) => void;
};

export default function UserIntegrationsCard({ user, onUpdateIntegrations }: Props) {
  const integrations = user.integrations && typeof user.integrations === 'object' ? user.integrations : {};
  const strava = integrations.strava || {};

  const handleStravaToggle = (enabled: boolean) => {
    const updated = {
      ...integrations,
      strava: {
        ...strava,
        enabled,
        syncDate: enabled ? new Date().toISOString() : strava.syncDate
      }
    };
    onUpdateIntegrations?.(updated);
  };

  return (
    <Card 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ApiOutlined />
          Интеграции
        </div>
      }
      style={{ 
        borderRadius: 16, 
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)', 
        border: '1px solid #f0f0f0'
      }}
    >
      <div style={{ display: 'grid', gap: 20 }}>
        {/* Google */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <GoogleOutlined style={{ color: '#4285f4' }} />
            <Text strong style={{ fontSize: 16 }}>Google</Text>
          </div>
          <Tag color="green">Подключен</Tag>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Strava */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 16,
              height: 16,
              backgroundColor: '#fc4c02',
              borderRadius: 2
            }} />
            <Text strong style={{ fontSize: 16 }}>Strava</Text>
          </div>
          <Switch 
            checked={strava.enabled || false}
            onChange={handleStravaToggle}
            size="small"
          />
        </div>

        {/* Дата синхронизации Strava */}
        {strava.enabled && strava.syncDate && (
          <>
            <Divider style={{ margin: 0 }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text strong style={{ fontSize: 16 }}>Последняя синхронизация</Text>
              <Text style={{ fontSize: 14 }}>
                {dayjs(strava.syncDate).format('DD.MM.YYYY в HH:mm')}
              </Text>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
