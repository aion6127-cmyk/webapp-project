const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Загружаем .env из корня проекта
try {
  const rootEnvPath = path.resolve(__dirname, '../../../.env');
  if (fs.existsSync(rootEnvPath)) {
    const result = dotenv.config({ path: rootEnvPath });
    if (result.error) {
      console.error(`❌ Ошибка загрузки корневого .env: ${result.error.message}`);
    } else {
      console.log('✅ Корневой .env загружен успешно');
      
      // Логируем основные переменные для отладки
      console.log(`API_PORT: ${process.env.API_PORT}`);
      console.log(`DATABASE_URL: ${process.env.DATABASE_URL ? 'настроен' : 'не настроен'}`);
    }
  } else {
    console.error(`⚠️ Корневой .env не найден в ${rootEnvPath}`);
  }
} catch (error) {
  console.error(`❌ Ошибка при загрузке .env: ${error.message}`);
  process.exit(1);
}

