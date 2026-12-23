// Saca las imagenes del icono con Chromium (Playwright): PNG de 512 y 192, SVG y vista previa.
// Uso: node marca/renderizar.js
// El banner, la vista para redes, los pilares y las capturas del README: marca/repositorio.js.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const MARCA = __dirname;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kn-icono-'));
const py = (que) => execFileSync('python3', [path.join(MARCA, 'icono.py'), que], { encoding: 'utf8' });

(async () => {
  const navegador = await chromium.launch();
  const sacar = async (html, ancho, alto, salida, escala = 1) => {
    const archivo = path.join(TMP, `_${path.basename(salida)}.html`);
    fs.writeFileSync(archivo, html);
    const p = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: escala });
    await p.goto('file://' + archivo);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: salida, omitBackground: true });
    await p.close();
    console.log('listo', path.relative(process.cwd(), salida));
  };
  const icono = (tam) => `<!DOCTYPE html><html><body style="margin:0;background:transparent">${py('svg').replace('width="512" height="512"', `width="${tam}" height="${tam}"`)}</body></html>`;
  await sacar(icono(512), 512, 512, path.join(MARCA, 'kiwi-nxt-icono-512.png'));
  await sacar(icono(192), 192, 192, path.join(MARCA, 'kiwi-nxt-icono-192.png'));
  await sacar(py('vista'), 1180, 640, path.join(MARCA, 'vista-previa-iconos.png'));
  fs.writeFileSync(path.join(MARCA, 'kiwi-nxt-icono.svg'), py('svg'));
  fs.writeFileSync(path.join(MARCA, 'kiwi-nxt-monocromo.svg'), py('svg-mono'));
  await navegador.close(); fs.rmSync(TMP, { recursive: true });
})().catch((e) => { console.error(e); process.exit(1); });
