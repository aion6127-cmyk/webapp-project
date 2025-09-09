#!/bin/bash

echo "🚀 Запуск Run & Claim API сервера..."

# Переходим в папку API
cd apps/api

# Проверяем, установлены ли зависимости
if [ ! -d "node_modules" ]; then
    echo "📦 Устанавливаем зависимости..."
    npm install
fi

# Запускаем сервер в режиме разработки
echo "🔥 Запускаем сервер на http://localhost:3001"
echo "📚 Swagger документация: http://localhost:3001/api/v1/docs"
echo "🗺️  Hex API: http://localhost:3001/api/v1/hex/summary"
echo ""
echo "Для остановки нажмите Ctrl+C"
echo ""

npx @nestjs/cli start --watch









