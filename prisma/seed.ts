import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const advisors = [
    { name: 'Pedro Vence', email: 'pedro@liongsc.com', phone: '+5491127531867', whatsapp: '5491127531867' },
    { name: 'Andrés Elorza', email: 'andres.elorza@liongsc.com', phone: '+5492234472082', whatsapp: '5492234472082' },
    { name: 'Victoria Moviglia', email: 'victoria@liongsc.com', phone: '+5491176119732', whatsapp: '5491176119732' },
    { name: 'Gisela Arana', email: 'gisela@liongsc.com', phone: '+5492267631853', whatsapp: '5492267631853' },
    { name: 'Daiana Costa', email: 'daiana@liongsc.com', phone: '+5492234237868', whatsapp: '5492234237868' },
    { name: 'Lorenzo Guevara', email: 'lorenzo@liongsc.com', phone: '+5491136488686', whatsapp: '5491136488686' },
    { name: 'Nilda Gauna', email: 'ngrealestatefinances@gmail.com', phone: '+541157442123', whatsapp: '541157442123' },
  ];

  for (const a of advisors) {
    await prisma.advisor.upsert({ where: { email: a.email }, update: {}, create: a });
  }
  console.log('Advisors seeded');
}

main().finally(() => prisma.$disconnect());
