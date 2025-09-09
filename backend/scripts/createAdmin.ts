import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

(async () => {
  try {
    const email = 'insperative@yandex.ru';
    const password = 'qwerty';

    console.log('Creating admin user:', email);

    const hash = await bcrypt.hash(password, 12);

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        role: 'ADMIN',
        passwordHash: hash,
        provider: 'local'
      },
      create: {
        email,
        nickname: `admin_${Date.now()}`,
        role: 'ADMIN',
        passwordHash: hash,
        provider: 'local'
      }
    });

    console.log('✅ Admin user created/updated successfully!');
    console.log('ID:', user.id);
    console.log('Email:', user.email);
    console.log('Role:', user.role);
    console.log('');
    console.log('You can now login to admin panel with:');
    console.log('Email:', email);
    console.log('Password:', password);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error);
    process.exit(1);
  }
})();

