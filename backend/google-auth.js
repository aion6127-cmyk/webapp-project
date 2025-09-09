const express = require('express');
const cors = require('cors');
const app = express();

// Настройка сервера
app.use(express.json());
app.use(cors({
  origin: '*', // Разрешаем запросы с любых источников
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  credentials: true
}));

// Простой тест для проверки работы сервера
app.get('/', (req, res) => {
  res.send('Google Auth Server работает');
});

// Эндпоинт для Google Auth
app.post('/auth/google', (req, res) => {
  console.log('🔐 Запрос на Google Auth получен:', JSON.stringify(req.body));
  const { idToken } = req.body;
  
  if (!idToken) {
    console.log('❌ Google Auth не удался: idToken отсутствует');
    return res.status(400).json({ error: 'Не указан idToken' });
  }
  
  // Генерируем тестовый ответ
  const response = {
    token: 'google-auth-token-' + Date.now(),
    refreshToken: 'refresh-token-' + Date.now(),
    user: {
      id: 'google-user-' + Date.now(),
      email: 'user' + Date.now() + '@gmail.com',
      name: 'Тестовый Пользователь',
      role: 'USER',
      status: 'ACTIVE'
    }
  };
  
  console.log('✅ Google Auth успешен, отправляем ответ:', JSON.stringify(response));
  res.status(201).json(response);
});

// Запускаем сервер на порту 3001
const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Google Auth сервер запущен на порту ${PORT}`);
});

