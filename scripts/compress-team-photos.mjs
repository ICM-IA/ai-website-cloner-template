import sharp from 'sharp';
import { readdirSync, statSync, renameSync, unlinkSync } from 'fs';
import { join } from 'path';

const teamDir = 'public/images/team';
const files = readdirSync(teamDir).filter(f => /\.(jpg|jpeg|png)$/i.test(f));

for (const file of files) {
  const src = join(teamDir, file);
  const tmp = join(teamDir, '__tmp_' + file.replace(/\.(png|jpeg)$/i, '.jpg'));
  const sizeBefore = (statSync(src).size / 1024 / 1024).toFixed(1);

  const isAdvisor = file.startsWith('asesor-');
  const maxWidth = isAdvisor ? 600 : 1400;
  const quality  = isAdvisor ? 82 : 78;

  await sharp(src)
    .resize({ width: maxWidth, withoutEnlargement: true })
    .jpeg({ quality, mozjpeg: true })
    .toFile(tmp);

  const sizeAfter = (statSync(tmp).size / 1024 / 1024).toFixed(2);
  console.log(`${file}: ${sizeBefore} MB → ${sizeAfter} MB`);

  // Replace original with compressed version
  const dest = join(teamDir, file.replace(/\.(jpeg|png)$/i, '.jpg'));
  if (src !== dest) unlinkSync(src);
  renameSync(tmp, dest);
}

console.log('\nDone!');
