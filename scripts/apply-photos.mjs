/**
 * apply-photos.mjs
 * Lee mapping.json y actualiza page.tsx con fotos reales.
 * Uso: node scripts/apply-photos.mjs
 */

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

const MAPPING_FILE = path.join(ROOT, 'public/images/projects/mapping.json');
const PAGE_FILE    = path.join(ROOT, 'src/app/nuevas-construcciones/page.tsx');

// Approximate coords by region for new projects
const REGION_COORDS = {
  'Porto de Galinhas': { lat: -8.5026, lng: -35.0026, city: 'Porto de Galinhas · PE', country: 'Brasil' },
  'Maragogi':          { lat: -9.0120, lng: -35.2212, city: 'Maragogi · Alagoas',    country: 'Brasil' },
  'Tamandare':         { lat: -8.7175, lng: -35.0870, city: 'Praia dos Carneiros · PE', country: 'Brasil' },
  'Recife':            { lat: -8.0631, lng: -34.9112, city: 'Recife · Pernambuco',   country: 'Brasil' },
  'San Jose de Coroa grande': { lat: -8.8341, lng: -35.1514, city: 'São José da Coroa Grande · PE', country: 'Brasil' },
  'Maceio':            { lat: -9.6658, lng: -35.7350, city: 'Maceió · Alagoas',      country: 'Brasil' },
};

function statusColor(estado) {
  if (!estado) return '#024ffd';
  const e = estado.toLowerCase();
  if (e.includes('terminado') || e.includes('lanzamiento')) return '#22c55e';
  if (e.includes('entrega')) return '#22c55e';
  if (e.includes('estrenar')) return '#f59e0b';
  return '#024ffd';
}

function formatStatus(estado, entrega) {
  if (!estado) return 'En Construcción';
  const e = estado.toLowerCase();
  let label = '';
  if (e.includes('terminado')) label = 'Terminado';
  else if (e.includes('en obra')) label = 'En Construcción';
  else if (e.includes('lanzamiento')) label = 'Pre-venta';
  else if (e.includes('estrenar')) label = 'A Estrenar';
  else label = estado;

  if (entrega && typeof entrega === 'number' && entrega > 2000 && entrega < 2035) {
    label += ` · ${entrega}`;
  }
  return label;
}

function formatPrice(precio) {
  if (!precio || precio === '') return 'Consultar';
  const n = Number(precio);
  if (isNaN(n)) return String(precio);
  return `Desde USD ${n.toLocaleString('es-AR')}`;
}

function normalize(name) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

const mapping = JSON.parse(fs.readFileSync(MAPPING_FILE, 'utf8'));
let pageContent = fs.readFileSync(PAGE_FILE, 'utf8');

// Extract all project names from page.tsx
const allPageNames = [];
const nameRegex = /name:'([^']+)'/g;
let nm;
while ((nm = nameRegex.exec(pageContent)) !== null) {
  allPageNames.push(normalize(nm[1]));
}

// Find highest existing ID
const idRegex = /\{ id:(\d+),/g;
let maxId = 82;
let idMatch;
while ((idMatch = idRegex.exec(pageContent)) !== null) {
  maxId = Math.max(maxId, parseInt(idMatch[1]));
}

let updated = 0;
let added = 0;
const newProjectLines = [];

for (const [projectName, data] of Object.entries(mapping)) {
  if (!data.photos || data.photos.length === 0) continue;

  const normName = normalize(projectName);
  const photosArr = data.photos.map(p => `'${p}'`).join(',');

  // Check if project exists in page
  const exists = allPageNames.some(n =>
    n === normName ||
    (n.length > 4 && normName.includes(n)) ||
    (normName.length > 4 && n.includes(normName))
  );

  if (exists) {
    // Replace photos for this project - find the line with this name and update photos
    const escaped = projectName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const before = pageContent;
    // Replace photos array on the same line as the name
    pageContent = pageContent.replace(
      new RegExp(`(name:'${escaped}'[^\\n]*?photos:\\[)[^\\]]*?\\]`, 'i'),
      `$1${photosArr}]`
    );
    if (pageContent !== before) {
      updated++;
      console.log(`  ✅ Actualizado: ${projectName}`);
    } else {
      console.log(`  ⚠️  No se pudo actualizar: ${projectName}`);
    }
  } else {
    // New project
    const region = data.sheet || 'Porto de Galinhas';
    const coords = REGION_COORDS[region] || REGION_COORDS['Porto de Galinhas'];
    maxId++;
    const safeName = projectName.replace(/'/g, "\\'");
    const safeDesc = `${projectName} en ${coords.city}${data.zona ? ' · ' + data.zona : ''}. Desarrollado por ${(data.dev || 'ICM-IA').replace(/'/g, "\\'")}`;
    const line = `  { id:${maxId}, name:'${safeName}', city:'${coords.city}', country:'${coords.country}', type:'Residencial de Playa', price:'${formatPrice(data.precio)}', status:'${formatStatus(data.estado, data.entrega)}', statusColor:'${statusColor(data.estado)}', lat:${coords.lat}, lng:${coords.lng}, photos:[${photosArr}], desc:'${safeDesc}.' },`;
    newProjectLines.push(line);
    added++;
    console.log(`  ➕ Nuevo proyecto: ${projectName}`);
  }
}

// Insert new projects before the closing ]; of the array
if (newProjectLines.length > 0) {
  const block = '\n  // ── BRASIL · Nordeste – Proyectos adicionales ──\n' + newProjectLines.join('\n') + '\n';
  pageContent = pageContent.replace(
    /\n\];\n\nfunction PhotoModal/,
    `${block}];\n\nfunction PhotoModal`
  );
}

fs.writeFileSync(PAGE_FILE, pageContent, 'utf8');

console.log('');
console.log(`✅ Listo! Actualizados: ${updated} · Nuevos: ${added}`);
console.log('Corré: npm run dev');
