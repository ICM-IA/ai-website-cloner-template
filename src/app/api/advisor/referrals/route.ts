import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { sendReferralRewardEmail } from '@/lib/email';

export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email! } });
  if (!advisor) return NextResponse.json([]);

  const referrals = await prisma.referral.findMany({
    where: { referrer: { advisorId: advisor.id } },
    include: {
      referrer: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const referred = await prisma.user.findMany({
    where: { id: { in: referrals.map(r => r.referredId) } },
    select: { id: true, name: true },
  });
  const nameMap = Object.fromEntries(referred.map(u => [u.id, u.name]));

  return NextResponse.json(referrals.map(r => ({
    id: r.id,
    referrerName: r.referrer.name,
    referrerEmail: r.referrer.email,
    referredName: nameMap[r.referredId] ?? 'Desconocido',
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  })));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const { referralId } = await req.json();
  const REWARD = 500;

  const referral = await prisma.referral.update({
    where: { id: referralId },
    data: { status: 'CLOSED', reward: REWARD, closedAt: new Date() },
    include: { referrer: { select: { name: true, email: true } } },
  });

  const referred = await prisma.user.findUnique({ where: { id: referral.referredId }, select: { name: true } });

  await sendReferralRewardEmail({
    clientEmail: referral.referrer.email,
    clientName: referral.referrer.name,
    referredName: referred?.name ?? 'tu referido',
    reward: REWARD,
  });

  return NextResponse.json({ ok: true });
}
