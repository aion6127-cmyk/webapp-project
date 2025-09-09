import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

(async () => {
  try {
    const email = process.env.ADMIN_SEED_EMAIL!;
    const pass = process.env.ADMIN_SEED_PASSWORD!;
    
    if (!email || !pass) {
      console.error('ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set in .env');
      process.exit(1);
    }

    console.log('Creating admin user:', email);
    
    const hash = await bcrypt.hash(pass, 12);
    
    const user = await prisma.user.upsert({
      where: { email },
      update: { 
        role: 'ADMIN', 
        passwordHash: hash, 
        provider: 'local', 
        providerId: null 
      },
      create: { 
        email, 
        nickname: `admin_${Date.now()}`, // временный nickname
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
    console.log('Password:', pass);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error);
    process.exit(1);
  }
})();
