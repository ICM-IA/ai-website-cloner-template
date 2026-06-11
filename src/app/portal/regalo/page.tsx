'use client';

import { useEffect, useState } from 'react';

const HOBBY_OPTIONS = [
  'Golf', 'Tenis', 'Fútbol', 'Pádel', 'Natación',
  'Vinos', 'Gastronomía', 'Viajes', 'Arte', 'Música',
  'Yoga / Mindfulness', 'Lectura', 'Tecnología', 'Moda',
  'Deportes extremos', 'Cine', 'Fotografía', 'Jardinería',
];

export default function RegaloPage() {
  const [selected, setSelected] = useState<string[]>([]);
  const [custom, setCustom] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/portal/hobbies')
      .then(r => r.json())
      .then(data => setSelected(data.hobbies ?? []));
  }, []);

  function toggle(h: string) {
    setSelected(prev => prev.includes(h) ? prev.filter(x => x !== h) : [...prev, h]);
  }

  async function handleSave() {
    setLoading(true);
    const all = custom.trim() ? [...selected, custom.trim()] : selected;
    await fetch('/api/portal/hobbies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hobbies: all }),
    });
    setLoading(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Mi Regalo de Fidelización</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Contanos tus intereses y te preparamos un regalo personalizado
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 28 }}>
        {HOBBY_OPTIONS.map(h => {
          const active = selected.includes(h);
          return (
            <button
              key={h}
              onClick={() => toggle(h)}
              style={{
                background: active ? '#C9922A' : '#161616',
                border: `1px solid ${active ? '#C9922A' : '#2a2a2a'}`,
                color: active ? '#101010' : '#aaa',
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                padding: '8px 16px',
                borderRadius: 20,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              {h}
            </button>
          );
        })}
      </div>

      <div style={{ marginBottom: 24 }}>
        <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 8 }}>
          OTRO (ESCRIBÍ EL TUYO)
        </label>
        <input
          type="text"
          value={custom}
          onChange={e => setCustom(e.target.value)}
          placeholder="Ej: Coleccionar relojes"
          style={{
            background: '#0d0d0d',
            border: '1px solid #2a2a2a',
            borderRadius: 4,
            color: '#efefef',
            fontSize: 14,
            padding: '10px 12px',
            width: '100%',
            maxWidth: 360,
            boxSizing: 'border-box',
            outline: 'none',
          }}
        />
      </div>

      <button
        onClick={handleSave}
        disabled={loading}
        style={{
          background: '#C9922A', color: '#101010', border: 'none', borderRadius: 4,
          padding: '12px 28px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
          opacity: loading ? 0.7 : 1,
        }}
      >
        {loading ? 'Guardando...' : saved ? '¡Guardado!' : 'Guardar mis intereses'}
      </button>

      {selected.length > 0 && (
        <div style={{ marginTop: 32, background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px 24px' }}>
          <p style={{ color: '#C9922A', fontSize: 13, fontWeight: 600, margin: '0 0 8px' }}>🎁 REGALO EN CAMINO</p>
          <p style={{ color: '#888', fontSize: 13, margin: 0, lineHeight: 1.6 }}>
            Tu asesor ya puede ver tus intereses y está preparando un regalo especial para vos.
          </p>
        </div>
      )}
    </div>
  );
}
