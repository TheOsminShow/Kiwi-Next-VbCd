// Saca los PNG de la marca con Chromium (Playwright): vista previa de iconos,
// cabecera del README (espanol e ingles), vista para redes, los 3 pilares del
// README (docs/pilares*.png) e icono en 512 y 192.
// Uso: node marca/renderizar.js CARPETA_CON_POPPINS
//   La carpeta debe tener poppins-local.css y sus .woff2 (Google Fonts, licencia OFL).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const MARCA = __dirname;
const FUENTES = path.resolve(process.argv[2] || '.');
const py = (que) => execFileSync('python3', [path.join(MARCA, 'icono.py'), que], { encoding: 'utf8' });

(async () => {
  const navegador = await chromium.launch();
  const sacar = async (html, ancho, alto, salida, escala = 1) => {
    const archivo = path.join(FUENTES, `_${path.basename(salida)}.html`);
    fs.writeFileSync(archivo, html);
    const p = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: escala });
    await p.goto('file://' + archivo);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: salida, omitBackground: true });
    await p.close();
    fs.unlinkSync(archivo);
    console.log('listo', path.relative(process.cwd(), salida));
  };
  const icono = (tam) => `<!DOCTYPE html><html><body style="margin:0;background:transparent">${py('svg').replace('width="512" height="512"', `width="${tam}" height="${tam}"`)}</body></html>`;
  await sacar(icono(512), 512, 512, path.join(MARCA, 'kiwi-nxt-icono-512.png'));
  await sacar(icono(192), 192, 192, path.join(MARCA, 'kiwi-nxt-icono-192.png'));
  await sacar(py('vista'), 1180, 640, path.join(MARCA, 'vista-previa-iconos.png'));
  await sacar(py('banner'), 1280, 400, path.join(MARCA, 'kiwi-nxt-banner.png'));
  await sacar(py('banner-en'), 1280, 400, path.join(MARCA, 'kiwi-nxt-banner-en.png'));
  await sacar(py('social'), 1280, 640, path.join(MARCA, 'kiwi-nxt-social.png'));
  // Los 3 pilares del README, al doble de resolucion para que se lean bien al reducirse.
  await sacar(py('pilares'), 1280, 400, path.join(MARCA, '..', 'docs', 'pilares.png'), 2);
  await sacar(py('pilares-en'), 1280, 400, path.join(MARCA, '..', 'docs', 'pilares-en.png'), 2);
  fs.writeFileSync(path.join(MARCA, 'kiwi-nxt-icono.svg'), py('svg'));
  fs.writeFileSync(path.join(MARCA, 'kiwi-nxt-monocromo.svg'), py('svg-mono'));
  await navegador.close();
})().catch((e) => { console.error(e); process.exit(1); });
