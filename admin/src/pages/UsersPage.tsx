import AdminLayout from '../ui/AdminLayout';
import { Button, Card, Space, Table, Tag, Typography, Popconfirm, Input, message, Modal, Form, Select } from 'antd';
import type { ColumnsType, TableProps } from 'antd/es/table';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';

type User = { 
  id: string; 
  email: string; 
  name?: string; 
  role: 'ADMIN' | 'USER'; 
  status: 'PENDING' | 'ACTIVE' | 'DISABLED';
  color: string;
  createdAt: string; 
  updatedAt: string;
  lastLoginAt?: string;
  provider: 'GOOGLE' | 'LOCAL' | 'MIXED' | 'UNKNOWN';
};

const statusTag = (s: User['status']) =>
  s === 'ACTIVE' ? <Tag color="green">ACTIVE</Tag> :
  s === 'DISABLED' ? <Tag color="red">DISABLED</Tag> :
                     <Tag color="gold">PENDING</Tag>;

export default function UsersPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'email' | 'name' | 'createdAt'>('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [provider, setProvider] = useState<'any' | 'google' | 'local' | 'mixed'>('any');
  const [createOpen, setCreateOpen] = useState(false);
  const [form] = Form.useForm();
  const searchRef = useRef<number | undefined>(undefined);
  const [loadKey, setLoadKey] = useState(0); // Добавляем ключ для принудительной перезагрузки
  

  const columns: ColumnsType<User> = useMemo(() => [
    { 
      title: 'Email', 
      dataIndex: 'email', 
      key: 'email', 
      width: 260, 
      ellipsis: true,
      sorter: true,
      render: (t, r) => (<Typography.Link onClick={() => navigate(`/users/${r.id}`)}>{t}</Typography.Link>) 
    },
    { title: 'Имя', dataIndex: 'name', key: 'name', ellipsis: true, sorter: true },
    { 
      title: 'Роль', 
      dataIndex: 'role', 
      key: 'role', 
      width: 100,
      render: (v) => v === 'ADMIN' ? <Tag color="geekblue">ADMIN</Tag> : <Tag>USER</Tag>
    },
    { 
      title: 'Статус', 
      dataIndex: 'status', 
      key: 'status', 
      width: 120,
      render: statusTag
    },
    { 
      title: 'Цвет', 
      dataIndex: 'color', 
      key: 'color', 
      width: 80,
      render: (color) => (
        <div style={{ 
          width: 24, 
          height: 24, 
          backgroundColor: color, 
          borderRadius: 4,
          border: '1px solid #d9d9d9',
          display: 'inline-block'
        }} title={color} />
      )
    },
    { 
      title: 'Провайдер', 
      dataIndex: 'provider', 
      key: 'provider', 
      width: 120,
      render: (v) => {
        const colors = { GOOGLE: 'green', LOCAL: 'blue', MIXED: 'purple', UNKNOWN: 'default' };
        return <Tag color={colors[v as keyof typeof colors]}>{v}</Tag>;
      }
    },
    { 
      title: 'Последний вход', 
      dataIndex: 'lastLoginAt', 
      key: 'lastLoginAt', 
      width: 160,
      render: (iso) => iso ? dayjs(iso).format('DD.MM.YYYY HH:mm') : '-'
    },
    { 
      title: 'Создан', 
      dataIndex: 'createdAt', 
      key: 'createdAt', 
      width: 160,
      sorter: true,
      render: (iso) => dayjs(iso).format('DD.MM.YYYY HH:mm') 
    },
    { 
      title: 'Действия', 
      key: 'actions', 
      width: 120, 
      fixed: 'right',
      render: (_, r) => (
        <Space size={8}>
          {false && r.status !== 'ACTIVE' && (
            <Button type="link" onClick={() => {
              Modal.confirm({
                title: 'Установить пароль',
                content: (
                  <Input.Password placeholder="Введите новый пароль" onChange={(e) => {
                    (Modal.confirm as any).password = e.target.value;
                  }} />
                ),
                onOk: async () => {
                  try {
                    const password = (Modal.confirm as any).password;
                    if (!password || password.length < 6) {
                      message.error('Пароль должен быть не менее 6 символов');
                      return;
                    }
                    await api.setUserPassword(r.id, password);
                    message.success('Пароль установлен');
                    load();
                  } catch (error) {
                    message.error('Ошибка установки пароля');
                  }
                }
              });
            }}>
              Установить пароль
            </Button>
          )}
          <Popconfirm 
            title="Удалить пользователя?" 
            okText="Удалить" 
            cancelText="Отмена" 
            okButtonProps={{ danger: true }}
            onConfirm={async () => { 
              try {
                await api.deleteUser(r.id); 
                message.success('Удалён'); 
                load(); 
              } catch (error) {
                message.error('Ошибка удаления');
              }
            }}
          >
            <Button type="link" danger>Удалить</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ], [navigate]);

  async function load() {
    setLoading(true);
    try {
      console.log('Loading users with params:', { page, pageSize, search, sort, order, provider });
      const rsp = await api.listUsers({ page, pageSize, search: search || undefined, sort, order, provider });
      console.log('Users loaded:', rsp);
      setRows(rsp.items || []);
      setTotal(rsp.total || 0);
      setLoadKey(prev => prev + 1); // Обновляем ключ для принудительной перезагрузки таблицы
    } catch (error) {
      console.error('Error loading users:', error);
      message.error('Ошибка загрузки пользователей');
    } finally {
      setLoading(false);
    }
  }

  // Функция для принудительной перезагрузки данных
  const forceReload = () => {
    load();
  };

  // debounce для поиска (300мс)
  useEffect(() => {
    window.clearTimeout(searchRef.current);
    // @ts-ignore
    searchRef.current = window.setTimeout(() => { 
      setPage(1); 
      load(); 
    }, 300);
    return () => window.clearTimeout(searchRef.current);
  }, [search, sort, order, page, pageSize, provider]);

  // Загружаем данные при монтировании компонента
  useEffect(() => {
    load();
  }, []);

  const onChange: TableProps<User>['onChange'] = (p, _filters, sorter) => {
    const s = Array.isArray(sorter) ? sorter[0] : sorter;
    if (s && s.columnKey) {
      const key = String(s.columnKey);
      if (key === 'email' || key === 'name' || key === 'createdAt') setSort(key);
      setOrder(s.order === 'ascend' ? 'asc' : 'desc');
    }
    setPage(p.current || 1);
    setPageSize(p.pageSize || 10);
  };

  const randColor = () => '#' + Math.floor(Math.random()*0xFFFFFF).toString(16).padStart(6,'0').toUpperCase();

  return (
    <AdminLayout>
      <Card 
        title="Список пользователей" 
        extra={
          <Space size={12}>
            <Input.Search 
              allowClear 
              placeholder="Поиск по email или имени" 
              onChange={(e) => setSearch(e.target.value)}
              onSearch={(v) => setSearch(v)}
              style={{ width: 320 }}
            />
            <Select
              value={provider}
              onChange={setProvider}
              style={{ width: 140 }}
              options={[
                { value: 'any', label: 'Все провайдеры' },
                { value: 'google', label: 'Google' },
                { value: 'local', label: 'Локальные' },
                { value: 'mixed', label: 'Смешанные' },
              ]}
            />
            <Button onClick={forceReload} loading={loading}>
              Обновить
            </Button>
            <Button type="primary" onClick={() => { setCreateOpen(true); form.setFieldsValue({ color: randColor() }); }}>
              Добавить пользователя
            </Button>
          </Space>
        }
        styles={{ header: { padding: '16px 16px' } }} 
        style={{ borderRadius: 16 }}
      >
        <Table<User>
          key={`users-table-${loadKey}`} // Используем ключ для принудительной перезагрузки таблицы
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          size="middle"
          tableLayout="fixed"
          pagination={{
            current: page,
            pageSize,
            total,
            position: ['bottomRight'],
            showLessItems: true,
            className: 'rc-pagination'
          }}
          onChange={onChange}
          scroll={{ x: true }}
          locale={{ emptyText: 'Пользователей пока нет' }}
        />
      </Card>

      <Modal 
        title="Новый пользователь" 
        open={createOpen} 
        onCancel={() => setCreateOpen(false)} 
        onOk={() => form.submit()} 
        okText="Создать"
      >
        <Form 
          form={form} 
          layout="vertical" 
          onFinish={async (v) => {
            try {
              await api.createUser(v);
              message.success('Пользователь создан');
              setCreateOpen(false);
              form.resetFields();
              load();
            } catch (error) {
              message.error('Ошибка создания пользователя');
            }
          }}
        >
          <Form.Item 
            name="email" 
            label="Email" 
            rules={[{ required: true, type: 'email' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item 
            name="name" 
            label="Имя"
          >
            <Input />
          </Form.Item>
          <Form.Item 
            name="role" 
            label="Роль" 
            initialValue="USER"
          >
            <Select 
              options={[
                { value: 'USER', label: 'USER' },
                { value: 'ADMIN', label: 'ADMIN' }
              ]} 
            />
          </Form.Item>
          <Form.Item name="color" label="Цвет">
            <Input type="color" />
          </Form.Item>
          <Form.Item 
            name="password" 
            label="Пароль"
            help="Если не указан, пользователь будет создан со статусом PENDING"
          >
            <Input.Password placeholder="Опционально" />
          </Form.Item>
        </Form>
      </Modal>
    </AdminLayout>
  );
}