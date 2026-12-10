# App de confirmación de entregas para deliveries — Diseño

**Fecha:** 2026-08-12
**Estado:** En revisión del usuario (previo al plan de implementación)

## Objetivo

Aplicación web mobile-first para que los repartidores (deliveries) vean sus
envíos del día marcados como "en camino" en GoHighLevel (GHL) y confirmen cada
entrega con dos botones: **Entregado** / **No entregado**. La confirmación
actualiza tags en GHL y debe funcionar aun sin conexión.

## Decisiones tomadas (contexto de brainstorming)

- **Ubicación:** carpeta nueva e independiente `delivery-app/` (Vite + React),
  separada del proyecto de clonado de webs que vive en este repo.
- **Origen de datos:** la app obtiene los envíos desde GHL a través de un
  **proxy serverless en Vercel** (no llama a GHL directo desde el navegador).
- **Sin n8n.** La confirmación actúa directamente sobre GHL.
- **Acción en GHL al confirmar:** agregar/quitar tags en el contacto.
- **Modelo de envíos en GHL:** el contacto tiene el tag `en camino`, un tag del
  delivery/slot (`dely 1` / `dely 2`) **y** un tag del local (`local edison` /
  `local entre rios`).
- **Locales y slots:**
  - **Entre Ríos:** 1 solo delivery (slot único, tag fijo).
  - **Edison:** 2 deliveries. Las etiquetas **Dely 1** / **Dely 2** se asignan
    **por orden de llegada del día**: el primero que inicia sesión toma `Dely 1`,
    el segundo toma `Dely 2`. Son **logins genéricos** (no importa la persona).
  - Cada local **también filtra** los envíos en GHL mediante su propio tag.
- **Asignación de slot diaria:** estado **compartido en el servidor** con
  **Vercel KV (Upstash Redis)**, porque son dos teléfonos distintos. Se reinicia
  cada día.
- **Login:** por **local + código de acceso** (no lista de teléfonos, ya que los
  logins de Edison son genéricos).
- **Foto de entrega:** **fuera de alcance.** No se captura ni se envía ninguna
  foto. El campo `photoUrl` queda eliminado del diseño.

## Arquitectura

```
delivery-app/
├── api/                      # Funciones serverless (Vercel) — proxy a GHL + KV
│   ├── session.ts            # POST reclama/recupera slot del día; DELETE libera
│   ├── shipments.ts          # GET  envíos "en camino" del slot + local
│   └── confirm.ts            # POST confirma entrega (actualiza tags GHL)
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── context/
│   │   └── AppContext.tsx     # sesión + lista de envíos + estado de outbox
│   ├── components/
│   │   ├── LoginScreen.tsx    # elegir local + código de acceso
│   │   ├── ShipmentList.tsx
│   │   ├── ShipmentCard.tsx
│   │   ├── SlotBadge.tsx      # muestra "Dely 1 · Edison"
│   │   ├── OfflineBanner.tsx
│   │   └── ui/                # botones, badges, etc.
│   ├── lib/
│   │   ├── ghl.ts            # cliente hacia /api (fetch)
│   │   ├── outbox.ts         # cola offline (IndexedDB)
│   │   ├── storage.ts        # sesión + cache de lista + deviceId (localStorage)
│   │   └── db.ts             # wrapper mínimo de IndexedDB
│   ├── config/
│   │   └── locales.ts        # locales, slots y códigos de acceso
│   └── types/
│       └── index.ts          # Local, Session, Shipment, Confirmation, OutboxItem
├── .env.example              # GHL_*, KV_*, TZ, mapeo de campos
├── package.json
└── vite.config.ts
```

**Principio clave:** el token de GHL y las credenciales de KV viven **solo** en
las funciones serverless (variables de entorno del servidor). El navegador nunca
los ve. Esto resuelve a la vez el CORS de la API de GHL y la exposición del token.

## Tipos de datos

```ts
// Local / sucursal
type LocalKey = 'entre_rios' | 'edison';

// Config estática de cada local
interface LocalConfig {
  key: LocalKey;
  name: string;            // "Entre Ríos", "Edison"
  localTag: string;        // tag GHL del local, ej. "local_edison"
  slots: string[];         // tags de slot en orden, ej. ["dely_1", "dely_2"]
  accessCode: string;      // código de acceso del local (login)
}

// Sesión activa (en localStorage)
interface Session {
  local: LocalKey;
  localName: string;
  localTag: string;        // tag GHL del local
  deliveryTag: string;     // slot asignado, ej. "dely_1"
  slotLabel: string;       // etiqueta visible, ej. "Dely 1"
  deviceId: string;        // id estable del dispositivo (nanoid)
  date: string;            // fecha de la asignación (YYYY-MM-DD, zona horaria local)
}

// Envío que la app recibe desde /api/shipments
interface Shipment {
  contactId: string;   // id de contacto en GHL
  contactName: string;
  address: string;
  phone: string;
  amount?: number;     // monto si aplica
  orderId?: string;    // referencia de orden si existe
}

// Confirmación (guardada localmente y enviada al proxy)
interface Confirmation {
  contactId: string;
  orderId?: string;
  deliveryId: string;  // = deliveryTag del slot (ej. "dely_1")
  status: 'entregado' | 'no_entregado';
  timestamp: string;   // ISO 8601
}

// Item en la cola offline
interface OutboxItem extends Confirmation {
  localId: string;                 // id local único
  syncState: 'pending' | 'synced' | 'error';
  attempts: number;
}
```

## Flujo de datos

### 1. Login y asignación de slot
- La pantalla de login pide **elegir local** (Entre Ríos / Edison) y **código de
  acceso** del local.
- La primera vez, la app genera un `deviceId` estable (nanoid) y lo guarda en
  localStorage (identifica al dispositivo entre recargas).
- La app llama `POST /api/session` con `{ local, accessCode, deviceId }`.
- El servidor (con Vercel KV):
  - Valida el código de acceso del local.
  - **Entre Ríos:** devuelve siempre el slot único configurado.
  - **Edison:** consulta la clave `slots:edison:<fecha>`:
    - Si el `deviceId` ya tenía un slot hoy → devuelve el mismo (idempotente).
    - Si no, asigna el **próximo slot libre** en orden (`dely_1`, luego `dely_2`)
      y guarda el mapeo `deviceId ↔ slot` con expiración a fin del día.
    - Si ya no hay slots libres → error `409` ("no hay slots disponibles hoy").
  - Responde `{ deliveryTag, slotLabel, localTag, localName }`.
- La app guarda la `Session` en localStorage y entra a la lista.
- Login inválido o sin slots → mensaje claro, sin avanzar.
- **Liberar slot (opcional):** un botón "cerrar sesión" llama
  `DELETE /api/session` para liberar el slot del día (borra el mapeo en KV) y
  limpia la sesión local.

### 2. Cargar envíos
- La app llama `GET /api/shipments?deliveryTag=<deliveryTag>&localTag=<localTag>`.
- El proxy consulta en GHL los contactos con tag `en_camino` **y** el tag del
  slot **y** el tag del local, mapea los campos (dirección, monto, orderId) y
  devuelve un `Shipment[]`.
- La lista se cachea en localStorage para poder abrir la app sin señal.

### 3. Lista de envíos
- Encabezado con el slot activo ("Dely 1 · Edison").
- Tarjetas mobile-first, una por envío, mostrando: nombre del cliente,
  dirección (toca para abrir en mapas), teléfono (toca para llamar), monto si
  aplica.
- Cada tarjeta refleja su estado: pendiente, confirmado (entregado /
  no entregado), o "sincronizando" si está en la cola offline.

### 4. Confirmar entrega
Al presionar **Entregado** o **No entregado**:
1. Se crea una `Confirmation` con timestamp ISO.
2. Se encola en el **outbox (IndexedDB)** con `syncState: 'pending'`.
3. UI optimista: la tarjeta pasa a "Entregado/No entregado" de inmediato.
4. Se intenta `POST /api/confirm`. El proxy en GHL:
   - agrega el tag `entregado` o `no_entregado` al contacto,
   - quita el tag `en_camino`.
5. Si el POST responde OK → `syncState: 'synced'`.
6. Si falla (offline u otro error) → queda `pending`/`error` con badge visible.
- Los botones se deshabilitan tras el tap para evitar doble confirmación.

## Comportamiento offline

- **Toda** confirmación pasa primero por el outbox en IndexedDB; el envío al
  proxy es un segundo paso independiente.
- Un badge "pendiente de sincronizar" aparece en las tarjetas con items en cola.
- Al dispararse el evento `online` (o al reabrir la app con red), la cola se
  reintenta automáticamente en orden. Se reintentan también los `error`.
- Un banner global indica el estado sin conexión.
- La última lista de envíos cacheada permite abrir y operar la app sin señal;
  las confirmaciones se sincronizan después.
- **Nota:** la asignación de slot (`/api/session`) requiere conexión, porque es
  estado compartido. La sesión ya asignada se conserva en localStorage, así que
  una vez dentro el delivery puede seguir operando y confirmando offline.

## Proxy serverless (Vercel)

- **`POST /api/session`**
  - Body: `{ local, accessCode, deviceId }`.
  - Valida el código; asigna/recupera el slot del día (Vercel KV para Edison).
  - Respuesta: `{ deliveryTag, slotLabel, localTag, localName }` o `401`
    (código inválido) / `409` (sin slots).
- **`DELETE /api/session`** *(opcional)*
  - Body: `{ local, deviceId }`. Libera el slot del día en KV.
- **`GET /api/shipments?deliveryTag=<deliveryTag>&localTag=<localTag>`**
  - Lee `GHL_TOKEN` y `GHL_LOCATION_ID` de env.
  - Consulta la API de GHL v2 (LeadConnector) por contactos con tags
    `en_camino` + `<deliveryTag>` + `<localTag>`.
  - Mapea a `Shipment[]`. El mapeo de dirección/monto/orderId a campos o custom
    fields de GHL es **configurable** vía constantes/env (documentado en
    `.env.example`), porque depende de cómo esté armada la cuenta.
- **`POST /api/confirm`**
  - Body: `Confirmation`.
  - Agrega tag `entregado`/`no_entregado` y quita `en_camino` en el contacto.
  - Responde `{ ok: true }` o error con código.
- Todos validan input y devuelven errores claros (400/401/409/500) sin filtrar
  credenciales.

### Modelo de claves en Vercel KV (slots de Edison)

- `slots:edison:<YYYY-MM-DD>` → hash `{ dely_1: <deviceId>, dely_2: <deviceId> }`.
- `slotByDevice:edison:<YYYY-MM-DD>:<deviceId>` → `dely_1` | `dely_2`
  (búsqueda idempotente rápida).
- Ambas con TTL hasta el fin del día (≈26 h) para el reinicio diario automático.
- La fecha se calcula en la zona horaria configurada (`APP_TIMEZONE`,
  ej. `America/Argentina/Buenos_Aires`) para que el "día" cambie a medianoche
  local, no UTC.
- La asignación usa una operación atómica (ej. `HSETNX` / script) para evitar que
  dos logins simultáneos tomen el mismo slot.

## Estado y stack

- **Vite + React + TypeScript (strict) + Tailwind CSS.**
- **Context API** para estado global (sesión, lista, estado de outbox). No Redux:
  el estado es acotado.
- **IndexedDB** para outbox y confirmaciones; **localStorage** para sesión, cache
  de lista y `deviceId`.
- **Vitest** para tests.

## Manejo de errores (resumen)

| Situación                    | Comportamiento                                         |
|------------------------------|--------------------------------------------------------|
| Código de acceso inválido    | Mensaje, no avanza                                     |
| Edison sin slots disponibles | Mensaje "no hay slots disponibles hoy", no avanza      |
| Fallo al cargar envíos       | Muestra lista cacheada + banner "sin conexión"         |
| Fallo al confirmar           | Va a la cola, badge "sincronizando", reintento auto    |
| Doble tap                    | Botones deshabilitados tras confirmar                  |
| Error de GHL en el proxy     | Código de error claro; el item queda `error` y reintenta |

## Testing

- **Login/slots:** validación de código; asignación en orden (`dely_1` →
  `dely_2`); idempotencia por `deviceId`; caso "sin slots"; liberar slot.
- **Zona horaria/día:** el cálculo de la fecha del slot respeta `APP_TIMEZONE`.
- **Mapeo GHL:** de la respuesta cruda de GHL a `Shipment[]`.
- **Outbox:** encolar, marcar synced, reintentar errores, orden de procesado.
- Handlers del proxy testeables de forma aislada (mock de fetch a GHL y de KV).

## Fuera de alcance (v1)

- Captura o envío de fotos de entrega (`photoUrl` eliminado).
- Autenticación por persona (PIN individual o usuarios de GHL); el login es por
  local + código.
- Historial de entregas más allá de lo necesario para la cola offline.
- Notificaciones push.

## Configuración necesaria (documentada en `.env.example`)

- `GHL_TOKEN` — token de la API de GHL (solo servidor).
- `GHL_LOCATION_ID` — location/sub-cuenta de GHL.
- `KV_REST_API_URL`, `KV_REST_API_TOKEN` — Vercel KV / Upstash (solo servidor).
- `APP_TIMEZONE` — zona horaria para el corte diario (ej.
  `America/Argentina/Buenos_Aires`).
- Mapeo de campos GHL → `address`, `amount`, `orderId` (nombres de custom fields).
- Tags de estado: `en camino` (existente), `entregado`, `no entregado`.
- Tags de local: `local entre rios`, `local edison` (existentes).

## Locales y slots (tags reales de GHL)

| Local       | Slots (tags GHL)      | Tag local (GHL)     | Login              |
|-------------|-----------------------|---------------------|--------------------|
| Entre Ríos  | `dely 1` (1 slot)     | `local entre rios`  | código de acceso   |
| Edison      | `dely 1`, `dely 2`    | `local edison`      | código de acceso   |

En Edison, `dely 1` / `dely 2` se asignan por orden de llegada del día. Entre
Ríos, al ser un solo delivery, usa siempre `dely 1` + `local entre rios`; no
colisiona con Edison porque la búsqueda siempre incluye el tag de local. Solo
faltan definir los tags de confirmación (`entregado` / `no entregado`, si en GHL
se llaman distinto) y los códigos de acceso por local.
