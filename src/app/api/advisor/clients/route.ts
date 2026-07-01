import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { hash } from 'bcryptjs';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email!.toLowerCase() } });
  if (!advisor) return NextResponse.json([], { status: 200 });

  const statusParam = req.nextUrl.searchParams.get('status');

  const clients = await prisma.user.findMany({
    where: {
      advisorId: advisor.id,
      ...(statusParam ? { status: statusParam as 'PENDING' | 'ACTIVE' | 'REJECTED' } : {}),
    },
    select: { id: true, name: true, email: true, phone: true, status: true, hobbies: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(clients.map(c => ({ ...c, createdAt: c.createdAt.toISOString() })));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email!.toLowerCase() } });
  if (!advisor) return NextResponse.json({ error: 'Asesor no encontrado' }, { status: 404 });

  const body = await req.json();
  const { name, email, phone, password } = body as { name: string; email: string; phone?: string; password: string };

  if (!name?.trim() || !email?.trim() || !password?.trim()) {
    return NextResponse.json({ error: 'Nombre, email y contraseña son requeridos' }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) return NextResponse.json({ error: 'El email ya está registrado' }, { status: 409 });

  const hashed = await hash(password, 10);
  const base = name.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '').slice(0, 10);
  const referralCode = `${base}${Date.now().toString(36).slice(-4)}`;

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim() || null,
      password: hashed,
      role: 'CLIENT',
      status: 'ACTIVE',
      advisorId: advisor.id,
      referralCode,
      hobbies: [],
    },
  });

  return NextResponse.json(
    { id: user.id, name: user.name, email: user.email },
    { status: 201 },
  );
}
