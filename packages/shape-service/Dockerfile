FROM node:20-alpine

WORKDIR /app

# Копируем package.json и устанавливаем зависимости
COPY package*.json ./
RUN npm ci

# Копируем исходный код
COPY . .

# Открываем порт
EXPOSE 3003

# Запускаем напрямую с tsx без kill-port
CMD ["npx", "tsx", "src/index.ts"]
