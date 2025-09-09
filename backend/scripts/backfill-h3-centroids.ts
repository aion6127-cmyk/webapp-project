import { PrismaClient } from '@prisma/client';
import { cellToLatLng } from 'h3-js';
const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Finding hexes without centroids...');
  
  const rows = await prisma.hexCell.findMany({
    where: {
      OR: [
        { centroidLat: null },
        { centroidLon: null }
      ]
    },
    select: { h3Index: true, centroidLat: true, centroidLon: true }
  });

  console.log(`Found ${rows.length} hexes without centroids`);

  let updated = 0;
  for (const r of rows) {
    try {
      // Проверяем, является ли h3Index валидным H3 индексом
      if (r.h3Index.length > 10 && !r.h3Index.includes(',')) {
        // Это H3 индекс, вычисляем центроид
        const [lat, lon] = cellToLatLng(r.h3Index);
        
        await prisma.hexCell.update({
          where: { h3Index: r.h3Index },
          data: { centroidLat: lat, centroidLon: lon }
        });
        updated++;
        
        if (updated % 10 === 0) {
          console.log(`Updated ${updated}/${rows.length}...`);
        }
      } else if (r.h3Index.includes(',')) {
        // Это координаты в формате "lat,lon", парсим
        const [latS, lonS] = r.h3Index.split(',');
        const lat = Number(latS), lon = Number(lonS);
        
        if (Number.isFinite(lat) && Number.isFinite(lon)) {
          await prisma.hexCell.update({
            where: { h3Index: r.h3Index },
            data: { centroidLat: lat, centroidLon: lon }
          });
          updated++;
        } else {
          console.log(`⚠️  Invalid coordinate format: ${r.h3Index}`);
        }
      } else {
        console.log(`⚠️  Unknown format: ${r.h3Index}`);
      }
    } catch (error) {
      console.log(`⚠️  Error processing ${r.h3Index}: ${(error as Error).message}`);
    }
  }

  console.log(`✅ Backfill complete. Updated: ${updated}/${rows.length}`);
  
  // Проверяем результат
  const total = await prisma.hexCell.count();
  const withCentroids = await prisma.hexCell.count({
    where: {
      AND: [
        { centroidLat: { not: null } },
        { centroidLon: { not: null } }
      ]
    }
  });
  
  console.log(`📊 Total hexes: ${total}, with centroids: ${withCentroids}`);
}

main().finally(() => prisma.$disconnect());
