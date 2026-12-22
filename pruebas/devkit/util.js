// Lo que comparten las pruebas del DevKit: rutas, navegador y contador.
const { chromium } = require('playwright');
const fs = require('fs'); const os = require('os'); const path = require('path');
const RAIZ = path.resolve(__dirname, '../..');
const EXT = path.join(RAIZ, 'extensiones/kiwi-devkit');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kn-devkit-'));
const modulo = (...p) => path.join(__dirname, 'node_modules', ...p);
let bien = 0; let mal = 0;
const ok = (c, m) => { if (c) bien++; else mal++; console.log((c ? 'PASA  ' : 'FALLA ') + m); };
// Las extensiones necesitan el Chromium completo: el "headless shell" de Playwright no las carga.
const navegador = (extensiones, opciones = {}, banderas = [], perfil = 'perfil') => {
  const ext = [].concat(extensiones).join(',');
  return chromium.launchPersistentContext(path.join(TMP, perfil), { headless: true, executablePath: process.env.CHROMIUM || chromium.executablePath(), ...opciones,
    args: ['--headless=new', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`, ...banderas] });
};
const terminar = (nombre) => { console.log(`== devkit/${nombre}: ${bien} pasan, ${mal} fallan ==`); fs.rmSync(TMP, { recursive: true, force: true }); process.exit(mal || !bien ? 1 : 0); };
const romper = (e) => { console.error('FALLO', e); fs.rmSync(TMP, { recursive: true, force: true }); process.exit(1); };
module.exports = { RAIZ, EXT, TMP, modulo, ok, navegador, terminar, romper };
