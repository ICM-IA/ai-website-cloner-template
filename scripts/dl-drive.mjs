#!/usr/bin/env node
// Descarga archivos públicos de Google Drive por ID.
// Uso: node scripts/dl-drive.mjs <destDir> <id:outname> [<id:outname> ...]
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const [destDir, ...pairs] = process.argv.slice(2);
await mkdir(destDir, { recursive: true });

async function fetchDrive(id) {
  // Intenta descarga directa; si Drive devuelve HTML de confirmación, usa el endpoint alterno.
  const urls = [
    `https://drive.google.com/uc?export=download&id=${id}`,
    `https://drive.usercontent.google.com/download?id=${id}&export=download`,
    // Fallback: thumbnail endpoint (resuelve shortcuts, entrega hasta ~1600px)
    `https://drive.google.com/thumbnail?id=${id}&sz=w1600`,
  ];
  for (const u of urls) {
    const res = await fetch(u, { redirect: 'follow' });
    const buf = Buffer.from(await res.arrayBuffer());
    const head = buf.subarray(0, 64).toString('latin1');
    if (!head.startsWith('<!DOCTYPE') && !head.startsWith('<html') && buf.length > 1000) {
      return buf;
    }
  }
  return null;
}

for (const pair of pairs) {
  const idx = pair.indexOf(':');
  const id = pair.slice(0, idx);
  const out = pair.slice(idx + 1);
  try {
    const buf = await fetchDrive(id);
    if (!buf) { console.log(JSON.stringify({ id, out, error: 'no-binary' })); continue; }
    const resized = await sharp(buf)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, progressive: true, mozjpeg: true })
      .toBuffer();
    await writeFile(join(destDir, out), resized);
    console.log(JSON.stringify({ id, out, bytes: resized.length }));
  } catch (e) {
    console.log(JSON.stringify({ id, out, error: String(e) }));
  }
}
