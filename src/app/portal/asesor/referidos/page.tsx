'use client';

import { useEffect, useState } from 'react';

type Referral = { id: string; referrerName: string; referredName: string; status: string; createdAt: string };

export default function AsesorReferidosPage() {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const data = await fetch('/api/advisor/referrals').then(r => r.json());
    setReferrals(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { load(); }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function close(referralId: string) {
    await fetch('/api/advisor/referrals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referralId }),
    });
    load();
  }

  if (loading) return <p style={{ color: '#888' }}>Cargando...</p>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Gestión de referidos</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Marcá los referidos que cerraron una operación
      </p>

      {referrals.length === 0 && <p style={{ color: '#555' }}>Sin referidos registrados.</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {referrals.map(r => (
          <div key={r.id} style={{
            background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8,
            padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16,
          }}>
            <div style={{ flex: 1 }}>
              <p style={{ margin: '0 0 2px', fontWeight: 600, fontSize: 14 }}>
                {r.referrerName} <span style={{ color: '#555', fontWeight: 400 }}>refirió a</span> {r.referredName}
              </p>
            </div>
            {r.status === 'PENDING' ? (
              <button
                onClick={() => close(r.id)}
                style={{
                  background: '#C9922A', color: '#101010', border: 'none',
                  borderRadius: 4, padding: '7px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                }}
              >
                Marcar como cerrado
              </button>
            ) : (
              <span style={{ color: '#4caf50', fontSize: 12, fontWeight: 600 }}>✓ Cerrado</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
