'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

const CLIENT_NAV = [
  { label: 'Mis Proyectos', href: '/portal/proyectos', icon: '🏗️' },
  { label: 'Avances de Obra', href: '/portal/avances', icon: '📸' },
  { label: 'Documentos', href: '/portal/documentos', icon: '📄' },
  { label: 'Mi Regalo', href: '/portal/regalo', icon: '🎁' },
  { label: 'Referidos', href: '/portal/referidos', icon: '🤝' },
];

const ADVISOR_EXTRA = [
  { label: 'Panel Asesor', href: '/portal/asesor', icon: '⚙️' },
];

export default function PortalNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdvisor = session?.user.role === 'ADVISOR';
  const nav = isAdvisor ? [...CLIENT_NAV, ...ADVISOR_EXTRA] : CLIENT_NAV;

  return (
    <aside style={{
      width: 220,
      minWidth: 220,
      background: '#111',
      borderRight: '1px solid #1e1e1e',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 0',
      minHeight: '100vh',
    }}>
      <div style={{ padding: '0 20px 24px', borderBottom: '1px solid #1e1e1e' }}>
        <p style={{ color: '#888', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', margin: '0 0 4px' }}>
          BIENVENIDO
        </p>
        <p style={{ color: '#efefef', fontSize: 14, fontWeight: 600, margin: 0 }}>
          {session?.user.name ?? ''}
        </p>
      </div>

      <nav style={{ flex: 1, padding: '16px 12px' }}>
        {nav.map(({ label, href, icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 6,
                background: active ? 'rgba(201,146,42,0.12)' : 'transparent',
                borderLeft: active ? '3px solid #C9922A' : '3px solid transparent',
                color: active ? '#C9922A' : '#aaa',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                marginBottom: 2,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 16 }}>{icon}</span>
              {label}
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: '0 12px' }}>
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          style={{
            width: '100%',
            background: 'none',
            border: '1px solid #2a2a2a',
            color: '#666',
            fontSize: 12,
            padding: '10px',
            borderRadius: 6,
            cursor: 'pointer',
            letterSpacing: '0.05em',
          }}
        >
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
