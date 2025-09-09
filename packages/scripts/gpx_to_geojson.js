#!/usr/bin/env node

/**
 * Конвертер GPX → GeoJSON для Run & Claim
 * Использование: node gpx_to_geojson.js <файл.gpx>
 */

import fs from 'fs';
import { DOMParser } from 'xmldom';

function parseGPX(gpxContent) {
  try {
    const xml = new DOMParser().parseFromString(gpxContent, 'text/xml');
    
    // Получаем все точки трека
    const trackPoints = xml.getElementsByTagName('trkpt');
    
    if (trackPoints.length === 0) {
      throw new Error('Не найдены точки трека в GPX');
    }
    
    // Конвертируем в массив координат [lng, lat] (GeoJSON формат)
    const coordinates = Array.from(trackPoints).map(pt => {
      const lat = parseFloat(pt.getAttribute('lat'));
      const lon = parseFloat(pt.getAttribute('lon'));
      
      if (isNaN(lat) || isNaN(lon)) {
        throw new Error(`Некорректные координаты: lat=${lat}, lon=${lon}`);
      }
      
      return [lon, lat]; // GeoJSON: [lng, lat]
    });
    
    // Создаём GeoJSON LineString
    const geojson = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            name: "Running Activity",
            type: "run",
            source: "Huawei Health",
            timestamp: new Date().toISOString()
          },
          geometry: {
            type: "LineString",
            coordinates: coordinates
          }
        }
      ]
    };
    
    return geojson;
    
  } catch (error) {
    console.error('❌ Ошибка парсинга GPX:', error.message);
    process.exit(1);
  }
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log('📁 Использование: node gpx_to_geojson.js <файл.gpx>');
    console.log('📁 Пример: node gpx_to_geojson.js test_activity.gpx');
    process.exit(1);
  }
  
  const gpxFile = args[0];
  
  if (!fs.existsSync(gpxFile)) {
    console.error(`❌ Файл не найден: ${gpxFile}`);
    process.exit(1);
  }
  
  try {
    console.log(`📖 Читаю GPX файл: ${gpxFile}`);
    const gpxContent = fs.readFileSync(gpxFile, 'utf8');
    
    console.log('🔄 Конвертирую GPX → GeoJSON...');
    const geojson = parseGPX(gpxContent);
    
    // Выводим результат
    console.log('\n✅ Результат конвертации:');
    console.log('📍 Количество точек:', geojson.features[0].geometry.coordinates.length);
    console.log('🎯 Первая точка:', geojson.features[0].geometry.coordinates[0]);
    console.log('🎯 Последняя точка:', geojson.features[0].geometry.coordinates[geojson.features[0].geometry.coordinates.length - 1]);
    
    // Сохраняем в файл
    const outputFile = gpxFile.replace('.gpx', '.geojson');
    fs.writeFileSync(outputFile, JSON.stringify(geojson, null, 2));
    console.log(`💾 Сохранено в: ${outputFile}`);
    
    // Выводим готовый payload для API
    console.log('\n🚀 Готовый payload для API:');
    console.log(JSON.stringify({
      userId: "current-user-id",
      type: "run",
      geometry: geojson.features[0].geometry,
      properties: geojson.features[0].properties
    }, null, 2));
    
  } catch (error) {
    console.error('❌ Ошибка:', error.message);
    process.exit(1);
  }
}

main();

