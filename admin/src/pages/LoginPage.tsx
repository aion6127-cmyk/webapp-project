import { Button, Card, Form, Input, Typography, message, Alert } from 'antd';
import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useLocation, useNavigate } from 'react-router-dom';

export default function LoginPage(){
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);

  const onFinish = async(v:{email:string;password:string})=>{
    try{
      setLoginError(null);
      console.log('Login form submitted with email:', v.email);
      
      const response = await login(v.email, v.password);
      console.log('Login successful, response:', response);
      
      // Проверяем наличие токена в хранилище после логина
      const tokenAfterLogin = localStorage.getItem('auth_token');
      console.log('Token in storage after login:', tokenAfterLogin ? 'Есть токен' : 'Нет токена');
      
      // Проверяем, используется ли аварийный режим
      if (response.token?.startsWith('fake-jwt-token')) {
        setIsEmergencyMode(true);
      }
      
      // Перенаправляем на предыдущую страницу или на страницу пользователей
      const next = (loc.state as any)?.from || '/users';
      console.log('Navigating to:', next);
      nav(next, { replace:true });
    }catch(e:any){
      console.error('Login failed:', e);
      setLoginError(e.message || 'Неверные учетные данные');
      message.error('Неверный email или пароль'); 
    }
  };

  return (
    <div style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#F5F7FA'}}>
      <Card style={{width:360,borderRadius:16}}>
        <Typography.Title level={3} style={{marginTop:0}}>Вход в админку</Typography.Title>
        
        {isEmergencyMode && (
          <Alert 
            message="Аварийный режим"
            description="Сейчас вы работаете в аварийном режиме из-за проблем с сервером"
            type="warning"
            showIcon
            style={{marginBottom: 16}}
          />
        )}
        
        {loginError && (
          <Alert 
            message="Ошибка входа"
            description={loginError}
            type="error"
            showIcon
            style={{marginBottom: 16}}
          />
        )}
        
        <Form layout="vertical" onFinish={onFinish} initialValues={{email: ''}}>          
          <Form.Item name="email" label="Email" rules={[{required:true,type:'email'}]}>
            <Input autoFocus/>
          </Form.Item>
          <Form.Item name="password" label="Пароль" rules={[{required:true,min:6}]}>
            <Input.Password/>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>Войти</Button>
          </Form.Item>
          
          <div style={{textAlign: 'center', marginTop: 16, padding: 12, backgroundColor: '#f0f2f5', borderRadius: 8}}>
            <Typography.Text type="secondary" style={{fontSize: 14}}>
              <strong>Логин:</strong> admin@runandclaim.com<br/>
              <strong>Пароль:</strong> admin123
            </Typography.Text>
          </div>
        </Form>
      </Card>
    </div>
  );
}
