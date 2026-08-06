const fs = require('fs');
const PAGE = 'C:/Users/ciroc/mi-clon/src/app/nuevas-construcciones/page.tsx';
let content = fs.readFileSync(PAGE, 'utf8');

const fixes = [
  ['beach House',          -8.4912868,  -35.0031201],
  ['Nature',               -8.5026,     -35.0026   ],
  ['Tropi',                -8.5026,     -35.0026   ],
  ['Praia residences',     -8.9823427,  -35.188753 ],
  ['Orla',                 -8.7136967,  -35.084217 ],
  ['Dolphin smarts flats', -8.487527,   -35.0016922],
  ['Summer Dreams Francez',-27.1847579, -48.5008935],
  ['Distrito Colegiales G&D', -34.5720303, -58.4490074],
];

let updated = 0;
for (const [name, lat, lng] of fixes) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp("(name:'" + esc + "'[^\\n]*?)lat:[-\\d.]+, lng:[-\\d.]+");
  const before = content;
  content = content.replace(re, '$1lat:' + lat + ', lng:' + lng);
  if (content !== before) {
    console.log('Fixed: ' + name);
    updated++;
  } else {
    console.log('NOT FOUND: ' + name);
  }
}

fs.writeFileSync(PAGE, content, 'utf8');
console.log('\nDone. Updated: ' + updated);
