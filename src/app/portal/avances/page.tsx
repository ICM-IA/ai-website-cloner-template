'use client';

import { useEffect, useState } from 'react';
import type { ProjectUpdate } from '@/types/portal';

export default function AvancesPage() {
  const [updates, setUpdates] = useState<ProjectUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/portal/updates')
      .then(r => r.json())
      .then(data => { setUpdates(data); setLoading(false); });
  }, []);

  if (loading) return <p style={{ color: '#888' }}>Cargando avances...</p>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Avances de Obra</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Actualizaciones de tus proyectos
      </p>

      {updates.length === 0 && (
        <div style={{ color: '#555', fontSize: 14, textAlign: 'center', padding: '48px 0' }}>
          Aún no hay avances publicados.
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {updates.map(u => (
          <div key={u.id} style={{
            background: '#161616',
            border: '1px solid #1e1e1e',
            borderRadius: 8,
            overflow: 'hidden',
          }}>
            {u.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={u.imageUrl} alt={u.title} style={{ width: '100%', maxHeight: 320, objectFit: 'cover' }} />
            )}
            <div style={{ padding: '20px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: '#C9922A', fontSize: 12, fontWeight: 600 }}>{u.projectName}</span>
                <span style={{ color: '#555', fontSize: 12 }}>
                  {new Date(u.createdAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px' }}>{u.title}</h2>
              {u.body && <p style={{ color: '#aaa', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{u.body}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
