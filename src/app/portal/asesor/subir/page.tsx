'use client';

import { useState, useEffect } from 'react';

type ClientItem = { id: string; name: string };
type ProjectItem = { id: string; name: string };

export default function SubirPage() {
  const [mode, setMode] = useState<'avance' | 'documento'>('avance');
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [clientId, setClientId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('contrato');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/advisor/clients?status=ACTIVE').then(r => r.json()).then(setClients);
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!clientId) { setProjects([]); setProjectId(''); return; }
    fetch(`/api/advisor/projects?userId=${clientId}`).then(r => r.json()).then(setProjects);
    setProjectId('');
  }, [clientId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const inputStyle: React.CSSProperties = {
    width: '100%', background: '#0d0d0d', border: '1px solid #2a2a2a', borderRadius: 4,
    color: '#efefef', fontSize: 14, padding: '10px 12px', boxSizing: 'border-box', outline: 'none',
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const fd = new FormData();
    fd.append('projectId', projectId);

    if (mode === 'avance') {
      fd.append('title', title);
      fd.append('body', body);
      if (file) fd.append('image', file);
      await fetch('/api/advisor/upload-update', { method: 'POST', body: fd });
    } else {
      fd.append('name', docName);
      fd.append('type', docType);
      if (file) fd.append('file', file);
      await fetch('/api/advisor/upload-doc', { method: 'POST', body: fd });
    }

    setLoading(false);
    setSuccess(true);
    setTitle(''); setBody(''); setDocName(''); setFile(null);
    setTimeout(() => setSuccess(false), 3000);
  }

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Subir contenido</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 28px' }}>Avance de obra o documento para un cliente</p>

      <div style={{ display: 'flex', gap: 12, marginBottom: 28 }}>
        {(['avance', 'documento'] as const).map(m => (
          <button
            key={m}
            onClick={() => setMode(m)}
            style={{
              background: mode === m ? '#C9922A' : '#161616',
              color: mode === m ? '#101010' : '#aaa',
              border: `1px solid ${mode === m ? '#C9922A' : '#2a2a2a'}`,
              borderRadius: 4, padding: '9px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}
          >
            {m === 'avance' ? 'Avance de obra' : 'Documento'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} style={{ maxWidth: 560, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>CLIENTE</label>
          <select value={clientId} onChange={e => setClientId(e.target.value)} required style={{ ...inputStyle, cursor: 'pointer' }}>
            <option value="">Seleccioná un cliente</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {clientId && (
          <div>
            <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>PROYECTO</label>
            <select value={projectId} onChange={e => setProjectId(e.target.value)} required style={{ ...inputStyle, cursor: 'pointer' }}>
              <option value="">Seleccioná un proyecto</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        )}

        {mode === 'avance' ? (
          <>
            <div>
              <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>TÍTULO</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required style={inputStyle} placeholder="Ej: Avance de estructura - Piso 5" />
            </div>
            <div>
              <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>DESCRIPCIÓN (opcional)</label>
              <textarea value={body} onChange={e => setBody(e.target.value)} rows={4} style={{ ...inputStyle, resize: 'vertical' }} placeholder="Detalles del avance..." />
            </div>
            <div>
              <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>FOTO (opcional)</label>
              <input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] ?? null)} style={{ color: '#aaa', fontSize: 13 }} />
            </div>
          </>
        ) : (
          <>
            <div>
              <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>NOMBRE DEL DOCUMENTO</label>
              <input type="text" value={docName} onChange={e => setDocName(e.target.value)} required style={inputStyle} placeholder="Ej: Contrato de compraventa" />
            </div>
            <div>
              <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>TIPO</label>
              <select value={docType} onChange={e => setDocType(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                <option value="contrato">Contrato</option>
                <option value="comprobante">Comprobante</option>
                <option value="escritura">Escritura</option>
                <option value="otro">Otro</option>
              </select>
            </div>
            <div>
              <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>ARCHIVO (PDF)</label>
              <input type="file" accept=".pdf" onChange={e => setFile(e.target.files?.[0] ?? null)} required={mode === 'documento'} style={{ color: '#aaa', fontSize: 13 }} />
            </div>
          </>
        )}

        {success && <p style={{ color: '#4caf50', fontSize: 13 }}>¡Subido correctamente!</p>}

        <button
          type="submit"
          disabled={loading || !projectId}
          style={{
            background: '#C9922A', color: '#101010', border: 'none', borderRadius: 4,
            padding: '12px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
            opacity: loading || !projectId ? 0.5 : 1,
          }}
        >
          {loading ? 'Subiendo...' : 'Subir'}
        </button>
      </form>
    </div>
  );
}
