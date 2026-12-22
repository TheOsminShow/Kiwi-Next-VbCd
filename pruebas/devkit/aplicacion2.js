// Aplicacion, secciones nuevas al estilo F12: manifiesto, marcos (con iframe de
// otro sitio), atras/adelante (bfcache), ver contenido de la cache, saltar SW y buscador.
const { EXT, TMP, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http'); const fs = require('fs'); const path = require('path');
let puerto;
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; const h = q.headers.host || '';
  if (u === '/m.json') { r.writeHead(200, { 'Content-Type': 'application/manifest+json' }); return r.end(JSON.stringify({ name: 'Tienda Kiwi', short_name: 'Tienda', description: 'Prueba', start_url: '/', scope: '/', display: 'standalone', theme_color: '#2F7FD6', background_color: '#ffffff', icons: [{ src: '/icono.png', sizes: '192x192', type: 'image/png', purpose: 'any' }] })); }
  if (u === '/icono.png') { r.writeHead(200, { 'Content-Type': 'image/png' }); return r.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')); }
  if (u === '/sw.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end("self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim())); self.addEventListener('fetch', e => { if (e.request.url.includes('/porsw')) e.respondWith(new Response('lo dio el SW')); });"); }
  if (u === '/porsw') { r.writeHead(200, { 'Content-Type': 'text/plain' }); return r.end('lo dio la red'); }
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  if (h.startsWith('otro.')) return r.end('<!doctype html><title>marco ajeno</title><h1>iframe</h1>');
  r.end(`<!doctype html><title>Tienda de prueba</title><link rel="manifest" href="/m.json"><h1>Hola</h1>
    <iframe name="anuncios" src="http://otro.prueba:${puerto}/marco"></iframe>
    <script>(async () => { const c = await caches.open('estaticos'); await c.put('/css', new Response('/* hola desde la cache */ body{color:green}', { headers: { 'Content-Type': 'text/css' } }));
      await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; window.listo = 1; })();</script>`);
});
const errores = [];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); puerto = srv.address().port; const base = `http://tienda.prueba:${puerto}`;
  const seguro = `--unsafely-treat-insecure-origin-as-secure=http://tienda.prueba:${puerto},http://otro.prueba:${puerto}`;
  const ctx = await navegador(EXT, { deviceScaleFactor: 2 }, ['--host-resolver-rules=MAP *.prueba 127.0.0.1', '--site-per-process', '--no-proxy-server', seguro]);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker'); const extId = new URL(sw.url()).host;
  const page = await ctx.newPage(); await page.goto(base + '/'); await page.waitForFunction(() => window.listo);
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({})).find(t => t.url.startsWith(b)).id, base);
  const dk = await ctx.newPage(); dk.on('pageerror', e => errores.push('devkit: ' + e)); await dk.setViewportSize({ width: 412, height: 915 });
  await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`); await dk.waitForFunction(() => document.getElementById('conexion').classList.contains('si'));
  await dk.click('#tab-app'); await dk.waitForSelector('.menu-app');
  await dk.evaluate(() => { const real = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (t) => { globalThis.copiadoApp = t; return real(t).catch(() => {}); }; });
  const seccion = async (id) => { await dk.click(`.chip[data-seccion="${id}"]`); await dk.waitForFunction(() => !document.querySelector('.app-cuerpo[aria-busy]') && document.querySelector('.app-cuerpo .encabezado')); await dk.waitForTimeout(120); };
  const enPagina = (f) => page.evaluate(f);

  // 1) Manifiesto
  await seccion('manifiesto'); let t = await dk.textContent('#panel-app');
  ok(t.includes('Tienda Kiwi') && t.includes('standalone') && t.includes('¿Se puede instalar?'), '1) manifiesto: nombre, cómo se ve y sección de instalación');
  ok((await dk.$$('.iconos-app img')).length === 1 && t.includes('#2F7FD6'), '1) muestra el icono y el color del tema');
  await dk.screenshot({ path: TMP + '/app-manifiesto.png', fullPage: true });

  // 2) Marcos
  await seccion('marcos'); const marcos = await dk.$$eval('#panel-app .lista > .tarjeta', x => x.map(y => y.querySelector('strong').textContent + (y.textContent.includes('De otro sitio') ? ' [otro]' : '')));
  ok(marcos.length === 2 && marcos[0] === 'Página principal' && marcos[1].includes('[otro]'), '2) marcos: principal + iframe de otro sitio: ' + marcos.join(', '));
  ok((await dk.textContent('#panel-app')).includes('otro.prueba'), '2) muestra la URL del iframe'); await dk.screenshot({ path: TMP + '/app-marcos.png', fullPage: true });

  // 3) Cache Storage: ver contenido
  await seccion('cache'); await dk.click('.tarjeta[data-nombre="estaticos"] [data-accion="ver"]'); await dk.waitForSelector('.registro'); await dk.click('[data-accion="ver-contenido"]'); await dk.waitForSelector('.contenido-cache .codigo');
  ok((await dk.textContent('.contenido-cache')).includes('hola desde la cache') && (await dk.textContent('.contenido-cache')).includes('text/css'), '3) ver el contenido guardado en la caché, con colores');
  await dk.screenshot({ path: TMP + '/app-cache.png', fullPage: true });

  // 4) Service workers: saltarlos
  await seccion('sw'); ok((await enPagina(async () => (await (await fetch('/porsw')).text()))) === 'lo dio el SW', '4) antes: el service worker responde');
  await dk.click('#saltar-sw'); await dk.waitForFunction(() => document.getElementById('aviso').textContent.includes('sin pasar'));
  ok((await enPagina(async () => (await (await fetch('/porsw?2')).text()))) === 'lo dio la red', '4) con "saltarlos" la respuesta llega de la red'); await dk.click('#saltar-sw'); await dk.waitForTimeout(100);

  // 5) Atras/adelante (bfcache)
  await seccion('atras'); await dk.click('#probar-atras'); await dk.waitForSelector('#resultado-atras', { timeout: 16000 });
  ok(/Funciona|No se guardó/.test(await dk.textContent('#resultado-atras')), '5) atrás/adelante da un veredicto: ' + await dk.textContent('#resultado-atras'));
  ok(await page.evaluate(() => document.querySelector('h1')?.textContent) === 'Hola', '5) la página volvió a su lugar después de la prueba'); await dk.screenshot({ path: TMP + '/app-atras.png', fullPage: true });

  // 6) Copiar todo el Local Storage y buscador
  await enPagina(() => { for (let i = 0; i < 8; i++) localStorage.setItem('clave' + i, 'valor' + i); });
  await seccion('local'); await dk.click('[data-accion="copiar-todas"]'); await dk.waitForTimeout(100);
  const copiado = await dk.evaluate(() => globalThis.copiadoApp);
  ok(copiado && JSON.parse(copiado).clave3 === 'valor3', '6) "Copiar todo" del Local Storage da un JSON con todo');
  await dk.fill('.buscar-lista', 'clave5'); await dk.waitForTimeout(150); ok((await dk.$$('#panel-app .lista > li:not([hidden])')).length === 1, '6) el buscador deja solo lo que coincide');

  if (process.env.CAPTURAS) for (const f of fs.readdirSync(TMP)) if (f.endsWith('.png')) fs.copyFileSync(path.join(TMP, f), path.join(process.env.CAPTURAS, f));
  ok(errores.length === 0, 'errores de JavaScript: ' + (errores.length ? errores.join(' / ') : 'ninguno'));
  await ctx.close(); srv.close(); terminar('aplicacion2');
})().catch(romper);
