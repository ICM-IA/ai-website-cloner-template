'use client';

import { useEffect, useState } from 'react';
import type { ReferralSummary } from '@/types/portal';

type ReferralsData = {
  referralCode: string;
  total: number;
  referrals: ReferralSummary[];
};

const LEVEL_THRESHOLDS = [
  { min: 3, label: '🥇 Embajador', color: '#FFD700' },
  { min: 1, label: '🥈 Socio', color: '#C0C0C0' },
  { min: 0, label: '🥉 Inversor', color: '#CD7F32' },
];

function getLevel(closed: number) {
  return LEVEL_THRESHOLDS.find(l => closed >= l.min) ?? LEVEL_THRESHOLDS[2];
}

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'En proceso',
  CLOSED: 'Cerrado',
  REWARDED: 'Recompensado',
};

export default function ReferidosPage() {
  const [data, setData] = useState<ReferralsData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/portal/referrals').then(r => r.json()).then(setData);
  }, []);

  if (!data) return <p style={{ color: '#888' }}>Cargando...</p>;

  const referralUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/r/${data.referralCode}`
    : `/r/${data.referralCode}`;
  const closed = data.referrals.filter(r => r.status !== 'PENDING').length;
  const level = getLevel(closed);

  function copy() {
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Plan de Referidos</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Invitá a nuevos inversores y ganá USD 500 por cada operación cerrada
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
        {[
          { label: 'Tu nivel', value: level.label },
          { label: 'Referidos cerrados', value: String(closed) },
          { label: 'Total ganado', value: `USD ${data.total.toLocaleString('es-AR')}` },
        ].map(({ label, value }) => (
          <div key={label} style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px 24px' }}>
            <p style={{ color: '#888', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', margin: '0 0 8px' }}>{label.toUpperCase()}</p>
            <p style={{ color: '#efefef', fontSize: 20, fontWeight: 700, margin: 0 }}>{value}</p>
          </div>
        ))}
      </div>

      <div style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px 24px', marginBottom: 32 }}>
        <p style={{ color: '#888', fontSize: 12, fontWeight: 600, letterSpacing: '0.06em', margin: '0 0 12px' }}>
          TU LINK DE REFERIDO
        </p>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <code style={{ flex: 1, background: '#0d0d0d', border: '1px solid #2a2a2a', borderRadius: 4, padding: '10px 14px', color: '#C9922A', fontSize: 13 }}>
            {referralUrl}
          </code>
          <button
            onClick={copy}
            style={{
              background: copied ? '#4caf50' : '#C9922A', color: '#101010', border: 'none',
              borderRadius: 4, padding: '10px 20px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {copied ? '¡Copiado!' : 'Copiar'}
          </button>
        </div>
      </div>

      <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 16px' }}>Mis referidos</h2>
      {data.referrals.length === 0 ? (
        <p style={{ color: '#555', fontSize: 14 }}>Aún no tenés referidos. ¡Compartí tu link!</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data.referrals.map(r => (
            <div key={r.id} style={{
              background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8,
              padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ fontSize: 14 }}>{r.referredName}</span>
              <span style={{
                fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 12,
                background: r.status === 'PENDING' ? '#1e1e1e' : '#C9922A22',
                color: r.status === 'PENDING' ? '#666' : '#C9922A',
              }}>
                {STATUS_LABEL[r.status]}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
