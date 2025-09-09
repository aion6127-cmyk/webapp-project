import { Card, Input, Switch } from 'antd';
import AdminLayout from '../ui/AdminLayout';

export default function SettingsPage(){
  return (
    <AdminLayout>
      <div style={{display:'grid',gap:12}}>
        <Card>
          <div style={{fontSize:'var(--h2)',fontWeight:600,marginBottom:8}}>Карта</div>
          <label>Mapbox Style URL
            <Input defaultValue="mapbox://styles/mapbox/streets-v12"/>
          </label>
        </Card>
        <Card>
          <div style={{fontSize:'var(--h2)',fontWeight:600,marginBottom:8}}>Производительность</div>
          <label style={{display:'flex',alignItems:'center',gap:8}}>
            <Switch defaultChecked/> Скелетоны при загрузке
          </label>
        </Card>
      </div>
    </AdminLayout>
  );
}
