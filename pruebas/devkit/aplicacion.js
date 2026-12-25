// Panel Aplicacion: cookies, almacenamiento, service workers y borrar datos.
const { EXT, TMP, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http'); const fs = require('fs');
const appjs = `(async () => {
  document.cookie = 'tema=oscuro; path=/';
  localStorage.setItem('usuario', 'osmin'); localStorage.setItem('perfil', JSON.stringify({ edad: 25, pais: 'SV' }));
  sessionStorage.setItem('carrito', '3');
  await new Promise((ok) => { const q = indexedDB.open('tienda', 2);
    q.onupgradeneeded = () => { const bd = q.result; bd.createObjectStore('productos', { keyPath: 'id' }).createIndex('por_nombre', 'nombre'); bd.createObjectStore('ajustes'); };
    q.onsuccess = () => { const bd = q.result; const tx = bd.transaction(['productos', 'ajustes'], 'readwrite');
      tx.objectStore('productos').put({ id: 1, nombre: 'Café', precio: 2.5 }); tx.objectStore('productos').put({ id: 2, nombre: 'Pan', creado: new Date('2026-12-20T10:00:00Z') });
      tx.objectStore('productos').put({ id: 3, nombre: 'Leche', etiquetas: ['fría', 'lácteo'] }); tx.objectStore('ajustes').put('oscuro', 'modo');
      tx.oncomplete = () => { window.__bd = bd; ok(); }; }; });
  const c = await caches.open('cache-v1'); await c.put('/a.css', new Response('a')); await c.put('/b.js', new Response('b'));
  await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
  window.listo = true; })();`;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/app.js') { r.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' }); return r.end(appjs); }
  if (u === '/sw.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end("self.addEventListener('fetch', () => {});"); }
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': ['sesion=abc123; Path=/; HttpOnly', 'idioma=es; Path=/; Max-Age=3600'] });
  r.end('<!doctype html><title>Tienda de prueba</title><h1>Hola</h1><script src="/app.js"></script>');
});
const errores = [];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const ctx = await navegador(EXT, { deviceScaleFactor: 2 });
  const sw = ctx.serviceWorkers().find(w => w.url().startsWith('chrome-extension://')) || await ctx.waitForEvent('serviceworker', w => w.url().startsWith('chrome-extension://'));
  const extId = new URL(sw.url()).host;
  const page = await ctx.newPage(); page.on('pageerror', e => errores.push('pagina: ' + e));
  await page.goto(base + '/'); await page.waitForFunction(() => window.listo === true);
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({ url: b + '/*' }))[0].id, base);
  const dk = await ctx.newPage(); dk.on('pageerror', e => errores.push('devkit: ' + e));
  await dk.setViewportSize({ width: 412, height: 915 });
  await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`); await dk.waitForSelector('.perfil', { state: 'attached' });
  await dk.click('#tab-app');
  const fila = async (n) => { const d = `.dato[data-nombre="${n}"]`; if (!await dk.$(d + ' > [open]')) await dk.click(d + ' summary'); return d; };
  const esperarLista = async () => { await dk.waitForFunction(() => !document.querySelector('.app-cuerpo[aria-busy]') && document.querySelector('.app-cuerpo .encabezado')); };
  const seccion = async (id) => { await dk.click(`.chip[data-seccion="${id}"]`); await dk.waitForTimeout(150); await esperarLista(); };
  const enPagina = (f) => page.evaluate(f);
  const dobleClic = async (sel) => { await dk.click(sel); await dk.click(sel); await dk.waitForTimeout(300); await esperarLista(); };

  // 1) Cookies
  await esperarLista();
  let nombres = await dk.$$eval('.lista .dato', t => t.map(x => x.dataset.nombre));
  ok(['idioma', 'sesion', 'tema'].every(n => nombres.includes(n)), '1) cookies listadas: ' + nombres.join(', '));
  const marcas = await dk.$$eval('.dato[data-nombre="sesion"] .etiqueta', m => m.map(x => x.textContent));
  ok(marcas.includes('HttpOnly'), '1) la cookie HttpOnly "sesion" se ve (la página no puede verla): ' + marcas.join(', '));
  await dk.waitForTimeout(200); await dk.locator('body').screenshot({ path: TMP + '/app-cookies.png' });
  await fila('tema'); await dk.click('.dato[data-nombre="tema"] [data-accion="editar"]'); await dk.fill('.dato[data-nombre="tema"] textarea', 'claro');
  await dk.click('.dato[data-nombre="tema"] [data-accion="guardar"]'); await dk.waitForTimeout(300); await esperarLista();
  ok((await enPagina(() => document.cookie)).includes('tema=claro'), '1) editar: la página ahora ve tema=claro');
  await fila('idioma'); await dk.click('.dato[data-nombre="idioma"] [data-accion="borrar"]'); await dk.waitForTimeout(300); await esperarLista();
  ok(!(await enPagina(() => document.cookie)).includes('idioma='), '1) borrar: "idioma" desapareció');
  await dk.click('[data-accion="agregar"]'); await dk.fill('.formulario input[aria-label="Nombre"]', 'nueva'); await dk.fill('.formulario input[aria-label="Valor"]', 'x1');
  await dk.click('.formulario [data-accion="crear"]'); await dk.waitForTimeout(300); await esperarLista();
  ok((await enPagina(() => document.cookie)).includes('nueva=x1'), '1) crear: la página ve nueva=x1');

  // 2) Local Storage
  await seccion('local');
  nombres = await dk.$$eval('.lista .dato', t => t.map(x => x.dataset.nombre));
  ok(nombres.includes('usuario') && nombres.includes('perfil'), '2) localStorage: ' + nombres.join(', '));
  await fila('usuario'); await dk.click('.dato[data-nombre="usuario"] [data-accion="editar"]'); await dk.fill('.dato[data-nombre="usuario"] textarea', 'kiwi');
  await dk.click('.dato[data-nombre="usuario"] [data-accion="guardar"]'); await dk.waitForTimeout(300); await esperarLista();
  ok(await enPagina(() => localStorage.getItem('usuario')) === 'kiwi', '2) editar: usuario = kiwi en la página');
  await fila('perfil'); await dk.click('.dato[data-nombre="perfil"] [data-accion="borrar"]'); await dk.waitForTimeout(300); await esperarLista();
  await dk.click('[data-accion="agregar"]'); await dk.fill('.formulario input[aria-label="Clave"]', 'nuevo'); await dk.fill('.formulario textarea[aria-label="Valor"]', '1');
  await dk.click('.formulario [data-accion="crear"]'); await dk.waitForTimeout(300); await esperarLista();
  ok(JSON.stringify(await enPagina(() => Object.keys(localStorage).sort())) === '["nuevo","usuario"]', '2) borrar "perfil" y agregar "nuevo": ' + JSON.stringify(await enPagina(() => Object.keys(localStorage).sort())));

  // 3) Session Storage
  await seccion('sesion');
  ok((await dk.$$eval('.lista .dato', t => t.map(x => x.dataset.nombre))).includes('carrito'), '3) sessionStorage: carrito');
  await fila('carrito'); await dk.click('.dato[data-nombre="carrito"] [data-accion="borrar"]'); await dk.waitForTimeout(300); await esperarLista();
  ok(await enPagina(() => sessionStorage.length) === 0, '3) borrar: sessionStorage vacío en la página');

  // 4) IndexedDB
  await seccion('indexeddb');
  const tiendas = await dk.$$eval('.tarjeta[data-nombre="tienda"] .tienda', t => t.map(x => x.dataset.nombre + ':' + x.querySelector('.etiqueta').textContent));
  ok(tiendas.join(',') === 'ajustes:1 registro,productos:3 registros', '4) IndexedDB "tienda": ' + tiendas.join(', '));
  await dk.click('.tienda[data-nombre="productos"] [data-accion="ver"]'); await dk.waitForSelector('.tienda[data-nombre="productos"] .registro');
  const regs = await dk.$$eval('.tienda[data-nombre="productos"] .registro', r => r.map(x => x.querySelector('.valor').textContent));
  console.log('   registro 3 tal cual:', regs[2]); ok(regs.length === 3 && regs.some(v => v.includes('Date(2026-12-20T10:00:00.000Z)')) && regs.some(v => v.includes('"fría"')), '4) registros con fecha y lista: ' + regs[1]);
  await dk.waitForTimeout(200); await dk.locator('body').screenshot({ path: TMP + '/app-indexeddb.png' });
  await dk.click('.tienda[data-nombre="productos"] .registro[data-clave="2"] [data-accion="borrar-registro"]'); await dk.waitForTimeout(400); await esperarLista();
  const quedan = await enPagina(() => new Promise(ok => { const st = window.__bd.transaction('productos').objectStore('productos'); const c = st.getAllKeys(); c.onsuccess = () => ok(c.result); }));
  ok(JSON.stringify(quedan) === '[1,3]', '4) borrar registro 2: quedan ' + JSON.stringify(quedan));
  await dobleClic('.tienda[data-nombre="ajustes"] [data-accion="vaciar"]');
  const ajustes = await enPagina(() => new Promise(ok => { const c = window.__bd.transaction('ajustes').objectStore('ajustes').count(); c.onsuccess = () => ok(c.result); }));
  ok(ajustes === 0, '4) vaciar "ajustes" (con doble toque): ' + ajustes + ' registros');

  // 5) Cache Storage
  await seccion('cache');
  await dk.click('.tarjeta[data-nombre="cache-v1"] [data-accion="ver"]'); await dk.waitForSelector('.tarjeta[data-nombre="cache-v1"] .registro');
  ok((await dk.$$('.tarjeta[data-nombre="cache-v1"] .registro')).length === 2, '5) cache-v1 con 2 entradas');
  await dk.click('.tarjeta[data-nombre="cache-v1"] .registro [data-accion="borrar-registro"]'); await dk.waitForTimeout(400);
  ok(await enPagina(async () => (await (await caches.open('cache-v1')).keys()).length) === 1, '5) borrar entrada: queda 1');

  // 6) Service workers
  await seccion('sw');
  ok((await dk.$$('.lista .tarjeta')).length === 1, '6) un service worker listado');
  await dobleClic('.lista .tarjeta [data-accion="desregistrar"]');
  ok(await enPagina(async () => (await navigator.serviceWorker.getRegistrations()).length) === 0, '6) desregistrar: la página ya no tiene service workers');

  // 7) Almacenamiento y borrar datos del sitio
  await seccion('uso');
  ok((await dk.textContent('.uso')).includes('usados'), '7) uso: ' + (await dk.textContent('.uso'))); await dk.waitForTimeout(200); await dk.locator('body').screenshot({ path: TMP + '/app-uso.png' });
  await dk.uncheck('#panel-app .opcion input');
  await enPagina(() => window.__bd.close());
  await dobleClic('[data-accion="borrar-datos-del-sitio"]');
  await dk.waitForTimeout(800);
  const despues = await enPagina(async () => ({ cookies: document.cookie, local: localStorage.length, sesion: sessionStorage.length, bds: (await indexedDB.databases()).length, caches: (await caches.keys()).length }));
  const httpOnly = await sw.evaluate(async ([t, b]) => (await chrome.debugger.sendCommand({ tabId: t }, 'Network.getCookies', { urls: [b + '/'] })).cookies.length, [tabId, base]);
  ok(despues.cookies === '' && httpOnly === 0 && despues.local === 0 && despues.sesion === 0 && despues.bds === 0 && despues.caches === 0, '7) borrar datos del sitio: ' + JSON.stringify({ ...despues, cookiesTotales: httpOnly }));
  ok(errores.length === 0, 'errores de JavaScript: ' + (errores.length ? errores.join(' / ') : 'ninguno'));
  await ctx.close(); srv.close(); terminar('aplicacion');
})().catch(romper);
