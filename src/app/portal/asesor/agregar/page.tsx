'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#161616', border: '1px solid #2a2a2a', borderRadius: 6,
  color: '#efefef', fontSize: 14, padding: '10px 14px', outline: 'none', boxSizing: 'border-box',
};

export default function AgregarClientePage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('Las contraseñas no coinciden'); return; }
    if (form.password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }
    setLoading(true);
    setError('');
    const res = await fetch('/api/advisor/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone, password: form.password }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? 'Error al crear el cliente'); setLoading(false); return; }
    router.push('/portal/asesor/clientes');
  }

  return (
    <div style={{ maxWidth: 480 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Agregar cliente</h1>
        <p style={{ color: '#888', fontSize: 13, margin: 0 }}>
          El cliente quedará activo y podrá ingresar al portal de inmediato.
        </p>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            NOMBRE COMPLETO *
          </label>
          <input
            style={inputStyle}
            type="text"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="Ej: Juan García"
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            EMAIL *
          </label>
          <input
            style={inputStyle}
            type="email"
            value={form.email}
            onChange={e => set('email', e.target.value)}
            placeholder="juan@ejemplo.com"
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            TELÉFONO (OPCIONAL)
          </label>
          <input
            style={inputStyle}
            type="tel"
            value={form.phone}
            onChange={e => set('phone', e.target.value)}
            placeholder="+54 9 11 1234-5678"
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            CONTRASEÑA *
          </label>
          <input
            style={inputStyle}
            type="password"
            value={form.password}
            onChange={e => set('password', e.target.value)}
            placeholder="Mínimo 6 caracteres"
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            CONFIRMAR CONTRASEÑA *
          </label>
          <input
            style={inputStyle}
            type="password"
            value={form.confirm}
            onChange={e => set('confirm', e.target.value)}
            placeholder="Repetir contraseña"
            required
          />
        </div>

        {error && (
          <p style={{ color: '#ef4444', fontSize: 13, margin: 0, background: 'rgba(239,68,68,0.1)', padding: '10px 14px', borderRadius: 6 }}>
            {error}
          </p>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <button
            type="submit"
            disabled={loading}
            style={{
              flex: 1, background: '#C9922A', color: '#101010', border: 'none', borderRadius: 6,
              padding: '12px', fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Creando...' : 'Crear cliente'}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            style={{
              background: 'none', border: '1px solid #2a2a2a', color: '#888', borderRadius: 6,
              padding: '12px 20px', fontSize: 14, cursor: 'pointer',
            }}
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
