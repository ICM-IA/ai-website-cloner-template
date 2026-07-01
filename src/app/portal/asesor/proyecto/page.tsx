'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

type ClientItem = { id: string; name: string; status: string };

const PROJECT_STATUSES = [
  { value: 'signed', label: 'Contrato firmado' },
  { value: 'in_progress', label: 'En proceso' },
  { value: 'delivered', label: 'Entregado' },
];

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#161616', border: '1px solid #2a2a2a', borderRadius: 6,
  color: '#efefef', fontSize: 14, padding: '10px 14px', outline: 'none', boxSizing: 'border-box',
};

export default function AgregarProyectoPage() {
  const router = useRouter();
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [form, setForm] = useState({
    userId: '', name: '', country: '', city: '', status: 'signed', totalAmount: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/advisor/clients').then(r => r.json()).then(setClients);
  }, []);

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseFloat(form.totalAmount);
    if (isNaN(amount) || amount <= 0) { setError('Ingresá un monto válido'); return; }
    setLoading(true);
    setError('');
    const res = await fetch('/api/advisor/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, totalAmount: amount }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? 'Error al crear el proyecto'); setLoading(false); return; }
    router.push('/portal/asesor/subir');
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Agregar proyecto</h1>
        <p style={{ color: '#888', fontSize: 13, margin: 0 }}>
          Asigná un proyecto de inversión a un cliente.
        </p>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            CLIENTE *
          </label>
          <select value={form.userId} onChange={e => set('userId', e.target.value)} required style={{ ...inputStyle, cursor: 'pointer' }}>
            <option value="">Seleccioná un cliente</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}{c.status === 'PENDING' ? ' (pendiente)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            NOMBRE DEL PROYECTO *
          </label>
          <input style={inputStyle} type="text" value={form.name} onChange={e => set('name', e.target.value)}
            placeholder="Ej: Quinta da Mangueiras" required />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              PAÍS *
            </label>
            <input style={inputStyle} type="text" value={form.country} onChange={e => set('country', e.target.value)}
              placeholder="Brasil" required />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              CIUDAD *
            </label>
            <input style={inputStyle} type="text" value={form.city} onChange={e => set('city', e.target.value)}
              placeholder="Maragogi" required />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            ESTADO *
          </label>
          <select value={form.status} onChange={e => set('status', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
            {PROJECT_STATUSES.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            MONTO TOTAL (USD) *
          </label>
          <input style={inputStyle} type="number" min="0" step="0.01" value={form.totalAmount}
            onChange={e => set('totalAmount', e.target.value)} placeholder="75000" required />
        </div>

        {error && (
          <p style={{ color: '#ef4444', fontSize: 13, margin: 0, background: 'rgba(239,68,68,0.1)', padding: '10px 14px', borderRadius: 6 }}>
            {error}
          </p>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <button type="submit" disabled={loading} style={{
            flex: 1, background: '#C9922A', color: '#101010', border: 'none', borderRadius: 6,
            padding: '12px', fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
          }}>
            {loading ? 'Creando...' : 'Crear proyecto'}
          </button>
          <button type="button" onClick={() => router.back()} style={{
            background: 'none', border: '1px solid #2a2a2a', color: '#888', borderRadius: 6,
            padding: '12px 20px', fontSize: 14, cursor: 'pointer',
          }}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
