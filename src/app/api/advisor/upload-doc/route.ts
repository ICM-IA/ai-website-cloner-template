import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const formData = await req.formData();
  const projectId = formData.get('projectId') as string;
  const name      = formData.get('name') as string;
  const type      = formData.get('type') as string;
  const file      = formData.get('file') as File | null;

  if (!projectId || !name || !type || !file) {
    return NextResponse.json({ error: 'Faltan campos' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const uploadDir = join(process.cwd(), 'public', 'uploads', 'docs');
  await mkdir(uploadDir, { recursive: true });
  const filename = `${Date.now()}-${file.name.replace(/[^a-z0-9.\-_]/gi, '_')}`;
  await writeFile(join(uploadDir, filename), buffer);

  const doc = await prisma.document.create({
    data: { name, type, fileUrl: `/uploads/docs/${filename}`, projectId },
  });

  return NextResponse.json(doc);
}
