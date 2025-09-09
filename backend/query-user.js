const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    // Find user
    const user = await prisma.user.findFirst({
      where: {
        email: 'insperative@yandex.ru'
      }
    });
    console.log('User:', user);

    if (user) {
      // Find routes for this user
      const routes = await prisma.run.findMany({
        where: {
          userId: user.id
        },
        include: {
          _count: {
            select: {
              points: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
      
      console.log(`Found ${routes.length} routes for user ${user.id}`);
      
      routes.forEach(route => {
        console.log(`Route ${route.id}: ${route.distanceM}m, points: ${route._count.points}, status: ${route.status}`);
      });
      
      // Check a specific route's points if any exist
      if (routes.length > 0) {
        const firstRoute = routes[0];
        const points = await prisma.runPoint.findMany({
          where: {
            runId: firstRoute.id
          },
          take: 5
        });
        
        console.log(`First 5 points of route ${firstRoute.id}:`);
        console.log(points);
      }
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
