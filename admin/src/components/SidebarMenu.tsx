import { Menu } from 'antd';
import type { ReactNode } from 'react';
import { HomeOutlined, UserOutlined, SettingOutlined } from '@ant-design/icons';

export type SidebarItem = { key: string; label: string; icon?: string; };

const iconMap: Record<string, ReactNode> = {
  'HomeOutlined': <HomeOutlined />,
  'UserOutlined': <UserOutlined />,
  'SettingOutlined': <SettingOutlined />,
};

export default function SidebarMenu({
  items,
  selectedPath,
  onNavigate,
}:{
  items: SidebarItem[];
  selectedPath?: string;
  onNavigate?: (path: string) => void;
}){
  const menuItems = items.map(item => ({
    ...item,
    icon: item.icon ? iconMap[item.icon] : undefined
  }));

  return (
    <Menu
      mode="inline"
      items={menuItems}
      selectedKeys={selectedPath ? [selectedPath] : []}
      onClick={({ key }) => onNavigate?.(String(key))}
      style={{ padding: 8 }}
      inlineIndent={16}
    />
  );
}
