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
      width: 260,
      minWidth: 260,
      background: '#0d0d0d',
      borderRight: '1px solid #1e1e1e',
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
    }}>

      {/* Logo */}
      <div style={{
        padding: '24px 24px 20px',
        borderBottom: '1px solid #1e1e1e',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/lion-icon-transparent.png"
          alt="Lion GSC"
          style={{ height: 36, width: 36, objectFit: 'contain' }}
        />
        <span style={{ color: '#C9922A', fontSize: 13, fontWeight: 700, letterSpacing: '0.08em' }}>
          LION GSC
        </span>
      </div>

      {/* Bienvenido */}
      <div style={{
        padding: '24px 24px 20px',
        borderBottom: '1px solid #1e1e1e',
      }}>
        <p style={{
          color: '#666',
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.12em',
          margin: '0 0 6px',
          textTransform: 'uppercase',
        }}>
          Bienvenido
        </p>
        <p style={{
          color: '#ffffff',
          fontSize: 20,
          fontWeight: 700,
          margin: 0,
          letterSpacing: '-0.01em',
        }}>
          {session?.user.name ?? ''}
        </p>
        {isAdvisor && (
          <span style={{
            display: 'inline-block',
            marginTop: 6,
            background: 'rgba(201,146,42,0.15)',
            color: '#C9922A',
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.1em',
            padding: '3px 8px',
            borderRadius: 4,
          }}>
            ASESOR
          </span>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 16px' }}>
        {nav.map(({ label, href, icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 16px',
                borderRadius: 8,
                background: active ? 'rgba(201,146,42,0.1)' : 'transparent',
                borderLeft: active ? '3px solid #C9922A' : '3px solid transparent',
                color: active ? '#C9922A' : '#888',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: active ? 600 : 400,
                marginBottom: 4,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 18 }}>{icon}</span>
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <div style={{ padding: '16px' }}>
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          style={{
            width: '100%',
            background: 'none',
            border: '1px solid #2a2a2a',
            color: '#555',
            fontSize: 12,
            padding: '11px',
            borderRadius: 6,
            cursor: 'pointer',
            letterSpacing: '0.06em',
            fontWeight: 500,
          }}
        >
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
