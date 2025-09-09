#!/bin/bash

# Скрипт для настройки git worktree для монорепозитория Run & Claim

echo "🚀 Настройка git worktree для Run & Claim"

# Создаем директорию scripts если её нет
mkdir -p scripts

# Создаем ветки если их нет
if ! git show-ref --verify --quiet refs/heads/feature/admin-ui; then
    echo "📝 Создаем ветку feature/admin-ui"
    git checkout -b feature/admin-ui
fi

if ! git show-ref --verify --quiet refs/heads/feature/mobile-map; then
    echo "📝 Создаем ветку feature/mobile-map"
    git checkout -b feature/mobile-map
fi

# Возвращаемся на main
git checkout main

# Создаем worktree для админки
if [ ! -d "../work-admin" ]; then
    echo "🖥️  Создаем worktree для админки в ../work-admin"
    git worktree add ../work-admin feature/admin-ui
else
    echo "✅ Worktree для админки уже существует"
fi

# Создаем worktree для мобильного приложения
if [ ! -d "../work-mobile" ]; then
    echo "📱 Создаем worktree для мобильного приложения в ../work-mobile"
    git worktree add ../work-mobile feature/mobile-map
else
    echo "✅ Worktree для мобильного приложения уже существует"
fi

echo ""
echo "🎯 Worktree настроены!"
echo ""
echo "📁 Структура:"
echo "  /Users/insperative/run-and-claim/     → main (общие файлы)"
echo "  /Users/insperative/work-admin/        → feature/admin-ui (админка)"
echo "  /Users/insperative/work-mobile/       → feature/mobile-map (мобильное приложение)"
echo ""
echo "💡 Использование:"
echo "  cd ../work-admin && npm run dev        # Работа с админкой"
echo "  cd ../work-mobile && flutter run      # Работа с мобильным приложением"
echo ""
echo "🔒 Pre-commit хук защищает от смешанных коммитов"
echo "   SKIP_MIX_CHECK=1 git commit -m '...' # Обход проверки (если нужно)"
