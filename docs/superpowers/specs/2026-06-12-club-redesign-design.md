# Club The Box — Rediseño Visual

## Goal

Rediseñar las cuatro páginas del Club The Box (Landing, Registro, Login, Mi Cuenta) con un estilo híbrido editorial+premium: tipografía enorme y asimétrica, glow dorado radial, tarjeta de miembro visual con progress bar, y colores de nivel diferenciados.

## Architecture

Cambios exclusivamente de presentación en los cuatro archivos JSX del Club. Sin cambios en backend, rutas, lógica de negocio ni contextos. El diseño reutiliza las mismas clases Tailwind existentes (`bg-box-yellow`, fuente `font-display`) y agrega utilidades inline donde Tailwind no alcanza (gradientes complejos, radial glow).

## Design Tokens

| Token | Valor |
|---|---|
| Fondo base | `#050505` |
| Card surface | `#0e0e0e` |
| Card premium (membership) | `linear-gradient(135deg, #141000, #1e1800, #0d0d0d)` |
| Borde card | `rgba(255,255,255,0.06)` |
| Borde card Leyenda | `rgba(255,215,0,0.3)` |
| Borde card Profesional | `rgba(100,160,255,0.3)` |
| Glow hero | `radial-gradient(ellipse, rgba(255,215,0,0.08), transparent 70%)` |
| Texto gradiente "THE BOX" | `linear-gradient(90deg, #FFD700, #FFF176, #FFD700)` |
| CTA primario | `linear-gradient(135deg, #FFD700, #FFB800)` sombra `rgba(255,215,0,0.25)` |
| Progress bar | `linear-gradient(90deg, #FFD700, #FFB800)` glow `rgba(255,215,0,0.3)` |
| Tab activo underline | gradiente dorado + `box-shadow` glow |
| Positivo historial | `#4ade80` (green-400) |
| Negativo historial | `#f87171` (red-400) |

## Páginas

### 1. ClubLanding.jsx

**Hero**
- Fondo `#050505` con radial glow dorado centrado arriba
- Líneas decorativas en esquinas (finas, `rgba(255,215,0,0.12)`)
- Eyebrow: guión + "PROGRAMA DE FIDELIDAD" en caps tracking-widest amarillo tenue
- Título: "CLUB" blanco / "THE BOX" con texto gradiente dorado, 56–80px, letter-spacing negativo
- Subtítulo: `rgba(255,255,255,0.4)`, max-w 340px
- CTAs: primario con gradiente+sombra, secundario con borde dorado tenue

**Cómo funciona**
- Título con línea expansora (`flex-1 h-px bg-white/7`) a la derecha
- Cards `#0e0e0e` con línea decorativa en esquina sup-derecha
- Número en amarillo 28px, título blanco 10px bold, desc `rgba(255,255,255,0.3)`

**Niveles**
- Título con línea expansora
- Descripción en caps pequeñas como subtítulo
- Novato: borde `rgba(255,255,255,0.08)`, título blanco
- Profesional: borde `rgba(100,160,255,0.3)`, bg sutil azul, título `#6eb4ff`, glow azul en esquina
- Leyenda: borde `rgba(255,215,0,0.3)`, bg `#141000`, título gradiente dorado, glow dorado
- Badge de rango: pill `bg-[color]/8` alineado a la derecha del título
- Beneficios: ✓ en color del nivel, texto `rgba(255,255,255,0.35)` 8px

**Catálogo de Premios**
- Mismo patrón: título con línea, cards `#0e0e0e`
- Puntos en gradiente dorado grande, nombre blanco, etiqueta "BOX POINTS" en caps tenue

### 2. ClubRegistro.jsx & ClubLogin.jsx

- Fondo `#050505`, radial glow detrás del formulario
- Líneas decorativas de esquina en el card del form
- Título "REGISTRATE" / "BIENVENIDO" en display grande con gradiente en palabra clave
- Card del form: `bg-[#0e0e0e] border border-white/6`
- Inputs: mismo estilo actual pero `border-white/8 bg-[#0a0a0a]`, focus `border-box-yellow/60`
- CTA primario con gradiente + glow
- Link secundario: borde con `rgba(255,215,0,0.25)` texto dorado tenue

### 3. ClubMiCuenta.jsx

**Header y Tabs**
- Eyebrow "CLUB THE BOX" en caps tracking, amarillo tenue
- Título "Mi Cuenta" en display grande
- Tab activo: `border-b-2` con gradiente dorado + `box-shadow` glow horizontal
- Tab inactivo: `text-white/30`, hover `text-white/60`

**Tab Perfil**
- Card de bienvenida: `bg-[#0e0e0e] border border-white/6` con badge de nivel a la derecha
- Badge nivel: pill coloreado según nivel (blanco/azul/dorado)
- Inputs y botones: mismo refinamiento que login/registro

**Tab Mis Puntos**
- Membership card con gradiente oscuro dorado, glow en esquina, borde dorado
- Número de puntos en gradiente dorado 56px, badge "pts" tenue al lado
- Progress bar con glow, labels Nivel actual y "X pts para Leyenda"
- Historial: filas con separador `border-b border-white/5`, delta verde/rojo 14px bold

**Tab Mis Pedidos**
- Rows `bg-[#0e0e0e] border border-white/6`
- Número de pedido en amarillo, total en blanco bold
- Badge de estado con colores actuales

**Tab Mis Canjes**
- Botón "Canjear Premio" con gradiente dorado
- Rows igual que pedidos, badge de estado, puntos usados en amarillo
- CanjeModal: mismo glass dark con gradiente dorado en card seleccionada

---

## Alcance

- **In scope:** Cambios visuales en los 4 archivos JSX del Club
- **Out of scope:** Lógica de negocio, backend, rutas, contextos, Admin, otras páginas
