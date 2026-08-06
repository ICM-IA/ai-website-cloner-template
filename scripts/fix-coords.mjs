/**
 * fix-coords.mjs
 * Empareja proyectos del page.tsx con coordenadas exactas del KML.
 * Filtro geográfico: solo empareja dentro de la misma región.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

const coordsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'map-coords.json'), 'utf8'));
const PAGE_FILE = path.join(ROOT, 'src/app/nuevas-construcciones/page.tsx');

let pageContent = fs.readFileSync(PAGE_FILE, 'utf8');

function normalize(str) {
  return str.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getRegion(lat, lng) {
  if (lat < 0 && lng < -30 && lat > -35) return 'brazil';
  if (lat < -35) return 'southcone'; // Argentina, Uruguay, Paraguay
  if (lat > 20 && lng < -60) return 'usa';
  if (lat > 20 && lng > 40) return 'dubai';
  if (lat > 35 && lng > -10) return 'europe';
  return 'other';
}

function similarity(a, b) {
  const na = normalize(a);
  const nb = normalize(b);
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) return 0.85;
  // word overlap (only words > 3 chars)
  const wa = na.split(' ').filter(w => w.length > 3);
  const wb = new Set(nb.split(' ').filter(w => w.length > 3));
  if (wa.length === 0 || wb.size === 0) return 0;
  const common = wa.filter(w => wb.has(w)).length;
  const total = Math.max(wa.length, wb.size);
  return common / total;
}

// Extract all projects from page.tsx
const projectRegex = /\{ id:(\d+), name:'([^']+)',[^}]*lat:([-\d.]+), lng:([-\d.]+)/g;
let match;
const pageProjects = [];
while ((match = projectRegex.exec(pageContent)) !== null) {
  pageProjects.push({
    id: match[1],
    name: match[2],
    lat: parseFloat(match[3]),
    lng: parseFloat(match[4]),
    region: getRegion(parseFloat(match[3]), parseFloat(match[4]))
  });
}

console.log(`Proyectos en page.tsx: ${pageProjects.length}`);
console.log(`Coordenadas en KML:    ${coordsData.length}\n`);

let updated = 0;
let skipped = 0;

for (const proj of pageProjects) {
  // Only match within same geographic region
  const sameRegion = coordsData.filter(k => getRegion(k.lat, k.lng) === proj.region);

  let bestScore = 0;
  let bestMatch = null;

  for (const kml of sameRegion) {
    const score = similarity(proj.name, kml.name);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = kml;
    }
  }

  if (bestScore >= 0.6 && bestMatch) {
    const escaped = proj.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const latEsc = proj.lat.toString().replace('.', '\\.');
    const lngEsc = proj.lng.toString().replace('.', '\\.');
    const before = pageContent;
    pageContent = pageContent.replace(
      new RegExp(`(name:'${escaped}'[^}]*?)lat:${latEsc}, lng:${lngEsc}`),
      `$1lat:${bestMatch.lat}, lng:${bestMatch.lng}`
    );
    if (pageContent !== before) {
      console.log(`✅ ${proj.name} → ${bestMatch.name} [${bestMatch.lat}, ${bestMatch.lng}]`);
      updated++;
    }
  } else {
    console.log(`⚠️  Sin match: "${proj.name}" (región: ${proj.region}, mejor: ${bestMatch?.name || 'ninguno'} score: ${bestScore.toFixed(2)})`);
    skipped++;
  }
}

fs.writeFileSync(PAGE_FILE, pageContent, 'utf8');
console.log(`\n✅ Listo! Actualizados: ${updated} · Sin match: ${skipped}`);
