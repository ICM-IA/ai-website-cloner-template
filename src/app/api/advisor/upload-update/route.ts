import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { put } from '@vercel/blob';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email!.toLowerCase() } });
  if (!advisor) return NextResponse.json({ error: 'Asesor no encontrado' }, { status: 404 });

  const formData = await req.formData();
  const projectId = formData.get('projectId') as string;
  const title     = formData.get('title') as string;
  const body      = formData.get('body') as string | null;
  const file      = formData.get('image') as File | null;

  if (!projectId || !title) {
    return NextResponse.json({ error: 'Faltan campos' }, { status: 400 });
  }

  let imageUrl: string | null = null;

  if (file && file.size > 0) {
    const filename = `updates/${Date.now()}-${file.name.replace(/[^a-z0-9.\-_]/gi, '_')}`;
    const blob = await put(filename, file, { access: 'public' });
    imageUrl = blob.url;
  }

  const update = await prisma.update.create({
    data: { title, body: body || null, imageUrl, projectId, advisorId: advisor.id },
  });

  return NextResponse.json(update);
}
