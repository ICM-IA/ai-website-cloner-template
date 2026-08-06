import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const existing = await prisma.advisor.findUnique({ where: { email: 'alan@liongsc.com' } });
  if (existing) {
    console.log('Advisor Alan ya existe:', existing);
    return;
  }

  const advisor = await prisma.advisor.create({
    data: {
      name: 'Alan',
      email: 'alan@liongsc.com',
      phone: '',
      whatsapp: '',
    },
  });

  // Link the User record to this Advisor
  await prisma.user.updateMany({
    where: { email: 'alan@liongsc.com' },
    data: { advisorId: advisor.id },
  });

  console.log('Advisor creado:', advisor);
}

main().catch(console.error).finally(() => prisma.$disconnect());
