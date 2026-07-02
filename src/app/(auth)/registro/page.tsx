'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import type { AdvisorOption } from '@/types/portal';

function RegistroForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refCode = searchParams.get('ref') ?? '';

  const [advisors, setAdvisors] = useState<AdvisorOption[]>([]);
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '', advisorId: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/advisors').then(r => r.json()).then(setAdvisors);
  }, []);

  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: '#0d0d0d',
    border: '1px solid #2a2a2a',
    borderRadius: 4,
    color: '#efefef',
    fontSize: 14,
    padding: '10px 12px',
    outline: 'none',
    boxSizing: 'border-box',
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, referredBy: refCode || undefined }),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? 'Error al registrarse');
      return;
    }

    const advisorName = advisors.find(a => a.id === form.advisorId)?.name ?? '';
    router.push(`/registro/pendiente?asesor=${encodeURIComponent(advisorName)}`);
  }

  const field = (key: keyof typeof form, label: string, type = 'text', placeholder = '') => (
    <div key={key}>
      <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>
        {label}
      </label>
      <input
        type={type}
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        required={key !== 'phone'}
        style={inputStyle}
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <>
      <h1 style={{ color: '#efefef', fontSize: 22, fontWeight: 700, margin: '0 0 8px', textAlign: 'center' }}>
        Solicitá tu acceso
      </h1>
      <p style={{ color: '#888', fontSize: 13, textAlign: 'center', margin: '0 0 28px' }}>
        Tu asesor aprobará el acceso en breve
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {field('name', 'NOMBRE COMPLETO', 'text', 'Juan Pérez')}
        {field('email', 'EMAIL', 'email', 'tu@email.com')}
        {field('password', 'CONTRASEÑA', 'password', '••••••••')}
        {field('phone', 'TELÉFONO (opcional)', 'tel', '+54 9 11 1234-5678')}

        <div>
          <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>
            ASESOR A CARGO
          </label>
          <select
            value={form.advisorId}
            onChange={e => setForm(f => ({ ...f, advisorId: e.target.value }))}
            required
            style={{ ...inputStyle, cursor: 'pointer' }}
          >
            <option value="">Seleccioná tu asesor</option>
            {advisors.map(a => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>

        {error && <p style={{ color: '#e05c5c', fontSize: 13, margin: 0 }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{
            background: '#C9922A', color: '#101010', border: 'none', borderRadius: 4,
            padding: '12px', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1, letterSpacing: '0.06em', marginTop: 4,
          }}
        >
          {loading ? 'Enviando...' : 'SOLICITAR ACCESO'}
        </button>
      </form>

      <p style={{ color: '#666', fontSize: 12, textAlign: 'center', marginTop: 24 }}>
        ¿Ya tenés cuenta?{' '}
        <Link href="/login" style={{ color: '#C9922A', textDecoration: 'none' }}>Ingresar</Link>
      </p>
    </>
  );
}

export default function RegistroPage() {
  return (
    <Suspense>
      <RegistroForm />
    </Suspense>
  );
}
