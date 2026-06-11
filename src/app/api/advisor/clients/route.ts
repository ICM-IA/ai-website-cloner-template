import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email! } });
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
