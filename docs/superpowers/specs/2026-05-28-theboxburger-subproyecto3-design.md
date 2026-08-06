# The Box Burger — Sub-proyecto 3: Panel de Administración

**Fecha:** 2026-05-28
**Estado:** Aprobado
**Repo:** `C:\Users\ciroc\theboxburger-website\`
**Depende de:** Sub-proyecto 1 (Fundación) + Sub-proyecto 2 (Menú/Checkout) — ambos completados

---

## Resumen

Panel de administración web para gestionar el contenido del sitio: menú completo (productos y categorías), promociones, configuración de locales y zonas de delivery, y miembros del Club The Box. El login de admin ya funciona (JWT). Los pedidos se gestionan desde la app de comandas (puerto 3001), no desde este panel.

**Lo que NO incluye este sub-proyecto:**
- Gestión de pedidos (app de comandas)
- Upload de imágenes (se usan URLs externas)
- AdminContenido / AdminImagenes (no necesarios)
- Club The Box completo (Sub-proyecto 4)

---

## 1. Arquitectura

### Patrón general
Todos los endpoints admin siguen el mismo patrón: requieren header `Authorization: Bearer <token>` (validado por `authAdmin` middleware). El frontend usa el `AuthAdminContext` ya implementado para leer el token del localStorage.

### Layout del admin
Ya existe con sidebar + header negro. El `AdminLogin` y el `AuthAdminContext` ya funcionan. Solo hay que implementar el contenido de cada página skeleton.

### Stack sin cambios
- Backend: Node.js + Express + PostgreSQL (mismo pool)
- Frontend: React + Vite + Tailwind (mismo proyecto)
- Auth: JWT con `JWT_ADMIN_SECRET` (ya configurado)

---

## 2. Backend — Endpoints a implementar

Todos en `backend/src/routes/admin.js`, reemplazando los `stub501` actuales.

### 2.1 Dashboard
```
GET /api/admin/dashboard
```
Respuesta: `{ pedidos_hoy: N, ventas_hoy: N, productos_activos: N, promos_activas: N, miembros_club: N }`

Una sola query con múltiples subqueries. `pedidos_hoy` y `ventas_hoy` usan la tabla `pedidos` filtrando por `DATE(created_at) = CURRENT_DATE` y `estado != 'cancelado'`.

### 2.2 Categorías
```
GET    /api/admin/categorias              → lista ordenada por `orden`
POST   /api/admin/categorias              → crear { nombre, icono, orden }
PUT    /api/admin/categorias/:id          → editar nombre, icono
PUT    /api/admin/categorias/:id/orden    → { direccion: 'up'|'down' } — intercambia orden con el vecino
DELETE /api/admin/categorias/:id          → solo si no tiene productos activos
```

### 2.3 Productos
```
GET    /api/admin/menu                    → todos los productos con categoria_nombre, soporta ?categoria_id=N
POST   /api/admin/menu                    → crear producto completo
PUT    /api/admin/menu/:id                → editar todos los campos
PUT    /api/admin/menu/:id/orden          → { direccion: 'up'|'down' }
PUT    /api/admin/menu/:id/disponible     → toggle { disponible: bool }
DELETE /api/admin/menu/:id                → borrado lógico (disponible=false) o físico si no tiene pedidos
```

**Campos de producto:** `categoria_id`, `nombre`, `descripcion`, `precio_simple`, `precio_doble` (nullable), `imagen_url` (nullable), `local_id` (nullable = ambos locales), `incluye_papas`, `disponible`, `orden`

### 2.4 Promos
```
GET    /api/admin/promos                  → todas las promos, ordenadas por `orden`
POST   /api/admin/promos                  → crear promo
PUT    /api/admin/promos/:id              → editar todos los campos
PUT    /api/admin/promos/:id/orden        → { direccion: 'up'|'down' }
PUT    /api/admin/promos/:id/activa       → toggle { activa: bool }
DELETE /api/admin/promos/:id              → borrado físico
```

**Campos de promo:** `nombre`, `descripcion`, `precio`, `imagen_url`, `local_id` (nullable = ambas), `activa`, `fecha_desde` (nullable), `fecha_hasta` (nullable), `orden`

### 2.5 Configuración
```
GET  /api/admin/configuracion/locales         → datos de ambos locales (tabla `locales`)
PUT  /api/admin/configuracion/locales/:id     → editar { nombre, direccion, telefono, horario }
GET  /api/admin/configuracion/zonas           → todas las zonas con local_nombre
POST /api/admin/configuracion/zonas           → crear zona { nombre, local_id, precio_envio, activa }
PUT  /api/admin/configuracion/zonas/:id       → editar zona
DELETE /api/admin/configuracion/zonas/:id     → borrar zona
```

### 2.6 Club
```
GET  /api/admin/club                      → lista paginada (?page=1&limit=20&q=búsqueda)
                                            Campos: id, nombre, apellido, email, nivel, box_points, pedidos_mes_actual, created_at
GET  /api/admin/club/:id                  → detalle completo + últimos 10 canjes
PUT  /api/admin/club/:id/puntos           → { delta: N, motivo: string } — suma o resta puntos, registra en box_points_transacciones
PUT  /api/admin/club/:id/nivel            → { nivel: 'novato'|'profesional'|'leyenda' }
```

---

## 3. Frontend — Páginas a implementar

### 3.1 AdminDashboard (`/admin`)
4 stat cards en grid 2x2:
- 📦 Pedidos hoy
- 💰 Ventas hoy ($)
- 🍔 Productos activos
- 👥 Miembros del Club

Cada card: número grande en amarillo, label en gris, ícono. Fetch al montar. Botón de refresh manual.

### 3.2 AdminMenu (`/admin/menu`)
Dos tabs: **Categorías** y **Productos**

**Tab Categorías:**
- Tabla: nombre, ícono emoji, cantidad de productos, flechas ↑↓ para reordenar
- Botón "Nueva categoría" → modal con campos nombre e ícono (emoji picker simple: input de texto)
- Cada fila: botón editar (abre modal) + botón borrar (confirm)

**Tab Productos:**
- Filtro por categoría (select) + buscador por nombre
- Tabla: imagen thumbnail (30x30), nombre, categoría, precio simple, precio doble, local (o "Ambos"), toggle disponible, acciones
- Botón "Nuevo producto" → modal con todos los campos
- Toggle disponible cambia en tiempo real via `PUT /api/admin/menu/:id/disponible`
- Flechas ↑↓ para reordenar dentro de la categoría

**Modal producto** (crear/editar):
- Select categoría
- Nombre, descripción (textarea)
- Precio simple, precio doble (opcional)
- URL imagen (input + preview si la URL es válida)
- Select local (Ambos / Entre Ríos / Edison)
- Toggle disponible, toggle incluye papas

### 3.3 AdminPromos (`/admin/promos`)
- Tabla: imagen thumbnail, nombre, precio, local, fecha_desde – fecha_hasta, toggle activa, flechas ↑↓, acciones
- Botón "Nueva promo" → modal
- Toggle activa cambia en tiempo real

**Modal promo** (crear/editar):
- Nombre, descripción, precio
- URL imagen + preview
- Select local (Ambos / Entre Ríos / Edison)
- Fecha desde (opcional), fecha hasta (opcional)
- Toggle activa, orden

### 3.4 AdminConfiguracion (`/admin/configuracion`)
Dos tabs: **Locales** y **Zonas de Delivery**

**Tab Locales:**
- Un formulario por local (Entre Ríos y Edison) con campos: nombre, dirección, teléfono, horario
- Botón "Guardar" por formulario, muestra toast de éxito/error

**Tab Zonas:**
- Tabla filtrable por local: nombre de zona, local, precio de envío, activa toggle, editar/borrar
- Botón "Nueva zona" → modal con campos nombre, select local, precio envío, activa

### 3.5 AdminClub (`/admin/club`)
- Buscador por nombre o email
- Tabla paginada: nombre completo, email, nivel (badge de color), box_points, pedidos este mes, fecha registro
- Click en fila → modal de detalle:
  - Info completa del miembro
  - Historial de últimos 10 canjes (estado badge)
  - Sección "Ajustar puntos": campo numérico (positivo o negativo) + campo motivo + botón aplicar
  - Select para cambiar nivel manualmente

---

## 4. Componentes reutilizables nuevos

Todos en `frontend/src/components/admin/`:

- `AdminTable.jsx` — tabla genérica con columnas configurables, loading skeleton, empty state
- `AdminModal.jsx` — modal con header, body scrollable, footer con botones Cancelar/Guardar
- `AdminToast.jsx` — notificación de éxito/error que aparece arriba a la derecha (auto-dismiss 3s)
- `AdminBadge.jsx` — badge de color para niveles (novato=gris, profesional=plata, leyenda=dorado) y estados

---

## 5. UX y estilo

El admin usa el mismo Tailwind del proyecto pero con paleta más oscura (fondo `#0a0a0a`, sidebar `#111`, cards `#1a1a1a`). Botones primarios en amarillo (`bg-box-yellow text-black`). Bordes `border-white/10`. Textos `text-white` y `text-white/60`.

Cada acción destructiva (borrar) pide confirmación con un modal simple: "¿Estás seguro? Esta acción no se puede deshacer."

---

## 6. Criterios de éxito

- [ ] Admin puede ver las 4 stats del dashboard
- [ ] Admin puede crear, editar, reordenar y borrar categorías de menú
- [ ] Admin puede crear, editar, activar/desactivar y reordenar productos
- [ ] Admin puede crear, editar, activar/desactivar y reordenar promos
- [ ] Admin puede editar datos de locales y CRUD zonas de delivery
- [ ] Admin puede buscar miembros del club y ajustar puntos/nivel manualmente
- [ ] Todas las acciones muestran feedback (toast éxito/error)
- [ ] Los cambios en el menú/promos se reflejan inmediatamente en el sitio público
