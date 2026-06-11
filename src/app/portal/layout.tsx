import PortalNav from '@/components/portal/PortalNav';

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d0d0d' }}>
      <PortalNav />
      <main style={{ flex: 1, padding: '32px 36px', overflowY: 'auto', color: '#efefef' }}>
        {children}
      </main>
    </div>
  );
}
