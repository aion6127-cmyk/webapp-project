import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Задай нужный размер окна вокруг Вильнюса (пример bbox):
const WEST = 25.10, SOUTH = 54.60, EAST = 25.40, NORTH = 54.80;

// Генерируем H3 индексы для тестовых гексов
function generateH3Indexes(n = 50) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    const lon = WEST + Math.random() * (EAST - WEST);
    const lat = SOUTH + Math.random() * (NORTH - SOUTH);
    
    // Генерируем H3 индекс (упрощенно - используем координаты как основу)
    const h3Index = `8${Math.floor(lon * 1000000)}${Math.floor(lat * 1000000)}${i.toString().padStart(6, '0')}`;
    
    const baseCost = Math.floor(Math.random() * 200) + 50; // 50-250
    const controlScore = Math.floor(Math.random() * 100); // 0-99
    const flags = {
      bonus: Math.random() > 0.7,
      safeZone: Math.random() > 0.8,
      special: Math.random() > 0.9
    };
    
    arr.push({ 
      h3Index, 
      baseCost, 
      controlScore, 
      flags
    });
  }
  return arr;
}

async function main() {
  console.log('🌱 Starting seed...');
  
  // Очищаем существующие данные
  console.log('🧹 Cleaning existing data...');
  await prisma.claim.deleteMany();
  await prisma.hexEvent.deleteMany();
  await prisma.hexCell.deleteMany();
  
  // Генерируем тестовые гексы
  const hexCells = generateH3Indexes(80);
  
  console.log(`📦 Creating ${hexCells.length} hex cells...`);
  
  await prisma.$transaction(
    hexCells.map((hex) =>
      prisma.hexCell.create({
        data: {
          h3Index: hex.h3Index,
          baseCost: hex.baseCost,
          controlScore: hex.controlScore,
          flags: hex.flags,
          updatedAt: new Date()
        },
      }),
    ),
    { timeout: 120000 },
  );

  console.log('✅ Seed complete! Created hex cells:');
  console.log(`   - Total: ${hexCells.length}`);
  console.log(`   - Average cost: ${Math.round(hexCells.reduce((sum, h) => sum + h.baseCost, 0) / hexCells.length)}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
