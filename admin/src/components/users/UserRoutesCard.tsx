import React from 'react';
import { Card, Button, Table, Drawer, Typography, Space, Tag, Upload, message, Popconfirm, Tooltip } from 'antd';
import { EyeOutlined, DeleteOutlined, UploadOutlined, CopyOutlined, ReloadOutlined } from '@ant-design/icons';
import { API_CONFIG } from '../../config';
import { api } from '../../api/client';

type RouteRow = { 
  id: string; 
  userId: string;
  coordinates?: string; 
  distanceM: number; 
  status: string;
  createdAt: string; 
  updatedAt: string;
  points?: Array<{lat: number; lng: number; ts?: string; accuracy?: number; speed?: number | null}>;
};

function fmtDate(d?: string) { try { return new Date(d!).toLocaleDateString(); } catch { return '—'; } }
function fmtDist(meters?: number) { return typeof meters === 'number' && meters > 0 ? `${(meters / 1000).toFixed(1)} км` : '—'; }
function shortId(id?: string) { return id ? id.substring(0, 8) : '—'; }

export default function UserRoutesCard({ userId }: { userId: string }) {
  const [routes, setRoutes] = React.useState<RouteRow[]>([]);
  const [groupedRoutes, setGroupedRoutes] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [drawer, setDrawer] = React.useState<{open:boolean; route?: RouteRow}>({open:false});
  const [uploading, setUploading] = React.useState(false);
  const [drag, setDrag] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(API_CONFIG.getUrl(`users/${userId}/routes`));
      if (!r.ok) {
        throw new Error(`Failed to load routes: ${r.status}`);
      }
      const text = await r.text();
      console.log('Raw API response:', text);
      
      try {
        const data = JSON.parse(text);
        console.log('Parsed routes:', data);
        
        // Проверяем, что у каждого маршрута есть координаты
        const routesWithCoordinates = (Array.isArray(data) ? data : []).map(route => {
          // Если координат нет, но есть точки, создаем координаты из точек
          if (!route.coordinates && route.points && route.points.length > 0) {
            const simplifiedPoints = route.points.slice(0, 15);
            route.coordinates = simplifiedPoints.map((p: any) => `${p.lat},${p.lng}`).join('; ');
            console.log(`Added missing coordinates for route ${route.id}`);
          }
          return route;
        });
        
        setRoutes(routesWithCoordinates);
        console.log(`🔍 Загружено ${routesWithCoordinates.length} маршрутов:`, routesWithCoordinates.map(r => r.id));
        
        // Инициализируем groupedRoutes обычными маршрутами как fallback
        setGroupedRoutes(routesWithCoordinates.map(route => ({ ...route, isTerritory: false })));
        
        // Загружаем территории пользователя
        await loadTerritories(routesWithCoordinates);
      } catch (parseError) {
        console.error('Error parsing JSON:', parseError);
        message.error('Ошибка при обработке данных маршрутов');
      }
    } catch (e) {
      console.error('Failed to load routes:', e);
      message.error('Не удалось загрузить маршруты');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const loadTerritories = async (routesList: RouteRow[]) => {
    try {
      console.log('🔍 Загружаем территории для пользователя:', userId);
      const response = await api.get(`/territories?ownerId=${userId}`) as any;
      console.log('🔍 Ответ API территорий:', response);
      
      if (response.success && response.data) {
        const territoriesData = response.data.territories;
        console.log('🔍 Данные территорий:', territoriesData);
        
        // Группируем маршруты по территориям
        const grouped = groupRoutesByTerritories(routesList, territoriesData);
        console.log('🔍 Сгруппированные маршруты:', grouped);
        setGroupedRoutes(grouped);
      } else {
        console.log('🔍 Нет территорий, показываем обычные маршруты');
        // Если нет территорий, показываем обычные маршруты
        setGroupedRoutes(routesList.map(route => ({ ...route, isTerritory: false })));
      }
    } catch (error) {
      console.error('❌ Ошибка загрузки территорий:', error);
      // Если территории не загрузились, показываем обычные маршруты
      setGroupedRoutes(routesList.map(route => ({ ...route, isTerritory: false })));
    }
  };

  const groupRoutesByTerritories = (routesList: RouteRow[], territoriesData: any[]) => {
    const routeMap = new Map(routesList.map(route => [route.id, route]));
    const grouped: any[] = [];
    const usedRoutes = new Set();

    // Добавляем территории с их маршрутами
    territoriesData.forEach(territory => {
      const territoryRoutes = territory.routes
        .map((routeId: string) => routeMap.get(routeId))
        .filter(Boolean);
      
      if (territoryRoutes.length > 0) {
        // Создаем координаты территории из геометрии
        let territoryCoordinates = '';
        if (territory.geom) {
          try {
            const geom = JSON.parse(territory.geom);
            if (geom.geometry && geom.geometry.coordinates && geom.geometry.coordinates[0]) {
              const coords = geom.geometry.coordinates[0];
              // Берем первые несколько точек для отображения
              const displayCoords = coords.slice(0, 8);
              territoryCoordinates = displayCoords.map((coord: number[]) => `${coord[1]},${coord[0]}`).join('; ');
            }
          } catch (e) {
            console.error('Ошибка парсинга геометрии территории:', e);
            // Fallback к координатам первого маршрута
            territoryCoordinates = territoryRoutes[0]?.coordinates || '';
          }
        } else {
          // Fallback к координатам первого маршрута
          territoryCoordinates = territoryRoutes[0]?.coordinates || '';
        }

        grouped.push({
          id: territory.id,
          isTerritory: true,
          territoryId: territory.id,
          routes: territoryRoutes,
          routeIds: territory.routes,
          createdAt: territory.createdAt,
          coordinates: territoryCoordinates,
          distanceM: territoryRoutes.reduce((sum: number, r: any) => sum + (r.distanceM || 0), 0)
        });
        
        // Отмечаем маршруты как использованные
        territory.routes.forEach((routeId: string) => usedRoutes.add(routeId));
      }
    });

    // Добавляем оставшиеся маршруты, которые не в территориях
    routesList.forEach(route => {
      if (!usedRoutes.has(route.id)) {
        grouped.push({ ...route, isTerritory: false });
      }
    });

    return grouped;
  };

  React.useEffect(() => { load(); }, [load]);

  async function openRoute(route: RouteRow) {
    try {
      console.log(`Opening route ${route.id}`);
      const r = await fetch(API_CONFIG.getUrl(`users/${userId}/routes/${route.id}`));
      if (r.ok) {
        const full = await r.json();
        console.log(`Got full route details:`, full);
        
        // Если координат нет, но есть точки, создаем координаты из точек
        if (!full.coordinates && full.points && full.points.length > 0) {
          const simplifiedPoints = full.points.slice(0, 15);
          full.coordinates = simplifiedPoints.map((p: any) => `${p.lat},${p.lng}`).join('; ');
          console.log(`Added missing coordinates for route details ${full.id}`);
        }
        
        setDrawer({ open: true, route: full });
        return;
      }
      setDrawer({ open: true, route });
    } catch (e) { 
      console.error(`Error opening route ${route.id}:`, e);
      setDrawer({ open: true, route }); 
    }
  }

  async function removeRoute(routeId: string) {
    console.log(`🔍 removeRoute вызван с routeId: ${routeId}`);
    console.log(`🔍 Текущие routes:`, routes.map(r => r.id));
    console.log(`🔍 Текущие groupedRoutes:`, groupedRoutes.map(r => ({ id: r.id, isTerritory: r.isTerritory })));
    
    const hide = message.loading('Удаляем…', 0);
    try {
      const r = await fetch(API_CONFIG.getUrl(`users/${userId}/routes/${routeId}`), { method: 'DELETE' });
      if (!r.ok) throw new Error();
      
      // Обновляем локальное состояние
      setRoutes(prev => prev.filter(x => x.id !== routeId));
      
      // Перезагружаем данные для обновления структуры территорий
      await load();
      
      message.success('Маршрут удалён');
    } catch {
      message.error('Не удалось удалить маршрут');
    } finally { hide(); }
  }

  async function removeTerritory(territoryId: string) {
    console.log(`🔍 removeTerritory вызван с territoryId: ${territoryId}`);
    
    const hide = message.loading('Удаляем территорию…', 0);
    try {
      const r = await fetch(API_CONFIG.getUrl(`territories/${territoryId}?ownerId=${userId}`), { method: 'DELETE' });
      if (!r.ok) throw new Error();
      
      // Перезагружаем данные для обновления структуры территорий
      await load();
      
      message.success('Территория удалена');
    } catch {
      message.error('Не удалось удалить территорию');
    } finally { hide(); }
  }

  async function uploadGpx(file: File) {
    if (!file.name.toLowerCase().endsWith('.gpx')) { message.error('Поддерживаются только .gpx файлы'); return; }
    if (file.size > 10 * 1024 * 1024) { message.error('Файл больше 10MB'); return; }
    setUploading(true);
    const hide = message.loading('Обрабатываем GPX…', 0);
    try {
      // Отправляем GPX файл напрямую в API, который сам взаимодействует с shape-service
      const route = await api.uploadGpx(userId, file);
      console.log('Uploaded route:', route);
      
      // Обновляем список маршрутов после загрузки
      await load();
      
      // Добавляем несколько попыток обновления с задержкой
      const retryCount = 3;
      const retryInterval = 1000; // 1 секунда
      
      for (let i = 0; i < retryCount; i++) {
        setTimeout(() => {
          console.log(`Retry ${i+1} loading routes after GPX upload`);
          load();
        }, retryInterval * (i + 1));
      }
      
      message.success('Маршрут успешно загружен!');
    } catch (e:any) {
      console.error('Upload error:', e);
      message.error(`Не удалось обработать GPX${e?.message?`: ${e.message}`:''}`);
    } finally { hide(); setUploading(false); }
  }

  console.log('Routes to render:', routes);

  const columns = [
    { 
      title: 'ID', 
      dataIndex: 'id', 
      key: 'id', 
      width: 180,
      render: (id: string, record: any) => {
        if (record.isTerritory) {
          return (
            <Space>
              <span style={{ fontFamily: 'monospace' }}>{id.substring(0, 8)}</span>
              <Tag color="green">Территория</Tag>
            </Space>
          );
        }
        return <span style={{ fontFamily: 'monospace' }}>{id.substring(0, 8)}</span>;
      }
    },
    {
      title: 'Маршруты',
      key: 'routes',
      width: 220,
      render: (_: any, record: any) => {
        if (record.isTerritory && record.routeIds) {
          const allRoutesText = record.routeIds.map((id: string) => id.substring(0, 8)).join(', ');
          
          return (
            <Tooltip 
              title={record.routeIds.length > 3 ? `Все маршруты: ${allRoutesText}` : null}
              placement="topLeft"
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                <Tag color="blue" style={{ marginBottom: '2px' }}>
                  {record.routeIds.length} маршрут{record.routeIds.length > 1 ? 'ов' : ''}
                </Tag>
                {record.routeIds.slice(0, 3).map((routeId: string) => (
                  <Tag 
                    key={routeId} 
                    style={{ 
                      fontFamily: 'monospace', 
                      fontSize: '11px',
                      marginBottom: '2px'
                    }}
                  >
                    {routeId.substring(0, 6)}
                  </Tag>
                ))}
                {record.routeIds.length > 3 && (
                  <Tag style={{ marginBottom: '2px' }}>
                    +{record.routeIds.length - 3}
                  </Tag>
                )}
              </div>
            </Tooltip>
          );
        }
        return <Typography.Text type="secondary">—</Typography.Text>;
      }
    },
    {
      title: 'Координаты', 
      dataIndex: 'coordinates', 
      key: 'coordinates', 
      ellipsis: true,
      render: (c: string, record: RouteRow) => {
        console.log(`Rendering coordinates for ${record.id}:`, c);
        if (!c) return <Typography.Text type="secondary">—</Typography.Text>;
        return <Typography.Text style={{ fontFamily: 'monospace' }}>{c.slice(0, 80)}{c.length > 80 ? '…' : ''}</Typography.Text>;
      },
    },
    { 
      title: 'Дистанция', 
      dataIndex: 'distanceM', 
      key: 'distanceM', 
      width: 120, 
      render: (d: number) => {
        console.log('Rendering distance:', d);
        return fmtDist(d);
      }
    },
    { 
      title: 'Дата', 
      dataIndex: 'createdAt', 
      key: 'createdAt', 
      width: 120, 
      render: fmtDate 
    },
    {
      title: 'Действия', 
      key: 'actions', 
      width: 120,
      render: (_: any, row: any) => (
        <Space>
          <Tooltip title="Просмотр">
            <Button type="text" icon={<EyeOutlined />} onClick={(e)=>{ e.stopPropagation(); openRoute(row); }} aria-label="Просмотр маршрута" />
          </Tooltip>
          {row.isTerritory ? (
            <Popconfirm title="Удалить территорию и все маршруты?" okText="Удалить" cancelText="Отмена" onConfirm={() => removeTerritory(row.id)}>
              <Button danger type="text" icon={<DeleteOutlined />} aria-label="Удалить территорию" />
            </Popconfirm>
          ) : (
            <Popconfirm title="Удалить маршрут?" okText="Удалить" cancelText="Отмена" onConfirm={() => removeRoute(row.id)}>
              <Button danger type="text" icon={<DeleteOutlined />} aria-label="Удалить маршрут" />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Card
      title={<div>Маршруты пользователя <Tag color="blue">{routes.length}</Tag></div>}
      extra={
        <Space>
          <Button 
            icon={<ReloadOutlined />} 
            onClick={() => load()} 
            title="Обновить список маршрутов"
          />
          <Upload
            multiple={false}
            accept=".gpx"
            showUploadList={false}
            beforeUpload={(f)=>{ uploadGpx(f); return false; }}
          >
            <Button type="default" icon={<UploadOutlined />} loading={uploading} className="btn-outline">
              Загрузить GPX
            </Button>
          </Upload>
        </Space>
      }
      style={{ borderRadius: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
    >
      {routes.length === 0 ? (
        <div
          className={`dropzone ${drag?'drag':''}`}
          onDragOver={(e)=>{e.preventDefault(); setDrag(true);}}
          onDragLeave={()=>setDrag(false)}
          onDrop={(e)=>{ e.preventDefault(); setDrag(false); const file=e.dataTransfer.files?.[0]; if(file) uploadGpx(file); }}
        >
          Перетащите сюда GPX-файл или нажмите «Загрузить GPX»
        </div>
      ) : (
      <Table
        rowKey="id" 
        loading={loading} 
        dataSource={groupedRoutes} 
        columns={columns as any}
        pagination={false} 
        size="middle"
        expandable={{
          expandedRowRender: (record: any) => {
            if (record.isTerritory && record.routes) {
              return (
                <div style={{ margin: 0 }}>
                  <Typography.Text strong style={{ marginBottom: 8, display: 'block' }}>
                    Маршруты в территории:
                  </Typography.Text>
                  {record.routes.map((route: any) => (
                    <div key={route.id} style={{ padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
                      <Space>
                        <Typography.Text code>{route.id.substring(0, 8)}</Typography.Text>
                        <Typography.Text>{fmtDist(route.distanceM)}</Typography.Text>
                        <Typography.Text type="secondary">{fmtDate(route.createdAt)}</Typography.Text>
                        <Button size="small" icon={<EyeOutlined />} onClick={() => openRoute(route)}>
                          Открыть
                        </Button>
                        <Popconfirm title="Удалить маршрут?" okText="Удалить" cancelText="Отмена" onConfirm={() => removeRoute(route.id)}>
                          <Button size="small" danger type="text" icon={<DeleteOutlined />} aria-label="Удалить" />
                        </Popconfirm>
                      </Space>
                    </div>
                  ))}
                </div>
              );
            }
            return null;
          },
          rowExpandable: (record: any) => record.isTerritory && record.routes && record.routes.length > 1,
        }}
        onRow={(record) => ({
          onClick: () => {
            if (!record.isTerritory) {
              openRoute(record as RouteRow);
            }
          },
        })}
        locale={{ emptyText: 'Маршрутов нет' }}
      />)}

      <Drawer
        title={`Маршрут ${shortId(drawer.route?.id)}`}
        width={520} 
        open={drawer.open} 
        onClose={()=>setDrawer({open:false})}
      >
        <Typography.Paragraph copyable ellipsis={false} style={{ fontFamily:'monospace', whiteSpace:'pre-wrap' }}>
{drawer.route?.coordinates || '—'}
        </Typography.Paragraph>
        <Space>
          <Tag>{fmtDist(drawer.route?.distanceM)}</Tag>
          <Tag>{fmtDate(drawer.route?.createdAt)}</Tag>
          <Button icon={<CopyOutlined />} onClick={()=>{
            navigator.clipboard.writeText(drawer.route?.coordinates || '');
            message.success('Координаты скопированы');
          }}>Копировать</Button>
        </Space>
      </Drawer>
    </Card>
  );
}