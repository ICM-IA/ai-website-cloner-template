'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import ClientSelector from '@/components/portal/ClientSelector';

const STATUS_LABEL: Record<string, string> = {
  signed: 'Contrato firmado',
  in_progress: 'En proceso',
  delivered: 'Entregado',
};
const STATUS_COLOR: Record<string, string> = {
  signed: '#4caf50',
  in_progress: '#4a9eff',
  delivered: '#C9922A',
};
const DOC_ICON: Record<string, string> = {
  contrato: '📋', comprobante: '🧾', escritura: '🏛️', otro: '📄',
};

type DashboardData = {
  projects: { id: string; name: string; city: string; country: string; status: string; totalAmount: number }[];
  recentUpdates: { id: string; title: string; advisorId: string; projectName: string; createdAt: string }[];
  recentDocs: { id: string; name: string; type: string; fileUrl: string; projectName: string }[];
  referrals: { code: string; closed: number; pending: number; total: number };
  hobbies: string[];
  advisor: { name: string; email: string } | null;
};

function initials(name: string) {
  return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Hace 1 día';
  if (days < 7) return `Hace ${days} días`;
  if (days < 14) return 'Hace 1 semana';
  return `Hace ${Math.floor(days / 7)} semanas`;
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const clientId = searchParams.get('clientId') ?? '';
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    const url = clientId ? `/api/portal/dashboard?clientId=${clientId}` : '/api/portal/dashboard';
    fetch(url).then(r => r.json()).then(setData);
  }, [clientId]);

  if (!data) return <p style={{ color: '#888', padding: '40px 0' }}>Cargando...</p>;

  const referralUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/r/${data.referrals.code}`
    : `/r/${data.referrals.code}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Mis proyectos */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#C9922A' }}>🏗️ Mis proyectos</h2>
          <Link href="/portal/proyectos" style={{ color: '#555', fontSize: 12, textDecoration: 'none' }}>Ver todos →</Link>
        </div>
        {data.projects.length === 0 ? (
          <div style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '24px', color: '#555', fontSize: 13, textAlign: 'center' }}>
            Aún no hay proyectos asignados.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.projects.map(p => (
              <div key={p.id} style={{
                background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8,
                padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <div>
                  <p style={{ margin: '0 0 4px', fontWeight: 700, fontSize: 15 }}>{p.name}</p>
                  <p style={{ margin: 0, color: '#666', fontSize: 12 }}>{p.city} · {p.country}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: '0 0 6px', color: '#C9922A', fontWeight: 700, fontSize: 16 }}>
                    USD {p.totalAmount.toLocaleString('es-AR')}
                  </p>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    background: (STATUS_COLOR[p.status] ?? '#888') + '22',
                    color: STATUS_COLOR[p.status] ?? '#888',
                    fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 12,
                  }}>
                    {p.status === 'signed' && '✓ '}{STATUS_LABEL[p.status] ?? p.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Grid 2 col */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>

        {/* Últimos avances */}
        <section style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#C9922A' }}>📸 Últimos avances</h2>
            <Link href="/portal/avances" style={{ color: '#555', fontSize: 12, textDecoration: 'none' }}>Ver todos →</Link>
          </div>
          {data.recentUpdates.length === 0 ? (
            <p style={{ color: '#555', fontSize: 13, margin: 0 }}>Sin avances publicados.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {data.recentUpdates.map(u => (
                <div key={u.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 4, background: '#1e1e1e',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 16,
                  }}>🖼️</div>
                  <div>
                    <p style={{ margin: '0 0 2px', fontSize: 13, fontWeight: 600 }}>{u.title}</p>
                    <p style={{ margin: 0, color: '#666', fontSize: 11 }}>
                      {timeAgo(u.createdAt)} · {u.projectName}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Documentos */}
        <section style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#C9922A' }}>📄 Documentos</h2>
            <Link href="/portal/documentos" style={{ color: '#555', fontSize: 12, textDecoration: 'none' }}>Ver todos →</Link>
          </div>
          {data.recentDocs.length === 0 ? (
            <p style={{ color: '#555', fontSize: 13, margin: 0 }}>Sin documentos disponibles.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.recentDocs.map(d => (
                <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span style={{ fontSize: 18 }}>{DOC_ICON[d.type] ?? '📄'}</span>
                    <div>
                      <p style={{ margin: '0 0 1px', fontSize: 13, fontWeight: 600 }}>{d.name}</p>
                      <p style={{ margin: 0, color: '#666', fontSize: 11 }}>{d.projectName}</p>
                    </div>
                  </div>
                  <a href={d.fileUrl} target="_blank" rel="noreferrer" style={{ color: '#C9922A', fontSize: 11, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                    ↓ PDF
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Referidos */}
        <section style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#C9922A' }}>🤝 Mi plan de referidos</h2>
            <Link href="/portal/referidos" style={{ color: '#555', fontSize: 12, textDecoration: 'none' }}>Ver más →</Link>
          </div>
          <p style={{ color: '#666', fontSize: 12, margin: '0 0 16px' }}>Ganás USD 500 por cada referido que cierre</p>
          <div style={{ display: 'flex', gap: 20, marginBottom: 16 }}>
            <div style={{ textAlign: 'center' }}>
              <p style={{ margin: '0 0 2px', fontSize: 24, fontWeight: 700, color: '#efefef' }}>{data.referrals.closed}</p>
              <p style={{ margin: 0, fontSize: 11, color: '#666' }}>cerrado{data.referrals.closed !== 1 ? 's' : ''}</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ margin: '0 0 2px', fontSize: 24, fontWeight: 700, color: '#efefef' }}>{data.referrals.pending}</p>
              <p style={{ margin: 0, fontSize: 11, color: '#666' }}>en proceso</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ margin: '0 0 2px', fontSize: 24, fontWeight: 700, color: '#4caf50' }}>
                ${data.referrals.total.toLocaleString('es-AR')}
              </p>
              <p style={{ margin: 0, fontSize: 11, color: '#666' }}>ganados</p>
            </div>
          </div>
          <div style={{ background: '#0d0d0d', border: '1px solid #2a2a2a', borderRadius: 4, padding: '8px 12px' }}>
            <p style={{ margin: 0, color: '#C9922A', fontSize: 12, fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              🔗 {referralUrl}
            </p>
          </div>
        </section>

        {/* Regalo */}
        <section style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#C9922A' }}>🎁 Mi regalo de fidelización</h2>
            <Link href="/portal/regalo" style={{ color: '#555', fontSize: 12, textDecoration: 'none' }}>Ver más →</Link>
          </div>
          <p style={{ color: '#666', fontSize: 12, margin: '0 0 14px' }}>Contanos tus hobbies para personalizarlo</p>
          {data.hobbies.length === 0 ? (
            <Link href="/portal/regalo" style={{
              display: 'inline-block', background: 'rgba(201,146,42,0.15)', color: '#C9922A',
              fontSize: 12, fontWeight: 600, padding: '8px 16px', borderRadius: 6, textDecoration: 'none',
            }}>
              + Agregar hobbies
            </Link>
          ) : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {data.hobbies.map(h => (
                  <span key={h} style={{
                    background: 'rgba(201,146,42,0.15)', color: '#C9922A',
                    fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 20,
                  }}>
                    {h}
                  </span>
                ))}
                <Link href="/portal/regalo" style={{
                  background: '#1e1e1e', color: '#888', fontSize: 12, fontWeight: 600,
                  padding: '5px 12px', borderRadius: 20, textDecoration: 'none',
                }}>
                  + Agregar
                </Link>
              </div>
              <div style={{ background: '#0d0d0d', border: '1px solid #2a2a2a', borderRadius: 6, padding: '10px 14px' }}>
                <p style={{ margin: 0, color: '#4caf50', fontSize: 12, fontWeight: 600 }}>
                  ✓ Regalo en camino — te avisamos pronto
                </p>
              </div>
            </>
          )}
        </section>

      </div>

      {/* Asesor */}
      {data.advisor && (
        <section style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 40, height: 40, borderRadius: '50%', background: 'rgba(201,146,42,0.15)',
            color: '#C9922A', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            {initials(data.advisor.name)}
          </div>
          <div>
            <p style={{ margin: '0 0 2px', fontSize: 11, color: '#666', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Tu asesor</p>
            <p style={{ margin: '0 0 1px', fontSize: 14, fontWeight: 600 }}>{data.advisor.name}</p>
            <p style={{ margin: 0, fontSize: 12, color: '#666' }}>{data.advisor.email}</p>
          </div>
        </section>
      )}

    </div>
  );
}

export default function PortalDashboard() {
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Bienvenido a tu portal</h1>
      <p style={{ color: '#888', fontSize: 13, margin: '0 0 24px' }}>Resumen de tus inversiones y actividad reciente</p>
      <ClientSelector />
      <Suspense fallback={<p style={{ color: '#888' }}>Cargando...</p>}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
