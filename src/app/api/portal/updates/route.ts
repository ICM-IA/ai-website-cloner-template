import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const clientId = req.nextUrl.searchParams.get('clientId');
  const userId = (session.user.role === 'ADVISOR' && clientId) ? clientId : session.user.id;

  const updates = await prisma.update.findMany({
    where: { project: { userId } },
    include: { project: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(updates.map(u => ({
    id: u.id, title: u.title, body: u.body, imageUrl: u.imageUrl,
    projectId: u.projectId, projectName: u.project.name,
    createdAt: u.createdAt.toISOString(),
  })));
}
