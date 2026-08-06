import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcryptjs';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const password = await hash('Alan2026$', 12);
  const user = await prisma.user.upsert({
    where: { email: 'Alan@liongsc.com' },
    update: { password, status: 'ACTIVE', role: 'ADVISOR' },
    create: {
      name: 'Alan',
      email: 'Alan@liongsc.com',
      password,
      role: 'ADVISOR',
      status: 'ACTIVE',
      referralCode: 'LION-ALAN1',
    },
  });
  console.log('Usuario creado:', user.email, '| Rol:', user.role, '| Status:', user.status);
}

main().finally(() => prisma.$disconnect());
