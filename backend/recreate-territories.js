const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const prisma = new PrismaClient();

// Функция для загрузки GPX через curl
function uploadGpxWithCurl(userId, gpxFilePath) {
  return new Promise((resolve, reject) => {
    const curlCommand = `curl -X POST -F "file=@${gpxFilePath}" http://localhost:3002/api/v1/users/${userId}/routes/gpx`;
    
    exec(curlCommand, (error, stdout, stderr) => {
      if (error) {
        reject(error);
        return;
      }
      
      try {
        const result = JSON.parse(stdout);
        resolve(result);
      } catch (parseError) {
        reject(new Error(`Failed to parse response: ${stdout}`));
      }
    });
  });
}

// Функция для создания GPX файла из маршрута
function createGpxFromRoute(route, points) {
  if (!points || points.length === 0) {
    throw new Error('Points array is empty or undefined');
  }
  
  const gpxContent = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="RunAndClaim" xmlns="http://www.topografix.com/GPX/1/1">
  <trk>
    <name>${route.name || 'Route'}</name>
    <trkseg>
      ${points.map((point, index) => {
        if (!point || !Array.isArray(point) || point.length < 2) {
          throw new Error(`Invalid point at index ${index}: ${point}`);
        }
        const timestamp = new Date(Date.now() - (points.length - index) * 60000);
        return `
        <trkpt lat="${point[1]}" lon="${point[0]}">
          <time>${timestamp.toISOString()}</time>
          <ele>0</ele>
        </trkpt>`;
      }).join('')}
    </trkseg>
  </trk>
</gpx>`;
  
  return gpxContent;
}

// Функция для генерации случайного числа в диапазоне
function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

// Функция для генерации случайного элемента из массива
function randomChoice(array) {
  return array[Math.floor(Math.random() * array.length)];
}

// Функция для генерации простых точек маршрута
function generateSimpleRoutePoints(bbox, distanceKm) {
  const numPoints = Math.max(10, Math.floor(distanceKm * 3));
  const points = [];
  
  // Генерируем простую прямую линию
  const startLat = randomBetween(bbox.minLat, bbox.maxLat);
  const startLng = randomBetween(bbox.minLng, bbox.maxLng);
  const endLat = startLat + randomBetween(-0.01, 0.01);
  const endLng = startLng + randomBetween(-0.01, 0.01);
  
  for (let i = 0; i < numPoints; i++) {
    const t = i / (numPoints - 1);
    const lat = startLat + (endLat - startLat) * t;
    const lng = startLng + (endLng - startLng) * t;
    points.push([lng, lat]);
  }
  
  return points;
}

async function recreateTerritories() {
  try {
    console.log('🔄 Пересоздаем территории на основе существующих маршрутов...');
    
    // Получаем всех пользователей с их маршрутами
    const users = await prisma.user.findMany({
      where: {
        role: 'USER'
      },
      include: {
        runs: {
          select: {
            id: true,
            distanceM: true,
            coordsLine: true
          }
        }
      }
    });
    
    console.log(`👥 Найдено ${users.length} пользователей с маршрутами`);
    
    let totalTerritoriesCreated = 0;
    
    // Для каждого пользователя загружаем его маршруты как GPX
    for (const user of users) {
      if (user.runs.length === 0) continue;
      
      console.log(`🏃 Обрабатываем ${user.name} (${user.runs.length} маршрутов)...`);
      
      for (let i = 0; i < user.runs.length; i++) {
        const run = user.runs[i];
        
        try {
          // Генерируем простые точки для маршрута
          const bbox = {
            minLat: 55.5, maxLat: 55.9, 
            minLng: 37.3, maxLng: 37.9
          };
          
          const points = generateSimpleRoutePoints(bbox, run.distanceM / 1000);
          
          // Создаем GPX и загружаем через API
          const gpxContent = createGpxFromRoute({ name: `Route ${i + 1}` }, points);
          const tempDir = '/tmp';
          const gpxFilePath = path.join(tempDir, `route_${user.id}_${i}.gpx`);
          fs.writeFileSync(gpxFilePath, gpxContent);
          
          await uploadGpxWithCurl(user.id, gpxFilePath);
          fs.unlinkSync(gpxFilePath);
          
          totalTerritoriesCreated++;
          console.log(`  ✅ Маршрут ${i + 1} загружен`);
          
        } catch (error) {
          console.log(`  ❌ Ошибка загрузки маршрута ${i + 1}: ${error.message}`);
        }
      }
    }
    
    console.log(`\n🎉 Пересоздание завершено! Создано ${totalTerritoriesCreated} территорий`);
    
  } catch (error) {
    console.error('❌ Ошибка при пересоздании территорий:', error);
  } finally {
    await prisma.$disconnect();
  }
}

recreateTerritories();
