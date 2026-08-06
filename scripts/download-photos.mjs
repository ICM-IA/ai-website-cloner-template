/**
 * download-photos.mjs
 * Descarga fotos de Google Drive para todos los proyectos del Excel
 * Uso: node scripts/download-photos.mjs
 */

import { google } from 'googleapis';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const XLSX = require('xlsx');
import fs from 'fs';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Config ──────────────────────────────────────────────────────────────────
const CLIENT_ID     = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI  = 'http://127.0.0.1:3333/oauth2callback';
const TOKEN_FILE    = path.join(__dirname, '../.drive-token.json');
const XLSX_FILE     = 'C:/Users/ciroc/Downloads/Ficha de proyectos.xlsx';
const OUTPUT_DIR    = path.join(__dirname, '../public/images/projects');
const MAX_PHOTOS    = 4;

// ── OAuth ────────────────────────────────────────────────────────────────────
const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

async function authenticate() {
  // Reuse saved token
  if (fs.existsSync(TOKEN_FILE)) {
    const token = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'));
    oauth2Client.setCredentials(token);
    // Refresh if expired
    if (token.expiry_date && token.expiry_date < Date.now() + 60000) {
      const { credentials } = await oauth2Client.refreshAccessToken();
      fs.writeFileSync(TOKEN_FILE, JSON.stringify(credentials));
      oauth2Client.setCredentials(credentials);
    }
    console.log('✓ Sesión de Google restaurada\n');
    return;
  }

  // First time: open browser for authorization
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/drive.readonly'],
    prompt: 'consent',
  });

  console.log('\n🔐 AUTORIZACIÓN REQUERIDA');
  console.log('Abriendo navegador para conectar tu cuenta de Google...\n');

  console.log('Copiá esta URL y abrila en Chrome:\n');
  console.log(authUrl);
  console.log('');

  // Try to open browser automatically
  const opener = process.platform === 'win32' ? 'start' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  exec(`${opener} "${authUrl}"`);

  // Listen for redirect on 127.0.0.1 (avoids Chrome HTTPS upgrade on localhost)
  const code = await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1:3333');
      const code = url.searchParams.get('code');
      if (code) {
        res.end('<html><body style="font-family:sans-serif;text-align:center;padding:50px"><h2>✅ Autorizado!</h2><p>Podés cerrar esta ventana.</p></body></html>');
        server.close();
        resolve(code);
      } else if (url.pathname === '/oauth2callback') {
        res.end('Error: no se recibió el código.');
        server.close();
        reject(new Error('No code received'));
      } else {
        res.writeHead(204);
        res.end();
      }
    });
    server.listen(3333, '127.0.0.1');
    console.log('Esperando autorización...');
  });

  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(tokens));
  console.log('✅ Cuenta de Google conectada! Token guardado.\n');
}

// ── Drive helpers ────────────────────────────────────────────────────────────
const drive = google.drive({ version: 'v3', auth: oauth2Client });

async function listImages(folderId) {
  try {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and mimeType contains 'image/' and trashed=false`,
      fields: 'files(id,name,mimeType,size)',
      pageSize: MAX_PHOTOS,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });
    return res.data.files || [];
  } catch (e) {
    throw new Error(e.message);
  }
}

async function downloadFile(fileId, destPath) {
  const res = await drive.files.get(
    { fileId, alt: 'media', supportsAllDrives: true },
    { responseType: 'stream' }
  );
  await new Promise((resolve, reject) => {
    const writer = fs.createWriteStream(destPath);
    res.data.pipe(writer);
    writer.on('finish', resolve);
    writer.on('error', reject);
  });
}

// ── Excel reader ─────────────────────────────────────────────────────────────
function readProjects() {
  const wb = XLSX.readFile(XLSX_FILE);
  const projects = [];
  wb.SheetNames.filter(n => n !== 'Desarrolladores').forEach(sheet => {
    const data = XLSX.utils.sheet_to_json(wb.Sheets[sheet], { defval: '' });
    data.forEach(r => {
      const name  = (r['Proyecto'] || r['proyecto'] || '').trim();
      const drive = (r['link drive'] || '').trim();
      const zona  = (r['Zona'] || r['A'] || '').trim();
      const precio = r['valores desde'] || '';
      const entrega = r['fecha de entrega'] || '';
      const estado = (r['estado'] || '').trim();
      const ubicacion = (r['ubicacion'] || '').trim();
      const dev   = (r['desarrollador'] || '').trim();
      if (name) projects.push({ sheet, zona, name, dev, drive, precio, entrega, estado, ubicacion });
    });
  });
  return projects;
}

function slugify(name) {
  return name.toLowerCase()
    .replace(/[áàäâã]/g, 'a').replace(/[éèëê]/g, 'e')
    .replace(/[íìïî]/g, 'i').replace(/[óòöôõ]/g, 'o')
    .replace(/[úùüû]/g, 'u').replace(/ñ/g, 'n').replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function extractFolderId(url) {
  if (!url || !url.includes('drive.google')) return null;
  const m = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return m ? m[1] : null;
}

function extractFileId(url) {
  if (!url || !url.includes('drive.google')) return null;
  const m = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  return m ? m[1] : null;
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  await authenticate();

  console.log('📂 Leyendo Excel...');
  const projects = readProjects();
  const regions = [...new Set(projects.map(p => p.sheet))];
  console.log(`📌 ${projects.length} proyectos en ${regions.length} regiones\n`);

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const mapping = {};
  let downloaded = 0, cached = 0, skipped = 0, errors = 0;

  for (const p of projects) {
    const slug = slugify(p.name);
    const projectDir = path.join(OUTPUT_DIR, slug);

    // Already downloaded → skip
    if (fs.existsSync(projectDir)) {
      const files = fs.readdirSync(projectDir).filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));
      if (files.length > 0) {
        mapping[p.name] = {
          slug,
          photos: files.map(f => `/images/projects/${slug}/${f}`),
          sheet: p.sheet, zona: p.zona, dev: p.dev,
          precio: p.precio, entrega: p.entrega, estado: p.estado, ubicacion: p.ubicacion,
        };
        cached++;
        process.stdout.write(`⏭  [cached] ${p.name}\n`);
        continue;
      }
    }

    const folderId = extractFolderId(p.drive);
    const singleFileId = !folderId ? extractFileId(p.drive) : null;

    if (!folderId && !singleFileId) {
      process.stdout.write(`⚠  [sin link] ${p.name}\n`);
      skipped++;
      continue;
    }

    try {
      fs.mkdirSync(projectDir, { recursive: true });
      let photos = [];

      if (folderId) {
        const images = await listImages(folderId);
        if (images.length === 0) {
          process.stdout.write(`⚠  [vacío] ${p.name}\n`);
          skipped++;
          fs.rmdirSync(projectDir);
          continue;
        }
        for (let i = 0; i < images.length; i++) {
          const ext = images[i].name.split('.').pop()?.toLowerCase() || 'jpg';
          const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
          const dest = path.join(projectDir, `photo${i + 1}.${safeExt}`);
          await downloadFile(images[i].id, dest);
          photos.push(`/images/projects/${slug}/photo${i + 1}.${safeExt}`);
        }
      } else if (singleFileId) {
        const dest = path.join(projectDir, 'photo1.jpg');
        await downloadFile(singleFileId, dest);
        photos.push(`/images/projects/${slug}/photo1.jpg`);
      }

      mapping[p.name] = {
        slug, photos,
        sheet: p.sheet, zona: p.zona, dev: p.dev,
        precio: p.precio, entrega: p.entrega, estado: p.estado, ubicacion: p.ubicacion,
      };
      downloaded++;
      process.stdout.write(`✅ ${p.name} (${photos.length} fotos)\n`);

    } catch (err) {
      process.stdout.write(`❌ ${p.name} → ${err.message}\n`);
      errors++;
      if (fs.existsSync(projectDir) && fs.readdirSync(projectDir).length === 0) {
        fs.rmdirSync(projectDir);
      }
    }

    await new Promise(r => setTimeout(r, 100));
  }

  // Save mapping
  const mappingPath = path.join(OUTPUT_DIR, 'mapping.json');
  fs.writeFileSync(mappingPath, JSON.stringify(mapping, null, 2));

  console.log('\n══════════════════════════════');
  console.log(`✅ Descargados:  ${downloaded}`);
  console.log(`⏭  En caché:    ${cached}`);
  console.log(`⚠  Sin fotos:   ${skipped}`);
  console.log(`❌ Errores:     ${errors}`);
  console.log(`\n📄 mapping.json guardado en public/images/projects/`);
  console.log('👉 Ahora corré: node scripts/apply-photos.mjs');
}

main().catch(err => { console.error('\n💥 Error fatal:', err.message); process.exit(1); });
