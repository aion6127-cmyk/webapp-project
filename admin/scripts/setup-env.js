const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

try {
  // Загружаем .env из корня проекта
  const rootEnvPath = path.resolve(__dirname, '../../../.env');
  const rootEnv = fs.existsSync(rootEnvPath) ? 
    dotenv.config({ path: rootEnvPath }).parsed || {} : {};

  // Путь к конфигурации портов
  const configPath = path.resolve(__dirname, '../../../port-config.json');
  let apiPort = 3001; // Значение по умолчанию

  // Пробуем прочитать конфигурацию
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    apiPort = config.api;
    console.log(`✅ Найдена конфигурация портов: API на ${apiPort}`);
  } else {
    console.log(`⚠️ Файл конфигурации не найден, используется порт по умолчанию: ${apiPort}`);
  }

  // Создаем локальный .env для админки
  const adminEnvPath = path.resolve(__dirname, '../.env.local');
  const adminEnvContent = `VITE_API_BASE=http://localhost:${apiPort}\n`;

  fs.writeFileSync(adminEnvPath, adminEnvContent);
  console.log(`✅ Локальный .env создан: ${adminEnvPath}`);
} catch (error) {
  console.error(`❌ Ошибка при настройке окружения: ${error.message}`);
  process.exit(1);
}