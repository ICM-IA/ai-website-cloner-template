# App de confirmación de entregas — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir una app web mobile-first (`delivery-app/`) donde deliveries
inician sesión por local, ven sus envíos "en camino" de GoHighLevel (GHL) y los
confirman con dos botones, con soporte offline.

**Architecture:** Frontend Vite + React + TS + Tailwind. Un proxy serverless
(funciones Vercel en `api/`) guarda el token de GHL y las credenciales de Vercel
KV, resolviendo CORS y seguridad. KV asigna los slots diarios de Edison por orden
de llegada. Las confirmaciones pasan por una cola offline en IndexedDB.

**Tech Stack:** Vite, React 19, TypeScript strict, Tailwind CSS v4, Vitest +
@testing-library/react, @vercel/node, @vercel/kv, nanoid, idb-keyval.

**Spec:** `docs/superpowers/specs/2026-08-12-delivery-confirm-app-design.md`

**Convención de rutas:** todas las rutas son relativas a `delivery-app/`.

**Nota GHL:** los endpoints de GHL v2 (LeadConnector) usados aquí
(`/contacts/search`, `/contacts/{id}/tags`) siguen el patrón documentado, pero
sus nombres de campos pueden variar según la cuenta. El código los aísla en
`api/_lib/ghl.ts` para ajustarlos en un solo lugar si hace falta.

---

## Estructura de archivos

```
delivery-app/
├── api/
│   ├── _lib/
│   │   ├── ghl.ts          # cliente servidor→GHL (search + tags) y mapeo
│   │   ├── slots.ts        # lógica de asignación de slots (usa KV)
│   │   └── config.ts       # LOCALES, tags, mapeo de campos (lee env)
│   ├── session.ts          # POST reclama/recupera slot; DELETE libera
│   ├── shipments.ts        # GET envíos por deliveryTag+localTag
│   └── confirm.ts          # POST confirma (tags GHL)
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── types/index.ts
│   ├── config/locales.ts   # espejo cliente de locales (sin secretos)
│   ├── context/AppContext.tsx
│   ├── lib/
│   │   ├── api.ts          # fetch a /api/*
│   │   ├── db.ts           # wrapper IndexedDB (idb-keyval)
│   │   ├── outbox.ts       # cola offline de confirmaciones
│   │   └── storage.ts      # sesión, deviceId, cache de lista (localStorage)
│   └── components/
│       ├── LoginScreen.tsx
│       ├── ShipmentList.tsx
│       ├── ShipmentCard.tsx
│       ├── SlotBadge.tsx
│       └── OfflineBanner.tsx
├── .env.example
├── vercel.json
├── vite.config.ts
├── vitest.setup.ts
├── tailwind.config.ts / postcss.config.mjs
├── tsconfig.json
├── package.json
└── README.md
```

---

## Task 1: Scaffold del proyecto

**Files:**
- Create: `delivery-app/` (todo el árbol base)

- [ ] **Step 1: Crear la app Vite**

Run (desde `C:/Users/ciroc/mi-clon`):
```bash
npm create vite@latest delivery-app -- --template react-ts
```
Expected: crea `delivery-app/` con la plantilla react-ts.

- [ ] **Step 2: Instalar dependencias**

Run (desde `delivery-app/`):
```bash
npm install nanoid idb-keyval
npm install -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom tailwindcss @tailwindcss/postcss autoprefixer @vercel/node @vercel/kv
```
Expected: instala sin errores.

- [ ] **Step 3: Configurar Tailwind v4**

Create `delivery-app/postcss.config.mjs`:
```js
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
```

Replace `delivery-app/src/index.css` con:
```css
@import "tailwindcss";

:root { color-scheme: light; }
html, body, #root { height: 100%; }
body { margin: 0; background: #f4f5f7; }
```

- [ ] **Step 4: Configurar Vitest**

Create `delivery-app/vitest.setup.ts`:
```ts
import '@testing-library/jest-dom/vitest';
```

Replace `delivery-app/vite.config.ts` con:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
  },
});
```

- [ ] **Step 5: Agregar scripts de test**

Modify `delivery-app/package.json` — en `"scripts"` agregar:
```json
"test": "vitest run",
"test:watch": "vitest",
"typecheck": "tsc --noEmit"
```

- [ ] **Step 6: Verificar que arranca**

Run: `npm run dev`
Expected: sirve en `http://localhost:5173` sin errores. Detener con Ctrl+C.

- [ ] **Step 7: Commit**

```bash
git add delivery-app
git commit -m "chore(delivery-app): scaffold Vite + React + TS + Tailwind + Vitest"
```

---

## Task 2: Tipos compartidos

**Files:**
- Create: `delivery-app/src/types/index.ts`

- [ ] **Step 1: Escribir los tipos**

Create `delivery-app/src/types/index.ts`:
```ts
export type LocalKey = 'entre_rios' | 'edison';

export interface LocalConfig {
  key: LocalKey;
  name: string;
  localTag: string;
  slots: { tag: string; label: string }[];
}

export interface Session {
  local: LocalKey;
  localName: string;
  localTag: string;
  deliveryTag: string;
  slotLabel: string;
  deviceId: string;
  date: string; // YYYY-MM-DD
}

export interface Shipment {
  contactId: string;
  contactName: string;
  address: string;
  phone: string;
  amount?: number;
  orderId?: string;
}

export type ConfirmStatus = 'entregado' | 'no_entregado';

export interface Confirmation {
  contactId: string;
  orderId?: string;
  deliveryId: string;
  status: ConfirmStatus;
  timestamp: string; // ISO 8601
}

export interface OutboxItem extends Confirmation {
  localId: string;
  syncState: 'pending' | 'synced' | 'error';
  attempts: number;
}
```

- [ ] **Step 2: Verificar tipos**

Run: `npm run typecheck`
Expected: sin errores.

- [ ] **Step 3: Commit**

```bash
git add src/types/index.ts
git commit -m "feat(delivery-app): tipos compartidos del dominio"
```

---

## Task 3: Config de locales (cliente)

**Files:**
- Create: `delivery-app/src/config/locales.ts`
- Test: `delivery-app/src/config/locales.test.ts`

- [ ] **Step 1: Escribir el test**

Create `delivery-app/src/config/locales.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { LOCALES, getLocal } from './locales';

describe('locales config', () => {
  it('define los dos locales', () => {
    expect(LOCALES.map((l) => l.key).sort()).toEqual(['edison', 'entre_rios']);
  });

  it('edison tiene 2 slots en orden', () => {
    const edison = getLocal('edison');
    expect(edison.slots.map((s) => s.tag)).toEqual(['dely 1', 'dely 2']);
  });

  it('entre_rios tiene 1 slot con tag "dely 1"', () => {
    const er = getLocal('entre_rios');
    expect(er.slots).toHaveLength(1);
    expect(er.slots[0].tag).toBe('dely 1');
    expect(er.localTag).toBe('local entre rios');
  });

  it('getLocal lanza si no existe', () => {
    // @ts-expect-error probando input inválido
    expect(() => getLocal('otro')).toThrow();
  });
});
```

- [ ] **Step 2: Correr test (debe fallar)**

Run: `npx vitest run src/config/locales.test.ts`
Expected: FAIL ("Cannot find module './locales'").

- [ ] **Step 3: Implementar la config**

Create `delivery-app/src/config/locales.ts`:
```ts
import type { LocalConfig, LocalKey } from '../types';

// Los tags deben coincidir con los tags reales en GoHighLevel.
export const LOCALES: LocalConfig[] = [
  {
    key: 'entre_rios',
    name: 'Entre Ríos',
    localTag: 'local entre rios',
    slots: [{ tag: 'dely 1', label: 'Dely 1' }],
  },
  {
    key: 'edison',
    name: 'Edison',
    localTag: 'local edison',
    slots: [
      { tag: 'dely 1', label: 'Dely 1' },
      { tag: 'dely 2', label: 'Dely 2' },
    ],
  },
];

export function getLocal(key: LocalKey): LocalConfig {
  const found = LOCALES.find((l) => l.key === key);
  if (!found) throw new Error(`Local desconocido: ${key}`);
  return found;
}
```

- [ ] **Step 4: Correr test (debe pasar)**

Run: `npx vitest run src/config/locales.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/config/locales.ts src/config/locales.test.ts
git commit -m "feat(delivery-app): config de locales y slots"
```

---

## Task 4: storage.ts (localStorage)

**Files:**
- Create: `delivery-app/src/lib/storage.ts`
- Test: `delivery-app/src/lib/storage.test.ts`

- [ ] **Step 1: Escribir el test**

Create `delivery-app/src/lib/storage.test.ts`:
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import {
  getDeviceId,
  saveSession,
  loadSession,
  clearSession,
  cacheShipments,
  loadCachedShipments,
} from './storage';
import type { Session, Shipment } from '../types';

const session: Session = {
  local: 'edison',
  localName: 'Edison',
  localTag: 'local_edison',
  deliveryTag: 'dely_1',
  slotLabel: 'Dely 1',
  deviceId: 'dev-123',
  date: '2026-08-12',
};

const shipments: Shipment[] = [
  { contactId: 'c1', contactName: 'Ana', address: 'Calle 1', phone: '111' },
];

beforeEach(() => localStorage.clear());

describe('storage', () => {
  it('getDeviceId genera y persiste el mismo id', () => {
    const a = getDeviceId();
    const b = getDeviceId();
    expect(a).toBe(b);
    expect(a).toHaveLength(21); // nanoid default
  });

  it('guarda y carga la sesión', () => {
    saveSession(session);
    expect(loadSession()).toEqual(session);
  });

  it('clearSession borra la sesión pero conserva deviceId', () => {
    const id = getDeviceId();
    saveSession(session);
    clearSession();
    expect(loadSession()).toBeNull();
    expect(getDeviceId()).toBe(id);
  });

  it('cachea y carga la lista de envíos', () => {
    cacheShipments(shipments);
    expect(loadCachedShipments()).toEqual(shipments);
  });

  it('loadSession devuelve null si hay JSON corrupto', () => {
    localStorage.setItem('dc.session', '{no-json');
    expect(loadSession()).toBeNull();
  });
});
```

- [ ] **Step 2: Correr test (debe fallar)**

Run: `npx vitest run src/lib/storage.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar storage**

Create `delivery-app/src/lib/storage.ts`:
```ts
import { nanoid } from 'nanoid';
import type { Session, Shipment } from '../types';

const K_DEVICE = 'dc.deviceId';
const K_SESSION = 'dc.session';
const K_SHIPMENTS = 'dc.shipments';

export function getDeviceId(): string {
  let id = localStorage.getItem(K_DEVICE);
  if (!id) {
    id = nanoid();
    localStorage.setItem(K_DEVICE, id);
  }
  return id;
}

export function saveSession(s: Session): void {
  localStorage.setItem(K_SESSION, JSON.stringify(s));
}

export function loadSession(): Session | null {
  const raw = localStorage.getItem(K_SESSION);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  localStorage.removeItem(K_SESSION);
  localStorage.removeItem(K_SHIPMENTS);
}

export function cacheShipments(list: Shipment[]): void {
  localStorage.setItem(K_SHIPMENTS, JSON.stringify(list));
}

export function loadCachedShipments(): Shipment[] {
  const raw = localStorage.getItem(K_SHIPMENTS);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Shipment[];
  } catch {
    return [];
  }
}
```

- [ ] **Step 4: Correr test (debe pasar)**

Run: `npx vitest run src/lib/storage.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/storage.ts src/lib/storage.test.ts
git commit -m "feat(delivery-app): storage de sesión, deviceId y cache"
```

---

## Task 5: outbox.ts (cola offline en IndexedDB)

**Files:**
- Create: `delivery-app/src/lib/db.ts`
- Create: `delivery-app/src/lib/outbox.ts`
- Test: `delivery-app/src/lib/outbox.test.ts`

- [ ] **Step 1: Escribir el wrapper de IndexedDB**

Create `delivery-app/src/lib/db.ts`:
```ts
import { get, set, del, createStore } from 'idb-keyval';

const store = createStore('delivery-confirm', 'kv');

export const dbGet = <T>(key: string) => get<T>(key, store);
export const dbSet = (key: string, val: unknown) => set(key, val, store);
export const dbDel = (key: string) => del(key, store);
```

- [ ] **Step 2: Escribir el test del outbox**

Create `delivery-app/src/lib/outbox.test.ts`:
```ts
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock del wrapper db con un objeto en memoria.
const mem = new Map<string, unknown>();
vi.mock('./db', () => ({
  dbGet: async (k: string) => mem.get(k),
  dbSet: async (k: string, v: unknown) => void mem.set(k, v),
  dbDel: async (k: string) => void mem.delete(k),
}));

import { enqueue, listOutbox, markSynced, markError, pendingCount } from './outbox';
import type { Confirmation } from '../types';

const conf: Confirmation = {
  contactId: 'c1',
  deliveryId: 'dely_1',
  status: 'entregado',
  timestamp: '2026-08-12T10:00:00.000Z',
};

beforeEach(() => mem.clear());

describe('outbox', () => {
  it('encola una confirmación como pending', async () => {
    const item = await enqueue(conf);
    expect(item.syncState).toBe('pending');
    expect(item.localId).toBeTruthy();
    expect(await listOutbox()).toHaveLength(1);
  });

  it('markSynced actualiza el estado', async () => {
    const item = await enqueue(conf);
    await markSynced(item.localId);
    const all = await listOutbox();
    expect(all[0].syncState).toBe('synced');
  });

  it('markError incrementa intentos', async () => {
    const item = await enqueue(conf);
    await markError(item.localId);
    const all = await listOutbox();
    expect(all[0].syncState).toBe('error');
    expect(all[0].attempts).toBe(1);
  });

  it('pendingCount cuenta pending y error', async () => {
    const a = await enqueue(conf);
    await enqueue(conf);
    await markSynced(a.localId);
    expect(await pendingCount()).toBe(1);
  });

  it('conserva el orden de encolado', async () => {
    const a = await enqueue({ ...conf, contactId: 'c1' });
    const b = await enqueue({ ...conf, contactId: 'c2' });
    const all = await listOutbox();
    expect(all.map((i) => i.localId)).toEqual([a.localId, b.localId]);
  });
});
```

- [ ] **Step 3: Correr test (debe fallar)**

Run: `npx vitest run src/lib/outbox.test.ts`
Expected: FAIL (módulo `./outbox` inexistente).

- [ ] **Step 4: Implementar el outbox**

Create `delivery-app/src/lib/outbox.ts`:
```ts
import { nanoid } from 'nanoid';
import { dbGet, dbSet } from './db';
import type { Confirmation, OutboxItem } from '../types';

const KEY = 'outbox';

async function readAll(): Promise<OutboxItem[]> {
  return (await dbGet<OutboxItem[]>(KEY)) ?? [];
}

async function writeAll(items: OutboxItem[]): Promise<void> {
  await dbSet(KEY, items);
}

export async function enqueue(conf: Confirmation): Promise<OutboxItem> {
  const item: OutboxItem = {
    ...conf,
    localId: nanoid(),
    syncState: 'pending',
    attempts: 0,
  };
  const items = await readAll();
  items.push(item);
  await writeAll(items);
  return item;
}

export async function listOutbox(): Promise<OutboxItem[]> {
  return readAll();
}

async function update(localId: string, patch: Partial<OutboxItem>): Promise<void> {
  const items = await readAll();
  const next = items.map((i) => (i.localId === localId ? { ...i, ...patch } : i));
  await writeAll(next);
}

export async function markSynced(localId: string): Promise<void> {
  await update(localId, { syncState: 'synced' });
}

export async function markError(localId: string): Promise<void> {
  const items = await readAll();
  const item = items.find((i) => i.localId === localId);
  await update(localId, {
    syncState: 'error',
    attempts: (item?.attempts ?? 0) + 1,
  });
}

export async function pendingCount(): Promise<number> {
  const items = await readAll();
  return items.filter((i) => i.syncState !== 'synced').length;
}
```

- [ ] **Step 5: Correr test (debe pasar)**

Run: `npx vitest run src/lib/outbox.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/db.ts src/lib/outbox.ts src/lib/outbox.test.ts
git commit -m "feat(delivery-app): cola offline (outbox) en IndexedDB"
```

---

## Task 6: Config y helpers del servidor (GHL)

**Files:**
- Create: `delivery-app/api/_lib/config.ts`
- Create: `delivery-app/api/_lib/ghl.ts`
- Test: `delivery-app/api/_lib/ghl.test.ts`

- [ ] **Step 1: Escribir la config del servidor**

Create `delivery-app/api/_lib/config.ts`:
```ts
// Config del servidor. Lee env; valores por defecto para desarrollo.
export const GHL_BASE = 'https://services.leadconnectorhq.com';
export const GHL_VERSION = '2021-07-28';

export const TAGS = {
  enCamino: process.env.TAG_EN_CAMINO ?? 'en camino',
  entregado: process.env.TAG_ENTREGADO ?? 'entregado',
  noEntregado: process.env.TAG_NO_ENTREGADO ?? 'no entregado',
};

// Nombres de custom fields en GHL para mapear el envío.
export const FIELD_MAP = {
  address: process.env.GHL_FIELD_ADDRESS ?? 'address1',
  amount: process.env.GHL_FIELD_AMOUNT ?? 'monto',
  orderId: process.env.GHL_FIELD_ORDER ?? 'order_id',
};

// Códigos de acceso por local (login).
export const ACCESS_CODES: Record<string, string> = {
  entre_rios: process.env.CODE_ENTRE_RIOS ?? '',
  edison: process.env.CODE_EDISON ?? '',
};

export const APP_TIMEZONE = process.env.APP_TIMEZONE ?? 'America/Argentina/Buenos_Aires';

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Falta env ${name}`);
  return v;
}
```

- [ ] **Step 2: Escribir el test del cliente GHL (mapeo)**

Create `delivery-app/api/_lib/ghl.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mapContactToShipment, searchShipments } from './ghl';

beforeEach(() => vi.restoreAllMocks());

describe('mapContactToShipment', () => {
  it('mapea nombre, dirección, teléfono, monto y orderId', () => {
    const contact = {
      id: 'c1',
      firstName: 'Ana',
      lastName: 'Gómez',
      phone: '+549111',
      address1: 'Calle 1',
      customFields: [
        { id: 'monto', value: '2500' },
        { id: 'order_id', value: 'ORD-9' },
      ],
    };
    expect(mapContactToShipment(contact)).toEqual({
      contactId: 'c1',
      contactName: 'Ana Gómez',
      address: 'Calle 1',
      phone: '+549111',
      amount: 2500,
      orderId: 'ORD-9',
    });
  });

  it('omite amount/orderId si no existen', () => {
    const contact = { id: 'c2', firstName: 'Leo', address1: 'X', phone: '1' };
    const s = mapContactToShipment(contact);
    expect(s.amount).toBeUndefined();
    expect(s.orderId).toBeUndefined();
  });
});

describe('searchShipments', () => {
  it('llama a GHL con los tags y devuelve Shipment[]', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        contacts: [{ id: 'c1', firstName: 'Ana', address1: 'Calle 1', phone: '1' }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await searchShipments('token', 'loc1', ['en_camino', 'dely_1', 'local_edison']);
    expect(res).toHaveLength(1);
    expect(res[0].contactId).toBe('c1');
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.locationId).toBe('loc1');
  });

  it('lanza si GHL responde error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401, text: async () => 'no' }));
    await expect(searchShipments('t', 'l', ['x'])).rejects.toThrow();
  });
});
```

- [ ] **Step 3: Correr test (debe fallar)**

Run: `npx vitest run api/_lib/ghl.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 4: Implementar el cliente GHL**

Create `delivery-app/api/_lib/ghl.ts`:
```ts
import { GHL_BASE, GHL_VERSION, FIELD_MAP, TAGS } from './config';
import type { Shipment } from '../../src/types';

interface GhlContact {
  id: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address1?: string;
  customFields?: { id: string; value: string }[];
}

function headers(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Version: GHL_VERSION,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

function cf(contact: GhlContact, id: string): string | undefined {
  return contact.customFields?.find((f) => f.id === id)?.value;
}

export function mapContactToShipment(contact: GhlContact): Shipment {
  const name = [contact.firstName, contact.lastName].filter(Boolean).join(' ').trim();
  const amountRaw = cf(contact, FIELD_MAP.amount);
  const orderId = cf(contact, FIELD_MAP.orderId);
  const address =
    (FIELD_MAP.address === 'address1' ? contact.address1 : cf(contact, FIELD_MAP.address)) ?? '';
  return {
    contactId: contact.id,
    contactName: name || 'Sin nombre',
    address,
    phone: contact.phone ?? '',
    ...(amountRaw != null && amountRaw !== '' ? { amount: Number(amountRaw) } : {}),
    ...(orderId ? { orderId } : {}),
  };
}

// Busca contactos que tengan TODOS los tags dados.
export async function searchShipments(
  token: string,
  locationId: string,
  tags: string[],
): Promise<Shipment[]> {
  const res = await fetch(`${GHL_BASE}/contacts/search`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({
      locationId,
      pageLimit: 100,
      filters: tags.map((value) => ({ field: 'tags', operator: 'contains', value })),
    }),
  });
  if (!res.ok) {
    throw new Error(`GHL search ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as { contacts?: GhlContact[] };
  return (data.contacts ?? []).map(mapContactToShipment);
}

// Agrega y quita tags de un contacto según la confirmación.
export async function applyConfirmationTags(
  token: string,
  contactId: string,
  status: 'entregado' | 'no_entregado',
): Promise<void> {
  const addTag = status === 'entregado' ? TAGS.entregado : TAGS.noEntregado;

  const add = await fetch(`${GHL_BASE}/contacts/${contactId}/tags`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ tags: [addTag] }),
  });
  if (!add.ok) throw new Error(`GHL add tag ${add.status}: ${await add.text()}`);

  const remove = await fetch(`${GHL_BASE}/contacts/${contactId}/tags`, {
    method: 'DELETE',
    headers: headers(token),
    body: JSON.stringify({ tags: [TAGS.enCamino] }),
  });
  if (!remove.ok) throw new Error(`GHL remove tag ${remove.status}: ${await remove.text()}`);
}
```

- [ ] **Step 5: Correr test (debe pasar)**

Run: `npx vitest run api/_lib/ghl.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add api/_lib/config.ts api/_lib/ghl.ts api/_lib/ghl.test.ts
git commit -m "feat(delivery-app): cliente servidor GHL (search + tags + mapeo)"
```

---

## Task 7: slots.ts (asignación diaria con KV)

**Files:**
- Create: `delivery-app/api/_lib/slots.ts`
- Test: `delivery-app/api/_lib/slots.test.ts`

- [ ] **Step 1: Escribir el test**

Create `delivery-app/api/_lib/slots.test.ts`:
```ts
import { describe, it, expect, beforeEach, vi } from 'vitest';

// KV en memoria.
const mem = new Map<string, unknown>();
vi.mock('@vercel/kv', () => ({
  kv: {
    get: async (k: string) => mem.get(k) ?? null,
    set: async (k: string, v: unknown) => void mem.set(k, v),
    del: async (k: string) => void mem.delete(k),
    hget: async (k: string, f: string) => (mem.get(k) as Record<string, unknown>)?.[f] ?? null,
    hsetnx: async (k: string, f: string, v: unknown) => {
      const h = (mem.get(k) as Record<string, unknown>) ?? {};
      if (f in h) return 0;
      h[f] = v;
      mem.set(k, h);
      return 1;
    },
    hset: async (k: string, obj: Record<string, unknown>) => {
      mem.set(k, { ...(mem.get(k) as object), ...obj });
    },
    expire: async () => 1,
  },
}));

import { assignSlot, releaseSlot } from './slots';
import { getLocal } from '../../src/config/locales';

const edison = getLocal('edison');

beforeEach(() => mem.clear());

describe('assignSlot Edison', () => {
  it('asigna "dely 1" al primer dispositivo', async () => {
    const r = await assignSlot(edison, 'devA', '2026-08-12');
    expect(r.deliveryTag).toBe('dely 1');
  });

  it('asigna "dely 2" al segundo dispositivo', async () => {
    await assignSlot(edison, 'devA', '2026-08-12');
    const r = await assignSlot(edison, 'devB', '2026-08-12');
    expect(r.deliveryTag).toBe('dely 2');
  });

  it('es idempotente: el mismo device recupera su slot', async () => {
    const first = await assignSlot(edison, 'devA', '2026-08-12');
    const again = await assignSlot(edison, 'devA', '2026-08-12');
    expect(again.deliveryTag).toBe(first.deliveryTag);
  });

  it('lanza cuando no quedan slots', async () => {
    await assignSlot(edison, 'devA', '2026-08-12');
    await assignSlot(edison, 'devB', '2026-08-12');
    await expect(assignSlot(edison, 'devC', '2026-08-12')).rejects.toThrow(/sin slots/i);
  });

  it('otro día vuelve a asignar "dely 1"', async () => {
    await assignSlot(edison, 'devA', '2026-08-12');
    await assignSlot(edison, 'devB', '2026-08-12');
    const r = await assignSlot(edison, 'devC', '2026-08-13');
    expect(r.deliveryTag).toBe('dely 1');
  });
});

describe('releaseSlot', () => {
  it('libera el slot para que otro lo tome', async () => {
    await assignSlot(edison, 'devA', '2026-08-12');
    await releaseSlot(edison, 'devA', '2026-08-12');
    const r = await assignSlot(edison, 'devB', '2026-08-12');
    expect(r.deliveryTag).toBe('dely 1');
  });
});
```

- [ ] **Step 2: Correr test (debe fallar)**

Run: `npx vitest run api/_lib/slots.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar slots**

Create `delivery-app/api/_lib/slots.ts`:
```ts
import { kv } from '@vercel/kv';
import type { LocalConfig } from '../../src/types';

const DAY_TTL = 60 * 60 * 26; // 26 h

interface SlotResult {
  deliveryTag: string;
  slotLabel: string;
}

function slotsKey(local: LocalConfig, date: string): string {
  return `slots:${local.key}:${date}`;
}
function deviceKey(local: LocalConfig, date: string, deviceId: string): string {
  return `slotByDevice:${local.key}:${date}:${deviceId}`;
}

export async function assignSlot(
  local: LocalConfig,
  deviceId: string,
  date: string,
): Promise<SlotResult> {
  // Local de un solo slot: siempre el mismo, sin contención.
  if (local.slots.length === 1) {
    const slot = local.slots[0];
    return { deliveryTag: slot.tag, slotLabel: slot.label };
  }

  const dKey = deviceKey(local, date, deviceId);
  const existing = await kv.get<string>(dKey);
  if (existing) {
    const slot = local.slots.find((s) => s.tag === existing);
    if (slot) return { deliveryTag: slot.tag, slotLabel: slot.label };
  }

  const hKey = slotsKey(local, date);
  for (const slot of local.slots) {
    const won = await kv.hsetnx(hKey, slot.tag, deviceId);
    if (won === 1) {
      await kv.expire(hKey, DAY_TTL);
      await kv.set(dKey, slot.tag, { ex: DAY_TTL });
      return { deliveryTag: slot.tag, slotLabel: slot.label };
    }
  }
  throw new Error('No hay slots disponibles hoy (sin slots)');
}

export async function releaseSlot(
  local: LocalConfig,
  deviceId: string,
  date: string,
): Promise<void> {
  if (local.slots.length === 1) return;
  const dKey = deviceKey(local, date, deviceId);
  const tag = await kv.get<string>(dKey);
  if (!tag) return;
  const h = (await kv.get<Record<string, string>>(slotsKey(local, date))) ?? {};
  delete h[tag];
  await kv.set(slotsKey(local, date), h, { ex: DAY_TTL });
  await kv.del(dKey);
}
```

> Nota: el test mockea `kv` con `hset`/`hsetnx`/`hget`; la implementación usa
> `hsetnx` para la asignación atómica y `get/set` para el índice por device. El
> mock cubre ambos caminos.

- [ ] **Step 4: Correr test (debe pasar)**

Run: `npx vitest run api/_lib/slots.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add api/_lib/slots.ts api/_lib/slots.test.ts
git commit -m "feat(delivery-app): asignación diaria de slots con Vercel KV"
```

---

## Task 8: api/session.ts (handler)

**Files:**
- Create: `delivery-app/api/_lib/date.ts`
- Create: `delivery-app/api/session.ts`
- Test: `delivery-app/api/_lib/date.test.ts`

- [ ] **Step 1: Test del helper de fecha**

Create `delivery-app/api/_lib/date.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { localDate } from './date';

describe('localDate', () => {
  it('devuelve YYYY-MM-DD', () => {
    const d = localDate(new Date('2026-08-12T12:00:00Z'), 'America/Argentina/Buenos_Aires');
    expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(d).toBe('2026-08-12');
  });

  it('respeta la zona horaria en el borde de medianoche', () => {
    // 02:30 UTC = 23:30 del día anterior en Buenos Aires (UTC-3)
    const d = localDate(new Date('2026-08-12T02:30:00Z'), 'America/Argentina/Buenos_Aires');
    expect(d).toBe('2026-08-11');
  });
});
```

- [ ] **Step 2: Correr test (debe fallar)**

Run: `npx vitest run api/_lib/date.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar helper de fecha**

Create `delivery-app/api/_lib/date.ts`:
```ts
export function localDate(now: Date, timeZone: string): string {
  // en-CA da formato YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
```

- [ ] **Step 4: Correr test (debe pasar)**

Run: `npx vitest run api/_lib/date.test.ts`
Expected: PASS.

- [ ] **Step 5: Implementar el handler session**

Create `delivery-app/api/session.ts`:
```ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { assignSlot, releaseSlot } from './_lib/slots';
import { ACCESS_CODES, APP_TIMEZONE } from './_lib/config';
import { localDate } from './_lib/date';
import { LOCALES } from '../src/config/locales';
import type { LocalKey } from '../src/types';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const body = (req.body ?? {}) as { local?: LocalKey; accessCode?: string; deviceId?: string };
  const local = LOCALES.find((l) => l.key === body.local);
  if (!local || !body.deviceId) {
    return res.status(400).json({ error: 'Parámetros inválidos' });
  }

  const date = localDate(new Date(), APP_TIMEZONE);

  try {
    // DELETE (liberar slot) solo necesita local + deviceId.
    if (req.method === 'DELETE') {
      await releaseSlot(local, body.deviceId, date);
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'POST') {
      // El código de acceso solo se exige para reclamar slot.
      const expected = ACCESS_CODES[local.key];
      if (!expected || body.accessCode !== expected) {
        return res.status(401).json({ error: 'Código de acceso inválido' });
      }
      const slot = await assignSlot(local, body.deviceId, date);
      return res.status(200).json({
        deliveryTag: slot.deliveryTag,
        slotLabel: slot.slotLabel,
        localTag: local.localTag,
        localName: local.name,
        date,
      });
    }
    return res.status(405).json({ error: 'Método no permitido' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error';
    if (/sin slots/i.test(msg)) return res.status(409).json({ error: msg });
    return res.status(500).json({ error: msg });
  }
}
```

- [ ] **Step 6: Verificar typecheck**

Run: `npm run typecheck`
Expected: sin errores.

- [ ] **Step 7: Commit**

```bash
git add api/_lib/date.ts api/_lib/date.test.ts api/session.ts
git commit -m "feat(delivery-app): endpoint /api/session (asignar/liberar slot)"
```

---

## Task 9: api/shipments.ts y api/confirm.ts

**Files:**
- Create: `delivery-app/api/shipments.ts`
- Create: `delivery-app/api/confirm.ts`

- [ ] **Step 1: Implementar shipments**

Create `delivery-app/api/shipments.ts`:
```ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { searchShipments } from './_lib/ghl';
import { TAGS, requireEnv } from './_lib/config';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método no permitido' });

  const deliveryTag = String(req.query.deliveryTag ?? '');
  const localTag = String(req.query.localTag ?? '');
  if (!deliveryTag || !localTag) {
    return res.status(400).json({ error: 'Faltan deliveryTag/localTag' });
  }

  try {
    const token = requireEnv('GHL_TOKEN');
    const locationId = requireEnv('GHL_LOCATION_ID');
    const shipments = await searchShipments(token, locationId, [
      TAGS.enCamino,
      deliveryTag,
      localTag,
    ]);
    return res.status(200).json({ shipments });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error';
    return res.status(500).json({ error: msg });
  }
}
```

- [ ] **Step 2: Implementar confirm**

Create `delivery-app/api/confirm.ts`:
```ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyConfirmationTags } from './_lib/ghl';
import { requireEnv } from './_lib/config';
import type { Confirmation } from '../src/types';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

  const body = req.body as Partial<Confirmation>;
  if (!body?.contactId || !body?.status) {
    return res.status(400).json({ error: 'Faltan contactId/status' });
  }
  if (body.status !== 'entregado' && body.status !== 'no_entregado') {
    return res.status(400).json({ error: 'status inválido' });
  }

  try {
    const token = requireEnv('GHL_TOKEN');
    await applyConfirmationTags(token, body.contactId, body.status);
    return res.status(200).json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error';
    return res.status(500).json({ error: msg });
  }
}
```

- [ ] **Step 3: Verificar typecheck**

Run: `npm run typecheck`
Expected: sin errores.

- [ ] **Step 4: Commit**

```bash
git add api/shipments.ts api/confirm.ts
git commit -m "feat(delivery-app): endpoints /api/shipments y /api/confirm"
```

---

## Task 10: Cliente API (frontend)

**Files:**
- Create: `delivery-app/src/lib/api.ts`
- Test: `delivery-app/src/lib/api.test.ts`

- [ ] **Step 1: Escribir el test**

Create `delivery-app/src/lib/api.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { claimSession, fetchShipments, sendConfirmation } from './api';

beforeEach(() => vi.restoreAllMocks());

describe('api client', () => {
  it('claimSession hace POST /api/session', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ deliveryTag: 'dely_1', slotLabel: 'Dely 1', localTag: 'local_edison', localName: 'Edison', date: '2026-08-12' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const r = await claimSession('edison', '1234', 'dev1');
    expect(r.deliveryTag).toBe('dely_1');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/session');
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
  });

  it('claimSession lanza con mensaje del server en error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, status: 409, json: async () => ({ error: 'sin slots' }),
    }));
    await expect(claimSession('edison', 'x', 'd')).rejects.toThrow(/sin slots/);
  });

  it('fetchShipments arma la query', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ shipments: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    await fetchShipments('dely_1', 'local_edison');
    expect(fetchMock.mock.calls[0][0]).toContain('deliveryTag=dely_1');
    expect(fetchMock.mock.calls[0][0]).toContain('localTag=local_edison');
  });

  it('sendConfirmation hace POST /api/confirm', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal('fetch', fetchMock);
    await sendConfirmation({ contactId: 'c1', deliveryId: 'dely_1', status: 'entregado', timestamp: 't' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/confirm');
  });
});
```

- [ ] **Step 2: Correr test (debe fallar)**

Run: `npx vitest run src/lib/api.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar el cliente**

Create `delivery-app/src/lib/api.ts`:
```ts
import type { Confirmation, LocalKey, Shipment } from '../types';

interface SessionResponse {
  deliveryTag: string;
  slotLabel: string;
  localTag: string;
  localName: string;
  date: string;
}

async function asError(res: Response): Promise<never> {
  let msg = `Error ${res.status}`;
  try {
    const data = await res.json();
    if (data?.error) msg = data.error;
  } catch {
    /* ignore */
  }
  throw new Error(msg);
}

export async function claimSession(
  local: LocalKey,
  accessCode: string,
  deviceId: string,
): Promise<SessionResponse> {
  const res = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ local, accessCode, deviceId }),
  });
  if (!res.ok) return asError(res);
  return res.json();
}

export async function releaseSession(
  local: LocalKey,
  accessCode: string,
  deviceId: string,
): Promise<void> {
  await fetch('/api/session', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ local, accessCode, deviceId }),
  });
}

export async function fetchShipments(
  deliveryTag: string,
  localTag: string,
): Promise<Shipment[]> {
  const qs = new URLSearchParams({ deliveryTag, localTag });
  const res = await fetch(`/api/shipments?${qs}`);
  if (!res.ok) return asError(res);
  const data = (await res.json()) as { shipments: Shipment[] };
  return data.shipments;
}

export async function sendConfirmation(conf: Confirmation): Promise<void> {
  const res = await fetch('/api/confirm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(conf),
  });
  if (!res.ok) return asError(res);
}
```

- [ ] **Step 4: Correr test (debe pasar)**

Run: `npx vitest run src/lib/api.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/api.ts src/lib/api.test.ts
git commit -m "feat(delivery-app): cliente API del frontend"
```

---

## Task 11: AppContext (estado global + sincronización)

**Files:**
- Create: `delivery-app/src/context/AppContext.tsx`
- Test: `delivery-app/src/context/AppContext.test.tsx`

- [ ] **Step 1: Escribir el test**

Create `delivery-app/src/context/AppContext.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { AppProvider, useApp } from './AppContext';

vi.mock('../lib/api', () => ({
  claimSession: vi.fn().mockResolvedValue({
    deliveryTag: 'dely_1', slotLabel: 'Dely 1', localTag: 'local_edison', localName: 'Edison', date: '2026-08-12',
  }),
  fetchShipments: vi.fn().mockResolvedValue([
    { contactId: 'c1', contactName: 'Ana', address: 'Calle 1', phone: '1' },
  ]),
  sendConfirmation: vi.fn().mockResolvedValue(undefined),
  releaseSession: vi.fn().mockResolvedValue(undefined),
}));

function Probe() {
  const { session, shipments, login } = useApp();
  return (
    <div>
      <button onClick={() => login('edison', '1234')}>login</button>
      <span data-testid="slot">{session?.slotLabel ?? '-'}</span>
      <span data-testid="count">{shipments.length}</span>
    </div>
  );
}

beforeEach(() => localStorage.clear());

describe('AppContext', () => {
  it('login guarda sesión y carga envíos', async () => {
    render(
      <AppProvider>
        <Probe />
      </AppProvider>,
    );
    await act(async () => {
      screen.getByText('login').click();
    });
    expect(screen.getByTestId('slot').textContent).toBe('Dely 1');
    expect(screen.getByTestId('count').textContent).toBe('1');
  });
});
```

- [ ] **Step 2: Correr test (debe fallar)**

Run: `npx vitest run src/context/AppContext.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar el contexto**

Create `delivery-app/src/context/AppContext.tsx`:
```tsx
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { Confirmation, ConfirmStatus, LocalKey, Session, Shipment } from '../types';
import { claimSession, fetchShipments, sendConfirmation, releaseSession } from '../lib/api';
import {
  getDeviceId, saveSession, loadSession, clearSession,
  cacheShipments, loadCachedShipments,
} from '../lib/storage';
import { enqueue, listOutbox, markSynced, markError, pendingCount } from '../lib/outbox';
import { getLocal } from '../config/locales';

interface AppState {
  session: Session | null;
  shipments: Shipment[];
  confirmed: Record<string, ConfirmStatus>; // contactId -> status
  pending: number;
  offline: boolean;
  error: string | null;
  loading: boolean;
  login: (local: LocalKey, accessCode: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  confirm: (s: Shipment, status: ConfirmStatus) => Promise<void>;
  syncOutbox: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [shipments, setShipments] = useState<Shipment[]>(() => loadCachedShipments());
  const [confirmed, setConfirmed] = useState<Record<string, ConfirmStatus>>({});
  const [pending, setPending] = useState(0);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshPending = useCallback(async () => setPending(await pendingCount()), []);

  const syncOutbox = useCallback(async () => {
    const items = await listOutbox();
    for (const item of items) {
      if (item.syncState === 'synced') continue;
      try {
        await sendConfirmation(item);
        await markSynced(item.localId);
      } catch {
        await markError(item.localId);
      }
    }
    await refreshPending();
  }, [refreshPending]);

  const refresh = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchShipments(session.deliveryTag, session.localTag);
      setShipments(list);
      cacheShipments(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar');
    } finally {
      setLoading(false);
    }
  }, [session]);

  const login = useCallback(async (local: LocalKey, accessCode: string) => {
    setLoading(true);
    setError(null);
    try {
      const deviceId = getDeviceId();
      const r = await claimSession(local, accessCode, deviceId);
      const s: Session = {
        local,
        localName: r.localName,
        localTag: r.localTag,
        deliveryTag: r.deliveryTag,
        slotLabel: r.slotLabel,
        deviceId,
        date: r.date,
      };
      saveSession(s);
      setSession(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de login');
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (session) {
      const local = getLocal(session.local);
      try {
        await releaseSession(local.key, '', session.deviceId);
      } catch {
        /* liberar es best-effort */
      }
    }
    clearSession();
    setSession(null);
    setShipments([]);
    setConfirmed({});
  }, [session]);

  const confirm = useCallback(
    async (s: Shipment, status: ConfirmStatus) => {
      if (!session) return;
      const conf: Confirmation = {
        contactId: s.contactId,
        orderId: s.orderId,
        deliveryId: session.deliveryTag,
        status,
        timestamp: new Date().toISOString(),
      };
      setConfirmed((c) => ({ ...c, [s.contactId]: status })); // optimista
      await enqueue(conf);
      await refreshPending();
      try {
        await sendConfirmation(conf);
        await refreshPending();
      } catch {
        /* queda en cola; se reintenta al reconectar */
      }
    },
    [session, refreshPending],
  );

  // Cargar envíos al iniciar sesión.
  useEffect(() => {
    if (session) void refresh();
  }, [session, refresh]);

  // Sincronizar al reconectar.
  useEffect(() => {
    const onOnline = () => {
      setOffline(false);
      void syncOutbox();
      void refresh();
    };
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    void refreshPending();
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncOutbox, refresh, refreshPending]);

  return (
    <Ctx.Provider
      value={{ session, shipments, confirmed, pending, offline, error, loading, login, logout, refresh, confirm, syncOutbox }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useApp(): AppState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp fuera de AppProvider');
  return ctx;
}
```

- [ ] **Step 4: Correr test (debe pasar)**

Run: `npx vitest run src/context/AppContext.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/context/AppContext.tsx src/context/AppContext.test.tsx
git commit -m "feat(delivery-app): AppContext con estado, offline y sync"
```

---

## Task 12: Componentes de UI

**Files:**
- Create: `delivery-app/src/components/SlotBadge.tsx`
- Create: `delivery-app/src/components/OfflineBanner.tsx`
- Create: `delivery-app/src/components/ShipmentCard.tsx`
- Create: `delivery-app/src/components/ShipmentList.tsx`
- Create: `delivery-app/src/components/LoginScreen.tsx`
- Test: `delivery-app/src/components/ShipmentCard.test.tsx`
- Test: `delivery-app/src/components/LoginScreen.test.tsx`

- [ ] **Step 1: SlotBadge y OfflineBanner**

Create `delivery-app/src/components/SlotBadge.tsx`:
```tsx
export function SlotBadge({ slotLabel, localName }: { slotLabel: string; localName: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-sm font-medium text-white">
      {slotLabel} · {localName}
    </span>
  );
}
```

Create `delivery-app/src/components/OfflineBanner.tsx`:
```tsx
export function OfflineBanner({ pending }: { pending: number }) {
  return (
    <div className="bg-amber-500 px-4 py-2 text-center text-sm font-medium text-white">
      Sin conexión{pending > 0 ? ` · ${pending} por sincronizar` : ''}
    </div>
  );
}
```

- [ ] **Step 2: Test de ShipmentCard**

Create `delivery-app/src/components/ShipmentCard.test.tsx`:
```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ShipmentCard } from './ShipmentCard';
import type { Shipment } from '../types';

const s: Shipment = {
  contactId: 'c1', contactName: 'Ana', address: 'Calle 1', phone: '111', amount: 2500, orderId: 'O1',
};

describe('ShipmentCard', () => {
  it('muestra los datos del envío', () => {
    render(<ShipmentCard shipment={s} status={undefined} onConfirm={() => {}} />);
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Calle 1')).toBeInTheDocument();
    expect(screen.getByText(/2500/)).toBeInTheDocument();
  });

  it('llama onConfirm con entregado', () => {
    const onConfirm = vi.fn();
    render(<ShipmentCard shipment={s} status={undefined} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole('button', { name: /entregado/i }));
    expect(onConfirm).toHaveBeenCalledWith('entregado');
  });

  it('deshabilita los botones cuando ya está confirmado', () => {
    render(<ShipmentCard shipment={s} status="entregado" onConfirm={() => {}} />);
    expect(screen.getByRole('button', { name: /entregado/i })).toBeDisabled();
  });
});
```

- [ ] **Step 3: Correr test (debe fallar)**

Run: `npx vitest run src/components/ShipmentCard.test.tsx`
Expected: FAIL.

- [ ] **Step 4: Implementar ShipmentCard**

Create `delivery-app/src/components/ShipmentCard.tsx`:
```tsx
import type { ConfirmStatus, Shipment } from '../types';

interface Props {
  shipment: Shipment;
  status: ConfirmStatus | undefined;
  onConfirm: (status: ConfirmStatus) => void;
}

export function ShipmentCard({ shipment, status, onConfirm }: Props) {
  const done = status !== undefined;
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shipment.address)}`;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900">{shipment.contactName}</h2>
        {typeof shipment.amount === 'number' && (
          <span className="rounded-md bg-emerald-50 px-2 py-1 text-sm font-semibold text-emerald-700">
            ${shipment.amount}
          </span>
        )}
      </div>
      <a href={mapsHref} target="_blank" rel="noreferrer" className="mt-1 block text-slate-600 underline-offset-2 hover:underline">
        {shipment.address}
      </a>
      <a href={`tel:${shipment.phone}`} className="mt-1 block text-slate-500">
        {shipment.phone}
      </a>

      {done ? (
        <p className={`mt-3 text-center text-sm font-semibold ${status === 'entregado' ? 'text-emerald-600' : 'text-red-600'}`}>
          {status === 'entregado' ? '✓ Entregado' : '✕ No entregado'}
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => onConfirm('entregado')}
            disabled={done}
            className="rounded-lg bg-emerald-600 py-3 font-semibold text-white active:scale-95 disabled:opacity-50"
          >
            Entregado
          </button>
          <button
            onClick={() => onConfirm('no_entregado')}
            disabled={done}
            className="rounded-lg bg-red-600 py-3 font-semibold text-white active:scale-95 disabled:opacity-50"
          >
            No entregado
          </button>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Correr test (debe pasar)**

Run: `npx vitest run src/components/ShipmentCard.test.tsx`
Expected: PASS.

- [ ] **Step 6: Implementar ShipmentList**

Create `delivery-app/src/components/ShipmentList.tsx`:
```tsx
import { useApp } from '../context/AppContext';
import { ShipmentCard } from './ShipmentCard';
import { SlotBadge } from './SlotBadge';

export function ShipmentList() {
  const { session, shipments, confirmed, loading, error, refresh, logout, confirm } = useApp();
  if (!session) return null;

  return (
    <div className="mx-auto max-w-md p-4">
      <header className="mb-4 flex items-center justify-between">
        <SlotBadge slotLabel={session.slotLabel} localName={session.localName} />
        <button onClick={() => void logout()} className="text-sm text-slate-500 underline">
          Salir
        </button>
      </header>

      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Mis envíos</h1>
        <button onClick={() => void refresh()} className="text-sm text-blue-600">
          Actualizar
        </button>
      </div>

      {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-slate-500">Cargando…</p>}
      {!loading && shipments.length === 0 && (
        <p className="text-slate-500">No hay envíos en camino.</p>
      )}

      <div className="space-y-3">
        {shipments.map((s) => (
          <ShipmentCard
            key={s.contactId}
            shipment={s}
            status={confirmed[s.contactId]}
            onConfirm={(status) => void confirm(s, status)}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Test de LoginScreen**

Create `delivery-app/src/components/LoginScreen.test.tsx`:
```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LoginScreen } from './LoginScreen';

const login = vi.fn();
vi.mock('../context/AppContext', () => ({
  useApp: () => ({ login, error: null, loading: false }),
}));

describe('LoginScreen', () => {
  it('envía local y código al hacer submit', () => {
    render(<LoginScreen />);
    fireEvent.change(screen.getByLabelText(/local/i), { target: { value: 'edison' } });
    fireEvent.change(screen.getByLabelText(/código/i), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: /ingresar/i }));
    expect(login).toHaveBeenCalledWith('edison', '1234');
  });
});
```

- [ ] **Step 8: Correr test (debe fallar)**

Run: `npx vitest run src/components/LoginScreen.test.tsx`
Expected: FAIL.

- [ ] **Step 9: Implementar LoginScreen**

Create `delivery-app/src/components/LoginScreen.tsx`:
```tsx
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LOCALES } from '../config/locales';
import type { LocalKey } from '../types';

export function LoginScreen() {
  const { login, error, loading } = useApp();
  const [local, setLocal] = useState<LocalKey>('edison');
  const [code, setCode] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void login(local, code).catch(() => {});
  };

  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center p-6">
      <h1 className="mb-6 text-center text-2xl font-bold text-slate-900">Confirmá tus entregas</h1>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="local" className="mb-1 block text-sm font-medium text-slate-700">Local</label>
          <select
            id="local"
            value={local}
            onChange={(e) => setLocal(e.target.value as LocalKey)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3"
          >
            {LOCALES.map((l) => (
              <option key={l.key} value={l.key}>{l.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="code" className="mb-1 block text-sm font-medium text-slate-700">Código de acceso</label>
          <input
            id="code"
            type="password"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-3"
          />
        </div>
        {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={loading || !code}
          className="w-full rounded-lg bg-slate-900 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 10: Correr tests (deben pasar)**

Run: `npx vitest run src/components/`
Expected: PASS (ShipmentCard y LoginScreen).

- [ ] **Step 11: Commit**

```bash
git add src/components
git commit -m "feat(delivery-app): componentes Login, lista, tarjeta, badges"
```

---

## Task 13: App wiring, banner offline y arranque

**Files:**
- Modify: `delivery-app/src/App.tsx`
- Modify: `delivery-app/src/main.tsx`

- [ ] **Step 1: App.tsx**

Replace `delivery-app/src/App.tsx` con:
```tsx
import { AppProvider, useApp } from './context/AppContext';
import { LoginScreen } from './components/LoginScreen';
import { ShipmentList } from './components/ShipmentList';
import { OfflineBanner } from './components/OfflineBanner';

function Shell() {
  const { session, offline, pending } = useApp();
  return (
    <div className="min-h-full">
      {offline && <OfflineBanner pending={pending} />}
      {session ? <ShipmentList /> : <LoginScreen />}
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

export default App;
```

- [ ] **Step 2: main.tsx**

Replace `delivery-app/src/main.tsx` con:
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 3: Verificar typecheck y tests completos**

Run: `npm run typecheck && npm run test`
Expected: typecheck sin errores; todos los tests PASS.

- [ ] **Step 4: Verificar build**

Run: `npm run build`
Expected: build exitoso.

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/main.tsx
git commit -m "feat(delivery-app): wiring de App con provider y banner offline"
```

---

## Task 14: Config de deploy y documentación

**Files:**
- Create: `delivery-app/.env.example`
- Create: `delivery-app/vercel.json`
- Create: `delivery-app/README.md`

- [ ] **Step 1: .env.example**

Create `delivery-app/.env.example`:
```bash
# GoHighLevel (solo servidor)
GHL_TOKEN=
GHL_LOCATION_ID=

# Vercel KV / Upstash (solo servidor)
KV_REST_API_URL=
KV_REST_API_TOKEN=

# Zona horaria para el corte diario de slots
APP_TIMEZONE=America/Argentina/Buenos_Aires

# Códigos de acceso por local (login)
CODE_ENTRE_RIOS=
CODE_EDISON=

# Nombres de tags en GHL (opcional; defaults en el código)
TAG_EN_CAMINO=en camino
TAG_ENTREGADO=entregado
TAG_NO_ENTREGADO=no entregado

# Mapeo de custom fields de GHL (opcional)
GHL_FIELD_ADDRESS=address1
GHL_FIELD_AMOUNT=monto
GHL_FIELD_ORDER=order_id
```

- [ ] **Step 2: vercel.json**

Create `delivery-app/vercel.json`:
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "functions": {
    "api/*.ts": { "runtime": "@vercel/node@5" }
  }
}
```

- [ ] **Step 3: README**

Create `delivery-app/README.md`:
```markdown
# Delivery Confirm

App mobile-first para que los deliveries confirmen entregas contra GoHighLevel.

## Desarrollo
```bash
npm install
cp .env.example .env   # completar valores
npm run dev            # front en :5173
```
Para probar las funciones `/api/*` localmente, usar `vercel dev`.

## Tests
```bash
npm run test
npm run typecheck
```

## Deploy (Vercel)
1. Importar `delivery-app/` como proyecto en Vercel.
2. Crear un store de Vercel KV y vincularlo (crea `KV_REST_API_*`).
3. Cargar las variables de entorno de `.env.example`.
4. Deploy.

## Configuración de negocio
- Locales y slots: `src/config/locales.ts` (ajustar tags a los de GHL).
- Códigos de acceso: env `CODE_ENTRE_RIOS`, `CODE_EDISON`.
- Edison asigna `dely_1`/`dely_2` por orden de llegada del día (reinicia a
  medianoche según `APP_TIMEZONE`).
```

- [ ] **Step 4: Commit**

```bash
git add .env.example vercel.json README.md
git commit -m "chore(delivery-app): config de deploy (Vercel + KV) y README"
```

---

## Verificación final

- [ ] `npm run test` — todos los tests pasan.
- [ ] `npm run typecheck` — sin errores.
- [ ] `npm run build` — build exitoso.
- [ ] `npm run dev` — login muestra selector de local + código; tras login se ve
  la lista (con datos mock o reales según env); los botones confirman y la
  tarjeta cambia de estado.
- [ ] Prueba offline: en DevTools → Network → Offline, confirmar un envío deja el
  badge de pendientes; al volver online se sincroniza.

## Notas de cierre / seguimiento

- Los endpoints de GHL (`/contacts/search`, `/contacts/{id}/tags`) están
  centralizados en `api/_lib/ghl.ts`; si la cuenta usa otro esquema de búsqueda o
  de tags, es el único archivo a tocar.
- Tags reales confirmados: `dely 1`, `dely 2`, `local edison`,
  `local entre rios`, `en camino`. Entre Ríos usa `dely 1` + `local entre rios`.
- Falta confirmar solo los tags de confirmación (`entregado` / `no entregado`) y
  los **códigos de acceso** por local antes del deploy a producción.
```
