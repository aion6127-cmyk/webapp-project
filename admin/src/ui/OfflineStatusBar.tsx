import React from 'react';
import { Alert } from 'antd';
import { useState, useEffect } from 'react';

const OfflineStatusBar: React.FC = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  if (isOnline) return null;
  
  return (
    <Alert
      message="Нет подключения к интернету"
      description="Некоторые функции могут быть недоступны"
      type="warning"
      showIcon
      style={{ marginBottom: 16 }}
      banner
    />
  );
};

export default OfflineStatusBar;

