'use client';

import { useEffect, useState } from 'react';

type Client = { id: string; name: string; email: string; phone: string | null; status: string; hobbies: string[]; createdAt: string };

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/advisor/clients')
      .then(r => r.json())
      .then(data => { setClients(data); setLoading(false); });
  }, []);

  if (loading) return <p style={{ color: '#888' }}>Cargando...</p>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Mis clientes</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>{clients.length} clientes</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {clients.map(c => (
          <div key={c.id} style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '16px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <p style={{ fontWeight: 600, margin: 0 }}>{c.name}</p>
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4,
                    background: c.status === 'ACTIVE' ? 'rgba(76,175,80,0.15)' : 'rgba(201,146,42,0.15)',
                    color: c.status === 'ACTIVE' ? '#4caf50' : '#C9922A',
                  }}>
                    {c.status === 'ACTIVE' ? 'ACTIVO' : 'PENDIENTE'}
                  </span>
                </div>
                <p style={{ color: '#888', fontSize: 12, margin: 0 }}>
                  {c.email} {c.phone ? `· ${c.phone}` : ''}
                </p>
              </div>
              {c.phone && (
                <a
                  href={`https://wa.me/${c.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ background: '#25D366', color: '#fff', borderRadius: 4, padding: '6px 14px', fontSize: 11, fontWeight: 600, textDecoration: 'none' }}
                >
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
    </div>
  );
}
