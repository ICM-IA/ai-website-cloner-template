'use client';

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';

function PendienteContent() {
  const searchParams = useSearchParams();
  const asesor = searchParams.get('asesor') ?? '';

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 52, marginBottom: 20 }}>🦁</div>
      <h1 style={{ color: '#efefef', fontSize: 24, fontWeight: 700, margin: '0 0 16px' }}>
        ¡Gracias por elegirnos!
      </h1>
      <div style={{
        background: '#161616',
        border: '1px solid rgba(201,146,42,0.3)',
        borderRadius: 10,
        padding: '24px 28px',
        margin: '0 0 28px',
        textAlign: 'left',
      }}>
        <p style={{ color: '#ccc', fontSize: 14, lineHeight: 1.7, margin: 0 }}>
          Tu registro fue recibido exitosamente. Para activar tu cuenta,{' '}
          <strong style={{ color: '#efefef' }}>
            avisale a tu asesor{asesor ? ` ${asesor}` : ''}
          </strong>{' '}
          para que te dé de alta en el sistema.
        </p>
        {asesor && (
          <p style={{ color: '#C9922A', fontSize: 13, fontWeight: 600, margin: '14px 0 0' }}>
            Asesor: {asesor}
          </p>
        )}
      </div>
      <Link
        href="/"
        style={{
          display: 'inline-block',
          background: 'none',
          border: '1px solid #C9922A',
          color: '#C9922A',
          borderRadius: 4,
          padding: '10px 28px',
          fontSize: 12,
          fontWeight: 700,
          textDecoration: 'none',
          letterSpacing: '0.06em',
        }}
      >
        VOLVER AL SITIO
      </Link>
    </div>
  );
}

export default function PendientePage() {
  return (
    <Suspense fallback={null}>
      <PendienteContent />
    </Suspense>
  );
}
