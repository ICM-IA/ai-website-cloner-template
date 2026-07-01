'use client';

import { useEffect, useState } from 'react';

type Client = {
  id: string; name: string; email: string;
  phone: string | null; status: string; hobbies: string[]; createdAt: string;
};

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const data = await fetch('/api/advisor/clients').then(r => r.json());
    setClients(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function act(userId: string, action: 'approve' | 'reject') {
    await fetch('/api/advisor/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, action }),
    });
    load();
  }

  if (loading) return <p style={{ color: '#888' }}>Cargando...</p>;

  const active = clients.filter(c => c.status === 'ACTIVE');
  const pending = clients.filter(c => c.status === 'PENDING');

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Mis clientes</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        {active.length} activos · {pending.length} pendientes
      </p>

      {pending.length > 0 && (
        <>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: '#C9922A', letterSpacing: '0.06em', margin: '0 0 12px' }}>
            🕐 PENDIENTES DE APROBACIÓN
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32 }}>
            {pending.map(c => (
              <div key={c.id} style={{
                background: '#161616', border: '1px solid rgba(201,146,42,0.2)', borderRadius: 8,
                padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16,
              }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 600, margin: '0 0 2px' }}>{c.name}</p>
                  <p style={{ color: '#888', fontSize: 12, margin: 0 }}>
                    {c.email}{c.phone ? ` · ${c.phone}` : ''}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => act(c.id, 'approve')} style={{
                    background: '#4caf50', color: '#fff', border: 'none',
                    borderRadius: 4, padding: '7px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}>
                    Aprobar
                  </button>
                  <button onClick={() => act(c.id, 'reject')} style={{
                    background: 'none', color: '#e05c5c', border: '1px solid #e05c5c',
                    borderRadius: 4, padding: '7px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}>
                    Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 style={{ fontSize: 14, fontWeight: 700, color: '#888', letterSpacing: '0.06em', margin: '0 0 12px' }}>
        CLIENTES ACTIVOS
      </h2>
      {active.length === 0 ? (
        <p style={{ color: '#555', fontSize: 14 }}>No hay clientes activos aún.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {active.map(c => (
            <div key={c.id} style={{
              background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '16px 20px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div>
                  <p style={{ fontWeight: 600, margin: '0 0 2px' }}>{c.name}</p>
                  <p style={{ color: '#888', fontSize: 12, margin: 0 }}>
                    {c.email}{c.phone ? ` · ${c.phone}` : ''}
                  </p>
                </div>
                {c.phone && (
                  <a href={`https://wa.me/${c.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"
                    style={{ background: '#25D366', color: '#fff', borderRadius: 4, padding: '6px 14px', fontSize: 11, fontWeight: 600, textDecoration: 'none' }}>
                    WhatsApp
                  </a>
                )}
              </div>
              {c.hobbies.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  <span style={{ color: '#888', fontSize: 11 }}>Hobbies:</span>
                  {c.hobbies.map(h => (
                    <span key={h} style={{ background: '#1e1e1e', color: '#C9922A', fontSize: 11, padding: '2px 10px', borderRadius: 12 }}>{h}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
