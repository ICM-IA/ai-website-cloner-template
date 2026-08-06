#!/usr/bin/env node
// Lista/curación de imágenes de una carpeta pública de Drive vía embeddedfolderview (sin auth).
// Uso:
//   node scripts/drive-folder.mjs <folderId> [maxDepth=2]            -> lista todas las imágenes
//   node scripts/drive-folder.mjs <folderId> --curate <N>           -> top N curadas (JSON + pares dl-drive)
const args = process.argv.slice(2);
const folderId = args[0];
const curateIdx = args.indexOf('--curate');
const curateN = curateIdx >= 0 ? Number(args[curateIdx + 1] || 4) : 0;
const depthIdx = args.indexOf('--depth');
const maxDepth = depthIdx >= 0 ? Number(args[depthIdx + 1] || 2) : Number((curateIdx < 0 && args[1]) || 2);
const IMG_RE = /\.(jpe?g|png|webp)$/i;

async function listFolder(id) {
  const url = `https://drive.google.com/embeddedfolderview?id=${id}#grid`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const html = await res.text();
  const chunks = html.split('id="entry-').slice(1);
  const out = [];
  for (const c of chunks) {
    const eid = c.slice(0, c.indexOf('"'));
    const href = (c.match(/href="([^"]+)"/) || [])[1] || '';
    const name = (c.match(/flip-entry-title">([^<]*)</) || [])[1]?.trim() || '';
    out.push({ id: eid, href, name, folder: href.includes('/folders/'), image: href.includes('/file/d/') && IMG_RE.test(name) });
  }
  return out;
}

const images = [];
const seen = new Set();
async function walk(id, path, depth) {
  if (seen.has(id) || depth > maxDepth) return;
  seen.add(id);
  let entries;
  try { entries = await listFolder(id); } catch { return; }
  for (const e of entries) {
    if (e.image) images.push({ id: e.id, name: e.name, path });
    else if (e.folder) await walk(e.id, `${path}/${e.name}`, depth + 1);
  }
}

// Heurística de curación
const GOOD = /(render|fachada|facade|perspectiva|proyecto|projeto|aerea|aérea|aero|piscina|pool|rooftop|roof|lazer|amenit|lobby|hall|deck|vista|externa|exterior|noturna|noite|sunset|day|diurna|beach|praia|apto|apartamento|studio|suite|living|quarto|decorado|area comum|área comum|implanta)/i;
const BAD = /(obra|avance|andamento|planta|tabela|tabla|preco|preço|price|valores|contrato|documento|memorial|planilla|planilha|book|manual|mapa|localiz|ubicac|logo|marca|qr|ficha|caderno|folder\.pdf|whats)/i;
function score(im) {
  const s = (im.path + ' ' + im.name).toLowerCase();
  let v = 0;
  if (BAD.test(s)) v -= 100;
  if (GOOD.test(s)) v += 10;
  if (/\.png$/i.test(im.name)) v += 3;          // renders suelen ser png
  const num = (im.name.match(/(\d+)/) || [])[1];
  if (num) v += Math.max(0, 5 - Number(num) * 0.2); // preferir bajos (1,2,3)
  return v;
}
function naturalCmp(a, b) {
  return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
}

await walk(folderId, '', 0);

if (!curateN) {
  console.log(JSON.stringify({ folderId, count: images.length, images }, null, 2));
} else {
  const usable = images.filter(im => score(im) > -50);
  const groups = {};
  for (const im of usable) (groups[im.path] = groups[im.path] || []).push(im);
  for (const p in groups) groups[p].sort(naturalCmp);
  // ordenar grupos por mejor score
  const paths = Object.keys(groups).sort((a, b) => Math.max(...groups[b].map(score)) - Math.max(...groups[a].map(score)));
  const picked = [];
  let round = 0;
  while (picked.length < curateN && paths.some(p => groups[p][round])) {
    for (const p of paths) {
      if (groups[p][round]) picked.push(groups[p][round]);
      if (picked.length >= curateN) break;
    }
    round++;
  }
  const pairs = picked.map((im, i) => `${im.id}:photo${i + 1}.jpg`).join(' ');
  console.log(JSON.stringify({ folderId, totalImages: images.length, picked }, null, 2));
  console.log('PAIRS ' + pairs);
}
