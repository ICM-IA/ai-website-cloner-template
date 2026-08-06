# Portal de Clientes Lion GSC — Spec de diseño
**Fecha:** 2026-06-11  
**Estado:** Aprobado por usuario

---

## 1. Resumen

Agregar un portal autenticado al sitio de Lion GSC que permita a clientes activos registrarse, ser aprobados por su asesor, y acceder a un panel personalizado con sus proyectos, avances de obra, documentos, plan de referidos y regalo de fidelización.

---

## 2. Alcance de esta iteración

| Módulo | ¿Incluido? |
|---|---|
| Login / Registro / Aprobación | ✅ |
| Panel del cliente | ✅ |
| Subida de avances y documentos (asesor) | ✅ |
| Plan de referidos | ✅ |
| Fidelización / regalo por hobbies | ✅ |
| App mobile | ❌ (futuro) |
| Pagos online | ❌ (futuro) |

---

## 3. Flujo de registro y aprobación

### 3.1 Registro del cliente
El cliente accede desde el botón **"Ingresar"** en el navbar del sitio principal. Si no tiene cuenta, completa:

- Nombre completo
- Email
- Contraseña
- Teléfono
- Asesor a cargo (dropdown con los 7 asesores del equipo)

Al enviar, el estado de la cuenta queda en `PENDING`.

### 3.2 Notificación al asesor
Al crearse la solicitud, el sistema dispara:
1. **Email automático** al asesor (via Resend) con los datos del cliente y un botón "Aprobar acceso"
2. **WhatsApp** al número del asesor (via WhatsApp Business API o wa.me link generado) con nombre del cliente y link de aprobación
3. **Registro en panel de pendientes** del asesor dentro del portal

### 3.3 Aprobación
El asesor puede aprobar o rechazar desde:
- El link en el email
- El link en WhatsApp
- Su panel de pendientes

Al aprobar: estado pasa a `ACTIVE`, el cliente recibe email de bienvenida con link al portal.
Al rechazar: el cliente recibe email explicando que debe contactar a su asesor.

---

## 4. Autenticación y sesiones

- **Auth.js v5** (NextAuth) con provider `Credentials`
- Sesiones via JWT almacenadas en cookie httpOnly
- Rutas protegidas bajo `/portal/*` — middleware de Next.js redirige a `/login` si no hay sesión
- Roles: `CLIENT` y `ADVISOR` (el asesor tiene acceso a su panel de gestión)
- Contraseña hasheada con bcrypt

---

## 5. Base de datos (PostgreSQL en EasyPanel — Prisma ORM)

### Modelos principales

```prisma
model User {
  id          String   @id @default(cuid())
  name        String
  email       String   @unique
  password    String
  phone       String?
  role        Role     @default(CLIENT)
  status      Status   @default(PENDING)
  advisorId   String?
  advisor     Advisor? @relation(fields: [advisorId], references: [id])
  referralCode String  @unique
  referredBy  String?
  hobbies     String[]
  createdAt   DateTime @default(now())
}

model Advisor {
  id       String  @id @default(cuid())
  name     String
  email    String  @unique
  phone    String
  whatsapp String
  clients  User[]
}

model Project {
  id          String   @id @default(cuid())
  name        String
  country     String
  city        String
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  status      String
  totalAmount Float
  updates     Update[]
  documents   Document[]
  createdAt   DateTime @default(now())
}

model Update {
  id        String   @id @default(cuid())
  projectId String
  project   Project  @relation(fields: [projectId], references: [id])
  title     String
  body      String?
  imageUrl  String?
  createdAt DateTime @default(now())
  advisorId String
}

model Document {
  id        String   @id @default(cuid())
  projectId String
  project   Project  @relation(fields: [projectId], references: [id])
  name      String
  fileUrl   String
  type      String
  createdAt DateTime @default(now())
}

model Referral {
  id         String   @id @default(cuid())
  referrerId String
  referredId String
  status     ReferralStatus @default(PENDING)
  reward     Float?
  closedAt   DateTime?
  createdAt  DateTime @default(now())
}

enum Role { CLIENT ADVISOR ADMIN }
enum Status { PENDING ACTIVE REJECTED }
enum ReferralStatus { PENDING CLOSED REWARDED }
```

---

## 6. Panel del cliente — Secciones

### 6.1 Mis proyectos
Lista de proyectos asignados al cliente con: nombre, país, ciudad, precio, estado (contrato firmado / en proceso / entregado).

### 6.2 Avances de obra
Feed cronológico de actualizaciones subidas por el asesor para cada proyecto: título, descripción, foto(s). El cliente solo puede ver, no editar.

### 6.3 Documentos
Lista de archivos subidos por el asesor (contratos, comprobantes, escrituras). Cada uno tiene nombre, tipo y botón de descarga. El cliente solo puede descargar.

### 6.4 Mi regalo de fidelización
- El cliente selecciona sus hobbies de una lista (+ opción de escribir uno custom)
- Una vez guardados, el estado muestra "Regalo en camino"
- El asesor ve los hobbies del cliente en su panel para coordinar el regalo manualmente

### 6.5 Plan de referidos
- Cada cliente tiene un link único: `liongsc.com/r/[referralCode]`
- Al registrarse alguien por ese link, queda registrado como referral con estado `PENDING`
- Cuando el asesor marca ese referral como `CLOSED`, el cliente original ve el reward (USD 500 fijo)
- El panel muestra: referidos cerrados, en proceso y total ganado

**Niveles:**
- 🥉 Inversor — 0 referidos cerrados
- 🥈 Socio — 1 referido cerrado
- 🥇 Embajador — 3+ referidos cerrados

---

## 7. Panel del asesor

Ruta: `/portal/asesor` (solo usuarios con rol `ADVISOR`)

Secciones:
- **Pendientes de aprobación** — lista de clientes con botones Aprobar / Rechazar
- **Mis clientes** — lista de clientes activos con acceso a cada perfil
- **Subir avance** — formulario: seleccionar cliente → proyecto → título → descripción → foto(s)
- **Subir documento** — seleccionar cliente → proyecto → nombre → archivo (PDF)
- **Gestión de referidos** — marcar referidos como cerrados

---

## 8. Almacenamiento de archivos

Decisión pospuesta. Opciones a evaluar:
- **Cloudflare R2** (externo, gratis hasta 10GB/mes)
- **MinIO en EasyPanel** (auto-hospedado, S3-compatible)

Para la primera iteración, los archivos pueden almacenarse en el servidor directamente bajo `/uploads` hasta que se defina el storage definitivo.

---

## 9. Rutas del sitio

| Ruta | Descripción |
|---|---|
| `/login` | Pantalla de login |
| `/registro` | Formulario de registro |
| `/registro/pendiente` | Pantalla de espera post-registro |
| `/portal` | Dashboard del cliente (redirige a `/portal/proyectos`) |
| `/portal/proyectos` | Mis proyectos |
| `/portal/avances` | Avances de obra |
| `/portal/documentos` | Documentos |
| `/portal/regalo` | Fidelización / hobbies |
| `/portal/referidos` | Plan de referidos |
| `/portal/asesor` | Panel del asesor (rol ADVISOR) |

---

## 10. Navbar — Botón Ingresar

Agregar en el navbar principal del sitio un botón **"Ingresar"** que:
- Si no hay sesión: lleva a `/login`
- Si hay sesión activa: lleva a `/portal`
- Estilo: contorno dorado, texto blanco, consistente con el diseño actual de Lion GSC

---

## 11. Emails transaccionales (Resend)

| Trigger | Destinatario | Contenido |
|---|---|---|
| Nuevo registro | Asesor | Datos del cliente + botón Aprobar |
| Aprobación | Cliente | Bienvenida + link al portal |
| Rechazo | Cliente | Mensaje + contacto del asesor |
| Referido cerrado | Cliente referidor | Felicitaciones + monto ganado |

---

## 12. Stack técnico

| Capa | Tecnología |
|---|---|
| Framework | Next.js 16 App Router (ya instalado) |
| Auth | Auth.js v5 (NextAuth) + Credentials provider |
| ORM | Prisma |
| Base de datos | PostgreSQL en EasyPanel |
| Emails | Resend |
| WhatsApp | wa.me links generados dinámicamente (fase 1) |
| Storage | Por definir (Cloudflare R2 / MinIO) |
| Estilos | Tailwind CSS + estilos inline (consistente con el sitio) |
