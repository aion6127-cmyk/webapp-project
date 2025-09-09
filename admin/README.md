# Run & Claim Admin Panel

Админ-панель для управления системой Run & Claim с Huawei EMUI/Harmony дизайном.

## 🚀 Быстрый старт

### Предварительные требования
- Node.js 18+
- npm или yarn

### Установка и запуск

```bash
# Установка зависимостей
npm install

# Запуск в режиме разработки
npm run dev

# Сборка для продакшена
npm run build

# Предварительный просмотр сборки
npm run preview
```

## 🎨 Дизайн и тема

### Huawei EMUI/Harmony стиль
- **Основной цвет**: `#0a84ff` (синий)
- **Радиусы**: 16-20px для карточек, 12-16px для кнопок
- **Тени**: мягкие тени с прозрачностью
- **Типографика**: HarmonyOS Sans SC

### Настройка темы
Тема настраивается через `src/styles/theme.ts`:

```typescript
export const theme: ThemeConfig = {
  token: {
    colorPrimary: '#0a84ff',
    borderRadius: 16,
    // ... другие токены
  },
  components: {
    // ... настройки компонентов
  }
};
```

### CSS переменные
Дополнительные стили в `src/styles/huawei.css`:

```css
:root {
  --huawei-primary: #0a84ff;
  --huawei-radius-md: 16px;
  --huawei-shadow-md: 0 2px 8px rgba(0, 0, 0, 0.08);
}
```

## 🗺️ Карта (Mapbox)

### Настройка токенов
Создайте `.env.local` файл:

```env
# Публичный токен для фронтенда (обязательно)
MAPBOX_ACCESS_TOKEN=pk.your_public_token_here
MAPBOX_STYLE=mapbox://styles/mapbox/streets-v12

# Альтернативно (если нужен VITE_ префикс)
# VITE_MAPBOX_TOKEN=pk.your_public_token_here
# VITE_MAPBOX_STYLE=mapbox://styles/mapbox/streets-v12
```

### Использование
Карта интегрирована напрямую через `mapbox-gl` (без `react-map-gl`):

```typescript
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

// Инициализация
mapboxgl.accessToken = import.meta.env.MAPBOX_ACCESS_TOKEN;
const map = new mapboxgl.Map({ /* конфигурация */ });
```

## 📁 Структура проекта

```
src/
├── app/                 # Основной shell приложения
│   ├── AppShell.tsx    # Главный layout
│   └── Sidebar.tsx     # Боковая панель
├── pages/              # Страницы приложения
│   ├── MapPage.tsx     # Страница с картой
│   ├── RunsPage.tsx    # Управление маршрутами
│   ├── PlayersPage.tsx # Управление игроками
│   ├── EventsPage.tsx  # Управление событиями
│   └── SettingsPage.tsx # Настройки
├── map/                # Компоненты карты
│   └── LazyMap.tsx     # Ленивая загрузка карты
├── styles/             # Стили и темы
│   ├── theme.ts        # Ant Design тема
│   └── huawei.css     # Huawei стили
└── lib/                # Утилиты и API
    └── api/            # API клиент
```

## 🛠️ Разработка

### Доступные скрипты

```bash
npm run dev          # Запуск dev сервера
npm run build        # Сборка для продакшена
npm run preview      # Предварительный просмотр
npm run lint         # Проверка ESLint
npm run lint:fix     # Автоисправление ESLint
npm run format       # Форматирование Prettier
npm run typecheck    # Проверка TypeScript
npm run analyze      # Анализ бандла
```

### Линтинг и форматирование

Проект использует:
- **ESLint** - проверка кода
- **Prettier** - форматирование
- **TypeScript** - типизация

### Конфигурация Vite

```typescript
// vite.config.ts
export default defineConfig({
  envPrefix: ['VITE_', 'MAPBOX_'],
  optimizeDeps: {
    exclude: ['mapbox-gl'],
    include: ['axios', '@tanstack/react-query', 'antd']
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-antd': ['antd'],
          'vendor-mapbox': ['mapbox-gl'],
          // ... другие чанки
        }
      }
    }
  }
});
```

## 🎯 Основные функции

### Аутентификация
- Email/password вход для админов
- JWT токены + httpOnly cookies
- Защищенные роуты

### Управление данными
- **Маршруты**: GPX импорт, редактирование
- **Игроки**: профили, статистика
- **События**: логи активности
- **Карта**: визуализация территорий

### UI компоненты
- **Ant Design**: таблицы, формы, модальные окна
- **Huawei стиль**: цвета, радиусы, тени
- **Адаптивность**: мобильная и десктопная версии

## 🔧 Переменные окружения

```env
# API
VITE_API_BASE_URL=http://localhost:3002

# Mapbox (работает без префикса и с VITE_)
MAPBOX_ACCESS_TOKEN=pk.your_public_token_here
MAPBOX_STYLE=mapbox://styles/mapbox/streets-v12

# Альтернативно (если нужен VITE_ префикс)
# VITE_MAPBOX_TOKEN=pk.your_public_token_here
# VITE_MAPBOX_STYLE=mapbox://styles/mapbox/streets-v12
```

## 📱 Адаптивность

- **Desktop**: полнофункциональный интерфейс
- **Tablet**: адаптированная сетка
- **Mobile**: мобильная навигация

## 🚀 Оптимизация

### Code Splitting
- Ленивая загрузка страниц
- Разделение вендорных библиотек
- Оптимизация Mapbox

### Производительность
- React Query для кэширования
- Ленивая загрузка карты
- Оптимизированные чанки

## 🤝 Вклад в проект

1. Форкните репозиторий
2. Создайте feature branch
3. Внесите изменения
4. Запустите линтеры: `npm run lint:fix`
5. Форматируйте код: `npm run format`
6. Создайте Pull Request

## 📄 Лицензия

MIT License
