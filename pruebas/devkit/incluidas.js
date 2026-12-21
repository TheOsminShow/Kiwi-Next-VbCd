// Fase 5: las extensiones tal como van dentro del navegador (con "key" y Tamper sin es5).
const { RAIZ, TMP, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http'); const fs = require('fs');
// Tal como van dentro del navegador: las saca el mismo script que genera el parche.
const L = TMP + '/listas';
require('child_process').execFileSync('python3', [RAIZ + '/scripts/07-extensiones-incluidas.py', '--sacar', L]);
const DEVKIT = 'daeaildgcdpanmpafgjopdcddbljnclm';
const TAMPER = 'daaabidocimgmoahfgmiekilfmenicke';
const srv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end('<!doctype html><title>Página de prueba</title><h1>Hola</h1>'); });

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const ctx = await navegador([`${L}/${DEVKIT}`, `${L}/${TAMPER}`]);
  const esperar = async (id) => ctx.serviceWorkers().find(w => w.url().includes(id)) || ctx.waitForEvent('serviceworker', { predicate: w => w.url().includes(id), timeout: 15000 });
  const swD = await esperar(DEVKIT);
  const swT = await esperar(TAMPER);
  ok(new URL(swD.url()).host === DEVKIT && new URL(swT.url()).host === TAMPER, `1) IDs fijos por la "key": DevKit ${new URL(swD.url()).host}, Tamper ${new URL(swT.url()).host}`);
  const page = await ctx.newPage(); await page.goto(base + '/');
  const tabId = await swD.evaluate(async (b) => (await chrome.tabs.query({ url: b + '/*' }))[0].id, base);

  // DevKit: menu rapido
  const pop = await ctx.newPage(); const errD = []; pop.on('pageerror', e => errD.push(String(e)));
  await pop.goto(`chrome-extension://${DEVKIT}/popup.html?tabId=${tabId}`); await pop.waitForSelector('.perfil');
  ok((await pop.$$('.perfil')).length === 8 && !errD.length, '2) DevKit: el menú rápido carga con sus 8 perfiles, sin errores');

  // Tamper Dev: su interfaz conectada a la pagina de prueba
  const ui = await ctx.newPage(); const errT = []; const pedidos = [];
  ui.on('pageerror', e => errT.push(String(e)));
  ui.on('console', m => { if (m.type() === 'error') errT.push(m.text()); });
  ui.on('request', r => pedidos.push(r.url()));
  ui.on('requestfailed', r => errT.push('falló ' + r.url()));
  await ui.goto(`chrome-extension://${TAMPER}/ui/dist/ui/index.html?tabId=${tabId}`);
  await ui.waitForTimeout(2500);
  const raiz = await ui.evaluate(() => { const r = document.querySelector('app-root'); return { hijos: r ? r.children.length : -1, texto: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 80) }; });
  const es5 = pedidos.filter(u => /es5/.test(u));
  ok(raiz.hijos > 0 && !errT.length, `3) Tamper Dev: la interfaz arranca (app-root con ${raiz.hijos} elementos: "${raiz.texto}") sin errores${errT.length ? ': ' + errT.slice(0, 2).join(' / ') : ''}`);
  ok(es5.length === 0 && pedidos.some(u => /main-es2015/.test(u)), `4) Tamper Dev pide main-es2015 y ningún archivo es5 (${pedidos.length} pedidos)`);
  // Prueba real (Playwright tambien se conecta a cada pestana, asi que "attached" no sirve):
  // al recargar la pagina, Tamper Dev debe listar esa peticion en su interfaz.
  const antes = await ui.evaluate(() => document.body.innerText.includes('127.0.0.1'));
  await page.reload(); await ui.waitForTimeout(2000);
  const despues = await ui.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  const linea = (despues.match(/[^ ]*127\.0\.0\.1[^ ]*/) || [''])[0];
  ok(!antes && !!linea, `5) Tamper Dev ve las peticiones de la pestaña: al recargar aparece "${linea.slice(0, 60)}" en su lista`);
  await ui.screenshot({ path: TMP + '/tamper-incluida.png' });
  const lic = fs.existsSync(`${L}/${TAMPER}/LICENSE`) && fs.existsSync(`${L}/${TAMPER}/NOTICE`);
  ok(lic, '6) Tamper Dev lleva LICENSE (Apache 2.0) y NOTICE con el crédito');
  await ctx.close(); srv.close(); terminar('incluidas');
})().catch(romper);
