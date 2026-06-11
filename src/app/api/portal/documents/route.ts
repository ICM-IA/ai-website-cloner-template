import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const docs = await prisma.document.findMany({
    where: { project: { userId: session.user.id } },
    include: { project: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(docs.map(d => ({
    id: d.id,
    name: d.name,
    fileUrl: d.fileUrl,
    type: d.type,
    projectId: d.projectId,
    projectName: d.project.name,
    createdAt: d.createdAt.toISOString(),
  })));
}
