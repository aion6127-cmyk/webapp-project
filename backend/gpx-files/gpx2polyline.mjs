import fs from 'fs';
import { parseStringPromise } from 'xml2js';
import polyline from '@mapbox/polyline';

/**
 * GPX -> encoded polyline
 * - берет <trkpt lat=".." lon=".."> из первого <trkseg>
 * - encoder ожидает [lat, lon]!
 */
const gpxPath = './202304*.gpx'; // Ищем файл начинающийся с 202304

try {
  // Ищем GPX файл начинающийся с 202304
  const files = fs.readdirSync('.');
  const gpxFile = files.find(f => f.startsWith('202304') && f.endsWith('.gpx'));
  
  if (!gpxFile) {
    console.error('❌ Не найден GPX файл начинающийся с 202304');
    console.log('📁 Доступные файлы:', files.filter(f => f.endsWith('.gpx')));
    process.exit(1);
  }
  
  console.log(`🎯 Найден GPX файл: ${gpxFile}`);
  
  const xml = fs.readFileSync(gpxFile, 'utf8');
  const gpx = await parseStringPromise(xml, { explicitArray: true });

  const trk = gpx.gpx.trk?.[0];
  const seg = trk?.trkseg?.[0];
  const pts = seg?.trkpt ?? [];

  if (!pts.length) {
    console.error('❌ Нет точек trkpt в GPX');
    process.exit(1);
  }

  console.log(`📊 Найдено ${pts.length} точек трека`);

  // Собираем [lat, lon] как требует polyline-энкодер
  const coords = pts.map(p => [parseFloat(p.$.lat), parseFloat(p.$.lon)]);
  
  // Показываем первые и последние координаты для проверки
  console.log('📍 Первые координаты:', coords[0]);
  console.log('📍 Последние координаты:', coords[coords.length - 1]);
  
  // Проверяем что это Павловский Посад (примерно 38.7, 55.8)
  const firstLat = coords[0][0];
  const firstLon = coords[0][1];
  
  if (firstLat > 50 && firstLat < 60 && firstLon > 30 && firstLon < 50) {
    console.log('✅ Координаты в правильном диапазоне (Павловский Посад/Московская область)');
  } else {
    console.log('⚠️ Координаты вне ожидаемого диапазона Павловского Посада');
  }

  // Можно разредить точки (опционально):
  // const step = 2; 
  // const coords = pts.filter((_,i)=>i%step===0).map(p => [parseFloat(p.$.lat), parseFloat(p.$.lon)]);

  const enc = polyline.encode(coords); // GOOGLE polyline (lat,lon)
  console.log('\n🎯 Encoded polyline:');
  console.log(enc);
  
  // Проверяем декодирование обратно
  const decoded = polyline.decode(enc);
  console.log('\n✅ Проверка декодирования:');
  console.log('Первые декодированные:', decoded[0]);
  console.log('Последние декодированные:', decoded[decoded.length - 1]);
  
  // Сохраняем результат в output/
  const output = {
    gpxFile: gpxFile,
    pointsCount: pts.length,
    firstCoords: coords[0],
    lastCoords: coords[coords.length - 1],
    polyline: enc,
    decoded: decoded.slice(0, 3) // Первые 3 точки для проверки
  };
  
  fs.writeFileSync('./output/result.json', JSON.stringify(output, null, 2));
  console.log('\n💾 Результат сохранён в output/result.json');

} catch (error) {
  console.error('❌ Ошибка:', error.message);
  process.exit(1);
}
