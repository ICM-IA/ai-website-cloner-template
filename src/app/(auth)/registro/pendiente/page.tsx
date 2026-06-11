import Link from 'next/link';

export default function PendientePage() {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
      <h1 style={{ color: '#efefef', fontSize: 22, fontWeight: 700, margin: '0 0 12px' }}>
        Solicitud enviada
      </h1>
      <p style={{ color: '#888', fontSize: 14, lineHeight: 1.6, margin: '0 0 28px' }}>
        Tu asesor recibió una notificación y aprobará tu acceso en breve.
        Recibirás un email cuando tu cuenta esté activa.
      </p>
      <Link
        href="/"
        style={{
          display: 'inline-block',
          background: 'none',
          border: '1px solid #C9922A',
          color: '#C9922A',
          borderRadius: 4,
          padding: '10px 24px',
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
