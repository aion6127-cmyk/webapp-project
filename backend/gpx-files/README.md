# GPX Files & Conversion Tools

## 📁 Папка для работы с GPX файлами

### 🎯 Что здесь:
- **GPX файлы** - твои маршруты из Huawei Health, Garmin, etc.
- **Скрипты конвертации** - GPX → polyline → shape-service

### 🚀 Как использовать:

#### 1) Добавь свой GPX файл:
```bash
# Скопируй сюда свой GPX файл
cp "путь/к/твоему/файлу.gpx" ./
```

#### 2) Конвертируй в polyline:
```bash
# Обнови путь в gpx2polyline.mjs на твой файл
node gpx2polyline.mjs
```

#### 3) Получишь polyline строку для shape-service!

### 📋 Структура:
```
gpx-files/
├── README.md              # Этот файл
├── gpx2polyline.mjs      # Скрипт конвертации
├── 20230424Бег на улице (1).gpx  # Твой GPX (добавь сюда)
└── output/                # Папка для результатов (создастся автоматически)
```

### 🔧 Зависимости:
```bash
npm install xml2js @mapbox/polyline
```
