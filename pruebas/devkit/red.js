// Panel Red: perfiles de velocidad, menu rapido y lista de peticiones.
const { EXT, TMP, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http'); const fs = require('fs');
const img = Buffer.alloc(100 * 1024, 7);
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/grande.js') { r.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); return r.end('//' + 'x'.repeat(100 * 1024)); }
  if (u === '/archivo') { r.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' }); return r.end(img); }
  if (u === '/app.css') { r.writeHead(200, { 'Content-Type': 'text/css' }); return r.end('body{font-family:sans-serif}'); }
  if (u === '/app.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end('window.listo=1'); }
  if (u === '/falta') { r.writeHead(404); return r.end('no'); }
  r.writeHead(200, { 'Content-Type': 'text/html' });
  r.end('<!doctype html><title>Tienda de prueba</title><link rel=stylesheet href=/app.css><script src=/app.js></script><h1>Hola</h1><script src="/grande.js?1"></script><img src="/falta">');
});
const errores = [];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const ctx = await navegador(EXT);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
  const extId = new URL(sw.url()).host;
  const page = await ctx.newPage(); page.on('pageerror', e => errores.push('pagina: ' + e));
  await page.goto(base + '/');
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({ url: b + '/*' }))[0].id, base);
  const conectada = () => sw.evaluate(async (t) => { try { await chrome.debugger.sendCommand({ tabId: t }, 'Runtime.evaluate', { expression: '1' }); return true; } catch (e) { return false; } }, tabId);
  const medir = () => page.evaluate(async () => { const t = performance.now(); try { await (await fetch('/archivo?' + Math.random(), { cache: 'no-store' })).arrayBuffer(); return Math.round(performance.now() - t); } catch (e) { return 'falla'; } });

  // A) los 8 perfiles
  const t = {}; t['sin-modificacion'] = await medir();
  for (const id of ['5g', '4g-rapido', '4g-lento', '3g-rapido', '3g-lento', '2g', 'sin-conexion']) {
    await sw.evaluate(([tab, i]) => globalThis.kiwiDevKit.aplicar(tab, i), [tabId, id]); t[id] = await medir();
  }
  await sw.evaluate(([tab]) => globalThis.kiwiDevKit.aplicar(tab, 'sin-modificacion'), [tabId]);
  t['de vuelta'] = await medir();
  console.log('A) 100 KB por perfil (ms):', JSON.stringify(t));
  const orden = ['5g', '4g-rapido', '4g-lento', '3g-rapido', '3g-lento', '2g'].map(k => t[k]);
  ok(orden.every((v, i) => i === 0 || v > orden[i - 1]), 'A) cada perfil es más lento que el anterior');
  ok(t['sin-conexion'] === 'falla', 'A) sin conexión: la descarga falla');
  ok(t['de vuelta'] < 100, 'A) sin modificación vuelve a la velocidad real');
  ok(!(await conectada()), 'A) sin perfil y sin DevKit abierto: suelta la página');

  // B) menu rapido
  const pop = await ctx.newPage(); pop.on('pageerror', e => errores.push('popup: ' + e));
  await pop.goto(`chrome-extension://${extId}/popup.html?tabId=${tabId}`);
  await pop.waitForSelector('#perfiles .perfil');
  const nombres = await pop.$$eval('#perfiles .perfil span', s => s.map(x => x.textContent));
  ok(nombres.length === 8, 'B) menú con 8 perfiles: ' + nombres.join(' | '));
  await pop.setViewportSize({ width: 320, height: 760 });
  await pop.screenshot({ path: TMP + '/menu.png' });
  const recarga = page.waitForEvent('load');
  await pop.click('#perfiles .perfil[data-id="3g-lento"]'); await recarga;
  const insignia = await sw.evaluate((tab) => chrome.action.getBadgeText({ tabId: tab }), tabId);
  ok(insignia === '3G', 'B) al elegir 3G Lento recarga la página y la insignia dice ' + JSON.stringify(insignia));
  const nueva = ctx.waitForEvent('page'); await pop.click('#abrir'); const dk = await nueva;
  ok(dk.url().startsWith(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`), 'B) "Abrir DevKit" abre la pestaña del DevKit');

  // C) pestana del DevKit
  dk.on('pageerror', e => errores.push('devkit: ' + e));
  await dk.setViewportSize({ width: 412, height: 915 });
  await dk.waitForSelector('#perfiles .perfil[aria-checked="true"]', { state: 'attached' });
  ok((await dk.textContent('#velocidad-actual')).startsWith('3G Lento'), 'C) la lista de velocidades va plegada y dice cuál está activa');
  await dk.click('#velocidad > summary');
  ok(await dk.textContent('#titulo') === 'Tienda de prueba', 'C) muestra el título de la página revisada');
  ok(await dk.getAttribute('#perfiles .perfil[aria-checked="true"]', 'data-id') === '3g-lento', 'C) marca el perfil activo (3G Lento)');
  const cargaLenta = page.waitForEvent('load'); await dk.click('#recargar'); await cargaLenta; await dk.waitForTimeout(400);
  const lento = await dk.evaluate(() => ({ ...globalThis.kiwiDevKitPagina.tiempos(), n: globalThis.kiwiDevKitPagina.peticiones().length, img: globalThis.kiwiDevKitPagina.peticiones().find(r => r.url.includes('/grande.js')), falta: globalThis.kiwiDevKitPagina.peticiones().find(r => r.url.includes('/falta')) }));
  ok(lento.carga > 2, `C) con 3G Lento la carga tarda ${lento.carga.toFixed(2)} s (DOMContentLoaded ${lento.dcl.toFixed(2)} s)`);
  ok(lento.n >= 5 && lento.img && lento.img.tamano > 100000, `C) lista ${lento.n} peticiones; el script grande pesa ${lento.img && lento.img.tamano} B`);
  ok(lento.falta && lento.falta.estado === 404, 'C) marca el 404');
  const resumen = await dk.$$eval('#resumen dd', d => d.map(x => x.textContent).join(' | '));
  console.log('   resumen en pantalla:', resumen);
  await dk.screenshot({ path: TMP + '/devkit.png', fullPage: true });
  await dk.click('#velocidad > summary'); await dk.click('#perfiles .perfil[data-id="sin-modificacion"]'); await dk.waitForTimeout(200);
  const cargaRapida = page.waitForEvent('load'); await dk.click('#recargar'); await cargaRapida; await dk.waitForTimeout(300);
  const rapido = await dk.evaluate(() => globalThis.kiwiDevKitPagina.tiempos());
  ok(rapido.carga < 0.5, `C) sin modificación la carga baja a ${Math.round(rapido.carga * 1000)} ms`);
  ok(await conectada(), 'C) con el DevKit abierto sigue conectada aunque no haya perfil');

  // D) cerrar el DevKit suelta la pagina
  await dk.close(); await page.waitForTimeout(1200);
  ok(!(await conectada()), 'D) al cerrar el DevKit, suelta la página (se quita el aviso de depuración)');
  ok(errores.length === 0, 'errores de JavaScript: ' + (errores.length ? errores.join(' / ') : 'ninguno'));
  await ctx.close(); srv.close(); terminar('red');
})().catch(romper);
