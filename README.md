# Web Application Project

Полноценное веб-приложение с backend и admin панелью.

## Структура проекта

- `backend/` - Backend API на Node.js/NestJS
- `admin/` - Административная панель
- `apps/` - Приложения
- `prisma/` - База данных и миграции
- `caddy/` - Конфигурация веб-сервера Caddy
- `docker-compose.yml` - Docker конфигурация

## Установка и запуск

### Требования

- Node.js 18+
- npm или yarn
- Docker (опционально)

### Установка зависимостей

```bash
npm install
```

### Настройка базы данных

```bash
cd prisma
npx prisma migrate dev
npx prisma db seed
```

### Запуск в режиме разработки

```bash
npm run start:dev
```

### Запуск отдельных компонентов

```bash
# Только API
npm run start:api

# Только админ панель
npm run start:admin
```

### Docker

```bash
docker-compose up -d
```

## Порты

- API: 3001
- Admin: 8080
- Web: 8081

## Переменные окружения

Скопируйте `.env.example` в `.env` и настройте переменные:

```bash
cp .env.example .env
```

## Автор

Загружено на GitHub с помощью GenSpark AI