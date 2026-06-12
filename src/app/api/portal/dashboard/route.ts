import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const clientId = req.nextUrl.searchParams.get('clientId');
  const userId = (session.user.role === 'ADVISOR' && clientId) ? clientId : session.user.id;

  const [user, projects, recentUpdates, recentDocs, referralsData] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        hobbies: true,
        referralCode: true,
        advisor: { select: { name: true, email: true } },
      },
    }),
    prisma.project.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.update.findMany({
      where: { project: { userId } },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    prisma.document.findMany({
      where: { project: { userId } },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    prisma.referral.findMany({ where: { referrerId: userId } }),
  ]);

  const closed = referralsData.filter(r => r.status !== 'PENDING').length;
  const pending = referralsData.filter(r => r.status === 'PENDING').length;
  const total = referralsData.reduce((sum, r) => sum + (r.reward ?? 0), 0);

  return NextResponse.json({
    projects: projects.map(p => ({ ...p, createdAt: p.createdAt.toISOString() })),
    recentUpdates: recentUpdates.map(u => ({
      id: u.id, title: u.title, advisorId: u.advisorId,
      projectName: u.project.name, createdAt: u.createdAt.toISOString(),
    })),
    recentDocs: recentDocs.map(d => ({
      id: d.id, name: d.name, type: d.type, fileUrl: d.fileUrl, projectName: d.project.name,
    })),
    referrals: { code: user?.referralCode ?? '', closed, pending, total },
    hobbies: user?.hobbies ?? [],
    advisor: user?.advisor ?? null,
  });
}
