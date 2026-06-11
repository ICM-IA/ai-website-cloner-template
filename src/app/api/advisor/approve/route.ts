import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendWelcomeEmail, sendRejectionEmail } from '@/lib/email';

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId');
  const action = req.nextUrl.searchParams.get('action');

  if (!userId || !action) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { advisor: true },
  });

  if (!user) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });

  if (action === 'approve') {
    await prisma.user.update({ where: { id: userId }, data: { status: 'ACTIVE' } });
    await sendWelcomeEmail({ clientEmail: user.email, clientName: user.name });
    return NextResponse.redirect(new URL(`/portal/asesor/pendientes?approved=1`, process.env.NEXTAUTH_URL ?? req.url));
  }

  if (action === 'reject') {
    await prisma.user.update({ where: { id: userId }, data: { status: 'REJECTED' } });
    if (user.advisor) {
      await sendRejectionEmail({
        clientEmail: user.email,
        clientName: user.name,
        advisorName: user.advisor.name,
        advisorPhone: user.advisor.phone,
      });
    }
    return NextResponse.redirect(new URL(`/portal/asesor/pendientes?rejected=1`, process.env.NEXTAUTH_URL ?? req.url));
  }

  return NextResponse.json({ error: 'Acción no válida' }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const { userId, action } = await req.json();
  const url = new URL(req.url);
  url.searchParams.set('userId', userId);
  url.searchParams.set('action', action);
  return GET(new NextRequest(url.toString()));
}
