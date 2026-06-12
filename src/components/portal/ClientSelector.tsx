'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';

interface Client { id: string; name: string; email: string; status: string; }

function ClientSelectorInner() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [clients, setClients] = useState<Client[]>([]);
  const selectedId = searchParams.get('clientId') ?? '';

  useEffect(() => {
    if (session?.user.role !== 'ADVISOR') return;
    fetch('/api/advisor/clients')
      .then(r => r.json())
      .then(setClients);
  }, [session]);

  if (session?.user.role !== 'ADVISOR') return null;

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      background: 'rgba(201,146,42,0.07)',
      border: '1px solid rgba(201,146,42,0.2)',
      borderRadius: 8,
      padding: '10px 16px',
      marginBottom: 28,
    }}>
      <span style={{ color: '#C9922A', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
        👁 VER COMO:
      </span>
      <select
        value={selectedId}
        onChange={e => {
          const params = new URLSearchParams(searchParams.toString());
          if (e.target.value) {
            params.set('clientId', e.target.value);
          } else {
            params.delete('clientId');
          }
          router.replace(`?${params.toString()}`);
        }}
        style={{
          flex: 1,
          background: '#111',
          border: '1px solid #2a2a2a',
          color: selectedId ? '#efefef' : '#666',
          fontSize: 13,
          padding: '6px 10px',
          borderRadius: 6,
          cursor: 'pointer',
          outline: 'none',
        }}
      >
        <option value="">— Seleccioná un cliente —</option>
        {clients.map(c => (
          <option key={c.id} value={c.id}>
            {c.name} ({c.email}){c.status === 'PENDING' ? ' — pendiente' : ''}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function ClientSelector() {
  return (
    <Suspense>
      <ClientSelectorInner />
    </Suspense>
  );
}
