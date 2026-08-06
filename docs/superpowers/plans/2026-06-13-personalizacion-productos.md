# Personalización de productos (modal tipo McDonald's) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Al tocar un producto en el menú, mostrar un modal con selector Simple/Doble/Triple, notas de texto libre y agregados (dips/bebidas/postres), y que esa información llegue completa a la cocina (WhatsApp) y al tracking del pedido.

**Architecture:** Migración de DB para `precio_triple`. Backend: `admin.js` persiste el nuevo precio, `comandas.js` y `pedidos.js` exponen `personalizaciones` que ya existía pero no se usaba. Frontend: `CarritoContext.agregar()` cambia de firma para aceptar comentario + agregados y calcular el precio compuesto; `Menu.jsx` rediseña `ProductoModal` y el drawer del carrito; `AdminMenu.jsx` agrega el campo de precio triple.

**Tech Stack:** React 19 + Vite + Tailwind v4 (frontend, sin test runner — verificación manual con `npm run dev`), Node + Express + PostgreSQL (backend, Jest + Supertest contra una DB de test real)

---

## File Structure

| Archivo | Acción |
|---|---|
| `backend/src/db/schema-web-v4.sql` | Crear — `ALTER TABLE productos ADD COLUMN precio_triple` |
| `backend/src/db/migrate-v4.js` | Crear — runner de la migración v4 |
| `backend/src/routes/admin.js` | Modificar — POST/PUT `/menu` aceptan `precio_triple` |
| `backend/tests/admin.test.js` | Modificar — tests de `precio_triple` |
| `backend/src/services/comandas.js` | Modificar — incluir `personalizaciones` en el mensaje de WhatsApp a cocina |
| `backend/tests/comandas.test.js` | Crear — tests de `notificarPedido` con personalizaciones |
| `backend/src/routes/pedidos.js` | Modificar — tracking (`GET /:numero`) incluye `personalizaciones` por item |
| `backend/tests/pedidos.test.js` | Modificar — test de tracking con personalizaciones |
| `frontend/src/context/CarritoContext.jsx` | Modificar — nueva firma de `agregar()` |
| `frontend/src/pages/Menu.jsx` | Modificar — `ProductoModal` rediseñado + drawer del carrito |
| `frontend/src/pages/admin/AdminMenu.jsx` | Modificar — campo "Precio Triple" en form y tabla |
| `frontend/src/pages/TrackingPedido.jsx` | Modificar — mostrar personalizaciones por item |

---

## Task 1: Migración DB — columna `precio_triple`

**Files:**
- Create: `backend/src/db/schema-web-v4.sql`
- Create: `backend/src/db/migrate-v4.js`

- [ ] **Step 1: Crear el archivo SQL de la migración**

```sql
-- backend/src/db/schema-web-v4.sql
-- Agrega precio_triple a productos (selector Simple/Doble/Triple)
ALTER TABLE productos
  ADD COLUMN IF NOT EXISTS precio_triple DECIMAL(10,2);
```

- [ ] **Step 2: Crear el runner de la migración**

```js
// backend/src/db/migrate-v4.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

async function migrateV4() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema-web-v4.sql'), 'utf8');
  try {
    await pool.query(sql);
    console.log('✅ Migración v4 aplicada');
  } catch (err) {
    console.error('❌ Error en migración v4:', err.message);
    throw err;
  } finally {
    await pool.end();
  }
}

if (require.main === module) migrateV4();
module.exports = migrateV4;
```

- [ ] **Step 3: Ejecutar la migración contra la DB de desarrollo**

Run: `node backend/src/db/migrate-v4.js`
Expected: `✅ Migración v4 aplicada`

- [ ] **Step 4: Verificar que la columna existe**

Run: `node -e "require('dotenv').config({path:'backend/.env'}); const pool=require('./backend/src/config/database'); pool.query(\"SELECT column_name FROM information_schema.columns WHERE table_name='productos' AND column_name='precio_triple'\").then(r=>{console.log(r.rows); pool.end();})"`
Expected: `[ { column_name: 'precio_triple' } ]`

- [ ] **Step 5: Commit**

```bash
git add backend/src/db/schema-web-v4.sql backend/src/db/migrate-v4.js
git commit -m "feat: migración v4 — columna precio_triple en productos"
```

---

## Task 2: Backend — admin.js acepta `precio_triple`

**Files:**
- Modify: `backend/src/routes/admin.js:163-238`
- Test: `backend/tests/admin.test.js`

- [ ] **Step 1: Escribir el test que falla**

Agregar al final de `backend/tests/admin.test.js` (después del último `describe` existente, antes del cierre del archivo):

```js
// ─── PRODUCTOS — precio_triple ───────────────────────────────────────────────

describe('POST /api/admin/menu — precio_triple', () => {
  let categoriaId;

  beforeAll(async () => {
    const pool = require('../src/config/database');
    const { rows } = await pool.query('SELECT id FROM categorias LIMIT 1');
    categoriaId = rows[0].id;
  });

  it('crea un producto con precio_triple y lo devuelve', async () => {
    const res = await request(app).post('/api/admin/menu').set(auth).send({
      categoria_id: categoriaId,
      nombre: 'Test Triple Burger',
      precio_simple: 9000,
      precio_doble: 12000,
      precio_triple: 15000,
    });
    expect(res.status).toBe(201);
    expect(Number(res.body.precio_triple)).toBe(15000);
  });

  it('crea un producto sin precio_triple (queda null)', async () => {
    const res = await request(app).post('/api/admin/menu').set(auth).send({
      categoria_id: categoriaId,
      nombre: 'Test Sin Triple',
      precio_simple: 5000,
    });
    expect(res.status).toBe(201);
    expect(res.body.precio_triple).toBeNull();
  });

  it('actualiza precio_triple con PUT', async () => {
    const crear = await request(app).post('/api/admin/menu').set(auth).send({
      categoria_id: categoriaId,
      nombre: 'Test Update Triple',
      precio_simple: 6000,
    });
    const id = crear.body.id;
    const res = await request(app).put(`/api/admin/menu/${id}`).set(auth).send({
      categoria_id: categoriaId,
      nombre: 'Test Update Triple',
      precio_simple: 6000,
      precio_triple: 18000,
    });
    expect(res.status).toBe(200);
    expect(Number(res.body.precio_triple)).toBe(18000);
  });
});
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `cd backend && npx jest tests/admin.test.js -t "precio_triple"`
Expected: FAIL — `expect(Number(res.body.precio_triple)).toBe(15000)` recibe `NaN` o `undefined` porque la columna `precio_triple` aún no se devuelve correctamente desde el INSERT (el SELECT `*` la trae como `null` porque la ruta no la inserta).

- [ ] **Step 3: Modificar `POST /menu` para aceptar `precio_triple`**

En `backend/src/routes/admin.js`, reemplazar el bloque (líneas 163-179):

```js
router.post('/menu', authAdmin, async (req, res) => {
  const { categoria_id, nombre, descripcion, precio_simple, precio_doble,
          imagen_url, local_id, incluye_papas, disponible, orden } = req.body;
  if (!categoria_id || !nombre || precio_simple === undefined)
    return res.status(400).json({ error: 'categoria_id, nombre y precio_simple requeridos' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO productos
       (categoria_id, nombre, descripcion, precio_simple, precio_doble,
        imagen_url, local_id, incluye_papas, disponible, orden)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [categoria_id, nombre, descripcion || null, precio_simple, precio_doble || null,
       imagen_url || null, local_id || null, incluye_papas !== false, disponible !== false, orden ?? 0]
    );
    res.status(201).json(rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error al crear producto' }); }
});
```

por:

```js
router.post('/menu', authAdmin, async (req, res) => {
  const { categoria_id, nombre, descripcion, precio_simple, precio_doble, precio_triple,
          imagen_url, local_id, incluye_papas, disponible, orden } = req.body;
  if (!categoria_id || !nombre || precio_simple === undefined)
    return res.status(400).json({ error: 'categoria_id, nombre y precio_simple requeridos' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO productos
       (categoria_id, nombre, descripcion, precio_simple, precio_doble, precio_triple,
        imagen_url, local_id, incluye_papas, disponible, orden)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [categoria_id, nombre, descripcion || null, precio_simple, precio_doble || null, precio_triple || null,
       imagen_url || null, local_id || null, incluye_papas !== false, disponible !== false, orden ?? 0]
    );
    res.status(201).json(rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error al crear producto' }); }
});
```

- [ ] **Step 4: Modificar `PUT /menu/:id` para aceptar `precio_triple`**

Reemplazar el bloque (líneas 221-238):

```js
router.put('/menu/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { categoria_id, nombre, descripcion, precio_simple, precio_doble,
          imagen_url, local_id, incluye_papas, disponible, orden } = req.body;
  if (isNaN(id) || !categoria_id || !nombre || precio_simple === undefined)
    return res.status(400).json({ error: 'Campos requeridos faltantes' });
  try {
    const { rows } = await pool.query(
      `UPDATE productos SET categoria_id=$1, nombre=$2, descripcion=$3, precio_simple=$4,
       precio_doble=$5, imagen_url=$6, local_id=$7, incluye_papas=$8, disponible=$9, orden=$10
       WHERE id=$11 RETURNING *`,
      [categoria_id, nombre, descripcion || null, precio_simple, precio_doble || null,
       imagen_url || null, local_id || null, incluye_papas !== false, disponible !== false, orden ?? 0, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error al editar producto' }); }
});
```

por:

```js
router.put('/menu/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { categoria_id, nombre, descripcion, precio_simple, precio_doble, precio_triple,
          imagen_url, local_id, incluye_papas, disponible, orden } = req.body;
  if (isNaN(id) || !categoria_id || !nombre || precio_simple === undefined)
    return res.status(400).json({ error: 'Campos requeridos faltantes' });
  try {
    const { rows } = await pool.query(
      `UPDATE productos SET categoria_id=$1, nombre=$2, descripcion=$3, precio_simple=$4,
       precio_doble=$5, precio_triple=$6, imagen_url=$7, local_id=$8, incluye_papas=$9, disponible=$10, orden=$11
       WHERE id=$12 RETURNING *`,
      [categoria_id, nombre, descripcion || null, precio_simple, precio_doble || null, precio_triple || null,
       imagen_url || null, local_id || null, incluye_papas !== false, disponible !== false, orden ?? 0, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error al editar producto' }); }
});
```

- [ ] **Step 5: Ejecutar el test y verificar que pasa**

Run: `cd backend && npx jest tests/admin.test.js -t "precio_triple"`
Expected: PASS — 3/3 tests

- [ ] **Step 6: Commit**

```bash
git add backend/src/routes/admin.js backend/tests/admin.test.js
git commit -m "feat: admin.js acepta precio_triple en alta/edición de productos"
```

---

## Task 3: Backend — comandas.js muestra personalizaciones a la cocina

**Files:**
- Modify: `backend/src/services/comandas.js:35-42`
- Test: `backend/tests/comandas.test.js` (nuevo)

Este es el cambio más importante del backend: hoy, si un cliente escribe "sin cebolla" o pide agregados, ese texto se guarda en la base de datos pero **nunca llega al mensaje de WhatsApp que recibe la cocina**. Sin este fix, toda la feature de personalización es invisible para el local.

- [ ] **Step 1: Escribir el test que falla**

```js
// backend/tests/comandas.test.js
jest.mock('../src/services/ghl', () => ({ enviarWhatsAppANumero: jest.fn().mockResolvedValue(undefined) }));
jest.mock('axios');

const pool = require('../src/config/database');
const { enviarWhatsAppANumero } = require('../src/services/ghl');
const { notificarPedido } = require('../src/services/comandas');

describe('notificarPedido', () => {
  let pedidoId;

  beforeAll(async () => {
    const { rows: pr } = await pool.query(
      `INSERT INTO pedidos (numero_pedido, local_id, tipo, estado, canal, nombre_cliente, telefono_cliente, subtotal, total, metodo_pago, created_at, updated_at)
       VALUES ('BOX-TEST-COMANDA', 1, 'retiro', 'nuevo', 'web', 'Test Cliente', '2236000000', 9000, 9000, 'efectivo', NOW(), NOW())
       RETURNING id`
    );
    pedidoId = pr[0].id;
    await pool.query(
      `INSERT INTO pedido_items (pedido_id, nombre_producto, cantidad, precio_unitario, subtotal, personalizaciones)
       VALUES ($1, 'Box Clásica', 1, 9000, 9000, 'sin cebolla | Agregados: 2x Coca-Cola')`,
      [pedidoId]
    );
  });

  afterAll(async () => {
    await pool.query('DELETE FROM pedido_items WHERE pedido_id = $1', [pedidoId]);
    await pool.query('DELETE FROM pedidos WHERE id = $1', [pedidoId]);
    await pool.end();
  });

  it('incluye las personalizaciones en el mensaje de WhatsApp a cocina', async () => {
    await notificarPedido({
      pedido_id: pedidoId, numero_pedido: 'BOX-TEST-COMANDA', local_id: 1,
      tipo: 'retiro', nombre: 'Test Cliente', telefono: '2236000000', total: 9000,
    });
    expect(enviarWhatsAppANumero).toHaveBeenCalled();
    const mensaje = enviarWhatsAppANumero.mock.calls[0][1];
    expect(mensaje).toContain('sin cebolla');
    expect(mensaje).toContain('Agregados: 2x Coca-Cola');
  });
});
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `cd backend && npx jest tests/comandas.test.js`
Expected: FAIL — `expect(mensaje).toContain('sin cebolla')` falla porque el mensaje actual no incluye personalizaciones

- [ ] **Step 3: Modificar `comandas.js` para incluir personalizaciones**

En `backend/src/services/comandas.js`, reemplazar:

```js
    const { rows: items } = await pool.query(
      'SELECT nombre_producto, cantidad, precio_unitario FROM pedido_items WHERE pedido_id = $1 ORDER BY id',
      [pedido_id]
    );

    const lineasItems = items
      .map(i => `  • ${i.cantidad}x ${i.nombre_producto}`)
      .join('\n');
```

por:

```js
    const { rows: items } = await pool.query(
      'SELECT nombre_producto, cantidad, precio_unitario, personalizaciones FROM pedido_items WHERE pedido_id = $1 ORDER BY id',
      [pedido_id]
    );

    const lineasItems = items
      .map(i => {
        let linea = `  • ${i.cantidad}x ${i.nombre_producto}`;
        if (i.personalizaciones) linea += `\n     📝 ${i.personalizaciones}`;
        return linea;
      })
      .join('\n');
```

- [ ] **Step 4: Ejecutar el test y verificar que pasa**

Run: `cd backend && npx jest tests/comandas.test.js`
Expected: PASS — 1/1 test

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/comandas.js backend/tests/comandas.test.js
git commit -m "fix: comandas.js incluye personalizaciones en el WhatsApp de cocina"
```

---

## Task 4: Backend — tracking de pedido incluye personalizaciones

**Files:**
- Modify: `backend/src/routes/pedidos.js:14-27`
- Test: `backend/tests/pedidos.test.js`

- [ ] **Step 1: Escribir el test que falla**

Agregar a `backend/tests/pedidos.test.js`, dentro de un nuevo `describe` al final del archivo (antes del cierre, después del último test existente):

```js
describe('GET /api/pedidos/:numero — personalizaciones', () => {
  it('incluye personalizaciones de cada item en el tracking', async () => {
    const crear = await request(app).post('/api/pedidos').send({
      local_id: 1, tipo: 'retiro', nombre: 'Test Personalizado', telefono: '2236333333',
      metodo_pago: 'efectivo',
      items: [{
        producto_id: 1, tipo: 'simple', cantidad: 1, precio_unitario: 9200,
        nombre_producto: 'Box Clásica', personalizaciones: 'sin cebolla | Agregados: 1x Papas',
      }],
    });
    expect(crear.status).toBe(201);

    const track = await request(app).get(`/api/pedidos/${crear.body.numero_pedido}`);
    expect(track.status).toBe(200);
    expect(track.body.items[0].personalizaciones).toBe('sin cebolla | Agregados: 1x Papas');
  });
});
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `cd backend && npx jest tests/pedidos.test.js -t "personalizaciones"`
Expected: FAIL — `track.body.items[0].personalizaciones` es `undefined`

- [ ] **Step 3: Modificar la query de tracking**

En `backend/src/routes/pedidos.js`, reemplazar:

```js
      `SELECT p.numero_pedido, p.estado, p.tipo, p.tiempo_estimado, p.created_at,
              p.total, p.costo_envio, p.metodo_pago, p.nombre_cliente,
              json_agg(json_build_object(
                'nombre', pi.nombre_producto,
                'cantidad', pi.cantidad,
                'precio', pi.precio_unitario
              ) ORDER BY pi.id) AS items
       FROM pedidos p
       JOIN pedido_items pi ON pi.pedido_id = p.id
       WHERE p.numero_pedido = $1
       GROUP BY p.id`,
```

por:

```js
      `SELECT p.numero_pedido, p.estado, p.tipo, p.tiempo_estimado, p.created_at,
              p.total, p.costo_envio, p.metodo_pago, p.nombre_cliente,
              json_agg(json_build_object(
                'nombre', pi.nombre_producto,
                'cantidad', pi.cantidad,
                'precio', pi.precio_unitario,
                'personalizaciones', pi.personalizaciones
              ) ORDER BY pi.id) AS items
       FROM pedidos p
       JOIN pedido_items pi ON pi.pedido_id = p.id
       WHERE p.numero_pedido = $1
       GROUP BY p.id`,
```

- [ ] **Step 4: Ejecutar el test y verificar que pasa**

Run: `cd backend && npx jest tests/pedidos.test.js -t "personalizaciones"`
Expected: PASS

- [ ] **Step 5: Correr toda la suite de backend para evitar regresiones**

Run: `cd backend && npm test`
Expected: todos los tests en verde (incluyendo los de las Tasks 2 y 3)

- [ ] **Step 6: Commit**

```bash
git add backend/src/routes/pedidos.js backend/tests/pedidos.test.js
git commit -m "feat: tracking de pedido expone personalizaciones por item"
```

---

## Task 5: Frontend — CarritoContext.agregar() con comentario y agregados

**Files:**
- Modify: `frontend/src/context/CarritoContext.jsx`

No hay test runner en el frontend de este proyecto — este task se verifica manualmente desde la consola del navegador y luego se confirma de punto a punto en la Task 6.

- [ ] **Step 1: Verificar el archivo actual**

Run: `head -5 frontend/src/context/CarritoContext.jsx`
Expected: `import { createContext, useContext, useState } from 'react';`

- [ ] **Step 2: Reemplazar la función `agregar` y el resto del provider**

Reemplazar todo el contenido de `frontend/src/context/CarritoContext.jsx` por:

```jsx
import { createContext, useContext, useState } from 'react';

const CarritoContext = createContext(null);

function precioPorTipo(producto, tipo) {
  if (tipo === 'triple') return Number(producto.precio_triple) || 0;
  if (tipo === 'doble') return Number(producto.precio_doble) || 0;
  return Number(producto.precio_simple) || 0;
}

export function CarritoProvider({ children }) {
  const [items, setItems] = useState([]);
  const [localId, setLocalId] = useState(() => {
    const stored = sessionStorage.getItem('local_id');
    return stored ? parseInt(stored, 10) : null;
  });
  const [zonaId, setZonaId] = useState(null);

  const elegirLocal = (id) => {
    sessionStorage.setItem('local_id', id);
    setLocalId(id);
    setItems([]); // limpiar carrito al cambiar de local
  };

  const agregar = (producto, cantidad = 1, tipo = 'simple', comentario = '', agregados = []) => {
    setItems(prev => {
      const agregadosSig = agregados.map(a => `${a.id}:${a.cantidad}`).sort().join(',');
      const key = `${producto.id}_${tipo}_${comentario.trim()}_${agregadosSig}`;
      const existe = prev.find(i => i.key === key);
      if (existe) {
        return prev.map(i => i.key === key ? { ...i, cantidad: i.cantidad + cantidad } : i);
      }

      const precioBase = precioPorTipo(producto, tipo);
      const precioAgregados = agregados.reduce((s, a) => s + a.precio * a.cantidad, 0);
      const precio = precioBase + precioAgregados;

      const partes = [];
      if (comentario.trim()) partes.push(comentario.trim());
      if (agregados.length) {
        partes.push('Agregados: ' + agregados.map(a => a.cantidad > 1 ? `${a.cantidad}x ${a.nombre}` : a.nombre).join(', '));
      }
      const personalizaciones = partes.join(' | ') || null;

      return [...prev, { key, producto, tipo, cantidad, precio, personalizaciones, agregados }];
    });
  };

  const quitar = (key) => setItems(prev => prev.filter(i => i.key !== key));

  const actualizar = (key, cantidad) => {
    if (cantidad <= 0) return quitar(key);
    setItems(prev => prev.map(i => i.key === key ? { ...i, cantidad } : i));
  };

  const vaciar = () => setItems([]);

  const total = items.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
  const cantidadItems = items.reduce((acc, i) => acc + i.cantidad, 0);

  return (
    <CarritoContext.Provider value={{
      items, localId, zonaId, total, cantidadItems,
      elegirLocal, setZonaId, agregar, quitar, actualizar, vaciar,
    }}>
      {children}
    </CarritoContext.Provider>
  );
}

export const useCarrito = () => useContext(CarritoContext);
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/context/CarritoContext.jsx
git commit -m "feat: CarritoContext.agregar() soporta comentario, agregados y precio_triple"
```

---

## Task 6: Frontend — ProductoModal y drawer del carrito

**Files:**
- Modify: `frontend/src/pages/Menu.jsx`

- [ ] **Step 1: Verificar el archivo actual**

Run: `head -5 frontend/src/pages/Menu.jsx`
Expected: `// frontend/src/pages/Menu.jsx`

- [ ] **Step 2: Reemplazar el bloque de `ProductoModal` (líneas 38-94)**

Reemplazar:

```jsx
// Modal de detalle de producto
function ProductoModal({ producto, onClose }) {
  const { agregar } = useCarrito();
  const [tipo, setTipo] = useState('simple');
  const [cantidad, setCantidad] = useState(1);

  if (!producto) return null;
  const tieneDoble = !!producto.precio_doble;
  const precio = tipo === 'doble' ? producto.precio_doble : producto.precio_simple;

  const handleAgregar = () => {
    agregar(producto, cantidad, tipo);
    onClose();
  };

  return (
    <Modal open onClose={onClose}>
      <div className="p-6">
        {producto.imagen_url && (
          <img src={producto.imagen_url} alt={producto.nombre} className="w-full max-h-72 object-contain rounded mb-4" />
        )}
        <h3 className="text-white font-black text-xl uppercase mb-2">{producto.nombre}</h3>
        {producto.descripcion && (
          <p className="text-box-cream text-sm mb-4">{producto.descripcion}</p>
        )}
        {tieneDoble && (
          <div className="flex gap-2 mb-4">
            {['simple', 'doble'].map(t => (
              <button
                key={t}
                onClick={() => setTipo(t)}
                className={`flex-1 py-2 border uppercase text-sm font-bold transition-all ${
                  tipo === t ? 'bg-box-yellow text-black border-box-yellow' : 'border-white/30 text-white'
                }`}
              >
                {t === 'simple' ? 'Simple' : 'Doble medallón'}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex items-center gap-3 border border-white/20">
            <button onClick={() => setCantidad(c => Math.max(1, c - 1))} className="px-3 py-2 text-white text-lg">−</button>
            <span className="text-white font-bold w-6 text-center">{cantidad}</span>
            <button onClick={() => setCantidad(c => c + 1)} className="px-3 py-2 text-white text-lg">+</button>
          </div>
          <span className="text-box-yellow font-black text-xl">
            ${(precio * cantidad).toLocaleString('es-AR')}
          </span>
        </div>
        <Button variant="secondary" className="w-full" onClick={handleAgregar}>
          AGREGAR AL PEDIDO
        </Button>
      </div>
    </Modal>
  );
}
```

por:

```jsx
const CATEGORIAS_AGREGADO = ['dips', 'bebidas', 'postres'];

// Modal de detalle de producto
function ProductoModal({ producto, categorias, onClose }) {
  const { agregar } = useCarrito();
  const [tipo, setTipo] = useState('simple');
  const [cantidad, setCantidad] = useState(1);
  const [comentario, setComentario] = useState('');
  const [agregadosSel, setAgregadosSel] = useState({}); // { [productoId]: cantidad }

  if (!producto) return null;
  const tieneDoble = !!producto.precio_doble;
  const tieneTriple = !!producto.precio_triple;

  const precioBase = tipo === 'triple' ? Number(producto.precio_triple)
    : tipo === 'doble' ? Number(producto.precio_doble)
    : Number(producto.precio_simple);

  const categoriasAgregado = (categorias || []).filter(
    c => CATEGORIAS_AGREGADO.includes(c.nombre.toLowerCase()) && c.id !== producto.categoria_id
  );

  const agregadosList = [];
  categoriasAgregado.forEach(cat => {
    cat.productos.forEach(p => {
      const qty = agregadosSel[p.id] || 0;
      if (qty > 0) agregadosList.push({ id: p.id, nombre: p.nombre, precio: Number(p.precio_simple), cantidad: qty });
    });
  });
  const precioAgregados = agregadosList.reduce((s, a) => s + a.precio * a.cantidad, 0);
  const precioUnitario = precioBase + precioAgregados;

  const cambiarAgregado = (id, delta) => {
    setAgregadosSel(prev => ({ ...prev, [id]: Math.max(0, (prev[id] || 0) + delta) }));
  };

  const handleAgregar = () => {
    agregar(producto, cantidad, tipo, comentario, agregadosList);
    onClose();
  };

  return (
    <Modal open onClose={onClose}>
      <div className="p-6">
        {producto.imagen_url && (
          <img src={producto.imagen_url} alt={producto.nombre} className="w-full max-h-72 object-contain rounded mb-4" />
        )}
        <h3 className="text-white font-black text-xl uppercase mb-2">{producto.nombre}</h3>
        {producto.descripcion && (
          <p className="text-box-cream text-sm mb-4">{producto.descripcion}</p>
        )}

        {(tieneDoble || tieneTriple) && (
          <div className="flex gap-2 mb-4">
            {['simple', tieneDoble && 'doble', tieneTriple && 'triple'].filter(Boolean).map(t => (
              <button
                key={t}
                onClick={() => setTipo(t)}
                className={`flex-1 py-2 border uppercase text-sm font-bold transition-all ${
                  tipo === t ? 'bg-box-yellow text-black border-box-yellow' : 'border-white/30 text-white'
                }`}
              >
                {t === 'simple' ? 'Simple' : t === 'doble' ? 'Doble' : 'Triple'}
              </button>
            ))}
          </div>
        )}

        <div className="mb-4">
          <label className="block text-white/50 text-xs uppercase tracking-wide mb-1.5">
            Notas para tu pedido (opcional)
          </label>
          <textarea
            value={comentario}
            onChange={e => setComentario(e.target.value)}
            maxLength={200}
            rows={2}
            placeholder="Ej: sin cebolla, sin condimentos"
            className="w-full bg-[#181818] border border-white/20 text-white text-sm px-3 py-2 focus:border-box-yellow outline-none resize-none"
          />
        </div>

        {categoriasAgregado.length > 0 && (
          <div className="mb-4">
            <p className="text-white/50 text-xs uppercase tracking-wide mb-2">¿Querés agregar algo más?</p>
            {categoriasAgregado.map(cat => (
              <div key={cat.id} className="mb-3">
                <p className="text-box-yellow text-xs font-bold uppercase mb-1.5">{cat.nombre}</p>
                {cat.productos.map(p => (
                  <div key={p.id} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm truncate">{p.nombre}</p>
                      <p className="text-white/40 text-xs">${Number(p.precio_simple).toLocaleString('es-AR')}</p>
                    </div>
                    <div className="flex items-center gap-2 border border-white/20 flex-shrink-0">
                      <button onClick={() => cambiarAgregado(p.id, -1)} className="px-2 py-1 text-white text-sm">−</button>
                      <span className="text-white font-bold w-5 text-center text-sm">{agregadosSel[p.id] || 0}</span>
                      <button onClick={() => cambiarAgregado(p.id, 1)} className="px-2 py-1 text-white text-sm">+</button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center gap-4 mb-6">
          <div className="flex items-center gap-3 border border-white/20">
            <button onClick={() => setCantidad(c => Math.max(1, c - 1))} className="px-3 py-2 text-white text-lg">−</button>
            <span className="text-white font-bold w-6 text-center">{cantidad}</span>
            <button onClick={() => setCantidad(c => c + 1)} className="px-3 py-2 text-white text-lg">+</button>
          </div>
          <span className="text-box-yellow font-black text-xl">
            ${(precioUnitario * cantidad).toLocaleString('es-AR')}
          </span>
        </div>
        <Button variant="secondary" className="w-full" onClick={handleAgregar}>
          AGREGAR AL PEDIDO
        </Button>
      </div>
    </Modal>
  );
}
```

- [ ] **Step 3: Pasar `categorias` al `ProductoModal` desde `Menu()`**

Reemplazar la línea (cerca del final del componente `Menu`):

```jsx
      {/* Modal de producto */}
      <ProductoModal producto={productoActivo} onClose={() => setProductoActivo(null)} />
```

por:

```jsx
      {/* Modal de producto */}
      <ProductoModal producto={productoActivo} categorias={categorias} onClose={() => setProductoActivo(null)} />
```

- [ ] **Step 4: Asegurar que las promos no rompan el modal — agregar `precio_triple: null`**

Reemplazar:

```jsx
                    onClick={() => setProductoActivo({ ...promo, precio_simple: promo.precio, precio_doble: null })}
```

por:

```jsx
                    onClick={() => setProductoActivo({ ...promo, precio_simple: promo.precio, precio_doble: null, precio_triple: null })}
```

- [ ] **Step 5: Mostrar tamaño y personalizaciones en el drawer del carrito**

Reemplazar:

```jsx
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-bold truncate">{item.producto.nombre}</p>
                    {item.tipo === 'doble' && <p className="text-white/40 text-xs">Doble medallón</p>}
                    <p className="text-box-yellow text-sm font-black">${(item.precio * item.cantidad).toLocaleString('es-AR')}</p>
                  </div>
```

por:

```jsx
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-bold truncate">{item.producto.nombre}</p>
                    {item.tipo !== 'simple' && (
                      <p className="text-white/40 text-xs">{item.tipo === 'triple' ? 'Triple' : 'Doble'}</p>
                    )}
                    {item.personalizaciones && (
                      <p className="text-white/40 text-xs truncate">📝 {item.personalizaciones}</p>
                    )}
                    <p className="text-box-yellow text-sm font-black">${(item.precio * item.cantidad).toLocaleString('es-AR')}</p>
                  </div>
```

- [ ] **Step 6: Verificación manual en el navegador**

Run: `cd frontend && npm run dev` (dejarlo corriendo)

Abrir `http://localhost:5173/menu`, elegir un local, y verificar:
1. Tocar una hamburguesa con `precio_doble` cargado → aparecen botones Simple/Doble (Triple no aparece si no tiene `precio_triple`)
2. El textarea de notas acepta texto libre
3. Si hay categorías Dips/Bebidas/Postres con productos, aparecen con steppers +/−
4. Al subir un agregado, el precio total del modal sube en consecuencia
5. Al agregar al pedido, el drawer del carrito muestra el tamaño (si no es Simple) y las notas/agregados debajo del nombre del producto
6. Agregar el mismo producto dos veces con exactamente la misma configuración → se fusiona en una sola línea (suma cantidad). Agregarlo con una nota distinta → crea una línea nueva.

Expected: todo lo anterior funciona sin errores en la consola del navegador.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/pages/Menu.jsx
git commit -m "feat: modal de producto con selector triple, notas y agregados"
```

---

## Task 7: Frontend — AdminMenu.jsx campo Precio Triple

**Files:**
- Modify: `frontend/src/pages/admin/AdminMenu.jsx`

- [ ] **Step 1: Verificar el archivo actual**

Run: `head -5 frontend/src/pages/admin/AdminMenu.jsx`
Expected: `// frontend/src/pages/admin/AdminMenu.jsx`

- [ ] **Step 2: Agregar `precio_triple` al estado vacío del formulario**

Reemplazar:

```jsx
const PROD_VACIO = { categoria_id: '', nombre: '', descripcion: '', precio_simple: '', precio_doble: '', imagen_url: '', local_id: null, incluye_papas: true, disponible: true, orden: 0 };
```

por:

```jsx
const PROD_VACIO = { categoria_id: '', nombre: '', descripcion: '', precio_simple: '', precio_doble: '', precio_triple: '', imagen_url: '', local_id: null, incluye_papas: true, disponible: true, orden: 0 };
```

- [ ] **Step 3: Cargar `precio_triple` al abrir el modal de edición**

Reemplazar:

```jsx
  const openModal = (item = null) => {
    setForm(item
      ? { ...item, precio_simple: item.precio_simple ?? '', precio_doble: item.precio_doble ?? '', imagen_url: item.imagen_url ?? '' }
      : { ...PROD_VACIO, categoria_id: filtrocat || '' }
    );
    setModal({ open: true, item });
  };
```

por:

```jsx
  const openModal = (item = null) => {
    setForm(item
      ? { ...item, precio_simple: item.precio_simple ?? '', precio_doble: item.precio_doble ?? '', precio_triple: item.precio_triple ?? '', imagen_url: item.imagen_url ?? '' }
      : { ...PROD_VACIO, categoria_id: filtrocat || '' }
    );
    setModal({ open: true, item });
  };
```

- [ ] **Step 4: Enviar `precio_triple` parseado al guardar**

Reemplazar:

```jsx
    const body = {
      ...form,
      categoria_id: parseInt(form.categoria_id, 10),
      precio_simple: parseFloat(form.precio_simple),
      precio_doble: form.precio_doble ? parseFloat(form.precio_doble) : null,
      imagen_url: form.imagen_url || null,
      local_id: form.local_id ? parseInt(form.local_id, 10) : null,
    };
```

por:

```jsx
    const body = {
      ...form,
      categoria_id: parseInt(form.categoria_id, 10),
      precio_simple: parseFloat(form.precio_simple),
      precio_doble: form.precio_doble ? parseFloat(form.precio_doble) : null,
      precio_triple: form.precio_triple ? parseFloat(form.precio_triple) : null,
      imagen_url: form.imagen_url || null,
      local_id: form.local_id ? parseInt(form.local_id, 10) : null,
    };
```

- [ ] **Step 5: Agregar columna "Precio T" a la tabla**

Reemplazar:

```jsx
    { label: 'Precio D', render: r => r.precio_doble ? <span>${Number(r.precio_doble).toLocaleString('es-AR')}</span> : <span className="text-white/30">—</span> },
```

por:

```jsx
    { label: 'Precio D', render: r => r.precio_doble ? <span>${Number(r.precio_doble).toLocaleString('es-AR')}</span> : <span className="text-white/30">—</span> },
    { label: 'Precio T', render: r => r.precio_triple ? <span>${Number(r.precio_triple).toLocaleString('es-AR')}</span> : <span className="text-white/30">—</span> },
```

- [ ] **Step 6: Agregar el input "Precio triple" al formulario**

Reemplazar:

```jsx
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-white/60 text-sm mb-1.5">Precio simple *</label>
              <input type="number" value={form.precio_simple} onChange={e => setForm(f => ({ ...f, precio_simple: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-box-yellow" />
            </div>
            <div>
              <label className="block text-white/60 text-sm mb-1.5">Precio doble</label>
              <input type="number" value={form.precio_doble} onChange={e => setForm(f => ({ ...f, precio_doble: e.target.value }))}
                placeholder="Opcional"
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white text-sm placeholder-white/30 focus:outline-none focus:border-box-yellow" />
            </div>
          </div>
```

por:

```jsx
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-white/60 text-sm mb-1.5">Precio simple *</label>
              <input type="number" value={form.precio_simple} onChange={e => setForm(f => ({ ...f, precio_simple: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-box-yellow" />
            </div>
            <div>
              <label className="block text-white/60 text-sm mb-1.5">Precio doble</label>
              <input type="number" value={form.precio_doble} onChange={e => setForm(f => ({ ...f, precio_doble: e.target.value }))}
                placeholder="Opcional"
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white text-sm placeholder-white/30 focus:outline-none focus:border-box-yellow" />
            </div>
            <div>
              <label className="block text-white/60 text-sm mb-1.5">Precio triple</label>
              <input type="number" value={form.precio_triple} onChange={e => setForm(f => ({ ...f, precio_triple: e.target.value }))}
                placeholder="Opcional"
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white text-sm placeholder-white/30 focus:outline-none focus:border-box-yellow" />
            </div>
          </div>
```

- [ ] **Step 7: Verificación manual en el navegador**

Run: `cd frontend && npm run dev` (si no está corriendo de la Task 6)

Entrar a `/admin/menu` → tab Productos → editar una hamburguesa → completar "Precio triple" → Guardar → verificar que la columna "Precio T" en la tabla muestra el valor.

Expected: el valor se guarda y se refleja en la tabla sin errores.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/pages/admin/AdminMenu.jsx
git commit -m "feat: AdminMenu.jsx — campo y columna Precio Triple"
```

---

## Task 8: Frontend — TrackingPedido.jsx muestra personalizaciones

**Files:**
- Modify: `frontend/src/pages/TrackingPedido.jsx:107-122`

- [ ] **Step 1: Verificar el archivo actual**

Run: `head -5 frontend/src/pages/TrackingPedido.jsx`
Expected: `// frontend/src/pages/TrackingPedido.jsx`

- [ ] **Step 2: Mostrar personalizaciones debajo de cada item**

Reemplazar:

```jsx
            {pedido.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm py-1.5 border-b border-white/5 last:border-0">
                <span className="text-box-cream">{item.cantidad}× {item.nombre}</span>
                <span className="text-white">${Number(item.precio).toLocaleString('es-AR')}</span>
              </div>
            ))}
```

por:

```jsx
            {pedido.items.map((item, i) => (
              <div key={i} className="py-1.5 border-b border-white/5 last:border-0">
                <div className="flex justify-between text-sm">
                  <span className="text-box-cream">{item.cantidad}× {item.nombre}</span>
                  <span className="text-white">${Number(item.precio).toLocaleString('es-AR')}</span>
                </div>
                {item.personalizaciones && (
                  <p className="text-white/40 text-xs mt-0.5">📝 {item.personalizaciones}</p>
                )}
              </div>
            ))}
```

- [ ] **Step 3: Verificación manual**

Con el backend de las Tasks 1-4 corriendo, hacer un pedido desde `/menu` con notas/agregados, y abrir `/pedido/:numero` (el link de tracking que devuelve el checkout).

Expected: debajo del nombre del item aparece la línea `📝 ...` con las notas y agregados elegidos.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/TrackingPedido.jsx
git commit -m "feat: TrackingPedido.jsx muestra personalizaciones por item"
```

---

## Self-Review

**1. Cobertura del spec:**
- DB `precio_triple` → Task 1 ✓
- Selector Simple/Doble/Triple condicional → Task 6 ✓
- Notas de texto libre → Task 6 ✓
- Agregados (Dips/Bebidas/Postres) con steppers → Task 6 ✓
- Cálculo de precio (base + agregados) → Task 5 y 6 ✓
- `CarritoContext.agregar()` nueva firma + key con huella de personalización → Task 5 ✓
- Visualización en carrito/checkout → Task 6 (drawer); Checkout.jsx ya soporta `personalizaciones` sin cambios (confirmado en el spec) ✓
- Comanda de cocina (WhatsApp) muestra personalizaciones → Task 3 ✓
- Tracking del pedido muestra personalizaciones → Task 4 (backend) y Task 8 (frontend) ✓
- Admin — campo Precio Triple → Task 2 (backend) y Task 7 (frontend) ✓

**2. Placeholders:** ninguno — todos los pasos tienen código completo y comandos exactos.

**3. Consistencia de tipos:** `agregar(producto, cantidad, tipo, comentario, agregados)` se define en Task 5 y se llama exactamente así en Task 6 (`agregar(producto, cantidad, tipo, comentario, agregadosList)`). El shape de cada elemento de `agregados`/`agregadosList` es siempre `{ id, nombre, precio, cantidad }` en ambos archivos. El item de carrito guarda `{ key, producto, tipo, cantidad, precio, personalizaciones, agregados }` — usado igual en el drawer (Task 6) y no contradice a `Checkout.jsx`, que solo lee `item.personalizaciones`, `item.tipo`, `item.precio`, `item.cantidad`, `item.producto` (ya existentes).

---

Plan completo y guardado en `docs/superpowers/plans/2026-06-13-personalizacion-productos.md`. Dos opciones de ejecución:

**1. Subagent-Driven (recomendado)** — despacho un subagente fresco por tarea, con revisión entre tareas.

**2. Inline Execution** — ejecuto las tareas en esta sesión con executing-plans, por lotes con checkpoints.

¿Cuál prefieres?
