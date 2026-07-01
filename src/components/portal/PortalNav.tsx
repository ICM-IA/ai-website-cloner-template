'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

type NavItem = { label: string; href: string; icon: string; exact?: boolean };

const CLIENT_NAV: NavItem[] = [
  { label: 'Inicio', href: '/portal', icon: '🏠', exact: true },
  { label: 'Mis Proyectos', href: '/portal/proyectos', icon: '🏗️' },
  { label: 'Avances de Obra', href: '/portal/avances', icon: '📸' },
  { label: 'Documentos', href: '/portal/documentos', icon: '📄' },
  { label: 'Mi Regalo', href: '/portal/regalo', icon: '🎁' },
  { label: 'Referidos', href: '/portal/referidos', icon: '🤝' },
  { label: 'Mi Perfil', href: '/portal/perfil', icon: '👤' },
];

const ADVISOR_EXTRA: NavItem[] = [
  { label: 'Panel Asesor', href: '/portal/asesor', icon: '⚙️', exact: true },
  { label: 'Clientes', href: '/portal/asesor/clientes', icon: '👥' },
  { label: 'Agregar Cliente', href: '/portal/asesor/agregar', icon: '➕' },
  { label: 'Agregar Proyecto', href: '/portal/asesor/proyecto', icon: '🏗️' },
  { label: 'Subir Avance', href: '/portal/asesor/subir', icon: '📤' },
  { label: 'Pendientes', href: '/portal/asesor/pendientes', icon: '🕐' },
];

function isActive(item: NavItem, pathname: string) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

function initials(name: string) {
  return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

export default function PortalNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdvisor = session?.user.role === 'ADVISOR';
  const userName = session?.user.name ?? '';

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
        padding: '16px 16px 14px',
        borderBottom: '1px solid #1e1e1e',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/lion-icon-transparent.png"
          alt="Lion GSC"
          style={{ height: 32, width: 32, objectFit: 'contain' }}
        />
        <span style={{ color: '#C9922A', fontSize: 12, fontWeight: 700, letterSpacing: '0.1em' }}>
          LION GSC
        </span>
      </div>

      {/* Usuario */}
      <div style={{ padding: '20px 20px 18px', borderBottom: '1px solid #1e1e1e', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
          background: isAdvisor ? 'rgba(201,146,42,0.2)' : 'rgba(74,158,255,0.15)',
          color: isAdvisor ? '#C9922A' : '#4a9eff',
          fontSize: 15, fontWeight: 700,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {initials(userName)}
        </div>
        <div>
          <p style={{ margin: '0 0 4px', fontWeight: 700, fontSize: 15, color: '#efefef', lineHeight: 1 }}>
            {userName}
          </p>
          <span style={{
            display: 'inline-block',
            background: isAdvisor ? 'rgba(201,146,42,0.15)' : 'rgba(74,158,255,0.12)',
            color: isAdvisor ? '#C9922A' : '#4a9eff',
            fontSize: 10, fontWeight: 700, letterSpacing: '0.1em',
            padding: '2px 8px', borderRadius: 4,
          }}>
            {isAdvisor ? '🛡️ ASESOR' : '🏅 SOCIO'}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 12px' }}>
        {nav.map(item => {
          const active = isActive(item, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 14px',
                borderRadius: 7,
                background: active ? 'rgba(201,146,42,0.1)' : 'transparent',
                borderLeft: active ? '3px solid #C9922A' : '3px solid transparent',
                color: active ? '#C9922A' : '#777',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                marginBottom: 2,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              {item.label}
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
