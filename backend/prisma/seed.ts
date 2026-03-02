import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  await prisma.user.upsert({
    where: { email: 'sc@example.com' },
    update: {},
    create: {
      email: 'sc@example.com',
      passwordHash: hashedPassword,
      name: 'Test SC',
      role: 'SC'
    }
  });

  console.log('Seed data created');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());