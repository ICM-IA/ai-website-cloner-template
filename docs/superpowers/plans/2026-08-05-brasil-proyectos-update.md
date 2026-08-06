# Brasil Projects Update — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax. NOTE: image curation tasks require Google Drive MCP + visual judgment — executed inline by the controller.

**Goal:** Poblar la página `/proyectos` con ~126 proyectos reales de Brasil desde la hoja de Google Sheets (ID `198bFIZyVnzLhKku8KBX5qiLo6nZo7H8bF1RbtgQ08MI`), con imágenes curadas de Drive (render + amenities) y etiqueta VENDIDA para los no disponibles.

**Architecture:** Extraer el tipo `Project` a `src/types/projects.ts` y los datos de Brasil Nordeste a `src/data/brasilNordeste.ts` (el array actual en `ProjectsSection.tsx` queda para el resto de países y hace spread del nuevo archivo). Soporte `vendida?: boolean` con ribbon rojo en card + modal, orden vendidas al final. Imágenes en `public/images/projects/brasil/<slug>/`. Coordenadas resueltas desde links `maps.app.goo.gl` vía script.

**Tech Stack:** Next.js 16, TypeScript strict, Google Drive MCP (search_files parentId / download_file_content), Node script para resolver redirects de Maps.

**Decisiones tomadas (usuario):**
- Vendidos/No disponibles → SE MUESTRAN con etiqueta VENDIDA (rojo).
- Orden de ejecución: mercados chicos primero, sin frenar: Fortaleza(1) → Maceió(1) → S.J. Coroa Grande(1) → Japaratinga(6) → Recife(7) → São Miguel dos Milagres(16) → Maragogi(19) → Carneiros/Tamandaré(31) → Porto de Galinhas(44).
- Mapeo situación: `VENDIDO`, `TODO VENDIDO`, `NO DISPONIBLE` → `vendida: true`. `DISPONIBLE` o vacío → disponible.
- Precios se muestran en R$ tal como la hoja; `priceNum` ≈ BRL/5.5 (USD aprox) para que el filtro de presupuesto siga funcionando.
- Estado: `terminado`→'Terminado' (statusColor `#888`), `en obra`→'En obra' (`#C9922A`), `lanzamiento`/`pre-lanzamiento`/`lista 0`/`preconstruccion`→'Pre-construcción' (`#22c55e`).
- `financiacion:'Directa'`, `airbnb:true` (son todos flats/studios de playa para renta), salvo residencias de lujo unifamiliares.
- Proyectos cuyo "link drive" es un PDF (Due inc) o falta → `photos:['/images/proximamente.svg']` y se anotan en la sección "Pendientes de imagen" al final del archivo de datos.
- IDs: empezar en 200, incrementar.

---

### Task 1: Infraestructura — tipos, data file, VENDIDA, submercados

**Files:**
- Create: `src/types/projects.ts` (mover `Project` + `PaymentStep` desde ProjectsSection)
- Create: `src/data/brasilNordeste.ts` (array vacío inicialmente + export)
- Modify: `src/app/mercados/ProjectsSection.tsx`

- [ ] **Step 1: Crear `src/types/projects.ts`** con los tipos actuales de ProjectsSection líneas 9-39, agregando `vendida?: boolean` y export:

```ts
export type PaymentStep = { label: string; amount: string; detail?: string };

export type Project = {
  id: number;
  name: string;
  city: string;
  zone: string;
  country: string;
  countryCode: string;
  type: string;
  unitType: string;
  price: string;
  priceNum: number;
  entry?: string;
  status: string;
  statusColor: string;
  entrega: string;
  estado: string;
  financiacion: string;
  airbnb: boolean;
  lat: number;
  lng: number;
  photos: string[];
  desc: string;
  whyInvest?: string;
  features?: string[];
  videoUrl?: string;
  paymentPlan?: PaymentStep[];
  rentabilidad?: string;
  vendida?: boolean;
};
```

- [ ] **Step 2: Crear `src/data/brasilNordeste.ts`**:

```ts
import type { Project } from '@/types/projects';

// Datos desde Google Sheets "Mercados Brasil" — actualizado 2026-08-05
export const brasilNordesteProjects: Project[] = [];
```

- [ ] **Step 3: En ProjectsSection.tsx**: borrar tipos locales (líneas 9-39), importar `import type { Project, PaymentStep } from '@/types/projects';` e `import { brasilNordesteProjects } from '@/data/brasilNordeste';`. Eliminar las 7 entradas Nordeste viejas (ids 47, 48, 49, 53, 54, 112, 97) y agregar `...brasilNordesteProjects,` en su lugar dentro del array.

- [ ] **Step 4: Badge VENDIDA en card** (dentro del div imagen, junto al badge Airbnb):

```tsx
{p.vendida && (
  <span style={{ position: 'absolute', top: 10, left: 10, fontSize: 11, fontWeight: 800, color: '#fff', background: '#dc2626', borderRadius: 4, padding: '4px 12px', letterSpacing: '0.08em', boxShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>VENDIDA</span>
)}
```

Y en el modal (junto a los bottom badges del hero):

```tsx
{project.vendida && (
  <span style={{ fontSize: 12, fontWeight: 800, color: '#fff', background: '#dc2626', borderRadius: 20, padding: '5px 14px', letterSpacing: '0.08em' }}>VENDIDA</span>
)}
```

- [ ] **Step 5: Ordenar vendidas al final** — después del `.filter(...)`:

```ts
const sorted = [...filtered].sort((a, b) => Number(a.vendida ?? false) - Number(b.vendida ?? false));
```

y usar `sorted` en el render de cards (el mapa sigue usando `filtered`).

- [ ] **Step 6: Submercados Brasil** — reemplazar `mercadoOptions` de brasil:

```ts
: pais === 'brasil' ? [
  { value: 'all',          label: 'Todo Brasil' },
  { value: 'porto',        label: 'Porto de Galinhas' },
  { value: 'maragogi',     label: 'Maragogi' },
  { value: 'carneiros',    label: 'Carneiros / Tamandaré' },
  { value: 'japaratinga',  label: 'Japaratinga' },
  { value: 'milagres',     label: 'São Miguel dos Milagres' },
  { value: 'recife',       label: 'Recife' },
  { value: 'otros-ne',     label: 'Otros Nordeste' },
  { value: 'sur-sc',       label: 'Sur — SC' },
]
```

Filtros correspondientes (por `p.city`):

```ts
if (mercado === 'porto'       && !p.city.toLowerCase().includes('porto de galinhas')) return false;
if (mercado === 'maragogi'    && !p.city.toLowerCase().includes('maragogi'))          return false;
if (mercado === 'carneiros'   && !(p.city.toLowerCase().includes('carneiros') || p.city.toLowerCase().includes('tamandaré'))) return false;
if (mercado === 'japaratinga' && !p.city.toLowerCase().includes('japaratinga'))       return false;
if (mercado === 'milagres'    && !(p.city.toLowerCase().includes('milagres') || p.city.toLowerCase().includes('tatuamunha') || p.city.toLowerCase().includes('patacho'))) return false;
if (mercado === 'recife'      && !p.city.toLowerCase().includes('recife'))            return false;
if (mercado === 'otros-ne'    && !(p.country === 'Brasil' && p.zone === 'Nordeste' && ['fortaleza','maceió','coroa grande','cumbuco'].some(k => p.city.toLowerCase().includes(k)))) return false;
if (mercado === 'sur-sc'      && !(p.country === 'Brasil' && p.zone === 'Sur SC'))    return false;
```

Y agregar centros de mapa en `MAP_CENTER_BY_MERCADO`:

```ts
porto:       { lat: -8.50,  lng: -35.00, zoom: 12 },
maragogi:    { lat: -9.01,  lng: -35.22, zoom: 12 },
carneiros:   { lat: -8.72,  lng: -35.08, zoom: 12 },
japaratinga: { lat: -9.09,  lng: -35.26, zoom: 13 },
milagres:    { lat: -9.26,  lng: -35.37, zoom: 12 },
recife:      { lat: -8.05,  lng: -34.90, zoom: 12 },
'otros-ne':  { lat: -6.5,   lng: -36.5,  zoom: 6  },
```

- [ ] **Step 7:** `npx tsc --noEmit` sin errores. Commit: `feat: infra proyectos Brasil — tipos, data file, VENDIDA, submercados`

### Task 2: Script para resolver links de Maps

**Files:** Create: `scripts/resolve-maps.mjs`

- [ ] **Step 1:**

```js
// Uso: node scripts/resolve-maps.mjs <url1> <url2> ...
// Sigue el redirect de maps.app.goo.gl y extrae lat/lng de la URL final.
const urls = process.argv.slice(2);
for (const url of urls) {
  try {
    const res = await fetch(url, { redirect: 'follow', method: 'HEAD' });
    const final = res.url;
    const at = final.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    const bang = final.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    const q = final.match(/[?&]q=(-?\d+\.\d+)(?:%2C|,)(-?\d+\.\d+)/);
    const m = bang ?? at ?? q;
    console.log(JSON.stringify({ url, lat: m ? Number(m[1]) : null, lng: m ? Number(m[2]) : null }));
  } catch (e) {
    console.log(JSON.stringify({ url, error: String(e) }));
  }
}
```

- [ ] **Step 2:** Probar con un link real de la hoja. Commit: `feat: script resolver coords de maps.app.goo.gl`

### Task 3..11: Carga por mercado (procedimiento repetible)

Para CADA proyecto del mercado (datos completos en el apéndice de este plan):

1. **Coords:** `node scripts/resolve-maps.mjs <link ubicacion>` → lat/lng. Si falla, geocodificar a mano por zona (centro del mercado + offset pequeño).
2. **Imágenes:** listar carpeta Drive (`search_files` con `parentId = <folderId del link>`), elegir 2-4: 1 render exterior/fachada (hero) + 1-3 amenities (piscina, rooftop, gym, beach club). Priorizar por nombre (`render`, `fachada`, `piscina`, `aérea`, `rooftop`) y tamaño. Descargar con `download_file_content` (base64 → archivo) a `public/images/projects/brasil/<slug>/photo1.jpg`, `photo2.jpg`…
3. **Entrada** en `src/data/brasilNordeste.ts` siguiendo la plantilla:

```ts
{
  id: <200+n>, name: '<Proyecto>', city: '<Mercado, UF>', zone: 'Nordeste',
  country: 'Brasil', countryCode: 'br', unitType: '<de la web si se sabe, sino "Studio / 1 dorm.">', type: '<Flat Studio | Residencial | Residencial Lujo>',
  price: 'R$ <valores desde>', priceNum: <BRL/5.5 redondeado>,
  status: '<Entrega <mes año> | Terminado>', statusColor: '<según estado>',
  entrega: '<año>', estado: '<Terminado | En obra | Pre-construcción>', financiacion: 'Directa', airbnb: true,
  lat: <lat>, lng: <lng>,
  photos: ['/images/projects/brasil/<slug>/photo1.jpg', ...],
  desc: '<1 línea: zona + desarrollador + dato clave>',
  vendida: <true si VENDIDO/TODO VENDIDO/NO DISPONIBLE>,
},
```

4. Cada 5 proyectos o al cerrar un mercado: `npx tsc --noEmit` + commit `feat: proyectos <mercado> (n/N)`.
5. Al cerrar cada mercado: deploy `npx vercel --prod` y verificación visual rápida en el preview.

**Orden de mercados:** Fortaleza → Maceió → S.J. Coroa Grande → Japaratinga → Recife → Milagres → Maragogi → Carneiros/Tamandaré → Porto de Galinhas.

### Task 12: Cierre

- [ ] `npm run check` completo (lint + typecheck + build)
- [ ] Deploy final + smoke test de `/proyectos`: filtros por submercado, badge VENDIDA visible, mapa con pins correctos
- [ ] Actualizar sección "Pendientes de imagen" con los proyectos que quedaron con placeholder

---

## Apéndice: datos por mercado (extracto fiel de la hoja)

Los datos completos ya fueron leídos de la hoja (conversación 2026-08-05). Referencia rápida de conteos y vendidas:

| Mercado | Proyectos | Vendida/No disp |
|---|---|---|
| Fortaleza (Cumbuco) | 1 | 0 |
| Maceió (Match) | 1 | 0 |
| S.J. Coroa Grande (Horizont) | 1 | 0 |
| Japaratinga | 6 | 1 (naluri) |
| Recife | 7 | 0 |
| São Miguel dos Milagres / Rota Ecológica | 16 | 6 (villas patacho, villa kamby, oceana, makana, aria, gamboa) |
| Maragogi | 19 | 7 (WTA no disp, Green Sea no disp, Allurre, Praia Residences, Caminho do Mar, Azzure, Gran Resort) |
| Carneiros / Tamandaré | 31 | 1 (Tamana Flow no disp) |
| Porto de Galinhas | 44 | 9 (Porto Beijupirá, W One no disp, Villa Amhar, Ora Beach, Praca 5, Manati, Porto Kai, Argo, Nixus I, Ocean Blue) |

(Los campos completos por proyecto — desarrollador, fechas, valores, links de Drive/Maps/web — están en la hoja fuente y en el transcript; el ejecutor los toma de ahí.)
