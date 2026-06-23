# Personalización de productos en el menú — Design Spec

**Repo:** `C:\Users\ciroc\theboxburger-website\`
**Frontend:** React + Vite + Tailwind, puerto 5173
**Backend:** Node + Express, puerto 3002 (prod: VPS `31.97.171.78:3002`)

## Contexto

Hoy, al hacer click en un producto del menú (`Menu.jsx` → `ProductoModal`), el cliente solo puede elegir Simple/Doble (si el producto tiene `precio_doble`) y cantidad. No hay forma de pedir cambios al producto (ej. "sin cebolla") ni de agregar dips/bebidas/postres desde ese mismo modal — el cliente tiene que cerrarlo y buscar esos productos en otra sección del menú.

El objetivo es que el modal de producto funcione como en apps de delivery tipo McDonald's: al entrar a una hamburguesa, aparecen todas las opciones de personalización y los extras posibles, todo en un solo lugar.

Ya existen dos piezas de infraestructura sin usar que esto va a aprovechar:
- `CarritoContext.agregar()` ya acepta un parámetro `personalizaciones` (string) que nunca se conecta a ningún input.
- La tabla `pedido_items` ya tiene una columna `personalizaciones` que se guarda en cada pedido, y `Checkout.jsx` ya la envía al backend. Solo falta que el modal la alimente.

## Alcance

Aplica a **todas las categorías** del menú (no solo hamburguesas), aunque el selector de tamaño solo aparece si el producto tiene los precios correspondientes cargados.

## Cambios

### 1. Base de datos

Migración: agregar columna `precio_triple DECIMAL(10,2)` a la tabla `productos` (nullable, igual que `precio_doble`).

Archivo: `backend/src/db/migrate-precio-triple.js` (nuevo, sigue el patrón de `migrate-v3.js`) — un `ALTER TABLE productos ADD COLUMN IF NOT EXISTS precio_triple DECIMAL(10,2);`

No se requiere cambio en `menu.js` (usa `SELECT p.*` para productos, así que `precio_triple` se expone solo).

### 2. Selector de tamaño (modal de producto)

El modal muestra:
- **Simple** — siempre visible
- **Doble** — visible solo si `producto.precio_doble` no es null
- **Triple** — visible solo si `producto.precio_triple` no es null

Esto evita que productos sin esos precios cargados muestren un botón roto. El admin va a cargar Doble y Triple en todas las hamburguesas, pero el modal no asume que siempre estén.

### 3. Notas para la cocina (texto libre)

Un `<textarea>` debajo del selector de tamaño: "Notas para tu pedido (opcional)" con placeholder "Ej: sin cebolla, sin condimentos". Estado local `comentario`. Sin validación de contenido — texto libre, máximo 200 caracteres (límite blando vía `maxLength`).

### 4. Agregados (extras)

Sección "¿Querés agregar algo más?" con sub-grupos por categoría: **Dips**, **Bebidas**, **Postres** (match por `categoria.nombre.toLowerCase()` contra esos tres nombres — mismo patrón que `CATEGORIA_EMOJIS` ya usa en `Menu.jsx`). Se excluye la categoría del producto actual (no te ofrece agregar "más hamburguesas" desde el modal de una hamburguesa).

Los productos de esas categorías ya están cargados en el estado `categorias` de `Menu.jsx` (fetched una sola vez en el `useEffect` existente) — se pasan como prop a `ProductoModal`, sin fetch adicional.

Cada agregado se muestra como una fila: nombre, precio, y un stepper +/− que arranca en 0. Sin límite máximo (el local decide si alguien pide 5 Coca-Colas).

### 5. Cálculo de precio

```
precioBase = tipo === 'triple' ? producto.precio_triple
           : tipo === 'doble'  ? producto.precio_doble
           : producto.precio_simple

precioAgregados = sum(agregado.precio * agregado.cantidadElegida) para cada agregado con cantidadElegida > 0

precioUnitario = precioBase + precioAgregados
subtotalLinea = precioUnitario * cantidad
```

Los agregados escalan con la cantidad del producto principal: pedir "2" de esta combinación significa 2 hamburguesas + 2x de cada agregado elegido. Esto mantiene la fórmula `precio * cantidad` que ya usa todo el carrito, sin lógica especial.

### 6. CarritoContext — nueva firma de `agregar()`

```js
agregar(producto, cantidad = 1, tipo = 'simple', comentario = '', agregados = [])
```

Donde `agregados` es `[{ id, nombre, precio, cantidad }]` (solo los que tienen `cantidad > 0`).

Lógica interna:
- `precioBase` según `tipo` (como en el punto 5)
- `precioAgregados = agregados.reduce((s, a) => s + a.precio * a.cantidad, 0)`
- `precio = precioBase + precioAgregados`
- `personalizaciones` (string que se guarda y se manda al backend) se construye así:
  ```js
  const partes = [];
  if (comentario.trim()) partes.push(comentario.trim());
  if (agregados.length) {
    partes.push('Agregados: ' + agregados.map(a => a.cantidad > 1 ? `${a.cantidad}x ${a.nombre}` : a.nombre).join(', '));
  }
  const personalizaciones = partes.join(' | ') || null;
  ```
- `key` (identificador de línea del carrito) pasa a incluir la huella de la personalización para no fusionar líneas distintas:
  ```js
  const agregadosSig = agregados.map(a => `${a.id}:${a.cantidad}`).sort().join(',');
  const key = `${producto.id}_${tipo}_${comentario.trim()}_${agregadosSig}`;
  ```
  Dos líneas con exactamente la misma configuración siguen fusionándose (suman cantidad); cualquier diferencia crea una línea nueva. Esto preserva el comportamiento actual para productos sin personalizar.
- El item del carrito guarda también `agregados` (array) además de `personalizaciones` (string), para poder re-renderizar el detalle en el drawer del carrito y en el resumen de Checkout sin tener que parsear el string.

### 7. Visualización en carrito y checkout

El drawer del carrito (`Menu.jsx`) y el resumen de `Checkout.jsx` ya muestran `item.personalizaciones` cuando existe (`📝 Notas: ...` en `Checkout.jsx`). Sin cambios estructurales ahí — el string generado en el punto 6 ya incluye comentario + agregados en un formato legible.

### 8. Backend — comanda de cocina (WhatsApp)

`backend/src/services/comandas.js` actualmente solo selecciona `nombre_producto, cantidad, precio_unitario` de `pedido_items` y no muestra personalizaciones en el mensaje de WhatsApp a la cocina. Esto se corrige:

```js
const { rows: items } = await pool.query(
  'SELECT nombre_producto, cantidad, precio_unitario, personalizaciones FROM pedido_items WHERE pedido_id = $1 ORDER BY id'
);

const lineasItems = items
  .map(i => {
    let linea = `  • ${i.cantidad}x ${i.nombre_producto}`;
    if (i.personalizaciones) linea += `\n     📝 ${i.personalizaciones}`;
    return linea;
  })
  .join('\n');
```

Sin esto, el cliente podría escribir "sin cebolla" y nadie en el local lo vería — la función no serviría de nada sin este cambio.

### 9. Backend — tracking del pedido

`backend/src/routes/pedidos.js`, el `GET /:numero` ya hace `json_agg` de los items pero no incluye `personalizaciones`. Se agrega al objeto:

```sql
json_agg(json_build_object(
  'nombre', pi.nombre_producto,
  'cantidad', pi.cantidad,
  'precio', pi.precio_unitario,
  'personalizaciones', pi.personalizaciones
) ORDER BY pi.id) AS items
```

`TrackingPedido.jsx` puede entonces mostrar las notas/agregados de cada item (cambio menor de UI, mismo patrón que ya usa para mostrar cantidad/nombre).

### 10. Panel de Admin

`AdminMenu.jsx`: agregar input "Precio Triple" junto a "Precio Simple" / "Precio Doble" en el formulario de producto, y columna "Precio T" en la tabla de listado (mismo patrón que `precio_doble`, con `—` si es null).

`backend/src/routes/admin.js`: las rutas POST y PUT de productos (líneas ~164 y ~223) aceptan y guardan `precio_triple` igual que `precio_doble` (nullable).

## Fuera de alcance

- No se cambia `pedido_items` para guardar agregados de forma estructurada (JSON) — el string `personalizaciones` es suficiente para mostrar y para la comanda. Si en el futuro se necesita reportar "cuántas Coca-Colas se vendieron como agregado", eso requeriría una tabla separada — no es parte de este cambio.
- No se valida stock ni disponibilidad de agregados en tiempo real más allá del flag `disponible` que ya filtra el menú.
- El precio de los agregados es siempre el de catálogo (no hay precio especial "de combo").
