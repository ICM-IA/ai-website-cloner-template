import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const userId = req.nextUrl.searchParams.get('userId');
  if (!userId) return NextResponse.json([], { status: 200 });

  const projects = await prisma.project.findMany({
    where: { userId },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const body = await req.json();
  const { userId, name, country, city, status, totalAmount } = body as {
    userId: string;
    name: string;
    country: string;
    city: string;
    status: string;
    totalAmount: number;
  };

  if (!userId || !name || !country || !city || !status || totalAmount == null) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }

  // Verify client belongs to this advisor
  const advisor = await prisma.advisor.findUnique({
    where: { email: session.user.email!.toLowerCase() },
  });
  if (!advisor) return NextResponse.json({ error: 'Asesor no encontrado' }, { status: 404 });

  const client = await prisma.user.findFirst({
    where: { id: userId, advisorId: advisor.id },
  });
  if (!client) return NextResponse.json({ error: 'Cliente no pertenece a este asesor' }, { status: 403 });

  const project = await prisma.project.create({
    data: { name, country, city, status, totalAmount: Number(totalAmount), userId },
  });

  return NextResponse.json(project, { status: 201 });
}
