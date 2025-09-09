FROM node:20-slim

WORKDIR /app

# Устанавливаем необходимые пакеты
RUN apt-get update && apt-get install -y \
    openssl \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./

# Копируем обновленную схему из корня
COPY ./prisma ./prisma/

# Устанавливаем зависимости
RUN npm install

# Копируем исходный код  
COPY . .

# Генерируем Prisma клиент для новой схемы
RUN npx prisma generate

# Открываем порт
EXPOSE 3000

# Запускаем в dev режиме (без сборки)
CMD ["sh", "-c", "sleep 10 && npx prisma db push --accept-data-loss && API_PORT=3000 npm run start:dev"]
