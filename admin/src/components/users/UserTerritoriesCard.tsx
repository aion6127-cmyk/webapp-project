import { Card, Typography, Divider } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';

const { Text } = Typography;

type Props = {
  user: {
    territoriesCount?: number;
    territoriesArea?: number;
    lastTerritories?: string[] | any;
  };
  onUpdate?: (data: any) => void;
};

export default function UserTerritoriesCard({ user, onUpdate: _onUpdate }: Props) {
  const count = user.territoriesCount || 0;
  const area = user.territoriesArea || 0;

  


  return (
    <Card 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <GlobalOutlined />
          Территории
        </div>
      }
      style={{ 
        borderRadius: 16, 
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)', 
        border: '1px solid #f0f0f0'
      }}
    >
      <div style={{ display: 'grid', gap: 20 }}>
        {/* Количество */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Количество</Text>
          <Text style={{ fontSize: 18, fontWeight: 600, color: '#1890ff' }}>
            {count}
          </Text>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Площадь */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Площадь</Text>
          <Text style={{ fontSize: 16 }}>
            {area.toFixed(2)} км²
          </Text>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Последние территории */}
        <div>
          <Text strong style={{ fontSize: 16, marginBottom: 12, display: 'block' }}>
            Последние территории
          </Text>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Text type="secondary">Нет данных</Text>
          </div>
        </div>
      </div>
    </Card>
  );
}
