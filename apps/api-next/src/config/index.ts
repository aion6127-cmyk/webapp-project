// Загрузка переменных окружения, если не в production режиме
if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config();
}

interface ServerConfig {
  port: number;
  host: string;
  env: string;
}

interface DatabaseConfig {
  url: string;
  connectTimeout: number;
}

interface CorsConfig {
  origin: string[];
  methods: string[];
  allowedHeaders: string[];
  credentials: boolean;
  optionsSuccessStatus: number;
}

interface JwtConfig {
  secret: string;
  expiresIn: string;
  refreshExpiresIn: string;
}

interface LoggingConfig {
  level: string;
  pretty: boolean;
}

interface AppSettings {
  defaultAdminEmail: string;
}

interface AppConfig {
  server: ServerConfig;
  db: DatabaseConfig;
  corsOptions: CorsConfig;
  jwt: JwtConfig;
  logging: LoggingConfig;
  settings: AppSettings;
}

const config: AppConfig = {
  // Основные настройки сервера
  server: {
    port: parseInt(process.env.API_PORT || process.env.PORT || '8800', 10),
    host: process.env.HOST || '0.0.0.0',
    env: process.env.NODE_ENV || 'development'
  },

  // Настройки базы данных
  db: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/runandclaim',
    connectTimeout: 10000 // 10 секунд на подключение
  },

  // Настройки CORS
  corsOptions: {
    origin: ['http://localhost:8080', 'http://localhost:5173', '*'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
    optionsSuccessStatus: 200
  },

  // Настройки JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-key-change-in-production',
    expiresIn: '15m',
    refreshExpiresIn: '30d'
  },

  // Настройки логирования
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    pretty: process.env.NODE_ENV !== 'production'
  },

  // Дополнительные настройки
  settings: {
    defaultAdminEmail: 'admin@runandclaim.ru'
  }
};

export default config;

