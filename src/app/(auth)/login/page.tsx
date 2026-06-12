'use client';

import { useState, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError('Email o contraseña incorrectos, o tu cuenta aún no fue aprobada.');
      return;
    }

    const callbackUrl = searchParams.get('callbackUrl') ?? '/portal';
    router.push(callbackUrl);
  }

  return (
    <>
      <h1 style={{ color: '#efefef', fontSize: 22, fontWeight: 700, margin: '0 0 8px', textAlign: 'center' }}>
        Ingresá a tu portal
      </h1>
      <p style={{ color: '#888', fontSize: 13, textAlign: 'center', margin: '0 0 28px' }}>
        Panel exclusivo para clientes Lion GSC
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>
            EMAIL
          </label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            style={inputStyle}
            placeholder="tu@email.com"
          />
        </div>

        <div>
          <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>
            CONTRASEÑA
          </label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            style={inputStyle}
            placeholder="••••••••"
          />
        </div>

        {error && (
          <p style={{ color: '#e05c5c', fontSize: 13, margin: 0 }}>{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            background: '#C9922A',
            color: '#101010',
            border: 'none',
            borderRadius: 4,
            padding: '12px',
            fontSize: 13,
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
            letterSpacing: '0.06em',
            marginTop: 4,
          }}
        >
          {loading ? 'Ingresando...' : 'INGRESAR'}
        </button>
      </form>

      <p style={{ color: '#666', fontSize: 12, textAlign: 'center', marginTop: 24 }}>
        ¿Primera vez?{' '}
        <Link href="/registro" style={{ color: '#C9922A', textDecoration: 'none' }}>
          Solicitá acceso
        </Link>
      </p>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
