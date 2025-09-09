import { Card, Typography, Divider, Progress, InputNumber, message } from 'antd';
import { TrophyOutlined, StarOutlined } from '@ant-design/icons';

const { Text } = Typography;

type Props = {
  user: {
    level?: number;
    xp?: number;
  };
  onUpdate?: (data: any) => void;
};

export default function UserGameCard({ user, onUpdate }: Props) {
  const level = user.level || 1;
  const xp = user.xp || 0;
  
  const handleUpdate = (field: string, value: any) => {
    onUpdate?.({ [field]: value });
    message.success('Обновлено');
  };
  
  // Прогресс до следующего уровня
  const xpProgress = Math.min((xp % 1000) / 10, 100);

  return (
    <Card 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <TrophyOutlined />
          Игровое развитие
        </div>
      }
      style={{ 
        borderRadius: 16, 
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)', 
        border: '1px solid #f0f0f0'
      }}
    >
      <div style={{ display: 'grid', gap: 20 }}>
        {/* Уровень */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Уровень</Text>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StarOutlined style={{ color: '#faad14' }} />
            <Text style={{ fontSize: 24, fontWeight: 600, color: '#faad14' }}>
              {level}
            </Text>
          </div>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* XP */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Опыт</Text>
          <InputNumber
            value={xp}
            min={0}
            onChange={(value) => handleUpdate('xp', value)}
            formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            parser={value => Number(value!.replace(/\$\s?|(,*)/g, ''))}
            addonAfter="XP"
            style={{ width: 120 }}
          />
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Прогресс до следующего уровня */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text strong style={{ fontSize: 16 }}>До следующего уровня</Text>
            <Text style={{ fontSize: 14 }}>
              {(xp % 1000)} / 1000 XP
            </Text>
          </div>
          <Progress 
            percent={xpProgress} 
            showInfo={false}
            strokeColor="#52c41a"
            size="small"
          />
        </div>
      </div>
    </Card>
  );
}
