import { Avatar, Dropdown, Typography } from 'antd';
import type { MenuProps } from 'antd';
import { useAuth } from '../auth/AuthProvider';

function initials(name?:string,email?:string){
  if (name?.trim()) return name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
  return (email||'U').slice(0,2).toUpperCase();
}

export type AdminUser = { name?:string; email?:string; avatarUrl?:string; };

export default function UserMenu({ user, onProfile }:{
  user:AdminUser; onProfile?:()=>void;
}){
  const { logout } = useAuth();
  
  const items: MenuProps['items'] = [
    { key:'profile', label:'Профиль' },
    { type:'divider' },
    { key:'logout', label:'Выйти', danger:true },
  ];
  
  const onClick: MenuProps['onClick'] = ({key})=>{
    if (key==='profile') onProfile?.();
    if (key==='logout') { logout(); window.location.href = '/login'; }
  };
  
  return (
    <Dropdown menu={{items,onClick}} trigger={['click']}>
      <div style={{display:'flex',alignItems:'center',gap:12,height:40,cursor:'pointer',whiteSpace:'nowrap'}}>
        <div style={{lineHeight:1,order:0}}>
          <div style={{fontWeight:600}}>{user.name || 'Admin User'}</div>
          <Typography.Text type="secondary" style={{fontSize:12}}>{user.email || 'admin@example.com'}</Typography.Text>
        </div>
        <Avatar size={32} style={{order:1}} src={user.avatarUrl}>{initials(user.name,user.email)}</Avatar>
      </div>
    </Dropdown>
  );
}
