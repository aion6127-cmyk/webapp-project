import { Card, Typography, Divider, InputNumber, Input, message } from 'antd';
import { 
  CarOutlined, // Nike
  ThunderboltOutlined, // Adidas  
  RocketOutlined, // Asics
  FireOutlined, // Другие
} from '@ant-design/icons';

const { Text } = Typography;

type Props = {
  user: {
    shoes?: {
      brand?: string;
      model?: string;
      mileage?: number;
    } | any;
  };
  onUpdate?: (data: any) => void;
};

const getBrandIcon = (brand?: string) => {
  const brandLower = brand?.toLowerCase() || '';
  if (brandLower.includes('nike')) return <CarOutlined style={{ color: '#000' }} />;
  if (brandLower.includes('adidas')) return <ThunderboltOutlined style={{ color: '#000' }} />;
  if (brandLower.includes('asics')) return <RocketOutlined style={{ color: '#e74c3c' }} />;
  return <FireOutlined style={{ color: '#95a5a6' }} />;
};

export default function UserShoesCard({ user, onUpdate }: Props) {
  const shoes = user.shoes && typeof user.shoes === 'object' ? user.shoes : {};
  const brand = shoes.brand || '';
  const model = shoes.model || '';
  const mileage = shoes.mileage || 0;

  const handleUpdate = (field: string, value: any) => {
    const updatedShoes = { ...shoes, [field]: value };
    onUpdate?.({ shoes: updatedShoes });
    message.success('Обновлено');
  };

  return (
    <Card 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {getBrandIcon(brand)}
          Кроссовки
        </div>
      }
      style={{ 
        borderRadius: 16, 
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)', 
        border: '1px solid #f0f0f0'
      }}
    >
      <div style={{ display: 'grid', gap: 20 }}>
        {/* Бренд */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Бренд</Text>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {getBrandIcon(brand)}
            <Input
              value={brand}
              placeholder="Бренд"
              onChange={(e) => handleUpdate('brand', e.target.value)}
              style={{ width: 120 }}
            />
          </div>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Модель */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Модель</Text>
          <Input
            value={model}
            placeholder="Модель"
            onChange={(e) => handleUpdate('model', e.target.value)}
            style={{ width: 150 }}
          />
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Пробег */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Пробег</Text>
          <InputNumber
            value={mileage}
            min={0}
            onChange={(value) => handleUpdate('mileage', value)}
            addonAfter="км"
            style={{ 
              width: 120,
              color: mileage > 500 ? '#f5222d' : '#52c41a'
            }}
          />
        </div>
      </div>
    </Card>
  );
}
