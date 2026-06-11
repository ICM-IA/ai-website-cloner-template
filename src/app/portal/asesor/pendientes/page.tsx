'use client';

import { useEffect, useState } from 'react';

type PendingClient = { id: string; name: string; email: string; phone: string | null; createdAt: string };

export default function PendientesPage() {
  const [clients, setClients] = useState<PendingClient[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const data = await fetch('/api/advisor/clients?status=PENDING').then(r => r.json());
    setClients(data);
    setLoading(false);
  }

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { load(); }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function act(userId: string, action: 'approve' | 'reject') {
    await fetch('/api/advisor/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, action }),
    });
    load();
  }

  if (loading) return <p style={{ color: '#888' }}>Cargando...</p>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Pendientes de aprobación</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        {clients.length} solicitudes esperando
      </p>

      {clients.length === 0 && (
        <p style={{ color: '#555', fontSize: 14 }}>No hay solicitudes pendientes.</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {clients.map(c => (
          <div key={c.id} style={{
            background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8,
            padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 20,
          }}>
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 600, margin: '0 0 2px' }}>{c.name}</p>
              <p style={{ color: '#888', fontSize: 12, margin: 0 }}>
                {c.email} {c.phone ? `· ${c.phone}` : ''}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => act(c.id, 'approve')}
                style={{
                  background: '#4caf50', color: '#fff', border: 'none',
                  borderRadius: 4, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                }}
              >
                Aprobar
              </button>
              <button
                onClick={() => act(c.id, 'reject')}
                style={{
                  background: 'none', color: '#e05c5c', border: '1px solid #e05c5c',
                  borderRadius: 4, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                }}
              >
                Rechazar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
