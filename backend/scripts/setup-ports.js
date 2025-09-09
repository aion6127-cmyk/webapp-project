const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Загружаем .env из корня проекта
try {
  const rootEnvPath = path.resolve(__dirname, '../../../.env');
  const rootEnv = fs.existsSync(rootEnvPath) ? 
    dotenv.config({ path: rootEnvPath }).parsed || {} : {};

  // Определяем порт API (из .env или значение по умолчанию)
  const API_PORT = parseInt(process.env.API_PORT || rootEnv.API_PORT || 3001);

  // Создаем конфигурацию портов
  const portsConfig = {
    api: API_PORT,
    timestamp: new Date().toISOString()
  };

  // Путь для сохранения конфигурации
  const configPath = path.join(__dirname, '../port-config.json');

  // Создаем каталог при необходимости
  const configDir = path.dirname(configPath);
  if (!fs.existsSync(configDir)) {
    try {
      fs.mkdirSync(configDir, { recursive: true });
    } catch (err) {
      console.error(`Не удалось создать директорию ${configDir}: ${err.message}`);
    }
  }

  // Записываем в файл
  fs.writeFileSync(configPath, JSON.stringify(portsConfig, null, 2));

  console.log(`✅ Порты настроены: API на ${API_PORT}`);
  console.log(`✅ Конфигурация сохранена в ${configPath} (абсолютный путь: ${path.resolve(configPath)})`);
} catch (error) {
  console.error(`❌ Ошибка при настройке портов: ${error.message}`);
  process.exit(1);
}
