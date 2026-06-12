export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      minHeight: '100vh',
      background: '#0d0d0d',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
    }}>
      <div style={{
        width: '100%',
        maxWidth: 440,
        background: '#161616',
        border: '1px solid #2a2a2a',
        borderTop: '3px solid #C9922A',
        borderRadius: 8,
        padding: '40px 36px',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/lion-icon-transparent.png" alt="Lion GSC" style={{ height: 52, width: 52, objectFit: 'contain', display: 'block', margin: '0 auto' }} />
        </div>
        {children}
      </div>
    </div>
  );
}
