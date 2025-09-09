import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

function parseKey(id: string) {
  const [latS, lonS] = id.split(',');
  const lat = Number(latS), lon = Number(lonS);
  if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  return null;
}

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
    const p = parseKey(r.h3Index);
    if (!p) {
      console.log(`⚠️  Skipping invalid key: ${r.h3Index}`);
      continue;
    }
    
    await prisma.hexCell.update({
      where: { h3Index: r.h3Index },
      data: { centroidLat: p.lat, centroidLon: p.lon }
    });
    updated++;
    
    if (updated % 10 === 0) {
      console.log(`Updated ${updated}/${rows.length}...`);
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
