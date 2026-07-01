'use client';

import { useState, useEffect } from 'react';

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#161616', border: '1px solid #2a2a2a', borderRadius: 6,
  color: '#efefef', fontSize: 14, padding: '10px 14px', outline: 'none', boxSizing: 'border-box',
};

export default function PerfilPage() {
  const [profile, setProfile] = useState({ name: '', email: '', phone: '' });
  const [passwords, setPasswords] = useState({ current: '', newPass: '', confirm: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passError, setPassError] = useState('');

  useEffect(() => {
    fetch('/api/portal/profile')
      .then(r => r.json())
      .then(data => setProfile({ name: data.name ?? '', email: data.email ?? '', phone: data.phone ?? '' }));
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(''); setProfileError('');
    const res = await fetch('/api/portal/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: profile.name, phone: profile.phone }),
    });
    const data = await res.json();
    setSavingProfile(false);
    if (!res.ok) { setProfileError(data.error ?? 'Error al guardar'); return; }
    setProfileMsg('¡Datos actualizados!');
    setTimeout(() => setProfileMsg(''), 3000);
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (passwords.newPass !== passwords.confirm) { setPassError('Las contraseñas no coinciden'); return; }
    setSavingPass(true);
    setPassMsg(''); setPassError('');
    const res = await fetch('/api/portal/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: passwords.current, newPassword: passwords.newPass }),
    });
    const data = await res.json();
    setSavingPass(false);
    if (!res.ok) { setPassError(data.error ?? 'Error al cambiar contraseña'); return; }
    setPasswords({ current: '', newPass: '', confirm: '' });
    setPassMsg('¡Contraseña actualizada!');
    setTimeout(() => setPassMsg(''), 3000);
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Mi Perfil</h1>
      <p style={{ color: '#888', fontSize: 13, margin: '0 0 32px' }}>Actualizá tus datos personales</p>

      {/* Datos personales */}
      <section style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '24px', marginBottom: 24 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 20px' }}>Datos personales</h2>
        <form onSubmit={saveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              NOMBRE COMPLETO
            </label>
            <input style={inputStyle} type="text" value={profile.name}
              onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} required />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              EMAIL (no editable)
            </label>
            <input style={{ ...inputStyle, color: '#555', cursor: 'not-allowed' }} type="email" value={profile.email} readOnly />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              TELÉFONO
            </label>
            <input style={inputStyle} type="tel" value={profile.phone}
              onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
              placeholder="+54 9 11 1234-5678" />
          </div>
          {profileError && <p style={{ color: '#ef4444', fontSize: 13, margin: 0 }}>{profileError}</p>}
          {profileMsg && <p style={{ color: '#4caf50', fontSize: 13, margin: 0 }}>{profileMsg}</p>}
          <button type="submit" disabled={savingProfile} style={{
            background: '#C9922A', color: '#101010', border: 'none', borderRadius: 6,
            padding: '11px', fontSize: 14, fontWeight: 700, cursor: 'pointer',
            opacity: savingProfile ? 0.7 : 1,
          }}>
            {savingProfile ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>
      </section>

      {/* Cambiar contraseña */}
      <section style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '24px' }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 20px' }}>Cambiar contraseña</h2>
        <form onSubmit={savePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              CONTRASEÑA ACTUAL
            </label>
            <input style={inputStyle} type="password" value={passwords.current}
              onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))} required />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              NUEVA CONTRASEÑA
            </label>
            <input style={inputStyle} type="password" value={passwords.newPass}
              onChange={e => setPasswords(p => ({ ...p, newPass: e.target.value }))} required />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              CONFIRMAR NUEVA CONTRASEÑA
            </label>
            <input style={inputStyle} type="password" value={passwords.confirm}
              onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} required />
          </div>
          {passError && <p style={{ color: '#ef4444', fontSize: 13, margin: 0 }}>{passError}</p>}
          {passMsg && <p style={{ color: '#4caf50', fontSize: 13, margin: 0 }}>{passMsg}</p>}
          <button type="submit" disabled={savingPass} style={{
            background: 'none', border: '1px solid #C9922A', color: '#C9922A', borderRadius: 6,
            padding: '11px', fontSize: 14, fontWeight: 700, cursor: 'pointer',
            opacity: savingPass ? 0.7 : 1,
          }}>
            {savingPass ? 'Cambiando...' : 'Cambiar contraseña'}
          </button>
        </form>
      </section>
    </div>
  );
}
