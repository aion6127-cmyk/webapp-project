const fs = require('fs');
const path = require('path');

// Путь к файлу route-to-area.js в скомпилированной директории dist
const filePath = path.join(__dirname, 'dist', 'route-to-area.js');

if (!fs.existsSync(filePath)) {
    console.error(`Файл ${filePath} не найден!`);
    process.exit(1);
}

// Читаем содержимое файла
let content = fs.readFileSync(filePath, 'utf8');

// Найти место, где заканчивается функция buildAreaFromTrack перед возвратом результата
const searchPattern = `  // Логируем координаты для отладки`;
const replacement = `  // 7) ФИНАЛЬНАЯ НОРМАЛИЗАЦИЯ - гарантируем валидность полигона перед отдачей
  poly = ensureRenderablePolygon(poly);
  
  // Удаляем мусорные дырки (площадь < 100 м²)
  if (poly.geometry.coordinates.length > 1) {
    const outer = poly.geometry.coordinates[0];
    const holes = poly.geometry.coordinates.slice(1);
    const validHoles = holes.filter(hole => {
      const holePoly = turf.polygon([hole]);
      return Math.abs(turf.area(holePoly)) > 100;
    });
    poly = turf.polygon([outer, ...validHoles]);
  }
  
  // Гарантируем правильную ориентацию колец (внешнее - против часовой, внутренние - по часовой)
  poly = turf.rewind(poly, { reverse: false });
  
  // Чистим координаты от дублей и мусора
  poly = turf.cleanCoords(poly);
  
  // Логируем координаты для отладки`;

// Заменяем содержимое
content = content.replace(searchPattern, replacement);

// Записываем обновленное содержимое обратно в файл
fs.writeFileSync(filePath, content);

console.log(`Патч успешно применен к файлу ${filePath}`);
