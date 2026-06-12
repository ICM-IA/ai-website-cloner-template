import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const clientId = req.nextUrl.searchParams.get('clientId');
  const userId = (session.user.role === 'ADVISOR' && clientId) ? clientId : session.user.id;

  const projects = await prisma.project.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(projects.map(p => ({ ...p, createdAt: p.createdAt.toISOString() })));
}
