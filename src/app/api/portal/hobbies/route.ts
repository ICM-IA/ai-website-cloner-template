import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { hobbies: true },
  });

  return NextResponse.json({ hobbies: user?.hobbies ?? [] });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { hobbies } = await req.json();
  if (!Array.isArray(hobbies)) return NextResponse.json({ error: 'Formato inválido' }, { status: 400 });

  await prisma.user.update({
    where: { id: session.user.id },
    data: { hobbies },
  });

  return NextResponse.json({ ok: true });
}
