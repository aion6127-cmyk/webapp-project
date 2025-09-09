const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Загружаем .env из корня проекта
const rootEnvPath = path.resolve(__dirname, '../../../.env');
if (fs.existsSync(rootEnvPath)) {
  const result = dotenv.config({ path: rootEnvPath });
  if (result.error) {
    console.error(`Error loading root .env: ${result.error.message}`);
  } else {
    console.log('✅ Root .env loaded successfully');
  }
} else {
  console.error(`⚠️ Root .env not found at ${rootEnvPath}`);
}

