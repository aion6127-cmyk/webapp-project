import { Card, Button, Alert } from 'antd';
import AdminLayout from '../ui/AdminLayout';
import LazyMap from '../map/LazyMap';

export default function MapPage(){
  const hasToken = !!(
    import.meta.env.MAPBOX_ACCESS_TOKEN ?? 
    import.meta.env.VITE_MAPBOX_TOKEN
  );


  
  return (
    <AdminLayout>
      <Card style={{height:'calc(100vh - 120px)',overflow:'hidden'}}>
        <div style={{padding:'10px 12px',display:'flex',justifyContent:'space-between',alignItems:'center',borderBottom:'1px solid var(--border)'}}>
          <div style={{fontSize:'var(--h2)',fontWeight:600}}>Карта</div>
          <div style={{display:'flex',gap:8}}>
            <Button>Фильтры</Button>
            <Button ghost>Легенда</Button>
          </div>
        </div>
        {!hasToken && (
          <Alert 
            type="warning" 
            showIcon
            message="Нет публичного Mapbox токена"
            description="Добавь MAPBOX_ACCESS_TOKEN=pk... в .env.local (или VITE_MAPBOX_TOKEN)"
            style={{margin:12}}
          />
        )}
        {hasToken && <LazyMap visible={true} />}
      </Card>
    </AdminLayout>
  );
}
