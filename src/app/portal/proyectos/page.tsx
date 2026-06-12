'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ClientSelector from '@/components/portal/ClientSelector';
import type { ClientProject } from '@/types/portal';

const STATUS_LABEL: Record<string, string> = {
  signed: 'Contrato firmado',
  in_progress: 'En proceso',
  delivered: 'Entregado',
};

const STATUS_COLOR: Record<string, string> = {
  signed: '#C9922A',
  in_progress: '#4a9eff',
  delivered: '#4caf50',
};

function ProyectosContent() {
  const searchParams = useSearchParams();
  const clientId = searchParams.get('clientId') ?? '';
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const url = clientId ? `/api/portal/projects?clientId=${clientId}` : '/api/portal/projects';
    fetch(url)
      .then(r => r.json())
      .then(data => { setProjects(data); setLoading(false); });
  }, [clientId]);

  if (loading) return <p style={{ color: '#888' }}>Cargando proyectos...</p>;

  return (
    <>
      {projects.length === 0 && (
        <div style={{ color: '#555', fontSize: 14, textAlign: 'center', padding: '48px 0' }}>
          Aún no hay proyectos asignados.
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
        {projects.map(p => (
          <div key={p.id} style={{
            background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px 24px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#efefef' }}>{p.name}</h2>
              <span style={{
                background: (STATUS_COLOR[p.status] ?? '#888') + '22',
                color: STATUS_COLOR[p.status] ?? '#888',
                fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 12, whiteSpace: 'nowrap',
              }}>
                {STATUS_LABEL[p.status] ?? p.status}
              </span>
            </div>
            <p style={{ color: '#888', fontSize: 13, margin: '0 0 16px' }}>{p.city}, {p.country}</p>
            <p style={{ color: '#C9922A', fontSize: 20, fontWeight: 700, margin: 0 }}>
              USD {p.totalAmount.toLocaleString('es-AR')}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

export default function ProyectosPage() {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Mis Proyectos</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 24px' }}>Resumen de tus inversiones activas</p>
      <ClientSelector />
      <Suspense fallback={<p style={{ color: '#888' }}>Cargando...</p>}>
        <ProyectosContent />
      </Suspense>
    </div>
  );
}
