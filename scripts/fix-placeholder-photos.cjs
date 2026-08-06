const fs = require('fs');
const PAGE = 'C:/Users/ciroc/mi-clon/src/app/nuevas-construcciones/page.tsx';
let content = fs.readFileSync(PAGE, 'utf8');

// Placeholder images that are NOT real project photos
const PLACEHOLDER_PATTERNS = [
  /\/images\/property\d+_\d+\.(jpeg|jpg|png)/g,
  /\/images\/project_[^']+\.(jpeg|jpg|png)/g,
];

const PROXIMAMENTE = "'/images/proximamente.svg'";

// Find all photos:[...] entries and replace placeholder ones
let updated = 0;
content = content.replace(/photos:\[([^\]]*)\]/g, (match, inner) => {
  // Check if this uses any placeholder images
  const hasPlaceholder = PLACEHOLDER_PATTERNS.some(re => {
    re.lastIndex = 0;
    return re.test(inner);
  });
  const hasReal = inner.includes('/images/projects/');

  if (hasPlaceholder && !hasReal) {
    updated++;
    return `photos:[${PROXIMAMENTE}]`;
  }
  return match;
});

fs.writeFileSync(PAGE, content, 'utf8');
console.log(`✅ Proyectos actualizados a "Fotos Próximamente": ${updated}`);
