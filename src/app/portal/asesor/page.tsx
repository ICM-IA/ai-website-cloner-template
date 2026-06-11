import Link from 'next/link';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export default async function AsesorPage() {
  const session = await auth();
  const advisor = session?.user.email
    ? await prisma.advisor.findUnique({ where: { email: session.user.email } })
    : null;

  const pending = advisor
    ? await prisma.user.count({ where: { advisorId: advisor.id, status: 'PENDING' } })
    : 0;
  const active = advisor
    ? await prisma.user.count({ where: { advisorId: advisor.id, status: 'ACTIVE' } })
    : 0;
  const openRefs = advisor
    ? await prisma.referral.count({
        where: { status: 'PENDING', referrer: { advisorId: advisor.id } },
      })
    : 0;

  const stats = [
    { label: 'Pendientes de aprobación', value: pending, href: '/portal/asesor/pendientes', color: '#e05c5c' },
    { label: 'Clientes activos', value: active, href: '/portal/asesor/clientes', color: '#4caf50' },
    { label: 'Referidos sin cerrar', value: openRefs, href: '/portal/asesor/referidos', color: '#C9922A' },
  ];

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Panel del Asesor</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Gestioná tus clientes, avances y documentos
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 40 }}>
        {stats.map(({ label, value, href, color }) => (
          <Link key={href} href={href} style={{ textDecoration: 'none' }}>
            <div style={{ background: '#161616', border: `1px solid ${color}44`, borderRadius: 8, padding: '20px 24px' }}>
              <p style={{ color: '#888', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', margin: '0 0 8px' }}>
                {label.toUpperCase()}
              </p>
              <p style={{ color, fontSize: 32, fontWeight: 700, margin: 0 }}>{value}</p>
            </div>
          </Link>
        ))}
      </div>

      <Link href="/portal/asesor/subir" style={{
        display: 'inline-block',
        background: '#C9922A', color: '#101010', border: 'none',
        borderRadius: 4, padding: '12px 24px', fontSize: 13, fontWeight: 700, textDecoration: 'none',
      }}>
        Subir avance o documento
      </Link>
    </div>
  );
}
