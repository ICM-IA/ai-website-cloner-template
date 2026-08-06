import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const sharp = require('sharp');
import fs from 'fs';
import path from 'path';

const DIR = 'C:/Users/ciroc/mi-clon/public/images/pdf-extracts';
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.jpg'));

console.log(`Convirtiendo ${files.length} imágenes de CMYK a RGB...\n`);

for (const file of files) {
  const input = path.join(DIR, file);
  const output = path.join(DIR, file); // overwrite
  try {
    await sharp(input)
      .toColorspace('srgb')
      .jpeg({ quality: 90 })
      .toFile(output + '.tmp.jpg');
    fs.renameSync(output + '.tmp.jpg', output);
    console.log(`✅ ${file}`);
  } catch (e) {
    console.log(`⚠️  ${file}: ${e.message}`);
  }
}

console.log('\n¡Listo! Recargá la carpeta en el Explorador.');
