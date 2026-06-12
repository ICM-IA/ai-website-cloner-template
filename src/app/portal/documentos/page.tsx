'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ClientSelector from '@/components/portal/ClientSelector';
import type { ClientDocument } from '@/types/portal';

const TYPE_ICON: Record<string, string> = {
  contrato: '📋', comprobante: '🧾', escritura: '🏛️', otro: '📄',
};

function DocumentosContent() {
  const searchParams = useSearchParams();
  const clientId = searchParams.get('clientId') ?? '';
  const [docs, setDocs] = useState<ClientDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const url = clientId ? `/api/portal/documents?clientId=${clientId}` : '/api/portal/documents';
    fetch(url)
      .then(r => r.json())
      .then(data => { setDocs(data); setLoading(false); });
  }, [clientId]);

  if (loading) return <p style={{ color: '#888' }}>Cargando documentos...</p>;

  return (
    <>
      {docs.length === 0 && (
        <div style={{ color: '#555', fontSize: 14, textAlign: 'center', padding: '48px 0' }}>
          Aún no hay documentos disponibles.
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {docs.map(d => (
          <div key={d.id} style={{
            background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8,
            padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16,
          }}>
            <span style={{ fontSize: 28 }}>{TYPE_ICON[d.type] ?? '📄'}</span>
            <div style={{ flex: 1 }}>
              <p style={{ margin: '0 0 2px', fontWeight: 600, fontSize: 14 }}>{d.name}</p>
              <p style={{ margin: 0, color: '#888', fontSize: 12 }}>
                {d.projectName} · {new Date(d.createdAt).toLocaleDateString('es-AR')}
              </p>
            </div>
            <a href={d.fileUrl} target="_blank" rel="noreferrer" style={{
              background: 'none', border: '1px solid #C9922A', color: '#C9922A',
              fontSize: 12, fontWeight: 600, padding: '7px 16px', borderRadius: 4,
              textDecoration: 'none', whiteSpace: 'nowrap',
            }}>
              Descargar
            </a>
          </div>
        ))}
      </div>
    </>
  );
}

export default function DocumentosPage() {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Documentos</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 24px' }}>Contratos, comprobantes y escrituras</p>
      <ClientSelector />
      <Suspense fallback={<p style={{ color: '#888' }}>Cargando...</p>}>
        <DocumentosContent />
      </Suspense>
    </div>
  );
}
