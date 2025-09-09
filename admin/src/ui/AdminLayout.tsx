import { Layout } from 'antd';
import OfflineStatusBar from './OfflineStatusBar';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import UserMenu from './UserMenu';
import SidebarMenu from '../components/SidebarMenu';
import { sidebarItems } from '../components/sidebarItems';
import { useAuth } from '../auth/AuthProvider';

const { Header, Sider, Content } = Layout;
const container = { maxWidth: 1600, margin: '0 auto', padding: '0 16px' };

export default function AdminLayout({
  children,
  actions,
}:{
  children: ReactNode;
  actions?: ReactNode;
}){
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <Layout style={{ minHeight: '100vh', background: '#F5F7FA' }}>
      <Sider width={240} theme="light" className="app-sider" style={{ background: '#FFF', borderRight: '1px solid #E6E8EB' }}>
        <div className="sider-head" style={{ height:56, display:'flex', alignItems:'center', padding:'0 16px', borderBottom:'1px solid #E6E8EB' }}>
          <Logo/>
        </div>
        <SidebarMenu
          items={sidebarItems}
          selectedPath={pathname}
          onNavigate={(path: string)=> navigate(path)}
        />
        <div className="sider-foot" style={{ marginTop:'auto', padding:'12px 16px', borderTop:'1px solid #F0F1F5', color:'#98A2B3', fontSize:12 }}>
          v0.1 · Harmony
        </div>
      </Sider>

      <Layout>
        <Header style={{ background:'#FFF', borderBottom:'1px solid #E6E8EB', padding:0 }}>
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12, padding: '0 24px' }}>
            {actions}
            {user && <UserMenu user={{ name: user.name, email: user.email, avatarUrl: user.picture }}/>}
          </div>
        </Header>

        <Content style={{ padding:'16px 0 24px' }}>
          <div className="page-container" style={{ ...container, display:'grid', gap:16 }}>{children}</div>
          <OfflineStatusBar />
        </Content>
      </Layout>
    </Layout>
  );
}
