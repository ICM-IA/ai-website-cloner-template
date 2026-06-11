import { NextRequest, NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { generateReferralCode } from '@/lib/referral';
import { sendApprovalRequestEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  const { name, email, password, phone, advisorId, referredBy } = await req.json();

  if (!name || !email || !password || !advisorId) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: 'El email ya está registrado' }, { status: 409 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { id: advisorId } });
  if (!advisor) {
    return NextResponse.json({ error: 'Asesor no válido' }, { status: 400 });
  }

  const hashed = await hash(password, 12);
  const referralCode = generateReferralCode();

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashed,
      phone: phone ?? null,
      advisorId,
      referralCode,
      referredBy: referredBy ?? null,
    },
  });

  if (referredBy) {
    const referrer = await prisma.user.findUnique({ where: { referralCode: referredBy } });
    if (referrer) {
      await prisma.referral.create({
        data: { referrerId: referrer.id, referredId: user.id },
      });
    }
  }

  const baseUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:3000';
  const approveUrl = `${baseUrl}/api/advisor/approve?userId=${user.id}&action=approve`;
  const rejectUrl = `${baseUrl}/api/advisor/approve?userId=${user.id}&action=reject`;

  await sendApprovalRequestEmail({
    advisorEmail: advisor.email,
    advisorName: advisor.name,
    clientName: name,
    clientEmail: email,
    clientPhone: phone ?? 'No proporcionado',
    approveUrl,
    rejectUrl,
  });

  return NextResponse.json({ ok: true });
}
