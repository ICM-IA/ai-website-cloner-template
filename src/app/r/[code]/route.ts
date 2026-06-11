import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  return NextResponse.redirect(
    new URL(`/registro?ref=${code}`, process.env.NEXTAUTH_URL ?? 'http://localhost:3000')
  );
}
