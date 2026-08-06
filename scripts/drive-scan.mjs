#!/usr/bin/env node
// Escanea carpetas públicas de Drive y reporta imágenes y PDFs (sin auth).
// Uso: node scripts/drive-scan.mjs <folderId1> [folderId2 ...]
//   o: node scripts/drive-scan.mjs --json <folderId>   (detalle de una carpeta)
const args = process.argv.slice(2);
const jsonIdx = args.indexOf('--json');
const jsonMode = jsonIdx >= 0;
const ids = args.filter(a => a !== '--json');
const IMG_RE = /\.(jpe?g|png|webp)$/i;
const PDF_RE = /\.pdf$/i;
const VID_RE = /\.(mp4|mov|avi|mkv)$/i;
const MAX_DEPTH = 2;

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
    out.push({ id: eid, href, name, folder: href.includes('/folders/') });
  }
  return out;
}

async function scan(id) {
  const images = [], pdfs = [], vids = [], other = [];
  const seen = new Set();
  async function walk(fid, path, depth) {
    if (seen.has(fid) || depth > MAX_DEPTH) return;
    seen.add(fid);
    let entries;
    try { entries = await listFolder(fid); } catch { return; }
    for (const e of entries) {
      if (e.folder) { await walk(e.id, `${path}/${e.name}`, depth + 1); continue; }
      const rec = { id: e.id, name: e.name, path };
      if (IMG_RE.test(e.name)) images.push(rec);
      else if (PDF_RE.test(e.name)) pdfs.push(rec);
      else if (VID_RE.test(e.name)) vids.push(rec);
      else other.push(rec);
    }
  }
  await walk(id, '', 0);
  return { id, images, pdfs, vids, other };
}

const results = [];
for (const id of ids) results.push(await scan(id));

if (jsonMode) {
  console.log(JSON.stringify(results[0], null, 2));
} else {
  for (const r of results) {
    console.log(`${r.id}\timg:${r.images.length}\tpdf:${r.pdfs.length}\tvid:${r.vids.length}\tother:${r.other.length}`);
  }
}
