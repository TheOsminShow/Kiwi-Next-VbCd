// Saca los PNG, el favicon.ico y el PDF del manual. Uso: node render.js (despues de generar.py)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const R = path.resolve(__dirname, '..'), H = path.join(__dirname, '_html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const t of JSON.parse(fs.readFileSync(path.join(H, 'trabajos.json')))) {
    const out = path.join(R, t.png); fs.mkdirSync(path.dirname(out), { recursive: true });
    if (t.html) { await p.setViewportSize({ width: t.ancho, height: t.alto }); await p.goto('file://' + path.join(H, t.html + '.html')); await p.evaluate(() => document.fonts.ready); }
    else {
      const s = fs.readFileSync(path.join(R, t.svg), 'utf8'); const [, , w, h] = s.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
      const alto = Math.round(t.ancho * h / w); await p.setViewportSize({ width: t.ancho, height: alto });
      await p.setContent(`<style>body{margin:0}svg{display:block;width:${t.ancho}px;height:${alto}px}</style>` + s);
    }
    await p.screenshot({ path: out, omitBackground: true });
  }
  // favicon.ico: PNG de 16, 32 y 48 dentro de un ICO
  const F = path.join(R, '04-icono-app/favicon'), im = [16, 32, 48].map((t) => [t, fs.readFileSync(path.join(F, `favicon-${t}.png`))]);
  const cab = Buffer.alloc(6 + 16 * im.length); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(im.length, 4); let pos = cab.length;
  im.forEach(([t, d], i) => { const o = 6 + 16 * i; cab[o] = t; cab[o + 1] = t; cab.writeUInt16LE(1, o + 4); cab.writeUInt16LE(32, o + 6); cab.writeUInt32LE(d.length, o + 8); cab.writeUInt32LE(pos, o + 12); pos += d.length; });
  fs.writeFileSync(path.join(F, 'favicon.ico'), Buffer.concat([cab, ...im.map((x) => x[1])]));
  await p.setViewportSize({ width: 1600, height: 900 }); await p.goto('file://' + path.join(H, 'manual.html')); await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: path.join(R, 'Manual de marca Kiwi NXT.pdf'), width: '1600px', height: '900px', printBackground: true, preferCSSPageSize: true });
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
