#!/usr/bin/env node

// Sigue redirects de maps.app.goo.gl y extrae lat/lng de la URL final
// Uso: node scripts/resolve-maps.mjs <url1> <url2> ...

const urls = process.argv.slice(2);

for (const url of urls) {
  try {
    const res = await fetch(url, { redirect: 'follow', method: 'HEAD' });
    const final = res.url;

    // Intenta extraer lat/lng de diferentes formatos
    const at = final.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    const bang = final.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    const q = final.match(/[?&]q=(-?\d+\.\d+)(?:%2C|,)(-?\d+\.\d+)/);

    const m = bang ?? at ?? q;
    console.log(JSON.stringify({
      url,
      lat: m ? Number(m[1]) : null,
      lng: m ? Number(m[2]) : null,
      final_url: final
    }));
  } catch (e) {
    console.log(JSON.stringify({ url, error: String(e) }));
  }
}
