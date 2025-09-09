# Настройка Mapbox для админки

## Переменные окружения

Создайте файл `.env.local` в директории `admin/` со следующими переменными:

```env
# Mapbox Configuration
MAPBOX_ACCESS_TOKEN=pk.your_public_access_token_here
MAPBOX_SECRET_TOKEN=sk.your_secret_token_here

# Mapbox Style
MAPBOX_STYLE=mapbox://styles/mapbox/streets-v12

# Vite Environment Variables (опционально)
VITE_MAPBOX_TOKEN=pk.your_public_access_token_here
VITE_MAPBOX_STYLE=mapbox://styles/mapbox/streets-v12
```

## Важно!

- **MAPBOX_ACCESS_TOKEN** (pk...) - публичный токен для фронтенда ✅
- **MAPBOX_SECRET_TOKEN** (sk...) - секретный токен только для бэкенда ⚠️

## Получение токенов

1. Зайдите на [Mapbox Account](https://account.mapbox.com/)
2. Создайте новый токен или используйте существующий
3. Скопируйте публичный токен (начинается с `pk.`)
4. Скопируйте секретный токен (начинается с `sk.`)

## Проверка

После создания `.env.local`:

1. Перезапустите dev сервер: `npm run dev`
2. Откройте вкладку "Карта" в админке
3. В консоли браузера должны появиться debug сообщения о токенах
4. Карта должна загрузиться без ошибок

## Безопасность

- **НЕ** коммитьте `.env.local` в git
- **НЕ** используйте секретный токен на фронтенде
- Публичный токен безопасен для использования в браузере

