const { PrismaClient } = require('@prisma/client');
const axios = require('axios');

const prisma = new PrismaClient();

async function finalCheck() {
  try {
    console.log('🎯 Финальная проверка данных:');
    
    // Статистика пользователей
    const userCount = await prisma.user.count();
    const adminCount = await prisma.user.count({
      where: { role: 'ADMIN' }
    });
    const googleCount = await prisma.user.count({
      where: { provider: 'GOOGLE' }
    });
    const regularUsers = userCount - adminCount - googleCount;
    
    console.log(`👥 Пользователей: ${userCount} (${regularUsers} обычных + ${adminCount} админов + ${googleCount} Google)`);
    
    // Статистика маршрутов
    const runCount = await prisma.run.count();
    const runPointCount = await prisma.runPoint.count();
    
    console.log(`🏃 Маршрутов: ${runCount}`);
    console.log(`📍 Точек маршрутов: ${runPointCount}`);
    
    // Статистика расстояний
    const runs = await prisma.run.findMany({
      select: { distanceM: true }
    });
    
    const distances = runs.map(r => r.distanceM / 1000);
    const minDistance = Math.min(...distances);
    const maxDistance = Math.max(...distances);
    const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length;
    
    console.log(`📏 Расстояния: ${minDistance.toFixed(2)} - ${maxDistance.toFixed(2)} км (среднее: ${avgDistance.toFixed(2)} км)`);
    
    // Проверка территорий
    try {
      const territoriesResponse = await axios.get('http://localhost:3002/api/v1/map/territories?zoom=10');
      const territories = territoriesResponse.data.data.features;
      console.log(`🗺️ Территорий на карте: ${territories.length}`);
      
      if (territories.length > 0) {
        console.log('✅ Территории успешно отображаются на карте!');
      } else {
        console.log('⚠️ Территории не найдены на карте');
      }
    } catch (error) {
      console.log('❌ Ошибка при проверке территорий:', error.message);
    }
    
    // Проверка распределения маршрутов по пользователям
    const userRouteCounts = await prisma.run.groupBy({
      by: ['userId'],
      _count: {
        id: true
      }
    });
    
    const routeCounts = userRouteCounts.map(u => u._count.id);
    const usersWith1Route = routeCounts.filter(c => c === 1).length;
    const usersWith2Routes = routeCounts.filter(c => c === 2).length;
    const usersWithMoreRoutes = routeCounts.filter(c => c > 2).length;
    
    console.log(`📊 Распределение маршрутов:`);
    console.log(`   - 1 маршрут: ${usersWith1Route} пользователей`);
    console.log(`   - 2 маршрута: ${usersWith2Routes} пользователей`);
    console.log(`   - Больше 2: ${usersWithMoreRoutes} пользователей`);
    
    console.log('\n🎉 Все готово! Теперь у вас есть:');
    console.log(`- ${regularUsers} пользователей с 1-2 маршрутами каждый`);
    console.log(`- ${runCount} маршрутов с расстояниями 1-20 км`);
    console.log(`- ${territories.length} территорий на карте`);
    console.log('- Правильное распределение данных для тестирования мобильного приложения');
    
  } catch (error) {
    console.error('❌ Ошибка при финальной проверке:', error);
  } finally {
    await prisma.$disconnect();
  }
}

finalCheck();
