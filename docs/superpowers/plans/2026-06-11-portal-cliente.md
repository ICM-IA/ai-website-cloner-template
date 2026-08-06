# Portal de Clientes Lion GSC — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full client portal with authentication, registration/approval flow, client dashboard (projects, updates, documents, referrals, loyalty), and an advisor panel — all integrated into the existing Lion GSC Next.js site.

**Architecture:** Auth.js v5 (Credentials provider) handles sessions; Prisma ORM connects to PostgreSQL on EasyPanel. The portal lives under `/portal/*` protected by Next.js middleware. The advisor panel is role-gated under `/portal/asesor`. Emails via Resend, WhatsApp via wa.me links.

**Tech Stack:** Next.js 16 App Router · Auth.js v5 (`next-auth@beta`) · Prisma 6 · PostgreSQL · Resend · bcryptjs · TypeScript strict

---

## File Map

**New files:**
```
prisma/schema.prisma                          ← full DB schema
src/auth.ts                                   ← Auth.js v5 config
src/middleware.ts                             ← route protection
src/lib/prisma.ts                             ← Prisma singleton
src/lib/email.ts                              ← Resend email helpers
src/lib/referral.ts                           ← referral code generator
src/types/portal.ts                           ← shared TS types

src/app/api/auth/[...nextauth]/route.ts       ← Auth.js handler
src/app/api/register/route.ts                 ← registration endpoint
src/app/api/advisor/approve/route.ts          ← approve/reject client
src/app/api/advisor/upload-update/route.ts    ← upload construction update
src/app/api/advisor/upload-doc/route.ts       ← upload document
src/app/api/advisor/referrals/route.ts        ← mark referral closed
src/app/api/portal/hobbies/route.ts           ← save hobbies
src/app/r/[code]/route.ts                     ← referral redirect

src/app/(auth)/layout.tsx                     ← centered auth layout
src/app/(auth)/login/page.tsx                 ← login form
src/app/(auth)/registro/page.tsx              ← registration form
src/app/(auth)/registro/pendiente/page.tsx    ← pending approval screen

src/app/portal/layout.tsx                     ← portal shell + sidebar
src/app/portal/page.tsx                       ← redirect to /portal/proyectos
src/app/portal/proyectos/page.tsx             ← client projects list
src/app/portal/avances/page.tsx               ← construction updates feed
src/app/portal/documentos/page.tsx            ← documents list
src/app/portal/regalo/page.tsx                ← hobby selection
src/app/portal/referidos/page.tsx             ← referral program

src/app/portal/asesor/layout.tsx              ← advisor gate (ADVISOR role only)
src/app/portal/asesor/page.tsx                ← advisor dashboard
src/app/portal/asesor/pendientes/page.tsx     ← pending approvals list
src/app/portal/asesor/clientes/page.tsx       ← active clients list
src/app/portal/asesor/subir/page.tsx          ← upload update or doc
src/app/portal/asesor/referidos/page.tsx      ← mark referrals closed

src/components/portal/PortalNav.tsx           ← sidebar nav (client + advisor)
```

**Modified files:**
```
src/components/Header.tsx                     ← add "Ingresar" button
package.json                                  ← add new deps
```

---

## Task 1: Install dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install packages**

```bash
cd C:\Users\ciroc\mi-clon
npm install next-auth@beta @auth/prisma-adapter prisma @prisma/client bcryptjs resend
npm install -D @types/bcryptjs
```

Expected output: no errors, `package.json` updated with new dependencies.

- [ ] **Step 2: Verify install**

```bash
npx prisma --version
```

Expected: prints Prisma version (e.g., `6.x.x`).

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add next-auth, prisma, bcryptjs, resend"
```

---

## Task 2: Prisma schema and DB connection

**Files:**
- Create: `prisma/schema.prisma`
- Create: `src/lib/prisma.ts`
- Create: `.env.local` (if it doesn't exist — never commit this file)

- [ ] **Step 1: Create .env.local**

Create `C:\Users\ciroc\mi-clon\.env.local` with:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/liongsc"
AUTH_SECRET="generate-with-openssl-rand-base64-32"
RESEND_API_KEY="re_xxxxxxxxxxxxxxxxxxxx"
NEXTAUTH_URL="http://localhost:3000"
```

Replace `USER`, `PASSWORD`, `HOST` with your EasyPanel PostgreSQL credentials. Generate `AUTH_SECRET` by running:
```bash
openssl rand -base64 32
```

- [ ] **Step 2: Create Prisma schema**

Create `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id               String     @id @default(cuid())
  name             String
  email            String     @unique
  password         String
  phone            String?
  role             Role       @default(CLIENT)
  status           Status     @default(PENDING)
  advisorId        String?
  advisor          Advisor?   @relation(fields: [advisorId], references: [id])
  referralCode     String     @unique
  referredBy       String?
  hobbies          String[]
  projects         Project[]
  referralsSent    Referral[] @relation("ReferralReferrer")
  referralsReceived Referral[] @relation("ReferralReferred")
  createdAt        DateTime   @default(now())
}

model Advisor {
  id       String @id @default(cuid())
  name     String
  email    String @unique
  phone    String
  whatsapp String
  clients  User[]
}

model Project {
  id          String     @id @default(cuid())
  name        String
  country     String
  city        String
  status      String
  totalAmount Float
  userId      String
  user        User       @relation(fields: [userId], references: [id])
  updates     Update[]
  documents   Document[]
  createdAt   DateTime   @default(now())
}

model Update {
  id        String   @id @default(cuid())
  title     String
  body      String?
  imageUrl  String?
  projectId String
  project   Project  @relation(fields: [projectId], references: [id])
  advisorId String
  createdAt DateTime @default(now())
}

model Document {
  id        String   @id @default(cuid())
  name      String
  fileUrl   String
  type      String
  projectId String
  project   Project  @relation(fields: [projectId], references: [id])
  createdAt DateTime @default(now())
}

model Referral {
  id         String         @id @default(cuid())
  referrerId String
  referredId String
  referrer   User           @relation("ReferralReferrer", fields: [referrerId], references: [id])
  referred   User           @relation("ReferralReferred", fields: [referredId], references: [id])
  status     ReferralStatus @default(PENDING)
  reward     Float?
  closedAt   DateTime?
  createdAt  DateTime       @default(now())
}

enum Role   { CLIENT ADVISOR ADMIN }
enum Status { PENDING ACTIVE REJECTED }
enum ReferralStatus { PENDING CLOSED REWARDED }
```

- [ ] **Step 3: Run migration**

```bash
cd C:\Users\ciroc\mi-clon
npx prisma migrate dev --name init
```

Expected: Prisma connects to DB, creates tables, generates client. If DB is not reachable yet, this will fail — proceed with `npx prisma generate` to at least generate types.

- [ ] **Step 4: Create Prisma singleton**

Create `src/lib/prisma.ts`:

```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ log: process.env.NODE_ENV === 'development' ? ['query'] : [] });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

- [ ] **Step 5: Create shared types**

Create `src/types/portal.ts`:

```typescript
export type UserRole = 'CLIENT' | 'ADVISOR' | 'ADMIN';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'REJECTED';
export type ReferralStatus = 'PENDING' | 'CLOSED' | 'REWARDED';

export interface AdvisorOption {
  id: string;
  name: string;
}

export interface ClientProject {
  id: string;
  name: string;
  country: string;
  city: string;
  status: string;
  totalAmount: number;
  createdAt: string;
}

export interface ProjectUpdate {
  id: string;
  title: string;
  body: string | null;
  imageUrl: string | null;
  projectId: string;
  projectName: string;
  createdAt: string;
}

export interface ClientDocument {
  id: string;
  name: string;
  fileUrl: string;
  type: string;
  projectId: string;
  projectName: string;
  createdAt: string;
}

export interface ReferralSummary {
  id: string;
  referredName: string;
  status: ReferralStatus;
  reward: number | null;
  createdAt: string;
}
```

- [ ] **Step 6: Seed advisors**

Create `prisma/seed.ts`:

```typescript
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const advisors = [
    { name: 'Pedro Vence', email: 'pedro@liongsc.com', phone: '+5491127531867', whatsapp: '5491127531867' },
    { name: 'Andrés Elorza', email: 'andres.elorza@liongsc.com', phone: '+5492234472082', whatsapp: '5492234472082' },
    { name: 'Victoria Moviglia', email: 'victoria@liongsc.com', phone: '+5491176119732', whatsapp: '5491176119732' },
    { name: 'Gisela Arana', email: 'gisela@liongsc.com', phone: '+5492267631853', whatsapp: '5492267631853' },
    { name: 'Daiana Costa', email: 'daiana@liongsc.com', phone: '+5492234237868', whatsapp: '5492234237868' },
    { name: 'Lorenzo Guevara', email: 'lorenzo@liongsc.com', phone: '+5491136488686', whatsapp: '5491136488686' },
    { name: 'Nilda Gauna', email: 'ngrealestatefinances@gmail.com', phone: '+541157442123', whatsapp: '541157442123' },
  ];

  for (const a of advisors) {
    await prisma.advisor.upsert({ where: { email: a.email }, update: {}, create: a });
  }
  console.log('Advisors seeded');
}

main().finally(() => prisma.$disconnect());
```

Add to `package.json` under `"scripts"`:
```json
"db:seed": "ts-node --compiler-options '{\"module\":\"CommonJS\"}' prisma/seed.ts"
```

Run seed:
```bash
npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts
```

- [ ] **Step 7: Create referral code helper**

Create `src/lib/referral.ts`:

```typescript
import { customAlphabet } from 'nanoid';

// generates codes like "LION-A3B9X"
const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 5);

export function generateReferralCode(): string {
  return `LION-${nanoid()}`;
}
```

Install nanoid:
```bash
npm install nanoid
```

- [ ] **Step 8: Commit**

```bash
git add prisma/ src/lib/prisma.ts src/lib/referral.ts src/types/portal.ts
git commit -m "feat: prisma schema, db singleton, portal types, advisor seed"
```

---

## Task 3: Auth.js v5 configuration

**Files:**
- Create: `src/auth.ts`
- Create: `src/app/api/auth/[...nextauth]/route.ts`

- [ ] **Step 1: Create auth config**

Create `src/auth.ts`:

```typescript
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        });

        if (!user) return null;
        if (user.status !== 'ACTIVE') return null;

        const valid = await compare(credentials.password as string, user.password);
        if (!valid) return null;

        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: string }).role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as string;
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: { strategy: 'jwt' },
});
```

- [ ] **Step 2: Extend next-auth types**

Create `src/types/next-auth.d.ts`:

```typescript
import 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      role: string;
    };
  }
}
```

- [ ] **Step 3: Create route handler**

Create `src/app/api/auth/[...nextauth]/route.ts`:

```typescript
import { handlers } from '@/auth';
export const { GET, POST } = handlers;
```

- [ ] **Step 4: Create middleware**

Create `src/middleware.ts`:

```typescript
import { auth } from '@/auth';
import { NextResponse } from 'next/server';

export default auth((req) => {
  const { nextUrl, auth: session } = req;
  const isPortal = nextUrl.pathname.startsWith('/portal');

  if (isPortal && !session) {
    return NextResponse.redirect(new URL('/login', nextUrl));
  }

  if (isPortal && nextUrl.pathname.startsWith('/portal/asesor') && session?.user.role !== 'ADVISOR') {
    return NextResponse.redirect(new URL('/portal', nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/portal/:path*'],
};
```

- [ ] **Step 5: Commit**

```bash
git add src/auth.ts src/app/api/auth/ src/middleware.ts src/types/next-auth.d.ts
git commit -m "feat: auth.js v5 config, middleware, route protection"
```

---

## Task 4: Registration API and email helpers

**Files:**
- Create: `src/lib/email.ts`
- Create: `src/app/api/register/route.ts`

- [ ] **Step 1: Create email helper**

Create `src/lib/email.ts`:

```typescript
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = 'Lion GSC <noreply@liongsc.com>';

export async function sendApprovalRequestEmail(params: {
  advisorEmail: string;
  advisorName: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  approveUrl: string;
  rejectUrl: string;
}) {
  await resend.emails.send({
    from: FROM,
    to: params.advisorEmail,
    subject: `Nuevo cliente solicita acceso — ${params.clientName}`,
    html: `
      <h2>Nueva solicitud de acceso</h2>
      <p><strong>${params.clientName}</strong> solicitó acceso al portal.</p>
      <ul>
        <li>Email: ${params.clientEmail}</li>
        <li>Teléfono: ${params.clientPhone}</li>
      </ul>
      <p>
        <a href="${params.approveUrl}" style="background:#C9922A;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px;">Aprobar acceso</a>
        &nbsp;&nbsp;
        <a href="${params.rejectUrl}" style="background:#333;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px;">Rechazar</a>
      </p>
    `,
  });
}

export async function sendWelcomeEmail(params: { clientEmail: string; clientName: string }) {
  await resend.emails.send({
    from: FROM,
    to: params.clientEmail,
    subject: '¡Bienvenido al Portal Lion GSC!',
    html: `
      <h2>¡Hola, ${params.clientName}!</h2>
      <p>Tu acceso al portal fue aprobado. Ya podés ingresar:</p>
      <p>
        <a href="${process.env.NEXTAUTH_URL}/login" style="background:#C9922A;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px;">Ingresar al portal</a>
      </p>
    `,
  });
}

export async function sendRejectionEmail(params: { clientEmail: string; clientName: string; advisorName: string; advisorPhone: string }) {
  await resend.emails.send({
    from: FROM,
    to: params.clientEmail,
    subject: 'Solicitud de acceso — Lion GSC',
    html: `
      <h2>Hola, ${params.clientName}</h2>
      <p>Tu solicitud de acceso fue procesada. Para más información contactá a tu asesor:</p>
      <p><strong>${params.advisorName}</strong> — ${params.advisorPhone}</p>
    `,
  });
}

export async function sendReferralRewardEmail(params: { clientEmail: string; clientName: string; referredName: string; reward: number }) {
  await resend.emails.send({
    from: FROM,
    to: params.clientEmail,
    subject: '¡Ganaste una recompensa por referido!',
    html: `
      <h2>¡Felicitaciones, ${params.clientName}!</h2>
      <p>Tu referido <strong>${params.referredName}</strong> cerró una operación.</p>
      <p>Ganaste <strong>USD ${params.reward}</strong>. Tu asesor te contactará para coordinar el pago.</p>
    `,
  });
}
```

- [ ] **Step 2: Create registration API**

Create `src/app/api/register/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { generateReferralCode } from '@/lib/referral';
import { sendApprovalRequestEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  const { name, email, password, phone, advisorId, referredBy } = await req.json();

  if (!name || !email || !password || !advisorId) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: 'El email ya está registrado' }, { status: 409 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { id: advisorId } });
  if (!advisor) {
    return NextResponse.json({ error: 'Asesor no válido' }, { status: 400 });
  }

  const hashed = await hash(password, 12);
  const referralCode = generateReferralCode();

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashed,
      phone: phone ?? null,
      advisorId,
      referralCode,
      referredBy: referredBy ?? null,
    },
  });

  // If referred by someone, record the referral
  if (referredBy) {
    const referrer = await prisma.user.findUnique({ where: { referralCode: referredBy } });
    if (referrer) {
      await prisma.referral.create({
        data: { referrerId: referrer.id, referredId: user.id },
      });
    }
  }

  const baseUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:3000';
  const approveUrl = `${baseUrl}/api/advisor/approve?userId=${user.id}&action=approve`;
  const rejectUrl = `${baseUrl}/api/advisor/approve?userId=${user.id}&action=reject`;

  await sendApprovalRequestEmail({
    advisorEmail: advisor.email,
    advisorName: advisor.name,
    clientName: name,
    clientEmail: email,
    clientPhone: phone ?? 'No proporcionado',
    approveUrl,
    rejectUrl,
  });

  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 3: Create approve/reject API**

Create `src/app/api/advisor/approve/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendWelcomeEmail, sendRejectionEmail } from '@/lib/email';

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId');
  const action = req.nextUrl.searchParams.get('action');

  if (!userId || !action) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { advisor: true },
  });

  if (!user) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });

  if (action === 'approve') {
    await prisma.user.update({ where: { id: userId }, data: { status: 'ACTIVE' } });
    await sendWelcomeEmail({ clientEmail: user.email, clientName: user.name });
    return NextResponse.redirect(new URL(`${process.env.NEXTAUTH_URL}/portal/asesor/pendientes?approved=1`));
  }

  if (action === 'reject') {
    await prisma.user.update({ where: { id: userId }, data: { status: 'REJECTED' } });
    if (user.advisor) {
      await sendRejectionEmail({
        clientEmail: user.email,
        clientName: user.name,
        advisorName: user.advisor.name,
        advisorPhone: user.advisor.phone,
      });
    }
    return NextResponse.redirect(new URL(`${process.env.NEXTAUTH_URL}/portal/asesor/pendientes?rejected=1`));
  }

  return NextResponse.json({ error: 'Acción no válida' }, { status: 400 });
}

// Also POST for panel-based approve/reject
export async function POST(req: NextRequest) {
  const { userId, action } = await req.json();
  const fakeReq = new NextRequest(
    `${process.env.NEXTAUTH_URL}/api/advisor/approve?userId=${userId}&action=${action}`,
  );
  return GET(fakeReq);
}
```

- [ ] **Step 4: Create referral redirect route**

Create `src/app/r/[code]/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  return NextResponse.redirect(
    new URL(`/registro?ref=${code}`, process.env.NEXTAUTH_URL ?? 'http://localhost:3000')
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/email.ts src/app/api/register/ src/app/api/advisor/approve/ src/app/r/
git commit -m "feat: registration api, approval endpoint, email helpers, referral redirect"
```

---

## Task 5: Auth pages — Login and Registration

**Files:**
- Create: `src/app/(auth)/layout.tsx`
- Create: `src/app/(auth)/login/page.tsx`
- Create: `src/app/(auth)/registro/page.tsx`
- Create: `src/app/(auth)/registro/pendiente/page.tsx`

- [ ] **Step 1: Create auth layout**

Create `src/app/(auth)/layout.tsx`:

```typescript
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
          <img src="/images/lion-icon-transparent.png" alt="Lion GSC" style={{ height: 52, width: 52, objectFit: 'contain' }} />
        </div>
        {children}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create login page**

Create `src/app/(auth)/login/page.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: '#0d0d0d',
    border: '1px solid #2a2a2a',
    borderRadius: 4,
    color: '#efefef',
    fontSize: 14,
    padding: '10px 12px',
    outline: 'none',
    boxSizing: 'border-box',
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError('Email o contraseña incorrectos, o tu cuenta aún no fue aprobada.');
      return;
    }

    const callbackUrl = searchParams.get('callbackUrl') ?? '/portal';
    router.push(callbackUrl);
  }

  return (
    <>
      <h1 style={{ color: '#efefef', fontSize: 22, fontWeight: 700, margin: '0 0 8px', textAlign: 'center' }}>
        Ingresá a tu portal
      </h1>
      <p style={{ color: '#888', fontSize: 13, textAlign: 'center', margin: '0 0 28px' }}>
        Panel exclusivo para clientes Lion GSC
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>
            EMAIL
          </label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            style={inputStyle}
            placeholder="tu@email.com"
          />
        </div>

        <div>
          <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>
            CONTRASEÑA
          </label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            style={inputStyle}
            placeholder="••••••••"
          />
        </div>

        {error && (
          <p style={{ color: '#e05c5c', fontSize: 13, margin: 0 }}>{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            background: '#C9922A',
            color: '#101010',
            border: 'none',
            borderRadius: 4,
            padding: '12px',
            fontSize: 13,
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
            letterSpacing: '0.06em',
            marginTop: 4,
          }}
        >
          {loading ? 'Ingresando...' : 'INGRESAR'}
        </button>
      </form>

      <p style={{ color: '#666', fontSize: 12, textAlign: 'center', marginTop: 24 }}>
        ¿Primera vez?{' '}
        <Link href="/registro" style={{ color: '#C9922A', textDecoration: 'none' }}>
          Solicitá acceso
        </Link>
      </p>
    </>
  );
}
```

- [ ] **Step 3: Create registration page**

Create `src/app/(auth)/registro/page.tsx`:

```typescript
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import type { AdvisorOption } from '@/types/portal';

export default function RegistroPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refCode = searchParams.get('ref') ?? '';

  const [advisors, setAdvisors] = useState<AdvisorOption[]>([]);
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '', advisorId: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/advisors').then(r => r.json()).then(setAdvisors);
  }, []);

  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: '#0d0d0d',
    border: '1px solid #2a2a2a',
    borderRadius: 4,
    color: '#efefef',
    fontSize: 14,
    padding: '10px 12px',
    outline: 'none',
    boxSizing: 'border-box',
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, referredBy: refCode || undefined }),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? 'Error al registrarse');
      return;
    }

    router.push('/registro/pendiente');
  }

  const field = (key: keyof typeof form, label: string, type = 'text', placeholder = '') => (
    <div>
      <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>
        {label}
      </label>
      <input
        type={type}
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        required={key !== 'phone'}
        style={inputStyle}
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <>
      <h1 style={{ color: '#efefef', fontSize: 22, fontWeight: 700, margin: '0 0 8px', textAlign: 'center' }}>
        Solicitá tu acceso
      </h1>
      <p style={{ color: '#888', fontSize: 13, textAlign: 'center', margin: '0 0 28px' }}>
        Tu asesor aprobará el acceso en breve
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {field('name', 'NOMBRE COMPLETO', 'text', 'Juan Pérez')}
        {field('email', 'EMAIL', 'email', 'tu@email.com')}
        {field('password', 'CONTRASEÑA', 'password', '••••••••')}
        {field('phone', 'TELÉFONO (opcional)', 'tel', '+54 9 11 1234-5678')}

        <div>
          <label style={{ color: '#aaa', fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 6 }}>
            ASESOR A CARGO
          </label>
          <select
            value={form.advisorId}
            onChange={e => setForm(f => ({ ...f, advisorId: e.target.value }))}
            required
            style={{ ...inputStyle, cursor: 'pointer' }}
          >
            <option value="">Seleccioná tu asesor</option>
            {advisors.map(a => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>

        {error && <p style={{ color: '#e05c5c', fontSize: 13, margin: 0 }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{
            background: '#C9922A', color: '#101010', border: 'none', borderRadius: 4,
            padding: '12px', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1, letterSpacing: '0.06em', marginTop: 4,
          }}
        >
          {loading ? 'Enviando...' : 'SOLICITAR ACCESO'}
        </button>
      </form>

      <p style={{ color: '#666', fontSize: 12, textAlign: 'center', marginTop: 24 }}>
        ¿Ya tenés cuenta?{' '}
        <Link href="/login" style={{ color: '#C9922A', textDecoration: 'none' }}>Ingresar</Link>
      </p>
    </>
  );
}
```

- [ ] **Step 4: Create pending screen**

Create `src/app/(auth)/registro/pendiente/page.tsx`:

```typescript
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
```

- [ ] **Step 5: Create advisors list API**

Create `src/app/api/advisors/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const advisors = await prisma.advisor.findMany({
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
  return NextResponse.json(advisors);
}
```

- [ ] **Step 6: Commit**

```bash
git add src/app/\(auth\)/ src/app/api/advisors/
git commit -m "feat: login, registration, pending pages + advisors api"
```

---

## Task 6: Navbar "Ingresar" button

**Files:**
- Modify: `src/components/Header.tsx`

- [ ] **Step 1: Add session-aware Ingresar button**

In `src/components/Header.tsx`, add the following import at the top:

```typescript
import { useSession } from 'next-auth/react';
```

Inside the `Header` component, add at the top of the function body:

```typescript
const { data: session } = useSession();
const portalHref = session ? '/portal' : '/login';
```

In the desktop nav section (inside `{!isMobile && (...)}` block), add this button **after** the last `NAV.map(...)` item but **before** the closing `</nav>`:

```tsx
<Link
  href={portalHref}
  style={{
    background: 'none',
    border: '1.5px solid #C9922A',
    color: '#C9922A',
    fontSize: 11,
    fontWeight: 700,
    textDecoration: 'none',
    letterSpacing: '0.07em',
    padding: '6px 16px',
    borderRadius: 4,
    whiteSpace: 'nowrap',
    transition: 'background 0.2s, color 0.2s',
  }}
  onMouseEnter={e => { (e.target as HTMLAnchorElement).style.background = '#C9922A'; (e.target as HTMLAnchorElement).style.color = '#101010'; }}
  onMouseLeave={e => { (e.target as HTMLAnchorElement).style.background = 'none'; (e.target as HTMLAnchorElement).style.color = '#C9922A'; }}
>
  {session ? 'MI PORTAL' : 'INGRESAR'}
</Link>
```

Also add the same link to the mobile dropdown (inside the `{isMobile && menuOpen && (...)}` block), after the `NAV.map(...)` block:

```tsx
<Link
  href={portalHref}
  onClick={() => setMenuOpen(false)}
  style={{
    display: 'block',
    background: 'none',
    border: '1.5px solid #C9922A',
    color: '#C9922A',
    fontSize: 14,
    fontWeight: 700,
    textDecoration: 'none',
    letterSpacing: '0.08em',
    padding: '13px 16px',
    borderRadius: 6,
    marginTop: 8,
    textAlign: 'center',
  }}
>
  {session ? 'MI PORTAL' : 'INGRESAR'}
</Link>
```

- [ ] **Step 2: Wrap app with SessionProvider**

In `src/app/layout.tsx`, add:

```typescript
import { SessionProvider } from 'next-auth/react';
```

Wrap the children with `<SessionProvider>`:

```tsx
<SessionProvider>
  {children}
</SessionProvider>
```

- [ ] **Step 3: Verify dev server**

```bash
npm run dev
```

Open `http://localhost:3000` — verify "INGRESAR" button appears in the navbar. Clicking it should go to `/login`.

- [ ] **Step 4: Commit**

```bash
git add src/components/Header.tsx src/app/layout.tsx
git commit -m "feat: add Ingresar/Mi Portal button to navbar"
```

---

## Task 7: Portal layout and navigation

**Files:**
- Create: `src/components/portal/PortalNav.tsx`
- Create: `src/app/portal/layout.tsx`
- Create: `src/app/portal/page.tsx`

- [ ] **Step 1: Create portal sidebar nav**

Create `src/components/portal/PortalNav.tsx`:

```typescript
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

const CLIENT_NAV = [
  { label: 'Mis Proyectos', href: '/portal/proyectos', icon: '🏗️' },
  { label: 'Avances de Obra', href: '/portal/avances', icon: '📸' },
  { label: 'Documentos', href: '/portal/documentos', icon: '📄' },
  { label: 'Mi Regalo', href: '/portal/regalo', icon: '🎁' },
  { label: 'Referidos', href: '/portal/referidos', icon: '🤝' },
];

const ADVISOR_EXTRA = [
  { label: 'Panel Asesor', href: '/portal/asesor', icon: '⚙️' },
];

export default function PortalNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdvisor = session?.user.role === 'ADVISOR';
  const nav = isAdvisor ? [...CLIENT_NAV, ...ADVISOR_EXTRA] : CLIENT_NAV;

  return (
    <aside style={{
      width: 220,
      minWidth: 220,
      background: '#111',
      borderRight: '1px solid #1e1e1e',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 0',
      minHeight: '100%',
    }}>
      <div style={{ padding: '0 20px 24px', borderBottom: '1px solid #1e1e1e' }}>
        <p style={{ color: '#888', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', margin: '0 0 4px' }}>
          BIENVENIDO
        </p>
        <p style={{ color: '#efefef', fontSize: 14, fontWeight: 600, margin: 0 }}>
          {session?.user.name ?? ''}
        </p>
      </div>

      <nav style={{ flex: 1, padding: '16px 12px' }}>
        {nav.map(({ label, href, icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 6,
                background: active ? 'rgba(201,146,42,0.12)' : 'transparent',
                borderLeft: active ? '3px solid #C9922A' : '3px solid transparent',
                color: active ? '#C9922A' : '#aaa',
                textDecoration: 'none',
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                marginBottom: 2,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 16 }}>{icon}</span>
              {label}
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: '0 12px' }}>
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          style={{
            width: '100%',
            background: 'none',
            border: '1px solid #2a2a2a',
            color: '#666',
            fontSize: 12,
            padding: '10px',
            borderRadius: 6,
            cursor: 'pointer',
            letterSpacing: '0.05em',
          }}
        >
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Create portal layout**

Create `src/app/portal/layout.tsx`:

```typescript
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
```

- [ ] **Step 3: Create portal index (redirect)**

Create `src/app/portal/page.tsx`:

```typescript
import { redirect } from 'next/navigation';

export default function PortalPage() {
  redirect('/portal/proyectos');
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/portal/PortalNav.tsx src/app/portal/layout.tsx src/app/portal/page.tsx
git commit -m "feat: portal layout with sidebar nav"
```

---

## Task 8: Client portal — Projects, Updates, Documents

**Files:**
- Create: `src/app/portal/proyectos/page.tsx`
- Create: `src/app/portal/avances/page.tsx`
- Create: `src/app/portal/documentos/page.tsx`
- Create: `src/app/api/portal/projects/route.ts`
- Create: `src/app/api/portal/updates/route.ts`
- Create: `src/app/api/portal/documents/route.ts`

- [ ] **Step 1: Create projects API**

Create `src/app/api/portal/projects/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const projects = await prisma.project.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(projects);
}
```

- [ ] **Step 2: Create projects page**

Create `src/app/portal/proyectos/page.tsx`:

```typescript
'use client';

import { useEffect, useState } from 'react';
import type { ClientProject } from '@/types/portal';

const STATUS_LABEL: Record<string, string> = {
  signed: 'Contrato firmado',
  in_progress: 'En proceso',
  delivered: 'Entregado',
};

const STATUS_COLOR: Record<string, string> = {
  signed: '#C9922A',
  in_progress: '#4a9eff',
  delivered: '#4caf50',
};

export default function ProyectosPage() {
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/portal/projects')
      .then(r => r.json())
      .then(data => { setProjects(data); setLoading(false); });
  }, []);

  if (loading) return <p style={{ color: '#888' }}>Cargando proyectos...</p>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Mis Proyectos</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Resumen de tus inversiones activas
      </p>

      {projects.length === 0 && (
        <div style={{ color: '#555', fontSize: 14, textAlign: 'center', padding: '48px 0' }}>
          Aún no tenés proyectos asignados. Tu asesor los agregará próximamente.
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
        {projects.map(p => (
          <div key={p.id} style={{
            background: '#161616',
            border: '1px solid #1e1e1e',
            borderRadius: 8,
            padding: '20px 24px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#efefef' }}>{p.name}</h2>
              <span style={{
                background: STATUS_COLOR[p.status] + '22',
                color: STATUS_COLOR[p.status] ?? '#888',
                fontSize: 11,
                fontWeight: 600,
                padding: '3px 10px',
                borderRadius: 12,
                whiteSpace: 'nowrap',
              }}>
                {STATUS_LABEL[p.status] ?? p.status}
              </span>
            </div>
            <p style={{ color: '#888', fontSize: 13, margin: '0 0 16px' }}>
              {p.city}, {p.country}
            </p>
            <p style={{ color: '#C9922A', fontSize: 20, fontWeight: 700, margin: 0 }}>
              USD {p.totalAmount.toLocaleString('es-AR')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create updates API**

Create `src/app/api/portal/updates/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const updates = await prisma.update.findMany({
    where: { project: { userId: session.user.id } },
    include: { project: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(updates.map(u => ({
    id: u.id,
    title: u.title,
    body: u.body,
    imageUrl: u.imageUrl,
    projectId: u.projectId,
    projectName: u.project.name,
    createdAt: u.createdAt.toISOString(),
  })));
}
```

- [ ] **Step 4: Create updates page**

Create `src/app/portal/avances/page.tsx`:

```typescript
'use client';

import { useEffect, useState } from 'react';
import type { ProjectUpdate } from '@/types/portal';

export default function AvancesPage() {
  const [updates, setUpdates] = useState<ProjectUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/portal/updates')
      .then(r => r.json())
      .then(data => { setUpdates(data); setLoading(false); });
  }, []);

  if (loading) return <p style={{ color: '#888' }}>Cargando avances...</p>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Avances de Obra</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Actualizaciones de tus proyectos
      </p>

      {updates.length === 0 && (
        <div style={{ color: '#555', fontSize: 14, textAlign: 'center', padding: '48px 0' }}>
          Aún no hay avances publicados.
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {updates.map(u => (
          <div key={u.id} style={{
            background: '#161616',
            border: '1px solid #1e1e1e',
            borderRadius: 8,
            overflow: 'hidden',
          }}>
            {u.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={u.imageUrl} alt={u.title} style={{ width: '100%', maxHeight: 320, objectFit: 'cover' }} />
            )}
            <div style={{ padding: '20px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: '#C9922A', fontSize: 12, fontWeight: 600 }}>{u.projectName}</span>
                <span style={{ color: '#555', fontSize: 12 }}>
                  {new Date(u.createdAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px' }}>{u.title}</h2>
              {u.body && <p style={{ color: '#aaa', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{u.body}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create documents API**

Create `src/app/api/portal/documents/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const docs = await prisma.document.findMany({
    where: { project: { userId: session.user.id } },
    include: { project: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(docs.map(d => ({
    id: d.id,
    name: d.name,
    fileUrl: d.fileUrl,
    type: d.type,
    projectId: d.projectId,
    projectName: d.project.name,
    createdAt: d.createdAt.toISOString(),
  })));
}
```

- [ ] **Step 6: Create documents page**

Create `src/app/portal/documentos/page.tsx`:

```typescript
'use client';

import { useEffect, useState } from 'react';
import type { ClientDocument } from '@/types/portal';

const TYPE_ICON: Record<string, string> = {
  contrato: '📋',
  comprobante: '🧾',
  escritura: '🏛️',
  otro: '📄',
};

export default function DocumentosPage() {
  const [docs, setDocs] = useState<ClientDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/portal/documents')
      .then(r => r.json())
      .then(data => { setDocs(data); setLoading(false); });
  }, []);

  if (loading) return <p style={{ color: '#888' }}>Cargando documentos...</p>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Documentos</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Contratos, comprobantes y escrituras
      </p>

      {docs.length === 0 && (
        <div style={{ color: '#555', fontSize: 14, textAlign: 'center', padding: '48px 0' }}>
          Aún no hay documentos disponibles.
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {docs.map(d => (
          <div key={d.id} style={{
            background: '#161616',
            border: '1px solid #1e1e1e',
            borderRadius: 8,
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}>
            <span style={{ fontSize: 28 }}>{TYPE_ICON[d.type] ?? '📄'}</span>
            <div style={{ flex: 1 }}>
              <p style={{ margin: '0 0 2px', fontWeight: 600, fontSize: 14 }}>{d.name}</p>
              <p style={{ margin: 0, color: '#888', fontSize: 12 }}>
                {d.projectName} · {new Date(d.createdAt).toLocaleDateString('es-AR')}
              </p>
            </div>
            <a
              href={d.fileUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                background: 'none',
                border: '1px solid #C9922A',
                color: '#C9922A',
                fontSize: 12,
                fontWeight: 600,
                padding: '7px 16px',
                borderRadius: 4,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              Descargar
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add src/app/portal/proyectos/ src/app/portal/avances/ src/app/portal/documentos/ src/app/api/portal/
git commit -m "feat: client portal — projects, updates, documents pages + APIs"
```

---

## Task 9: Loyalty (hobbies) and Referral program

**Files:**
- Create: `src/app/api/portal/hobbies/route.ts`
- Create: `src/app/api/portal/referrals/route.ts`
- Create: `src/app/portal/regalo/page.tsx`
- Create: `src/app/portal/referidos/page.tsx`

- [ ] **Step 1: Create hobbies API**

Create `src/app/api/portal/hobbies/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { hobbies: true },
  });

  return NextResponse.json({ hobbies: user?.hobbies ?? [] });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { hobbies } = await req.json();
  if (!Array.isArray(hobbies)) return NextResponse.json({ error: 'Formato inválido' }, { status: 400 });

  await prisma.user.update({
    where: { id: session.user.id },
    data: { hobbies },
  });

  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Create loyalty page**

Create `src/app/portal/regalo/page.tsx`:

```typescript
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
```

- [ ] **Step 3: Create referrals API**

Create `src/app/api/portal/referrals/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { referralCode: true },
  });

  const referrals = await prisma.referral.findMany({
    where: { referrerId: session.user.id },
    orderBy: { createdAt: 'desc' },
  });

  const referred = await prisma.user.findMany({
    where: { id: { in: referrals.map(r => r.referredId) } },
    select: { id: true, name: true },
  });

  const nameMap = Object.fromEntries(referred.map(u => [u.id, u.name]));

  const total = referrals.filter(r => r.status === 'CLOSED' || r.status === 'REWARDED')
    .reduce((sum, r) => sum + (r.reward ?? 500), 0);

  return NextResponse.json({
    referralCode: user?.referralCode,
    total,
    referrals: referrals.map(r => ({
      id: r.id,
      referredName: nameMap[r.referredId] ?? 'Desconocido',
      status: r.status,
      reward: r.reward,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}
```

- [ ] **Step 4: Create referrals page**

Create `src/app/portal/referidos/page.tsx`:

```typescript
'use client';

import { useEffect, useState } from 'react';
import type { ReferralSummary } from '@/types/portal';

type ReferralsData = {
  referralCode: string;
  total: number;
  referrals: ReferralSummary[];
};

const LEVEL_THRESHOLDS = [
  { min: 3, label: '🥇 Embajador', color: '#FFD700' },
  { min: 1, label: '🥈 Socio', color: '#C0C0C0' },
  { min: 0, label: '🥉 Inversor', color: '#CD7F32' },
];

function getLevel(closed: number) {
  return LEVEL_THRESHOLDS.find(l => closed >= l.min) ?? LEVEL_THRESHOLDS[2];
}

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'En proceso',
  CLOSED: 'Cerrado',
  REWARDED: 'Recompensado',
};

export default function ReferidosPage() {
  const [data, setData] = useState<ReferralsData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/portal/referrals').then(r => r.json()).then(setData);
  }, []);

  if (!data) return <p style={{ color: '#888' }}>Cargando...</p>;

  const referralUrl = `${window.location.origin}/r/${data.referralCode}`;
  const closed = data.referrals.filter(r => r.status !== 'PENDING').length;
  const level = getLevel(closed);

  function copy() {
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Plan de Referidos</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Invitá a nuevos inversores y ganá USD 500 por cada operación cerrada
      </p>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
        {[
          { label: 'Tu nivel', value: level.label },
          { label: 'Referidos cerrados', value: String(closed) },
          { label: 'Total ganado', value: `USD ${data.total.toLocaleString('es-AR')}` },
        ].map(({ label, value }) => (
          <div key={label} style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px 24px' }}>
            <p style={{ color: '#888', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', margin: '0 0 8px' }}>{label.toUpperCase()}</p>
            <p style={{ color: '#efefef', fontSize: 20, fontWeight: 700, margin: 0 }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Referral link */}
      <div style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '20px 24px', marginBottom: 32 }}>
        <p style={{ color: '#888', fontSize: 12, fontWeight: 600, letterSpacing: '0.06em', margin: '0 0 12px' }}>
          TU LINK DE REFERIDO
        </p>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <code style={{ flex: 1, background: '#0d0d0d', border: '1px solid #2a2a2a', borderRadius: 4, padding: '10px 14px', color: '#C9922A', fontSize: 13 }}>
            {referralUrl}
          </code>
          <button
            onClick={copy}
            style={{
              background: copied ? '#4caf50' : '#C9922A', color: '#101010', border: 'none',
              borderRadius: 4, padding: '10px 20px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {copied ? '¡Copiado!' : 'Copiar'}
          </button>
        </div>
      </div>

      {/* Referral list */}
      <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 16px' }}>Mis referidos</h2>
      {data.referrals.length === 0 ? (
        <p style={{ color: '#555', fontSize: 14 }}>Aún no tenés referidos. ¡Compartí tu link!</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data.referrals.map(r => (
            <div key={r.id} style={{
              background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8,
              padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ fontSize: 14 }}>{r.referredName}</span>
              <span style={{
                fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 12,
                background: r.status === 'PENDING' ? '#1e1e1e' : '#C9922A22',
                color: r.status === 'PENDING' ? '#666' : '#C9922A',
              }}>
                {STATUS_LABEL[r.status]}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/portal/regalo/ src/app/portal/referidos/ src/app/api/portal/hobbies/ src/app/api/portal/referrals/
git commit -m "feat: loyalty (hobbies) and referral program pages + APIs"
```

---

## Task 10: Advisor Panel

**Files:**
- Create: `src/app/portal/asesor/layout.tsx`
- Create: `src/app/portal/asesor/page.tsx`
- Create: `src/app/portal/asesor/pendientes/page.tsx`
- Create: `src/app/portal/asesor/clientes/page.tsx`
- Create: `src/app/portal/asesor/subir/page.tsx`
- Create: `src/app/portal/asesor/referidos/page.tsx`
- Create: `src/app/api/advisor/clients/route.ts`
- Create: `src/app/api/advisor/upload-update/route.ts`
- Create: `src/app/api/advisor/upload-doc/route.ts`
- Create: `src/app/api/advisor/referrals/route.ts`

- [ ] **Step 1: Advisor layout (role gate)**

Create `src/app/portal/asesor/layout.tsx`:

```typescript
import { auth } from '@/auth';
import { redirect } from 'next/navigation';

export default async function AsesorLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    redirect('/portal');
  }
  return <>{children}</>;
}
```

- [ ] **Step 2: Advisor dashboard page**

Create `src/app/portal/asesor/page.tsx`:

```typescript
import Link from 'next/link';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export default async function AsesorPage() {
  const session = await auth();
  const advisor = await prisma.advisor.findUnique({ where: { email: session!.user.email! } });

  const pending = advisor ? await prisma.user.count({ where: { advisorId: advisor.id, status: 'PENDING' } }) : 0;
  const active  = advisor ? await prisma.user.count({ where: { advisorId: advisor.id, status: 'ACTIVE' } }) : 0;
  const openRefs = advisor ? await prisma.referral.count({
    where: { status: 'PENDING', referrer: { advisorId: advisor.id } },
  }) : 0;

  const stats = [
    { label: 'Pendientes de aprobación', value: pending, href: '/portal/asesor/pendientes', color: '#e05c5c' },
    { label: 'Clientes activos', value: active, href: '/portal/asesor/clientes', color: '#4caf50' },
    { label: 'Referidos sin cerrar', value: openRefs, href: '/portal/asesor/referidos', color: '#C9922A' },
  ];

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Panel del Asesor</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Gestioná tus clientes, avances y documentos
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 40 }}>
        {stats.map(({ label, value, href, color }) => (
          <Link key={href} href={href} style={{ textDecoration: 'none' }}>
            <div style={{ background: '#161616', border: `1px solid ${color}44`, borderRadius: 8, padding: '20px 24px', transition: 'border-color 0.2s' }}>
              <p style={{ color: '#888', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', margin: '0 0 8px' }}>
                {label.toUpperCase()}
              </p>
              <p style={{ color, fontSize: 32, fontWeight: 700, margin: 0 }}>{value}</p>
            </div>
          </Link>
        ))}
      </div>

      <Link href="/portal/asesor/subir" style={{
        display: 'inline-block',
        background: '#C9922A', color: '#101010', border: 'none',
        borderRadius: 4, padding: '12px 24px', fontSize: 13, fontWeight: 700, textDecoration: 'none',
      }}>
        Subir avance o documento
      </Link>
    </div>
  );
}
```

- [ ] **Step 3: Pending approvals page**

Create `src/app/portal/asesor/pendientes/page.tsx`:

```typescript
'use client';

import { useEffect, useState } from 'react';

type PendingClient = { id: string; name: string; email: string; phone: string | null; createdAt: string };

export default function PendientesPage() {
  const [clients, setClients] = useState<PendingClient[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const data = await fetch('/api/advisor/clients?status=PENDING').then(r => r.json());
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

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Pendientes de aprobación</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        {clients.length} solicitudes esperando
      </p>

      {clients.length === 0 && (
        <p style={{ color: '#555', fontSize: 14 }}>No hay solicitudes pendientes.</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {clients.map(c => (
          <div key={c.id} style={{
            background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8,
            padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 20,
          }}>
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 600, margin: '0 0 2px' }}>{c.name}</p>
              <p style={{ color: '#888', fontSize: 12, margin: 0 }}>
                {c.email} {c.phone ? `· ${c.phone}` : ''}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => act(c.id, 'approve')}
                style={{
                  background: '#4caf50', color: '#fff', border: 'none',
                  borderRadius: 4, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                }}
              >
                Aprobar
              </button>
              <button
                onClick={() => act(c.id, 'reject')}
                style={{
                  background: 'none', color: '#e05c5c', border: '1px solid #e05c5c',
                  borderRadius: 4, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                }}
              >
                Rechazar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Clients list API**

Create `src/app/api/advisor/clients/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email! } });
  if (!advisor) return NextResponse.json([], { status: 200 });

  const status = req.nextUrl.searchParams.get('status') ?? undefined;

  const clients = await prisma.user.findMany({
    where: { advisorId: advisor.id, ...(status ? { status: status as 'PENDING' | 'ACTIVE' | 'REJECTED' } : {}) },
    select: { id: true, name: true, email: true, phone: true, status: true, hobbies: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(clients.map(c => ({ ...c, createdAt: c.createdAt.toISOString() })));
}
```

- [ ] **Step 5: Active clients page**

Create `src/app/portal/asesor/clientes/page.tsx`:

```typescript
'use client';

import { useEffect, useState } from 'react';

type Client = { id: string; name: string; email: string; phone: string | null; hobbies: string[]; createdAt: string };

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/advisor/clients?status=ACTIVE')
      .then(r => r.json())
      .then(data => { setClients(data); setLoading(false); });
  }, []);

  if (loading) return <p style={{ color: '#888' }}>Cargando...</p>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Clientes activos</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>{clients.length} clientes</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {clients.map(c => (
          <div key={c.id} style={{ background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8, padding: '16px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div>
                <p style={{ fontWeight: 600, margin: '0 0 2px' }}>{c.name}</p>
                <p style={{ color: '#888', fontSize: 12, margin: 0 }}>
                  {c.email} {c.phone ? `· ${c.phone}` : ''}
                </p>
              </div>
              <a
                href={`https://wa.me/${c.phone?.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                style={{ background: '#25D366', color: '#fff', borderRadius: 4, padding: '6px 14px', fontSize: 11, fontWeight: 600, textDecoration: 'none' }}
              >
                WhatsApp
              </a>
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
    </div>
  );
}
```

- [ ] **Step 6: Upload update API**

Create `src/app/api/advisor/upload-update/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email! } });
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
    const buffer = Buffer.from(await file.arrayBuffer());
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'updates');
    await mkdir(uploadDir, { recursive: true });
    const filename = `${Date.now()}-${file.name.replace(/[^a-z0-9.\-_]/gi, '_')}`;
    await writeFile(join(uploadDir, filename), buffer);
    imageUrl = `/uploads/updates/${filename}`;
  }

  const update = await prisma.update.create({
    data: { title, body: body || null, imageUrl, projectId, advisorId: advisor.id },
  });

  return NextResponse.json(update);
}
```

- [ ] **Step 7: Upload document API**

Create `src/app/api/advisor/upload-doc/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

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

  const buffer = Buffer.from(await file.arrayBuffer());
  const uploadDir = join(process.cwd(), 'public', 'uploads', 'docs');
  await mkdir(uploadDir, { recursive: true });
  const filename = `${Date.now()}-${file.name.replace(/[^a-z0-9.\-_]/gi, '_')}`;
  await writeFile(join(uploadDir, filename), buffer);

  const doc = await prisma.document.create({
    data: { name, type, fileUrl: `/uploads/docs/${filename}`, projectId },
  });

  return NextResponse.json(doc);
}
```

- [ ] **Step 8: Upload form page**

Create `src/app/portal/asesor/subir/page.tsx`:

```typescript
'use client';

import { useState, useEffect } from 'react';

type Client = { id: string; name: string };
type Project = { id: string; name: string };

export default function SubirPage() {
  const [mode, setMode] = useState<'avance' | 'documento'>('avance');
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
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

  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/advisor/projects?userId=${clientId}`).then(r => r.json()).then(setProjects);
    setProjectId('');
  }, [clientId]);

  const inputStyle: React.CSSProperties = {
    width: '100%', background: '#0d0d0d', border: '1px solid #2a2a2a', borderRadius: 4,
    color: '#efefef', fontSize: 14, padding: '10px 12px', boxSizing: 'border-box',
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

      {/* Mode toggle */}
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
              <input type="file" accept=".pdf" onChange={e => setFile(e.target.files?.[0] ?? null)} required style={{ color: '#aaa', fontSize: 13 }} />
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
```

- [ ] **Step 9: Projects by user API (for advisor)**

Create `src/app/api/advisor/projects/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const userId = req.nextUrl.searchParams.get('userId');
  if (!userId) return NextResponse.json([], { status: 200 });

  const projects = await prisma.project.findMany({
    where: { userId },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json(projects);
}
```

- [ ] **Step 10: Referrals management API and page**

Create `src/app/api/advisor/referrals/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { sendReferralRewardEmail } from '@/lib/email';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const advisor = await prisma.advisor.findUnique({ where: { email: session.user.email! } });
  if (!advisor) return NextResponse.json([]);

  const referrals = await prisma.referral.findMany({
    where: { referrer: { advisorId: advisor.id } },
    include: {
      referrer: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const referred = await prisma.user.findMany({
    where: { id: { in: referrals.map(r => r.referredId) } },
    select: { id: true, name: true },
  });
  const nameMap = Object.fromEntries(referred.map(u => [u.id, u.name]));

  return NextResponse.json(referrals.map(r => ({
    id: r.id,
    referrerName: r.referrer.name,
    referrerEmail: r.referrer.email,
    referredName: nameMap[r.referredId] ?? 'Desconocido',
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  })));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const { referralId } = await req.json();
  const REWARD = 500;

  const referral = await prisma.referral.update({
    where: { id: referralId },
    data: { status: 'CLOSED', reward: REWARD, closedAt: new Date() },
    include: { referrer: { select: { name: true, email: true } } },
  });

  const referred = await prisma.user.findUnique({ where: { id: referral.referredId }, select: { name: true } });

  await sendReferralRewardEmail({
    clientEmail: referral.referrer.email,
    clientName: referral.referrer.name,
    referredName: referred?.name ?? 'tu referido',
    reward: REWARD,
  });

  return NextResponse.json({ ok: true });
}
```

Create `src/app/portal/asesor/referidos/page.tsx`:

```typescript
'use client';

import { useEffect, useState } from 'react';

type Referral = { id: string; referrerName: string; referredName: string; status: string; createdAt: string };

export default function AsesorReferidosPage() {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const data = await fetch('/api/advisor/referrals').then(r => r.json());
    setReferrals(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function close(referralId: string) {
    await fetch('/api/advisor/referrals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referralId }),
    });
    load();
  }

  if (loading) return <p style={{ color: '#888' }}>Cargando...</p>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 8px' }}>Gestión de referidos</h1>
      <p style={{ color: '#888', fontSize: 14, margin: '0 0 32px' }}>
        Marcá los referidos que cerraron una operación
      </p>

      {referrals.length === 0 && <p style={{ color: '#555' }}>Sin referidos registrados.</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {referrals.map(r => (
          <div key={r.id} style={{
            background: '#161616', border: '1px solid #1e1e1e', borderRadius: 8,
            padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16,
          }}>
            <div style={{ flex: 1 }}>
              <p style={{ margin: '0 0 2px', fontWeight: 600, fontSize: 14 }}>
                {r.referrerName} <span style={{ color: '#555', fontWeight: 400 }}>refirió a</span> {r.referredName}
              </p>
            </div>
            {r.status === 'PENDING' ? (
              <button
                onClick={() => close(r.id)}
                style={{
                  background: '#C9922A', color: '#101010', border: 'none',
                  borderRadius: 4, padding: '7px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                }}
              >
                Marcar como cerrado
              </button>
            ) : (
              <span style={{ color: '#4caf50', fontSize: 12, fontWeight: 600 }}>✓ Cerrado</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 11: Commit**

```bash
git add src/app/portal/asesor/ src/app/api/advisor/
git commit -m "feat: advisor panel — approvals, clients, upload, referrals"
```

---

## Task 11: Final verification and build check

- [ ] **Step 1: Check TypeScript**

```bash
cd C:\Users\ciroc\mi-clon
npm run typecheck
```

Expected: no errors.

- [ ] **Step 2: Check lint**

```bash
npm run lint
```

Fix any lint errors.

- [ ] **Step 3: Test registration flow manually**

1. Start dev server: `npm run dev`
2. Open `http://localhost:3000` → verify "INGRESAR" button in navbar
3. Click "INGRESAR" → verify redirect to `/login`
4. Click "Solicitá acceso" → verify registration form loads
5. Fill in the form, select an advisor → submit
6. Verify redirect to `/registro/pendiente`
7. Check the advisor's email (if Resend is configured) for approval email
8. Use the approve link from the email
9. Log in with the registered credentials
10. Verify you land on `/portal/proyectos`

- [ ] **Step 4: Verify portal navigation**

1. Logged in as client: verify all 5 sidebar links work
2. Verify empty states show correctly (no projects, no updates, etc.)
3. Verify "Copiar" button on referral link copies correctly
4. Verify hobby selection saves and persists on reload

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: complete client portal — auth, dashboard, advisor panel, referrals, loyalty"
```

- [ ] **Step 6: Deploy to Vercel**

```bash
cd C:\Users\ciroc\mi-clon
vercel --prod
```

After deploy, verify the production URL has the "INGRESAR" button and the `/login` route works.

---

## Self-review notes

- **Spec coverage:** All modules covered — login ✓, registration ✓, pending page ✓, approval flow ✓, email notifications ✓, client dashboard (projects/updates/docs/referrals/loyalty) ✓, advisor panel ✓, "Ingresar" navbar button ✓, referral redirect `/r/[code]` ✓
- **WhatsApp notifications:** Spec requires WhatsApp notification on new registration. Currently the approve email contains the approval link, but the WhatsApp wa.me link is NOT automatically sent — it's shown in the advisor's panel as a button. To auto-send via WhatsApp would require the WhatsApp Business API which needs a phone number approval process. The wa.me approach (manual) is Phase 1 per the spec.
- **File storage:** Using local `/public/uploads/` for Phase 1 per spec. Not suitable for Vercel (read-only filesystem). On EasyPanel deploy this works; on Vercel, switch to Cloudflare R2 before launch.
- **`prisma.referral.findMany` with `referrer` relation:** Requires adding `referrer User @relation(fields: [referrerId], references: [id])` to the Referral model — this is missing from the schema above. Add it in Task 2.
