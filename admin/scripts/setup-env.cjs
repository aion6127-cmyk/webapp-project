const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

try {
  // Загружаем .env из корня проекта
  const rootEnvPath = path.resolve(__dirname, '../../../.env');
  let apiPort = 3001; // Значение по умолчанию
  let apiBase = `http://localhost:${apiPort}`;
  
  if (fs.existsSync(rootEnvPath)) {
    console.log(`✅ Найден корневой .env: ${rootEnvPath}`);
    const result = dotenv.config({ path: rootEnvPath });
    if (result.error) {
      console.error(`❌ Ошибка загрузки корневого .env: ${result.error.message}`);
    } else {
      // Используем значения из корневого .env
      apiPort = process.env.API_PORT || 3001;
      apiBase = process.env.API_BASE_URL || `http://localhost:${apiPort}`;
      console.log(`✅ Настройки из .env: API_PORT=${apiPort}, API_BASE_URL=${apiBase}`);
    }
  } else {
    console.log(`⚠️ Корневой .env не найден, используются значения по умолчанию`);
  }

  // Создаем локальный .env для админки
  const adminEnvPath = path.resolve(__dirname, '../.env.local');
  const adminEnvContent = `VITE_API_BASE=${apiBase}\n`;

  fs.writeFileSync(adminEnvPath, adminEnvContent);
  console.log(`✅ Локальный .env создан: ${adminEnvPath}`);
} catch (error) {
  console.error(`❌ Ошибка при настройке окружения: ${error.message}`);
  process.exit(1);
}