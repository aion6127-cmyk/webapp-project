import { Card, Typography, Divider, ColorPicker, message } from 'antd';
import dayjs from 'dayjs';

const { Text, Paragraph } = Typography;

type Props = {
  user: {
    id: string;
    email?: string;
    name?: string;
    nickname?: string;
    avatarUrl?: string;
    color?: string;
    createdAt: string;
    updatedAt: string;
  };
  onUpdate?: (data: any) => void;
};

export default function UserProfileCard({ user, onUpdate }: Props) {
  const handleUpdate = (field: string, value: any) => {
    onUpdate?.({ [field]: value });
    message.success('Обновлено');
  };
  return (
    <Card 
      title="Профиль"
      style={{ 
        borderRadius: 16, 
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)', 
        border: '1px solid #f0f0f0'
      }}
    >
      <div style={{ display: 'grid', gap: 20 }}>
        {/* Email */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Email</Text>
          <Paragraph 
            editable={{ 
              onChange: (value) => handleUpdate('email', value),
              text: user.email || 'Нет email'
            }}
            style={{ fontSize: 16, margin: 0, textAlign: 'right', minWidth: 100 }}
          >
            {user.email || 'Нет email'}
          </Paragraph>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* ФИО */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>ФИО</Text>
          <Paragraph 
            editable={{ 
              onChange: (value) => handleUpdate('name', value),
              text: user.name || 'Не указано'
            }}
            style={{ fontSize: 16, margin: 0, textAlign: 'right', minWidth: 100 }}
          >
            {user.name || 'Не указано'}
          </Paragraph>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Ник */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Ник</Text>
          <Paragraph 
            editable={{ 
              onChange: (value) => handleUpdate('nickname', value),
              text: user.nickname || 'Нет ника'
            }}
            style={{ fontSize: 16, margin: 0, textAlign: 'right', minWidth: 100 }}
          >
            {user.nickname || 'Нет ника'}
          </Paragraph>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Цвет */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Цвет</Text>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ColorPicker 
              value={user.color || '#1890ff'}
              onChange={(color) => handleUpdate('colorHex', color.toHexString())}
              size="large"
            />
            <Text style={{ fontFamily: 'monospace', fontSize: 14, fontWeight: 600 }}>
              {user.color || '—'}
            </Text>
          </div>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Дата создания */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Создан</Text>
          <Text style={{ fontSize: 16 }}>
            {dayjs(user.createdAt).format('DD.MM.YYYY в HH:mm')}
          </Text>
        </div>

        <Divider style={{ margin: 0 }} />

        {/* Дата обновления */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 16 }}>Обновлен</Text>
          <Text style={{ fontSize: 16 }}>
            {dayjs(user.updatedAt).format('DD.MM.YYYY в HH:mm')}
          </Text>
        </div>
      </div>
    </Card>
  );
}
