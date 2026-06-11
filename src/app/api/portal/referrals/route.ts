import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { referralCode: true },
  });

  const referrals = await prisma.referral.findMany({
    where: { referrerId: session.user.id },
    orderBy: { createdAt: 'desc' },
  });

  const referred = await prisma.user.findMany({
    where: { id: { in: referrals.map(r => r.referredId) } },
    select: { id: true, name: true },
  });

  const nameMap = Object.fromEntries(referred.map(u => [u.id, u.name]));

  const total = referrals
    .filter(r => r.status === 'CLOSED' || r.status === 'REWARDED')
    .reduce((sum, r) => sum + (r.reward ?? 500), 0);

  return NextResponse.json({
    referralCode: user?.referralCode,
    total,
    referrals: referrals.map(r => ({
      id: r.id,
      referredName: nameMap[r.referredId] ?? 'Desconocido',
      status: r.status,
      reward: r.reward,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}
