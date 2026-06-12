# Club The Box — Rediseño Visual — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rediseñar visualmente las 4 páginas del Club The Box con estilo editorial+premium: tipografía enorme, glow dorado, tarjeta de miembro y colores de nivel diferenciados.

**Architecture:** Cambios exclusivamente en los 4 JSX del Club. Sin tocar backend, rutas, contextos ni lógica. Se reemplaza el HTML/JSX+clases Tailwind de cada componente; los imports, handlers y state permanecen intactos.

**Tech Stack:** React 19, Tailwind CSS v4, inline styles para gradientes complejos no soportados por Tailwind

---

## File Structure

| Archivo | Acción |
|---|---|
| `frontend/src/pages/club/ClubLanding.jsx` | Modificar — rediseño completo |
| `frontend/src/pages/club/ClubLogin.jsx` | Modificar — rediseño form |
| `frontend/src/pages/club/ClubRegistro.jsx` | Modificar — rediseño form |
| `frontend/src/pages/club/ClubMiCuenta.jsx` | Modificar — rediseño dashboard |

---

## Task 1: ClubLanding.jsx

**Files:**
- Modify: `frontend/src/pages/club/ClubLanding.jsx`

- [ ] **Step 1: Verificar el archivo actual**

```bash
head -5 frontend/src/pages/club/ClubLanding.jsx
```
Expected: `// frontend/src/pages/club/ClubLanding.jsx`

- [ ] **Step 2: Reemplazar ClubLanding.jsx completo**

```jsx
// frontend/src/pages/club/ClubLanding.jsx
import { Link } from 'react-router-dom';
import { useAuthClub } from '../../context/AuthClubContext';
import { PREMIOS } from '../../config/premios';

const NIVELES = [
  {
    nombre: 'Novato',
    rango: '0–3 pedidos/mes',
    borderColor: 'border-white/8',
    bgStyle: { background: '#0e0e0e' },
    glowStyle: {},
    titleStyle: { color: '#fff' },
    badgeStyle: { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)' },
    checkColor: 'text-white/40',
    beneficios: [
      'Sumás 10 BOX POINTS por pedido entregado',
      'Descuentos exclusivos por mail',
    ],
  },
  {
    nombre: 'Profesional',
    rango: '4–8 pedidos/mes',
    borderColor: 'border-blue-500/30',
    bgStyle: { background: 'linear-gradient(135deg, #0e0e0e, #0d1220)' },
    glowStyle: { background: 'radial-gradient(circle, rgba(100,160,255,0.06) 0%, transparent 70%)' },
    titleStyle: { color: '#6eb4ff' },
    badgeStyle: { background: 'rgba(100,160,255,0.08)', color: 'rgba(110,180,255,0.5)' },
    checkColor: 'text-blue-400/60',
    beneficios: [
      'Todo lo del Novato',
      'Acceso anticipado a nuevas promos',
      'Sorpresa de cumpleaños',
    ],
  },
  {
    nombre: 'Leyenda',
    rango: '9+ pedidos/mes',
    borderColor: 'border-yellow-400/30',
    bgStyle: { background: 'linear-gradient(135deg, #0e0e0e, #141000)' },
    glowStyle: { background: 'radial-gradient(circle, rgba(255,215,0,0.08) 0%, transparent 70%)' },
    titleGradient: true,
    badgeStyle: { background: 'rgba(255,215,0,0.07)', color: 'rgba(255,215,0,0.45)' },
    checkColor: 'text-yellow-400/60',
    beneficios: [
      'Todo lo del Profesional',
      'Producto gratis mensual',
      'Atención prioritaria',
    ],
  },
];

function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-4 mb-6">
      <h2 className="font-display text-3xl md:text-4xl font-black text-white whitespace-nowrap">{children}</h2>
      <div className="flex-1 h-px bg-white/7" />
    </div>
  );
}

export default function ClubLanding() {
  const { miembro, cargando } = useAuthClub();

  return (
    <div className="min-h-screen" style={{ background: '#050505' }}>

      {/* ── HERO ── */}
      <section className="relative overflow-hidden text-left px-6 md:px-16 py-28 border-b border-white/8">
        {/* Glow de fondo */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(255,215,0,0.07) 0%, transparent 70%)' }}
        />
        {/* Líneas decorativas */}
        <div className="absolute top-0 right-0 w-28 h-28 border-b border-l border-yellow-400/10 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-16 h-16 border-t border-r border-yellow-400/8 pointer-events-none" />

        <div className="relative max-w-2xl">
          {/* Eyebrow */}
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-px bg-yellow-400/50" />
            <p className="text-yellow-400/70 text-xs font-black uppercase tracking-widest">Programa de Fidelidad</p>
          </div>
          {/* Título */}
          <div className="mb-6 leading-none">
            <div className="font-display text-6xl md:text-8xl font-black text-white tracking-tight">CLUB</div>
            <div
              className="font-display text-6xl md:text-8xl font-black tracking-tight"
              style={{ background: 'linear-gradient(90deg,#FFD700,#FFF176,#FFD700)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
            >
              THE BOX
            </div>
          </div>
          <p className="text-white/40 text-base md:text-lg max-w-sm mb-8 leading-relaxed">
            Pedí, sumá BOX POINTS y canjeá premios. Cuanto más pedís por mes, más alto subís de nivel.
          </p>
          {!cargando && (
            <div className="flex flex-col sm:flex-row gap-3">
              {miembro ? (
                <Link
                  to="/club/mi-cuenta"
                  className="inline-block font-black px-10 py-4 text-sm uppercase tracking-widest text-black transition-opacity hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg,#FFD700,#FFB800)', boxShadow: '0 4px 20px rgba(255,215,0,0.25)' }}
                >
                  Ir a Mi Cuenta
                </Link>
              ) : (
                <>
                  <Link
                    to="/club/registro"
                    className="inline-block font-black px-10 py-4 text-sm uppercase tracking-widest text-black transition-opacity hover:opacity-90"
                    style={{ background: 'linear-gradient(135deg,#FFD700,#FFB800)', boxShadow: '0 4px 20px rgba(255,215,0,0.25)' }}
                  >
                    Registrate gratis
                  </Link>
                  <Link
                    to="/club/login"
                    className="inline-block font-black px-10 py-4 text-sm uppercase tracking-widest transition-colors hover:border-yellow-400/60"
                    style={{ border: '1px solid rgba(255,215,0,0.25)', color: 'rgba(255,215,0,0.8)' }}
                  >
                    Ya tengo cuenta
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ── CÓMO FUNCIONA ── */}
      <section className="px-6 md:px-16 py-20 border-b border-white/8">
        <div className="max-w-5xl mx-auto">
          <SectionTitle>¿Cómo funciona?</SectionTitle>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              { paso: '01', titulo: 'Pedí', desc: 'Hacé tu pedido desde la web. Podés hacerlo sin cuenta, pero registrarte te da ventajas.' },
              { paso: '02', titulo: 'Sumá BOX POINTS', desc: 'Cada pedido entregado de $12.000 o más suma 10 BOX POINTS a tu saldo automáticamente.' },
              { paso: '03', titulo: 'Canjeá premios', desc: 'Usá tus puntos para canjear bebidas, papas, burgers y combos completos gratis.' },
            ].map(({ paso, titulo, desc }) => (
              <div
                key={paso}
                className="relative overflow-hidden p-7"
                style={{ background: '#0e0e0e', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <div className="absolute top-0 right-0 w-8 h-8 border-b border-l border-yellow-400/10 pointer-events-none" />
                <p className="text-yellow-400 font-black text-4xl mb-5 leading-none">{paso}</p>
                <h3 className="text-white font-black text-lg mb-3">{titulo}</h3>
                <p className="text-white/40 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── NIVELES ── */}
      <section className="px-6 md:px-16 py-20 border-b border-white/8">
        <div className="max-w-5xl mx-auto">
          <SectionTitle>Niveles del Club</SectionTitle>
          <p className="text-white/25 text-xs uppercase tracking-widest mb-10">
            Se calcula por pedidos del mes actual · se actualiza automáticamente
          </p>
          <div className="grid md:grid-cols-3 gap-5">
            {NIVELES.map(({ nombre, rango, borderColor, bgStyle, glowStyle, titleStyle, titleGradient, badgeStyle, checkColor, beneficios }) => (
              <div
                key={nombre}
                className={`relative overflow-hidden p-7 border ${borderColor}`}
                style={bgStyle}
              >
                {Object.keys(glowStyle).length > 0 && (
                  <div className="absolute top-0 right-0 w-24 h-24 pointer-events-none" style={glowStyle} />
                )}
                <div className="absolute bottom-0 right-0 w-12 h-12 pointer-events-none"
                  style={{ borderTop: `1px solid ${borderColor.includes('yellow') ? 'rgba(255,215,0,0.1)' : borderColor.includes('blue') ? 'rgba(100,160,255,0.1)' : 'rgba(255,255,255,0.04)'}`, borderLeft: `1px solid ${borderColor.includes('yellow') ? 'rgba(255,215,0,0.1)' : borderColor.includes('blue') ? 'rgba(100,160,255,0.1)' : 'rgba(255,255,255,0.04)'}` }}
                />
                <div className="flex justify-between items-start mb-6">
                  {titleGradient ? (
                    <h3
                      className="font-black text-2xl"
                      style={{ background: 'linear-gradient(90deg,#FFD700,#FFF176)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
                    >
                      {nombre}
                    </h3>
                  ) : (
                    <h3 className="font-black text-2xl" style={titleStyle}>{nombre}</h3>
                  )}
                  <span className="text-xs font-bold uppercase tracking-widest px-2 py-1" style={badgeStyle}>{rango}</span>
                </div>
                <ul className="space-y-3">
                  {beneficios.map(b => (
                    <li key={b} className="text-white/40 text-sm flex gap-3 leading-relaxed">
                      <span className={`shrink-0 ${checkColor}`}>✓</span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CATÁLOGO DE PREMIOS ── */}
      <section className="px-6 md:px-16 py-20">
        <div className="max-w-5xl mx-auto">
          <SectionTitle>Catálogo de Premios</SectionTitle>
          <p className="text-white/25 text-xs uppercase tracking-widest mb-10">
            Canjeá tus BOX POINTS · los canjes quedan pendientes hasta que el local los confirma
          </p>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 mb-12">
            {PREMIOS.map(({ id, nombre, puntos }) => (
              <div
                key={id}
                className="relative overflow-hidden p-6 flex flex-col items-center text-center gap-2"
                style={{ background: '#0e0e0e', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <div className="absolute top-0 right-0 w-6 h-6 border-b border-l border-yellow-400/8 pointer-events-none" />
                <p className="text-white/80 font-bold text-sm">{nombre}</p>
                <p
                  className="font-black text-4xl leading-none"
                  style={{ background: 'linear-gradient(90deg,#FFD700,#FFF176)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
                >
                  {puntos}
                </p>
                <p className="text-white/25 text-xs uppercase tracking-widest">BOX POINTS</p>
              </div>
            ))}
          </div>
          {!miembro && (
            <div className="text-center">
              <Link
                to="/club/registro"
                className="inline-block font-black px-10 py-4 text-sm uppercase tracking-widest text-black transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg,#FFD700,#FFB800)', boxShadow: '0 4px 20px rgba(255,215,0,0.25)' }}
              >
                Sumate al Club — es gratis
              </Link>
            </div>
          )}
        </div>
      </section>

    </div>
  );
}
```

- [ ] **Step 3: Iniciar dev server y verificar en el navegador**

```bash
cd frontend && npm run dev
```
Abrir `http://localhost:5173/club` y verificar:
- Hero con fondo oscuro, glow dorado, título con gradiente "THE BOX"
- Líneas decorativas en esquinas
- Cards de pasos con detalle en esquina sup-derecha
- Tarjetas de nivel con colores correctos (blanco / azul / dorado)
- Catálogo con puntos en gradiente

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/club/ClubLanding.jsx
git commit -m "feat: rediseño visual ClubLanding — editorial+premium hybrid"
```

---

## Task 2: ClubLogin.jsx y ClubRegistro.jsx

**Files:**
- Modify: `frontend/src/pages/club/ClubLogin.jsx`
- Modify: `frontend/src/pages/club/ClubRegistro.jsx`

- [ ] **Step 1: Reemplazar ClubLogin.jsx**

```jsx
// frontend/src/pages/club/ClubLogin.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { useAuthClub } from '../../context/AuthClubContext';

export default function ClubLogin() {
  const navigate = useNavigate();
  const { login } = useAuthClub();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/club/login', form);
      login(data.token, data.miembro);
      navigate('/club/mi-cuenta');
    } catch (err) {
      if (err.response?.status === 401) setError('Email o contraseña incorrectos.');
      else setError('Error al iniciar sesión. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const inp = 'w-full border text-white px-4 py-3 focus:outline-none transition-colors placeholder-white/20 focus:border-yellow-400/60'
    + ' ' + 'bg-[#0a0a0a] border-white/8';
  const lbl = 'block text-white/40 text-xs uppercase tracking-widest mb-1.5';

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-24" style={{ background: '#050505' }}>
      {/* Glow de fondo */}
      <div
        className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse, rgba(255,215,0,0.06) 0%, transparent 70%)' }}
      />

      <div className="relative w-full max-w-sm">
        {/* Eyebrow */}
        <div className="flex items-center gap-3 mb-5 justify-center">
          <div className="w-6 h-px bg-yellow-400/40" />
          <p className="text-yellow-400/60 text-xs font-black uppercase tracking-widest">Club The Box</p>
          <div className="w-6 h-px bg-yellow-400/40" />
        </div>
        {/* Título */}
        <div className="text-center mb-10">
          <span className="font-display font-black text-white" style={{ fontSize: '52px', lineHeight: 1, letterSpacing: '-2px' }}>
            INGRESÁ
          </span>
        </div>

        {/* Card del form */}
        <div
          className="relative overflow-hidden p-8"
          style={{ background: '#0e0e0e', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <div className="absolute top-0 right-0 w-16 h-16 border-b border-l border-yellow-400/10 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-10 h-10 border-t border-r border-yellow-400/8 pointer-events-none" />

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={lbl}>Email</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} required className={inp} />
            </div>
            <div>
              <label className={lbl}>Contraseña</label>
              <input name="password" type="password" value={form.password} onChange={handleChange} required className={inp} />
            </div>

            {error && <p className="text-red-400 text-sm py-1">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full font-black py-4 text-sm uppercase tracking-widest text-black disabled:opacity-50 transition-opacity hover:opacity-90 mt-2"
              style={{ background: 'linear-gradient(135deg,#FFD700,#FFB800)', boxShadow: '0 4px 16px rgba(255,215,0,0.2)' }}
            >
              {loading ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>
        </div>

        <p className="text-white/30 text-center mt-6 text-sm">
          ¿No tenés cuenta?{' '}
          <Link
            to="/club/registro"
            className="font-bold transition-colors hover:opacity-80"
            style={{ color: 'rgba(255,215,0,0.7)' }}
          >
            Registrate gratis
          </Link>
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Reemplazar ClubRegistro.jsx**

```jsx
// frontend/src/pages/club/ClubRegistro.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { useAuthClub } from '../../context/AuthClubContext';

export default function ClubRegistro() {
  const navigate = useNavigate();
  const { login } = useAuthClub();
  const [form, setForm] = useState({
    nombre: '', apellido: '', email: '', password: '',
    telefono: '', fecha_nacimiento: '', local_preferido: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    setLoading(true);
    try {
      const body = {
        nombre: form.nombre,
        apellido: form.apellido,
        email: form.email,
        password: form.password,
        ...(form.telefono && { telefono: form.telefono }),
        ...(form.fecha_nacimiento && { fecha_nacimiento: form.fecha_nacimiento }),
        ...(form.local_preferido && { local_preferido: parseInt(form.local_preferido) }),
      };
      const { data } = await api.post('/club/registro', body);
      login(data.token, data.miembro);
      navigate('/club/mi-cuenta');
    } catch (err) {
      if (err.response?.status === 409) setError('El email ya está registrado.');
      else setError('Error al registrarse. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const inp = 'w-full border text-white px-4 py-3 focus:outline-none transition-colors placeholder-white/20 focus:border-yellow-400/60'
    + ' ' + 'bg-[#0a0a0a] border-white/8';
  const lbl = 'block text-white/40 text-xs uppercase tracking-widest mb-1.5';

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-24" style={{ background: '#050505' }}>
      {/* Glow de fondo */}
      <div
        className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse, rgba(255,215,0,0.06) 0%, transparent 70%)' }}
      />

      <div className="relative w-full max-w-md">
        {/* Eyebrow */}
        <div className="flex items-center gap-3 mb-5 justify-center">
          <div className="w-6 h-px bg-yellow-400/40" />
          <p className="text-yellow-400/60 text-xs font-black uppercase tracking-widest">Club The Box</p>
          <div className="w-6 h-px bg-yellow-400/40" />
        </div>
        {/* Título */}
        <div className="text-center mb-10">
          <span className="font-display font-black text-white" style={{ fontSize: '52px', lineHeight: 1, letterSpacing: '-2px' }}>
            REGISTRATE
          </span>
        </div>

        {/* Card del form */}
        <div
          className="relative overflow-hidden p-8"
          style={{ background: '#0e0e0e', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <div className="absolute top-0 right-0 w-16 h-16 border-b border-l border-yellow-400/10 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-10 h-10 border-t border-r border-yellow-400/8 pointer-events-none" />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={lbl}>Nombre *</label>
                <input name="nombre" value={form.nombre} onChange={handleChange} required className={inp} />
              </div>
              <div>
                <label className={lbl}>Apellido *</label>
                <input name="apellido" value={form.apellido} onChange={handleChange} required className={inp} />
              </div>
            </div>
            <div>
              <label className={lbl}>Email *</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} required className={inp} />
            </div>
            <div>
              <label className={lbl}>Contraseña * (mínimo 6 caracteres)</label>
              <input name="password" type="password" value={form.password} onChange={handleChange} required className={inp} />
            </div>
            <div>
              <label className={lbl}>Teléfono (opcional)</label>
              <input name="telefono" value={form.telefono} onChange={handleChange} className={inp} placeholder="Ej: 11 1234 5678" />
            </div>
            <div>
              <label className={lbl}>Fecha de nacimiento (opcional)</label>
              <input name="fecha_nacimiento" type="date" value={form.fecha_nacimiento} onChange={handleChange} className={inp} />
            </div>
            <div>
              <label className={lbl}>Local preferido (opcional)</label>
              <select name="local_preferido" value={form.local_preferido} onChange={handleChange} className={inp}>
                <option value="">Sin preferencia</option>
                <option value="1">Entre Ríos</option>
                <option value="2">Edison</option>
              </select>
            </div>

            {error && <p className="text-red-400 text-sm py-1">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full font-black py-4 text-sm uppercase tracking-widest text-black disabled:opacity-50 transition-opacity hover:opacity-90 mt-2"
              style={{ background: 'linear-gradient(135deg,#FFD700,#FFB800)', boxShadow: '0 4px 16px rgba(255,215,0,0.2)' }}
            >
              {loading ? 'Registrando...' : 'Crear cuenta'}
            </button>
          </form>
        </div>

        <p className="text-white/30 text-center mt-6 text-sm">
          ¿Ya tenés cuenta?{' '}
          <Link
            to="/club/login"
            className="font-bold transition-colors hover:opacity-80"
            style={{ color: 'rgba(255,215,0,0.7)' }}
          >
            Ingresá acá
          </Link>
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verificar en el navegador**

Abrir `http://localhost:5173/club/login` y `http://localhost:5173/club/registro`:
- Fondo oscuro con glow dorado tenue
- Título grande con letra apretada
- Card del form con líneas decorativas en esquinas
- Inputs más oscuros
- CTA con gradiente dorado

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/club/ClubLogin.jsx frontend/src/pages/club/ClubRegistro.jsx
git commit -m "feat: rediseño visual ClubLogin y ClubRegistro"
```

---

## Task 3: ClubMiCuenta.jsx

**Files:**
- Modify: `frontend/src/pages/club/ClubMiCuenta.jsx`

- [ ] **Step 1: Reemplazar ClubMiCuenta.jsx completo**

```jsx
// frontend/src/pages/club/ClubMiCuenta.jsx
import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthClub } from '../../context/AuthClubContext';
import api from '../../lib/api';
import { PREMIOS } from '../../config/premios';

const TABS = ['Perfil', 'Mis Puntos', 'Mis Pedidos', 'Mis Canjes'];

const NIVEL_STYLES = {
  novato:       { label: 'Novato',       color: 'rgba(255,255,255,0.6)',  bg: 'rgba(255,255,255,0.06)' },
  profesional:  { label: 'Profesional',  color: 'rgba(110,180,255,0.8)', bg: 'rgba(100,160,255,0.1)'  },
  leyenda:      { label: 'Leyenda',      color: '#FFD700',               bg: 'rgba(255,215,0,0.1)'    },
};

function NivelBadge({ nivel }) {
  const s = NIVEL_STYLES[nivel] || NIVEL_STYLES.novato;
  return (
    <span
      className="text-xs font-black uppercase tracking-widest px-3 py-1"
      style={{ color: s.color, background: s.bg }}
    >
      {s.label}
    </span>
  );
}

// ── Tab Perfil ──────────────────────────────────────────────────────────────

function TabPerfil({ perfil, onUpdate }) {
  const navigate = useNavigate();
  const { logout } = useAuthClub();
  const [form, setForm] = useState({
    nombre: perfil.nombre || '',
    apellido: perfil.apellido || '',
    telefono: perfil.telefono || '',
    fecha_nacimiento: perfil.fecha_nacimiento?.slice(0, 10) || '',
    local_preferido: perfil.local_preferido ? String(perfil.local_preferido) : '',
  });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', ok: true });

  useEffect(() => {
    setForm({
      nombre: perfil.nombre || '',
      apellido: perfil.apellido || '',
      telefono: perfil.telefono || '',
      fecha_nacimiento: perfil.fecha_nacimiento?.slice(0, 10) || '',
      local_preferido: perfil.local_preferido ? String(perfil.local_preferido) : '',
    });
  }, [perfil]);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async () => {
    setLoading(true);
    setMsg({ text: '', ok: true });
    try {
      await api.put('/club/perfil', {
        nombre: form.nombre,
        apellido: form.apellido,
        ...(form.telefono && { telefono: form.telefono }),
        ...(form.fecha_nacimiento && { fecha_nacimiento: form.fecha_nacimiento }),
        ...(form.local_preferido && { local_preferido: parseInt(form.local_preferido) }),
      });
      setMsg({ text: 'Datos actualizados ✓', ok: true });
      onUpdate();
    } catch {
      setMsg({ text: 'Error al guardar', ok: false });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => { logout(); navigate('/club'); };

  const inp = 'w-full border text-white px-4 py-3 focus:outline-none transition-colors focus:border-yellow-400/60 bg-[#0a0a0a] border-white/8';
  const lbl = 'block text-white/40 text-xs uppercase tracking-widest mb-1.5';

  return (
    <div className="max-w-lg space-y-6">
      {/* Card de perfil */}
      <div
        className="p-5 flex items-center justify-between"
        style={{ background: '#0e0e0e', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        <div>
          <p className="text-white font-black text-xl">{perfil.nombre} {perfil.apellido}</p>
          <p className="text-white/35 text-sm mt-0.5">{perfil.email}</p>
        </div>
        <NivelBadge nivel={perfil.nivel} />
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div><label className={lbl}>Nombre</label><input name="nombre" value={form.nombre} onChange={handleChange} className={inp} /></div>
          <div><label className={lbl}>Apellido</label><input name="apellido" value={form.apellido} onChange={handleChange} className={inp} /></div>
        </div>
        <div><label className={lbl}>Teléfono</label><input name="telefono" value={form.telefono} onChange={handleChange} className={inp} /></div>
        <div><label className={lbl}>Fecha de nacimiento</label><input name="fecha_nacimiento" type="date" value={form.fecha_nacimiento} onChange={handleChange} className={inp} /></div>
        <div>
          <label className={lbl}>Local preferido</label>
          <select name="local_preferido" value={form.local_preferido} onChange={handleChange} className={inp}>
            <option value="">Sin preferencia</option>
            <option value="1">Entre Ríos</option>
            <option value="2">Edison</option>
          </select>
        </div>
      </div>

      {msg.text && <p className={`text-sm ${msg.ok ? 'text-green-400' : 'text-red-400'}`}>{msg.text}</p>}

      <div className="flex gap-4 flex-wrap">
        <button
          onClick={handleSave} disabled={loading}
          className="font-black px-6 py-3 text-sm uppercase tracking-widest text-black disabled:opacity-50 transition-opacity hover:opacity-90"
          style={{ background: 'linear-gradient(135deg,#FFD700,#FFB800)' }}
        >
          {loading ? 'Guardando...' : 'Guardar cambios'}
        </button>
        <button
          onClick={handleLogout}
          className="px-6 py-3 text-sm font-bold text-white/40 transition-colors hover:text-red-400"
          style={{ border: '1px solid rgba(255,255,255,0.1)' }}
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

// ── Tab Mis Puntos ───────────────────────────────────────────────────────────

function TabPuntos({ perfil }) {
  const [transacciones, setTransacciones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/club/transacciones')
      .then(r => setTransacciones(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-2xl">
      {/* Membership card */}
      <div
        className="relative overflow-hidden p-6 mb-8"
        style={{
          background: 'linear-gradient(135deg, #141000, #1e1800, #0d0d0d)',
          border: '1px solid rgba(255,215,0,0.2)',
          boxShadow: '0 12px 40px rgba(0,0,0,0.5), 0 0 60px rgba(255,215,0,0.03)',
        }}
      >
        <div
          className="absolute top-0 right-0 w-32 h-32 pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(255,215,0,0.07) 0%, transparent 70%)' }}
        />
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-white/25 text-xs uppercase tracking-widest mb-1">Club</p>
            <p className="text-white font-black text-base tracking-tight">THE BOX</p>
          </div>
          <NivelBadge nivel={perfil.nivel} />
        </div>
        <p className="text-white/25 text-xs uppercase tracking-widest mb-2">Tus BOX POINTS</p>
        <div className="flex items-baseline gap-3 mb-4">
          <span
            className="font-black leading-none"
            style={{
              fontSize: '64px',
              letterSpacing: '-3px',
              background: 'linear-gradient(90deg,#FFD700,#FFF176)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {perfil.box_points}
          </span>
          <span className="text-yellow-400/40 text-xs uppercase tracking-widest">pts</span>
        </div>
        <div className="h-0.5 mb-2" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <div
            className="h-full"
            style={{
              background: 'linear-gradient(90deg,#FFD700,#FFB800)',
              boxShadow: '0 0 6px rgba(255,215,0,0.4)',
              width: perfil.nivel === 'novato' ? '20%' : perfil.nivel === 'profesional' ? '55%' : '100%',
            }}
          />
        </div>
        <div className="flex justify-between">
          <p className="text-yellow-400/45 text-xs font-bold uppercase tracking-wide">{perfil.nivel}</p>
          {perfil.bienvenida_activa && (
            <p className="text-white/25 text-xs">Completá tu primer pedido para sumar puntos</p>
          )}
        </div>
      </div>

      <p className="text-white/25 text-xs uppercase tracking-widest mb-4">Historial de transacciones</p>
      {loading ? (
        <p className="text-white/25 text-sm">Cargando...</p>
      ) : transacciones.length === 0 ? (
        <p className="text-white/25 text-sm">Sin transacciones aún.</p>
      ) : (
        <div>
          {transacciones.map(t => (
            <div key={t.id} className="flex items-center justify-between py-3 border-b border-white/5">
              <div>
                <p className="text-white/70 text-sm">{t.motivo || t.tipo}</p>
                <p className="text-white/25 text-xs mt-0.5">
                  {new Date(t.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })}
                </p>
              </div>
              <p className={`font-black text-lg ${t.puntos > 0 ? 'text-green-400' : 'text-red-400'}`}>
                {t.puntos > 0 ? '+' : ''}{t.puntos}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Tab Mis Pedidos ──────────────────────────────────────────────────────────

const ESTADO_COLOR = {
  nuevo: 'text-white/40',
  en_cocina: 'text-orange-400',
  listo: 'text-yellow-400',
  en_camino: 'text-blue-400',
  entregado: 'text-green-400',
  cancelado: 'text-red-400',
};

function TabPedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/club/historial')
      .then(r => setPedidos(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-2xl">
      {loading ? (
        <p className="text-white/25 text-sm">Cargando...</p>
      ) : pedidos.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-white/25 mb-6">Aún no hiciste pedidos con esta cuenta.</p>
          <Link
            to="/menu"
            className="inline-block font-black px-8 py-3 text-sm uppercase tracking-widest text-black transition-opacity hover:opacity-90"
            style={{ background: 'linear-gradient(135deg,#FFD700,#FFB800)' }}
          >
            Ir al Menú
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {pedidos.map(p => (
            <div
              key={p.id}
              className="p-4"
              style={{ background: '#0e0e0e', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Link
                  to={`/pedido/${p.numero_pedido}`}
                  className="font-black text-sm hover:opacity-70 transition-opacity"
                  style={{ color: '#FFD700' }}
                >
                  {p.numero_pedido}
                </Link>
                <p className="text-white font-bold">${Number(p.total).toLocaleString('es-AR')}</p>
              </div>
              <div className="flex items-center justify-between">
                <p className={`text-xs font-bold uppercase tracking-wide ${ESTADO_COLOR[p.estado] || 'text-white/30'}`}>
                  {p.estado.replace(/_/g, ' ')}
                </p>
                <p className="text-white/25 text-xs">
                  {new Date(p.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── CanjeModal ───────────────────────────────────────────────────────────────

function CanjeModal({ perfil, onClose, onSuccess }) {
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCanjear = async () => {
    if (!selected) return;
    setLoading(true);
    setError('');
    try {
      await api.post('/club/canjear', { premio: selected.nombre, puntos_usados: selected.puntos });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al procesar el canje');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.85)' }}
      onClick={onClose}
    >
      <div
        className="relative overflow-hidden w-full max-w-md"
        style={{ background: '#0e0e0e', border: '1px solid rgba(255,215,0,0.15)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="absolute top-0 right-0 w-16 h-16 border-b border-l border-yellow-400/10 pointer-events-none" />
        <div className="p-6 border-b border-white/6 flex items-center justify-between">
          <div>
            <h3 className="text-white font-black text-lg">Canjear Premio</h3>
            <p className="text-yellow-400/70 text-sm font-black mt-0.5">{perfil.box_points} BOX POINTS disponibles</p>
          </div>
          <button onClick={onClose} className="text-white/25 hover:text-white text-3xl leading-none">&times;</button>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-2 gap-3 mb-6">
            {PREMIOS.map(p => {
              const canAfford = perfil.box_points >= p.puntos;
              const isSelected = selected?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => canAfford && setSelected(p)}
                  disabled={!canAfford}
                  className="p-4 text-left transition-all"
                  style={{
                    border: isSelected ? '1px solid rgba(255,215,0,0.6)' : canAfford ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(255,255,255,0.04)',
                    background: isSelected ? 'rgba(255,215,0,0.08)' : canAfford ? '#0a0a0a' : 'rgba(0,0,0,0.3)',
                    opacity: canAfford ? 1 : 0.35,
                    cursor: canAfford ? 'pointer' : 'not-allowed',
                  }}
                >
                  <p className="text-white/80 font-bold text-sm mb-1">{p.nombre}</p>
                  <p
                    className="font-black text-2xl"
                    style={isSelected ? { background: 'linear-gradient(90deg,#FFD700,#FFF176)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' } : { color: canAfford ? '#FFD700' : 'rgba(255,255,255,0.2)' }}
                  >
                    {p.puntos} pts
                  </p>
                </button>
              );
            })}
          </div>
          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-3 text-sm font-bold text-white/40 transition-colors hover:text-white/60"
              style={{ border: '1px solid rgba(255,255,255,0.1)' }}
            >
              Cancelar
            </button>
            <button
              onClick={handleCanjear}
              disabled={!selected || loading}
              className="flex-1 font-black py-3 text-sm uppercase tracking-widest text-black disabled:opacity-40 transition-opacity hover:opacity-90"
              style={{ background: 'linear-gradient(135deg,#FFD700,#FFB800)' }}
            >
              {loading ? 'Procesando...' : 'Confirmar Canje'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Tab Mis Canjes ───────────────────────────────────────────────────────────

const CANJE_ESTADO_COLOR = {
  pendiente: { color: 'rgba(255,215,0,0.7)',  bg: 'rgba(255,215,0,0.08)'   },
  aprobado:  { color: 'rgba(74,222,128,0.8)', bg: 'rgba(74,222,128,0.08)' },
  rechazado: { color: 'rgba(248,113,113,0.8)',bg: 'rgba(248,113,113,0.08)'},
};

function TabCanjes({ perfil, onPuntosChange }) {
  const [canjes, setCanjes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const cargarCanjes = useCallback(() => {
    setLoading(true);
    api.get('/club/canjes')
      .then(r => setCanjes(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { cargarCanjes(); }, [cargarCanjes]);

  const handleSuccess = () => { cargarCanjes(); onPuntosChange(); };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <p className="text-white/25 text-xs uppercase tracking-widest">Historial de canjes</p>
        <button
          onClick={() => setShowModal(true)}
          className="font-black px-6 py-2.5 text-xs uppercase tracking-widest text-black transition-opacity hover:opacity-90"
          style={{ background: 'linear-gradient(135deg,#FFD700,#FFB800)' }}
        >
          Canjear Premio
        </button>
      </div>

      {loading ? (
        <p className="text-white/25 text-sm">Cargando...</p>
      ) : canjes.length === 0 ? (
        <p className="text-white/25 text-sm">No canjeaste ningún premio aún.</p>
      ) : (
        <div className="space-y-3">
          {canjes.map(c => {
            const s = CANJE_ESTADO_COLOR[c.estado] || CANJE_ESTADO_COLOR.pendiente;
            return (
              <div
                key={c.id}
                className="flex items-center justify-between p-4"
                style={{ background: '#0e0e0e', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <div>
                  <p className="text-white/80 font-bold text-sm">{c.premio}</p>
                  <p className="text-white/25 text-xs mt-0.5">
                    {new Date(c.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-yellow-400/70 font-black text-sm">{c.puntos_usados} pts</p>
                  <span
                    className="text-xs font-black uppercase tracking-widest px-2 py-1"
                    style={{ color: s.color, background: s.bg }}
                  >
                    {c.estado}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <CanjeModal perfil={perfil} onClose={() => setShowModal(false)} onSuccess={handleSuccess} />
      )}
    </div>
  );
}

// ── ClubMiCuenta (main) ──────────────────────────────────────────────────────

export default function ClubMiCuenta() {
  const { miembro, cargando } = useAuthClub();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Perfil');
  const [perfil, setPerfil] = useState(null);

  const fetchPerfil = useCallback(() => {
    api.get('/club/perfil').then(r => setPerfil(r.data)).catch(console.error);
  }, []);

  useEffect(() => {
    if (!cargando && !miembro) navigate('/club');
  }, [cargando, miembro, navigate]);

  useEffect(() => {
    if (miembro) { setPerfil(miembro); fetchPerfil(); }
  }, [miembro, fetchPerfil]);

  if (cargando || !perfil) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050505' }}>
        <p className="text-white/25">Cargando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24" style={{ background: '#050505' }}>
      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-6 h-px bg-yellow-400/40" />
            <p className="text-yellow-400/60 text-xs font-black uppercase tracking-widest">Club The Box</p>
          </div>
          <h1 className="font-display font-black text-white" style={{ fontSize: '48px', lineHeight: 1, letterSpacing: '-2px' }}>
            Mi Cuenta
          </h1>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/8 mb-8 overflow-x-auto">
          {TABS.map(tab => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className="relative px-6 py-3 text-xs font-black uppercase tracking-widest whitespace-nowrap transition-colors"
                style={{ color: isActive ? '#FFD700' : 'rgba(255,255,255,0.3)' }}
              >
                {tab}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-0.5"
                    style={{
                      background: 'linear-gradient(90deg,#FFD700,#FFB800)',
                      boxShadow: '0 0 8px rgba(255,215,0,0.5)',
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {activeTab === 'Perfil'      && <TabPerfil perfil={perfil} onUpdate={fetchPerfil} />}
        {activeTab === 'Mis Puntos'  && <TabPuntos perfil={perfil} />}
        {activeTab === 'Mis Pedidos' && <TabPedidos />}
        {activeTab === 'Mis Canjes'  && <TabCanjes perfil={perfil} onPuntosChange={fetchPerfil} />}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verificar en el navegador**

Abrir `http://localhost:5173/club/mi-cuenta` (logueado):
- Header con eyebrow y título enorme
- Tab activo con línea dorada brillante
- Tab "Mis Puntos": membership card con gradiente oscuro, número grande con gradiente, progress bar con glow
- Tab "Mis Canjes": botón CTA con gradiente, badges de estado coloreados
- Modal de canje: card oscura con líneas decorativas, premio seleccionado con borde dorado

- [ ] **Step 3: Commit**

```bash
git add frontend/src/pages/club/ClubMiCuenta.jsx
git commit -m "feat: rediseño visual ClubMiCuenta — membership card + tabs premium"
```

---

## Task 4: Push y deploy

- [ ] **Step 1: Push a GitHub**

```bash
git push origin master
```

- [ ] **Step 2: Verificar deploy en Vercel**

El frontend se auto-despliega. Verificar en la URL de producción que las 4 páginas del Club se ven correctas.
