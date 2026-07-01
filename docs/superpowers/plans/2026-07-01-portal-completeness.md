# Portal Completeness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cerrar todos los gaps funcionales del portal Lion GSC: storage persistente de archivos, crear proyectos para clientes, aprobación inline de clientes, y perfil editable.

**Architecture:** Cuatro áreas independientes: (1) Vercel Blob reemplaza el filesystem local para uploads; (2) el asesor puede crear proyectos y asignarlos a clientes; (3) la lista de clientes permite aprobar/rechazar inline; (4) los clientes pueden editar su perfil. Todo sobre Next.js App Router + Prisma + PostgreSQL ya existente.

**Tech Stack:** Next.js 16 App Router, Prisma 7 + PrismaPg, `@vercel/blob`, bcryptjs, TypeScript strict, Tailwind-free (inline styles como el resto del portal).

---

## File Map

| Archivo | Acción | Qué hace |
|---------|--------|----------|
| `src/app/portal/asesor/subir/page.tsx` | Modificar | Quitar filtro `status=ACTIVE` en carga de clientes |
| `src/app/api/advisor/upload-update/route.ts` | Modificar | Vercel Blob + fix lowercase email |
| `src/app/api/advisor/upload-doc/route.ts` | Modificar | Vercel Blob |
| `src/app/api/advisor/projects/route.ts` | Modificar | Agregar POST para crear proyecto |
| `src/app/portal/asesor/proyecto/page.tsx` | Crear | Formulario para crear proyecto |
| `src/app/portal/asesor/clientes/page.tsx` | Modificar | Botones aprobar/rechazar inline para PENDING |
| `src/app/api/portal/profile/route.ts` | Crear | GET + PUT del perfil del cliente |
| `src/app/portal/perfil/page.tsx` | Crear | Página editar perfil (nombre, teléfono, contraseña) |
| `src/components/portal/PortalNav.tsx` | Modificar | Agregar "Agregar Proyecto" y "Mi Perfil" al nav |

---

## Task 1: Fix — clientes PENDING no aparecen en "Subir" + email case bug

**Files:**
- Modify: `src/app/portal/asesor/subir/page.tsx` línea 23
- Modify: `src/app/api/advisor/upload-update/route.ts` línea 13

- [ ] **Step 1: Quitar filtro ACTIVE en subir/page.tsx**

En `src/app/portal/asesor/subir/page.tsx`, cambiar línea 23:
```tsx
// ANTES
fetch('/api/advisor/clients?status=ACTIVE').then(r => r.json()).then(setClients);
// DESPUÉS
fetch('/api/advisor/clients').then(r => r.json()).then(setClients);
```

- [ ] **Step 2: Fix email lowercase en upload-update/route.ts**

En `src/app/api/advisor/upload-update/route.ts`, cambiar línea 13:
```typescript
// ANTES
const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email! } });
// DESPUÉS
const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email!.toLowerCase() } });
```

- [ ] **Step 3: Typecheck**

```bash
npx tsc --noEmit -p C:\Users\ciroc\mi-clon\tsconfig.json
# Expected: sin errores
```

- [ ] **Step 4: Commit**

```bash
git -C C:\Users\ciroc\mi-clon add src/app/portal/asesor/subir/page.tsx src/app/api/advisor/upload-update/route.ts
git -C C:\Users\ciroc\mi-clon commit -m "fix: show all clients in subir + lowercase advisor email"
```

---

## Task 2: Instalar Vercel Blob y configurar token

**Prerequisito manual (el usuario debe hacer esto en el browser):**
1. Ir a https://vercel.com → proyecto `lion-gsc` → Storage → "Create Database" → "Blob"
2. Darle nombre `lion-gsc-uploads`, crear
3. Copiar el valor de `BLOB_READ_WRITE_TOKEN`
4. En Vercel: Settings → Environment Variables → agregar `BLOB_READ_WRITE_TOKEN` = el token copiado

- [ ] **Step 1: Instalar paquete**

```bash
npm install --prefix C:\Users\ciroc\mi-clon @vercel/blob
```

- [ ] **Step 2: Agregar token al .env.local para desarrollo**

En `C:\Users\ciroc\mi-clon\.env.local`, agregar al final:
```
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_XXXXXXXXXXXXXXXX
```
(usar el token real copiado del dashboard de Vercel)

- [ ] **Step 3: Verificar instalación**

```bash
node -e "require('@vercel/blob'); console.log('OK')" --prefix C:\Users\ciroc\mi-clon
# Expected: OK
```

- [ ] **Step 4: Commit package.json actualizado**

```bash
git -C C:\Users\ciroc\mi-clon add package.json package-lock.json
git -C C:\Users\ciroc\mi-clon commit -m "chore: install @vercel/blob"
```

---

## Task 3: Migrar upload-update a Vercel Blob

**Files:**
- Modify: `src/app/api/advisor/upload-update/route.ts` (rewrite completo)

- [ ] **Step 1: Reescribir el route con Vercel Blob**

Reemplazar TODO el contenido de `src/app/api/advisor/upload-update/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { put } from '@vercel/blob';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const advisor = await prisma.advisor.findUnique({
    where: { email: session.user.email!.toLowerCase() },
  });
  if (!advisor) return NextResponse.json({ error: 'Asesor no encontrado' }, { status: 404 });

  const formData = await req.formData();
  const projectId = formData.get('projectId') as string;
  const title     = formData.get('title') as string;
  const body      = formData.get('body') as string | null;
  const file      = formData.get('image') as File | null;

  if (!projectId || !title) {
    return NextResponse.json({ error: 'Faltan campos' }, { status: 400 });
  }

  let imageUrl: string | null = null;

  if (file && file.size > 0) {
    const filename = `updates/${Date.now()}-${file.name.replace(/[^a-z0-9.\-_]/gi, '_')}`;
    const blob = await put(filename, file, { access: 'public' });
    imageUrl = blob.url;
  }

  const update = await prisma.update.create({
    data: { title, body: body || null, imageUrl, projectId, advisorId: advisor.id },
  });

  return NextResponse.json(update);
}
```

- [ ] **Step 2: Typecheck**

```bash
npx tsc --noEmit -p C:\Users\ciroc\mi-clon\tsconfig.json
# Expected: sin errores
```

- [ ] **Step 3: Commit**

```bash
git -C C:\Users\ciroc\mi-clon add src/app/api/advisor/upload-update/route.ts
git -C C:\Users\ciroc\mi-clon commit -m "feat: migrate upload-update to Vercel Blob"
```

---

## Task 4: Migrar upload-doc a Vercel Blob

**Files:**
- Modify: `src/app/api/advisor/upload-doc/route.ts` (rewrite completo)

- [ ] **Step 1: Reescribir el route con Vercel Blob**

Reemplazar TODO el contenido de `src/app/api/advisor/upload-doc/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { put } from '@vercel/blob';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const formData = await req.formData();
  const projectId = formData.get('projectId') as string;
  const name      = formData.get('name') as string;
  const type      = formData.get('type') as string;
  const file      = formData.get('file') as File | null;

  if (!projectId || !name || !type || !file) {
    return NextResponse.json({ error: 'Faltan campos' }, { status: 400 });
  }

  const filename = `docs/${Date.now()}-${file.name.replace(/[^a-z0-9.\-_]/gi, '_')}`;
  const blob = await put(filename, file, { access: 'public' });

  const doc = await prisma.document.create({
    data: { name, type, fileUrl: blob.url, projectId },
  });

  return NextResponse.json(doc);
}
```

- [ ] **Step 2: Typecheck**

```bash
npx tsc --noEmit -p C:\Users\ciroc\mi-clon\tsconfig.json
# Expected: sin errores
```

- [ ] **Step 3: Commit**

```bash
git -C C:\Users\ciroc\mi-clon add src/app/api/advisor/upload-doc/route.ts
git -C C:\Users\ciroc\mi-clon commit -m "feat: migrate upload-doc to Vercel Blob"
```

---

## Task 5: API POST /api/advisor/projects — crear proyecto para cliente

**Files:**
- Modify: `src/app/api/advisor/projects/route.ts` — agregar método POST

El schema de `Project` en Prisma: `name String, country String, city String, status String, totalAmount Float, userId String`.

- [ ] **Step 1: Agregar POST al final del archivo existente**

En `src/app/api/advisor/projects/route.ts`, agregar después del cierre de la función GET:

```typescript
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const body = await req.json();
  const { userId, name, country, city, status, totalAmount } = body as {
    userId: string;
    name: string;
    country: string;
    city: string;
    status: string;
    totalAmount: number;
  };

  if (!userId || !name || !country || !city || !status || totalAmount == null) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }

  // Verify client belongs to this advisor
  const advisor = await prisma.advisor.findUnique({
    where: { email: session.user.email!.toLowerCase() },
  });
  if (!advisor) return NextResponse.json({ error: 'Asesor no encontrado' }, { status: 404 });

  const client = await prisma.user.findFirst({
    where: { id: userId, advisorId: advisor.id },
  });
  if (!client) return NextResponse.json({ error: 'Cliente no pertenece a este asesor' }, { status: 403 });

  const project = await prisma.project.create({
    data: { name, country, city, status, totalAmount: Number(totalAmount), userId },
  });

  return NextResponse.json(project, { status: 201 });
}
```

- [ ] **Step 2: Typecheck**

```bash
npx tsc --noEmit -p C:\Users\ciroc\mi-clon\tsconfig.json
# Expected: sin errores
```

- [ ] **Step 3: Commit**

```bash
git -C C:\Users\ciroc\mi-clon add src/app/api/advisor/projects/route.ts
git -C C:\Users\ciroc\mi-clon commit -m "feat: POST /api/advisor/projects — create project for client"
```

---

## Task 6: Página "Agregar Proyecto" para asesor + nav

**Files:**
- Create: `src/app/portal/asesor/proyecto/page.tsx`
- Modify: `src/components/portal/PortalNav.tsx` — agregar item en ADVISOR_EXTRA

- [ ] **Step 1: Crear la página**

Crear `src/app/portal/asesor/proyecto/page.tsx`:

```tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

type ClientItem = { id: string; name: string; status: string };

const PROJECT_STATUSES = [
  { value: 'signed', label: 'Contrato firmado' },
  { value: 'in_progress', label: 'En proceso' },
  { value: 'delivered', label: 'Entregado' },
];

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#161616', border: '1px solid #2a2a2a', borderRadius: 6,
  color: '#efefef', fontSize: 14, padding: '10px 14px', outline: 'none', boxSizing: 'border-box',
};

export default function AgregarProyectoPage() {
  const router = useRouter();
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [form, setForm] = useState({
    userId: '', name: '', country: '', city: '', status: 'signed', totalAmount: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/advisor/clients').then(r => r.json()).then(setClients);
  }, []);

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseFloat(form.totalAmount);
    if (isNaN(amount) || amount <= 0) { setError('Ingresá un monto válido'); return; }
    setLoading(true);
    setError('');
    const res = await fetch('/api/advisor/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, totalAmount: amount }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? 'Error al crear el proyecto'); setLoading(false); return; }
    router.push('/portal/asesor/subir');
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Agregar proyecto</h1>
        <p style={{ color: '#888', fontSize: 13, margin: 0 }}>
          Asigná un proyecto de inversión a un cliente.
        </p>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            CLIENTE *
          </label>
          <select value={form.userId} onChange={e => set('userId', e.target.value)} required style={{ ...inputStyle, cursor: 'pointer' }}>
            <option value="">Seleccioná un cliente</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}{c.status === 'PENDING' ? ' (pendiente)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            NOMBRE DEL PROYECTO *
          </label>
          <input style={inputStyle} type="text" value={form.name} onChange={e => set('name', e.target.value)}
            placeholder="Ej: Quinta da Mangueiras" required />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              PAÍS *
            </label>
            <input style={inputStyle} type="text" value={form.country} onChange={e => set('country', e.target.value)}
              placeholder="Brasil" required />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
              CIUDAD *
            </label>
            <input style={inputStyle} type="text" value={form.city} onChange={e => set('city', e.target.value)}
              placeholder="Maragogi" required />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            ESTADO *
          </label>
          <select value={form.status} onChange={e => set('status', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
            {PROJECT_STATUSES.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6, letterSpacing: '0.06em' }}>
            MONTO TOTAL (USD) *
          </label>
          <input style={inputStyle} type="number" min="0" step="0.01" value={form.totalAmount}
            onChange={e => set('totalAmount', e.target.value)} placeholder="75000" required />
        </div>

        {error && (
          <p style={{ color: '#ef4444', fontSize: 13, margin: 0, background: 'rgba(239,68,68,0.1)', padding: '10px 14px', borderRadius: 6 }}>
            {error}
          </p>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <button type="submit" disabled={loading} style={{
            flex: 1, background: '#C9922A', color: '#101010', border: 'none', borderRadius: 6,
            padding: '12px', fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
          }}>
            {loading ? 'Creando...' : 'Crear proyecto'}
          </button>
          <button type="button" onClick={() => router.back()} style={{
            background: 'none', border: '1px solid #2a2a2a', color: '#888', borderRadius: 6,
            padding: '12px 20px', fontSize: 14, cursor: 'pointer',
          }}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Agregar "Agregar Proyecto" al nav del asesor**

En `src/components/portal/PortalNav.tsx`, en el array `ADVISOR_EXTRA`, agregar después de `'Agregar Cliente'`:

```tsx
const ADVISOR_EXTRA: NavItem[] = [
  { label: 'Panel Asesor', href: '/portal/asesor', icon: '⚙️', exact: true },
  { label: 'Clientes', href: '/portal/asesor/clientes', icon: '👥' },
  { label: 'Agregar Cliente', href: '/portal/asesor/agregar', icon: '➕' },
  { label: 'Agregar Proyecto', href: '/portal/asesor/proyecto', icon: '🏗️' },  // ← nueva línea
  { label: 'Subir Avance', href: '/portal/asesor/subir', icon: '📤' },
  { label: 'Pendientes', href: '/portal/asesor/pendientes', icon: '🕐' },
];
```

- [ ] **Step 3: Typecheck**

```bash
npx tsc --noEmit -p C:\Users\ciroc\mi-clon\tsconfig.json
# Expected: sin errores
```

- [ ] **Step 4: Commit**

```bash
git -C C:\Users\ciroc\mi-clon add src/app/portal/asesor/proyecto/page.tsx src/components/portal/PortalNav.tsx
git -C C:\Users\ciroc\mi-clon commit -m "feat: agregar proyecto para cliente desde panel asesor"
```

---

## Task 7: Aprobar/rechazar cliente inline desde lista de clientes

**Files:**
- Modify: `src/app/portal/asesor/clientes/page.tsx`

El endpoint de aprobación ya existe: `POST /api/advisor/approve` con body `{ userId, action: 'approve' | 'reject' }`.

- [ ] **Step 1: Agregar función `act` y botones en la lista**

Reemplazar TODO el contenido de `src/app/portal/asesor/clientes/page.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';

type Client = {
  id: string; name: string; email: string;
  phone: string | null; status: string; hobbies: string[]; createdAt: string;
};

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const data = await fetch('/api/advisor/clients').then(r => r.json());
    setClients(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function act(userId: string, action: 'approve' | 'reject') {
    await fetch('/api/advisor/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, action }),
    });
    load();
  }

  if (loading) return <p style={{ color: '#888' }}>Cargando...</p>;

  const active = clients.filter(c => c.status === 'ACTIVE');
  const pending = clients.filter(c => c.status === 'PENDING');

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Mis clientes</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        {active.length} activos · {pending.length} pendientes
      </p>

      {pending.length > 0 && (
        <>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: '#C9922A', letterSpacing: '0.06em', margin: '0 0 12px' }}>
            🕐 PENDIENTES DE APROBACIÓN
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32 }}>
            {pending.map(c => (
              <div key={c.id} style={{
                background: '#161616', border: '1px solid rgba(201,146,42,0.2)', borderRadius: 8,
                padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16,
              }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 600, margin: '0 0 2px' }}>{c.name}</p>
                  <p style={{ color: '#888', fontSize: 12, margin: 0 }}>
                    {c.email}{c.phone ? ` · ${c.phone}` : ''}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => act(c.id, 'approve')} style={{
                    background: '#4caf50', color: '#fff', border: 'none',
                    borderRadius: 4, padding: '7px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}>
                    Aprobar
                  </button>
                  <button onClick={() => act(c.id, 'reject')} style={{
                    background: 'none', color: '#e05c5c', border: '1px solid #e05c5c',
                    borderRadius: 4, padding: '7px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}>
                    Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 style={{ fontSize: 14, fontWeight: 700, color: '#888', letterSpacing: '0.06em', margin: '0 0 12px' }}>
        CLIENTES ACTIVOS
      </h2>
      {active.length === 0 ? (
        <p style={{ color: '#555', fontSize: 14 }}>No hay clientes activos aún.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {active.map(c => (
            <div key={c.id} style={{
              background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '16px 20px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div>
                  <p style={{ fontWeight: 600, margin: '0 0 2px' }}>{c.name}</p>
                  <p style={{ color: '#888', fontSize: 12, margin: 0 }}>
                    {c.email}{c.phone ? ` · ${c.phone}` : ''}
                  </p>
                </div>
                {c.phone && (
                  <a href={`https://wa.me/${c.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"
                    style={{ background: '#25D366', color: '#fff', borderRadius: 4, padding: '6px 14px', fontSize: 11, fontWeight: 600, textDecoration: 'none' }}>
                    WhatsApp
                  </a>
                )}
              </div>
              {c.hobbies.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  <span style={{ color: '#888', fontSize: 11 }}>Hobbies:</span>
                  {c.hobbies.map(h => (
                    <span key={h} style={{ background: '#1e1e1e', color: '#C9922A', fontSize: 11, padding: '2px 10px', borderRadius: 12 }}>{h}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Typecheck**

```bash
npx tsc --noEmit -p C:\Users\ciroc\mi-clon\tsconfig.json
# Expected: sin errores
```

- [ ] **Step 3: Commit**

```bash
git -C C:\Users\ciroc\mi-clon add src/app/portal/asesor/clientes/page.tsx
git -C C:\Users\ciroc\mi-clon commit -m "feat: aprobar/rechazar clientes inline en lista"
```

---

## Task 8: API /api/portal/profile (GET + PUT)

**Files:**
- Create: `src/app/api/portal/profile/route.ts`

El cliente puede editar: `name`, `phone`. Cambiar contraseña requiere `currentPassword` + `newPassword`.

- [ ] **Step 1: Crear el route**

Crear `src/app/api/portal/profile/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { compare, hash } from 'bcryptjs';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, phone: true },
  });

  return NextResponse.json(user);
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const body = await req.json();
  const { name, phone, currentPassword, newPassword } = body as {
    name?: string;
    phone?: string;
    currentPassword?: string;
    newPassword?: string;
  };

  const updateData: { name?: string; phone?: string | null; password?: string } = {};

  if (name?.trim()) updateData.name = name.trim();
  if (phone !== undefined) updateData.phone = phone.trim() || null;

  if (newPassword) {
    if (!currentPassword) {
      return NextResponse.json({ error: 'Ingresá tu contraseña actual' }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    const valid = await compare(currentPassword, user.password);
    if (!valid) return NextResponse.json({ error: 'Contraseña actual incorrecta' }, { status: 400 });
    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'La nueva contraseña debe tener al menos 6 caracteres' }, { status: 400 });
    }
    updateData.password = await hash(newPassword, 10);
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: 'No hay cambios para guardar' }, { status: 400 });
  }

  await prisma.user.update({ where: { id: session.user.id }, data: updateData });

  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Typecheck**

```bash
npx tsc --noEmit -p C:\Users\ciroc\mi-clon\tsconfig.json
# Expected: sin errores
```

- [ ] **Step 3: Commit**

```bash
git -C C:\Users\ciroc\mi-clon add src/app/api/portal/profile/route.ts
git -C C:\Users\ciroc\mi-clon commit -m "feat: GET+PUT /api/portal/profile — edit name, phone, password"
```

---

## Task 9: Página /portal/perfil — editar perfil del cliente

**Files:**
- Create: `src/app/portal/perfil/page.tsx`
- Modify: `src/components/portal/PortalNav.tsx` — agregar "Mi Perfil" al nav del cliente

- [ ] **Step 1: Crear la página**

Crear `src/app/portal/perfil/page.tsx`:

```tsx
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
```

- [ ] **Step 2: Agregar "Mi Perfil" al nav del cliente**

En `src/components/portal/PortalNav.tsx`, en el array `CLIENT_NAV`, agregar al final:

```tsx
const CLIENT_NAV: NavItem[] = [
  { label: 'Inicio', href: '/portal', icon: '🏠', exact: true },
  { label: 'Mis Proyectos', href: '/portal/proyectos', icon: '🏗️' },
  { label: 'Avances de Obra', href: '/portal/avances', icon: '📸' },
  { label: 'Documentos', href: '/portal/documentos', icon: '📄' },
  { label: 'Mi Regalo', href: '/portal/regalo', icon: '🎁' },
  { label: 'Referidos', href: '/portal/referidos', icon: '🤝' },
  { label: 'Mi Perfil', href: '/portal/perfil', icon: '👤' },  // ← nueva línea
];
```

- [ ] **Step 3: Typecheck**

```bash
npx tsc --noEmit -p C:\Users\ciroc\mi-clon\tsconfig.json
# Expected: sin errores
```

- [ ] **Step 4: Commit**

```bash
git -C C:\Users\ciroc\mi-clon add src/app/portal/perfil/page.tsx src/components/portal/PortalNav.tsx
git -C C:\Users\ciroc\mi-clon commit -m "feat: Mi Perfil — editar nombre, teléfono y contraseña"
```

---

## Task 10: Deploy final + configurar Vercel Blob token

- [ ] **Step 1: Verificar que el token de Vercel Blob esté configurado en Vercel**

Ir a https://vercel.com → proyecto lion-gsc → Settings → Environment Variables.
Confirmar que `BLOB_READ_WRITE_TOKEN` existe con el valor correcto.

- [ ] **Step 2: Typecheck global final**

```bash
npx tsc --noEmit -p C:\Users\ciroc\mi-clon\tsconfig.json
# Expected: sin errores
```

- [ ] **Step 3: Deploy a producción**

```bash
Set-Location C:\Users\ciroc\mi-clon; npx vercel --prod
# Expected: "Aliased: https://lion-gsc.vercel.app"
```

- [ ] **Step 4: Smoke test manual**

Verificar en https://lion-gsc.vercel.app:
1. Alan (ASESOR) → Panel Asesor → Clientes: ve clientes ACTIVOS y PENDIENTES con botones aprobar/rechazar
2. Alan → Agregar Proyecto: puede crear un proyecto asignado a un cliente
3. Alan → Subir Avance: puede subir foto (va a Vercel Blob, URL pública)
4. Alan → Subir Documento: puede subir PDF (va a Vercel Blob, URL pública)
5. Cliente → Mi Perfil: puede cambiar nombre, teléfono y contraseña
6. Cliente → Dashboard: muestra proyectos, avances, documentos actualizados

---

## Self-Review

**Spec coverage:**
- ✅ Fix ACTIVE filter en Subir → Task 1
- ✅ Vercel Blob storage → Tasks 2, 3, 4
- ✅ Crear proyectos para clientes → Tasks 5, 6
- ✅ Aprobar inline en lista de clientes → Task 7
- ✅ Perfil editable (nombre, teléfono, contraseña) → Tasks 8, 9
- ✅ Nav actualizado con nuevas páginas → Tasks 6 (Agregar Proyecto) y 9 (Mi Perfil)

**Type consistency:**
- `POST /api/advisor/projects` recibe `{ userId, name, country, city, status, totalAmount }` — coincide con el form en `AgregarProyectoPage`
- `PUT /api/portal/profile` acepta `{ name?, phone?, currentPassword?, newPassword? }` — coincide con los dos forms de `PerfilPage`
- `ClientItem` en Task 6 page tiene `{ id, name, status }` — la API devuelve estos campos
