// Panel Red, detalle: encabezados reales, cookies, carga, respuesta, tiempos,
// redirecciones, iframes de otro sitio, WebSocket, filtros, cURL y HAR.
const { EXT, TMP, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http'); const crypto = require('crypto'); const { execFile } = require('child_process'); const fs = require('fs'); const path = require('path');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let puerto; const recibidas = [];
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'); const h = q.headers.host || '';
  if (u.pathname === '/api/pedido') { let b = ''; q.on('data', d => b += d); q.on('end', () => { recibidas.push({ metodo: q.method, url: q.url, cookie: q.headers.cookie || '', mio: q.headers['x-mio'] || '', cuerpo: b });
    r.writeHead(201, { 'Content-Type': 'application/json', 'X-Prueba': 'servidor', 'Set-Cookie': ['carrito=5; Path=/; HttpOnly', 'mala=1; Domain=ajeno.com; Path=/'], 'Server-Timing': 'bd;desc="Base de datos";dur=12' }); r.end('{"ok":true,"id":7}'); }); return; }
  if (u.pathname === '/formulario') { q.resume(); r.writeHead(200, { 'Content-Type': 'text/plain' }); return r.end('listo'); }
  if (u.pathname === '/viejo') { r.writeHead(302, { Location: '/nuevo.txt', 'Set-Cookie': 'salto=1; Path=/' }); return r.end(); }
  if (u.pathname === '/nuevo.txt') { r.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); return r.end('llegué'); }
  if (u.pathname === '/foto.png') { r.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=600' }); return r.end(PNG); }
  if (u.pathname === '/lento') { setTimeout(() => { r.writeHead(200, { 'Content-Type': 'text/plain' }); r.end('x'); }, 250); return; }
  if (u.pathname === '/falta.css') { r.writeHead(404, { 'Content-Type': 'text/css' }); return r.end(''); }
  if (u.pathname === '/dato') { r.writeHead(200, { 'Content-Type': 'application/json' }); return r.end('{"deMarco":true}'); }
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': ['sesion=abc123; Path=/; HttpOnly', 'estricta=9; Path=/privado'] });
  if (h.startsWith('otro.')) return r.end('<!doctype html><title>marco</title><script>setTimeout(() => fetch("/dato?marco=1"), 400)</script>');
  r.end(`<!doctype html><title>Tienda de prueba</title><link rel=stylesheet href=/falta.css><h1>Hola</h1><img src=/foto.png><iframe src="http://otro.prueba:${puerto}/marco"></iframe><script>
    async function pedir() { await fetch('/api/pedido?orden=1&vacio=', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Mio': "it's" }, body: JSON.stringify({ producto: 'Café', n: 2 }) });
      await fetch('/formulario', { method: 'POST', body: new URLSearchParams({ nombre: 'Kiwi NXT', a: 'b&c' }) }); await fetch('/viejo'); await fetch('/lento');
      const ws = new WebSocket('ws://' + location.host + '/chat'); ws.onopen = () => ws.send('hola <b>servidor</b>'); ws.onmessage = () => { window.listo = 1; }; }
    pedir();</script>`);
});
srv.on('upgrade', (q, s) => { // WebSocket minimo: saluda y repite nada mas
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  s.on('error', () => {}); s.once('data', () => { const t = Buffer.from('respuesta'); s.write(Buffer.concat([Buffer.from([0x81, t.length]), t])); });
});
const errores = [];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); puerto = srv.address().port; const base = `http://tienda.prueba:${puerto}`;
  const ctx = await navegador(EXT, { deviceScaleFactor: 2 }, ['--host-resolver-rules=MAP *.prueba 127.0.0.1', '--site-per-process', '--no-proxy-server']);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker'); const extId = new URL(sw.url()).host;
  const page = await ctx.newPage(); await page.goto(base + '/'); await page.waitForFunction(() => window.listo);
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({})).find(t => t.url.startsWith(b)).id, base);
  const dk = await ctx.newPage(); dk.on('pageerror', e => errores.push('devkit: ' + e)); dk.on('console', m => { if (m.type() === 'error') errores.push('consola: ' + m.text()); });
  await dk.setViewportSize({ width: 412, height: 915 });
  await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`); await dk.waitForFunction(() => document.getElementById('conexion').classList.contains('si'));
  const datos = () => dk.evaluate(() => kiwiDevKitPagina.peticiones().map(r => ({ url: r.url, metodo: r.metodo, estado: r.estado, tipo: r.tipo, fin: !!r.fin, error: r.error, sesion: r.sesion, redirige: r.redirige, extra: !!r.extraPeticion, clave: r.clave, mensajes: r.mensajes.length })));
  // Recarga y espera a la pagina NUEVA: la vieja ya tiene listo = 1, asi que se borra antes. Despues espera
  // a que terminen todas, con la del iframe (sale 400 ms tarde) incluida. Si alguna no termina, lo dice el ok().
  const recargar = async (marcos = 1) => {
    await page.evaluate(() => { window.listo = 0; }); await dk.click('#recargar'); await page.waitForFunction(() => window.listo);
    await dk.waitForFunction((n) => { const l = kiwiDevKitPagina.peticiones(); return l.filter(r => r.fin && r.url.includes('/dato?marco=1')).length >= n && l.every(r => r.fin || r.tipo === 'WebSocket'); }, marcos, { timeout: 10000 }).catch(() => {});
    await dk.waitForTimeout(300);
  };
  await recargar(); let ps = await datos(); const de = (t) => ps.find(p => p.url.includes(t));
  const abrir = async (t) => { await dk.click(`#peticiones li[data-clave="${de(t).clave}"] .fila-pet`); await dk.waitForSelector('#detalle-nombre'); };
  const vista = async (v) => { await dk.click(`[data-vista="${v}"][role="tab"]`); await dk.waitForSelector(`.detalle-cuerpo[data-vista="${v}"]`); return dk.textContent('.detalle-cuerpo'); };
  const cerrar = () => dk.click('#cerrar-detalle');
  const opciones = async () => { if (!await dk.$('#opciones-red[open]')) await dk.click('#opciones-red > summary'); };

  // 1) Lista
  ok(ps.length >= 10 && ps.every(p => p.fin || p.tipo === 'WebSocket'), `1) lista ${ps.length} peticiones y todas terminan`);
  ok(de('/viejo') && de('/viejo').estado === 302 && de('/viejo').redirige.endsWith('/nuevo.txt') && de('/nuevo.txt').estado === 200, '1) la redirección sale como dos renglones: 302 y 200');
  ok(de('/falta.css').estado === 404 && (await dk.textContent(`#peticiones li[data-clave="${de('/falta.css').clave}"] .estado`)) === '404', '1) un CSS que no existe dice 404');
  ok(de('marco=1') && !!de('marco=1').sesion, '1) se ve la petición que hizo un iframe de otro sitio');
  await dk.screenshot({ path: TMP + '/red-lista.png' });
  const ancho = await dk.evaluate(() => document.documentElement.scrollWidth); ok(ancho <= 412, '1) sin desborde a los lados en 412 px: ' + ancho);

  // 2) Encabezados
  await abrir('/api/pedido'); let t = await vista('encabezados');
  ok(t.includes('201') && t.includes('X-Prueba') && t.includes('servidor'), '2) encabezados de respuesta y estado 201');
  ok(/x-mio/i.test(t) && t.includes("it's"), '2) encabezados de petición, también el propio (X-Mio)');
  ok(await dk.$eval('.pares [data-clave="Cookie"] dd', e => e.textContent).then(c => c.includes('sesion=abc123')), '2) se ve el encabezado Cookie real, con la HttpOnly');
  ok(t.includes('Quién la pidió') && t.includes('pedir'), '2) dice qué función la pidió');
  await dk.screenshot({ path: TMP + '/red-encabezados.png' });

  // 3) Cookies
  t = await vista('cookies'); const enviadas = await dk.$$eval('.detalle-cuerpo .tarjeta:not(.apagada)', x => x.map(y => y.dataset.nombre));
  ok(enviadas.includes('sesion') && enviadas.includes('carrito'), '3) cookies enviadas y recibidas: ' + enviadas.join(', '));
  ok(t.includes('No se usó: ') && t.includes('dominio no válido'), '3) la cookie rechazada dice por qué');
  await dk.click('#ver-no-enviadas'); await dk.waitForTimeout(100); t = await dk.textContent('.detalle-cuerpo');
  ok(t.includes('estricta') && t.includes('su ruta no coincide'), '3) las que no se mandaron dicen por qué');
  await dk.screenshot({ path: TMP + '/red-cookies.png' });

  // 4) Carga y respuesta
  t = await vista('carga'); ok(t.includes('orden') && t.includes('(vacío)') && t.includes('"producto"') && t.includes('Café'), '4) parámetros de la URL y JSON enviado, con acentos');
  t = await vista('respuesta'); await dk.waitForSelector('.detalle-cuerpo .codigo'); ok((await dk.textContent('.detalle-cuerpo .texto')) === '{\n  "ok": true,\n  "id": 7\n}', '4) respuesta JSON con formato');
  await dk.click('#formatear-respuesta'); await dk.waitForTimeout(100); ok((await dk.textContent('.detalle-cuerpo .texto')) === '{"ok":true,"id":7}', '4) sin formato queda tal cual llegó');
  t = await vista('tiempos'); ok(t.includes('Esperar al servidor') && t.includes('Base de datos') && t.includes('12 ms'), '4) tiempos y Server-Timing');
  await cerrar(); await abrir('/formulario'); t = await vista('carga'); ok(t.includes('Formulario (2)') && t.includes('b&c'), '4) formulario separado por campos');
  await cerrar(); await abrir('/lento'); await vista('tiempos'); const espera = await dk.$eval('[data-fase="espera"] .ms', e => parseInt(e.textContent)); ok(espera >= 240 && espera < 600, `4) la espera de /lento (250 ms) mide ${espera} ms`);
  await cerrar(); await abrir('/foto.png'); await vista('respuesta'); await dk.waitForSelector('.detalle-cuerpo img'); ok(await dk.$eval('.detalle-cuerpo img', i => i.decode().then(() => i.naturalWidth)) === 1, '4) las imágenes se ven');
  await cerrar(); await abrir('marco=1'); await vista('respuesta'); await dk.waitForSelector('.detalle-cuerpo .codigo'); ok((await dk.textContent('.detalle-cuerpo .texto')).includes('deMarco'), '4) respuesta del iframe de otro sitio');
  await cerrar(); await abrir('/viejo'); ok((await vista('respuesta')).includes('redirección'), '4) la redirección avisa que no trae contenido');
  await cerrar(); await abrir('/chat'); t = await vista('mensajes'); ok(t.includes('hola <b>servidor</b>') && t.includes('respuesta') && await dk.$('.mensajes b') === null, '4) mensajes del WebSocket, sin ejecutar su HTML');

  // 5) cURL: se corre de verdad y el servidor recibe lo mismo
  await cerrar(); const i = ps.findIndex(p => p.url.includes('/api/pedido')); const curl = await dk.evaluate((n) => kiwiDevKitPagina.curl(kiwiDevKitPagina.peticiones()[n]), i);
  const antes = recibidas.length; await new Promise((f) => execFile('bash', ['-c', curl + ` --noproxy '*' --resolve 'tienda.prueba:${puerto}:127.0.0.1' -s`], { timeout: 8000 }, f));
  const original = recibidas[antes - 1]; ok(recibidas.length === antes + 1 && JSON.stringify(recibidas[antes]) === JSON.stringify(original), '5) el cURL copiado repite la petición igual: ' + JSON.stringify(recibidas[antes]));
  // La página escribe el cuerpo y los encabezados. Pegado en una terminal, un Ctrl+C, un Escape, un tabulador o un "!" se obedece
  // antes de que bash mire las comillas, y con otro idioma también una tilde. Por eso el comando lleva solo ASCII visible, sin "!".
  await page.evaluate(() => fetch('/api/pedido', { method: 'POST', headers: { 'X-Mio': "it's !! \\" }, body: 'a\x03\n\x1b[201~\t\x7f\x9b !! Café £1 🥝7 \\\' "$(id)" `id`\r\nfin\\' }));
  await dk.waitForFunction(() => { const r = kiwiDevKitPagina.peticiones().at(-1); return r.url.endsWith('/api/pedido') && r.fin && r.extraPeticion; }); ps = await datos();
  const raro = await dk.evaluate(() => kiwiDevKitPagina.curl(kiwiDevKitPagina.peticiones().at(-1))); const van = recibidas.length;
  ok(raro.split(' \\\n').every((l) => /^[ -~]+$/.test(l)) && !raro.includes('!'), '5) el cURL no lleva caracteres de control, "!" ni nada fuera de ASCII: ' + JSON.stringify(raro.slice(raro.indexOf('--data-raw'))));
  await new Promise((f) => execFile('bash', ['-c', raro + ` --noproxy '*' --resolve 'tienda.prueba:${puerto}:127.0.0.1' -s`], { timeout: 8000 }, f));
  ok(recibidas.length === van + 1 && recibidas[van - 1].cuerpo.startsWith('a\x03\n\x1b') && JSON.stringify(recibidas[van]) === JSON.stringify(recibidas[van - 1]), '5) y el servidor recibe esos caracteres igual: ' + JSON.stringify(recibidas[van]));

  // Para curl, [1-40] y {a,b} en la dirección son muchas peticiones, y una cookie sin "=" o con "@" es el nombre de un archivo.
  // La dirección y la cookie las elige la página. El cURL hace una sola petición, igual a la del navegador, y no lee archivos.
  const carpeta = fs.mkdtempSync(path.join(TMP, 'curl-')); for (const n of ['galleta', 'a=1']) fs.writeFileSync(path.join(carpeta, n), 'Set-Cookie: dentro=del-archivo\n');
  for (const [cookie, ruta] of [['galleta', '/api/pedido?filtro[nombre]=x&n=[1-40]&t={uno,dos}'], ['@a=1', '/api/pedido?c=]{']]) {
    await ctx.clearCookies(); await page.evaluate(([c, r]) => { document.cookie = c; return fetch(r); }, [cookie, ruta]);
    await dk.waitForFunction((fin) => { const r = kiwiDevKitPagina.peticiones().at(-1); return r.url.endsWith(fin) && r.fin && r.extraPeticion; }, new URL(ruta, 'http://x').search);
    const orden = await dk.evaluate(() => kiwiDevKitPagina.curl(kiwiDevKitPagina.peticiones().at(-1))); const n = recibidas.length; const mia = JSON.stringify(recibidas[n - 1]);
    await new Promise((f) => execFile('bash', ['-c', orden + ` --noproxy '*' --resolve 'tienda.prueba:${puerto}:127.0.0.1' -s`], { timeout: 8000, cwd: carpeta }, f));
    ok(mia.includes(cookie) && recibidas.length === n + 1 && JSON.stringify(recibidas[n]) === mia, `5) cURL con "${ruta}" y la cookie "${cookie}": una sola petición, igual (llegaron ${recibidas.length - n}; ${JSON.stringify(recibidas[n])})`);
  }
  ps = await datos();

  // 6) HAR
  const har = await dk.evaluate(() => [JSON.stringify(kiwiDevKitPagina.har(false)), JSON.stringify(kiwiDevKitPagina.har(true))]);
  ok(!har[0].includes('abc123') && !har[0].includes('producto') && har[1].includes('abc123'), '6) el HAR sale sin cookies ni datos, salvo que se pidan');
  const h = JSON.parse(har[0]).log; ok(h.version === '1.2' && h.entries.length === ps.filter(p => p.url.startsWith('http')).length && h.entries.every(e => !isNaN(Date.parse(e.startedDateTime)) && e.time >= 0 && ['send', 'wait', 'receive'].every(k => e.timings[k] >= 0)), `6) HAR 1.2 con ${h.entries.length} entradas`);

  // 7) Filtros, orden, sin cache, conservar
  const visibles = () => dk.$$eval('#peticiones li:not([hidden]) .nombre', x => x.map(y => y.textContent)); const chip = async (g) => { await dk.click(`.chip[data-grupo="${g}"]`); await dk.waitForTimeout(250); };
  await chip('xhr'); let v = await visibles(); ok(v.some(x => x.startsWith('pedido')) && !v.some(x => x.includes('foto')), '7) filtro Fetch/XHR: ' + v.join(', '));
  await chip('mal'); v = await visibles(); ok(v.length >= 1 && v.some(x => x.includes('falta.css')) && !v.some(x => x.startsWith('pedido')), '7) filtro Con error: ' + v.join(', '));
  await chip('todo'); await dk.fill('#filtro', 'prueba -foto'); await dk.waitForTimeout(250); v = await visibles(); ok(v.length > 3 && !v.some(x => x.includes('foto')), '7) "-foto" la quita de la lista'); ok((await dk.textContent('#r-peticiones')).includes(' de '), '7) el resumen cuenta lo visible: ' + await dk.textContent('#r-peticiones'));
  // Se compara con lo que tardó cada una de verdad: en una máquina cargada, otra petición puede tardar más que /lento.
  const enPantalla = () => dk.evaluate(() => { const p = new Map(kiwiDevKitPagina.peticiones().map(r => [r.clave, r])); return [...document.querySelectorAll('#peticiones li:not([hidden])')].map(li => { const r = p.get(li.dataset.clave); return { clave: r.clave, ms: r.fin ? (r.fin - r.inicio) * 1000 : 0, texto: `${r.url.split('/').pop() || '/'} ${Math.round(r.fin ? (r.fin - r.inicio) * 1000 : 0)}` }; }); });
  await dk.fill('#filtro', ''); await dk.waitForTimeout(250); const llegada = await enPantalla(); await opciones(); await dk.selectOption('#orden', 'tiempo'); await dk.waitForTimeout(250); const lentas = await enPantalla();
  ok(lentas.length === llegada.length && lentas.every((x, i) => !i || lentas[i - 1].ms >= x.ms) && lentas.some((x, i) => x.clave !== llegada[i].clave), '7) "Más lentas" va de la que más tardó a la que menos (ms): ' + lentas.map(x => x.texto).join(', ')); await dk.selectOption('#orden', 'llegada');
  await page.evaluate(() => fetch('/foto.png')); await dk.waitForTimeout(300); ps = await datos(); const desdeCache = await dk.evaluate(() => kiwiDevKitPagina.peticiones().filter(r => r.url.endsWith('/foto.png')).pop().cache); ok(!!desdeCache, '7) una imagen repetida sale de la caché: ' + desdeCache);
  await opciones(); await dk.click('#sin-cache'); await dk.waitForTimeout(150); await page.evaluate(() => fetch('/foto.png')); await dk.waitForTimeout(300); ok(await dk.evaluate(() => !kiwiDevKitPagina.peticiones().filter(r => r.url.endsWith('/foto.png')).pop().cache), '7) "Sin caché" la pide otra vez a la red');
  const n1 = (await datos()).length; await opciones(); await dk.click('#conservar'); await recargar(2); ok((await datos()).length > n1 + 5, '7) "Conservar la lista" suma en vez de borrar');
  await dk.click('#limpiar'); await dk.waitForTimeout(250); ok((await datos()).length === 0 && await dk.isVisible('#red-vacio'), '7) Limpiar deja la lista vacía');

  // 8) Pantalla ancha: tabla con cascada y detalle al lado
  await dk.setViewportSize({ width: 1280, height: 800 }); await opciones(); await dk.click('#conservar'); await recargar(); ps = await datos();
  ok(await dk.isVisible('.cabeza-pet .iniciador') && await dk.evaluate(() => document.documentElement.scrollWidth <= 1280), '8) en 1280 px es una tabla y no se desborda'); await dk.screenshot({ path: TMP + '/red-ancha.png' });
  await abrir('/api/pedido'); await vista('encabezados'); ok(await dk.isVisible('#red-lista') && await dk.isVisible('.detalle-cuerpo'), '8) el detalle se abre al lado de la lista'); await dk.screenshot({ path: TMP + '/red-ancha-detalle.png' });
  if (process.env.CAPTURAS) require('fs').cpSync(TMP, process.env.CAPTURAS, { recursive: true, filter: (f) => !f.includes('perfil') });
  ok(errores.length === 0, 'errores de JavaScript: ' + (errores.length ? errores.join(' / ') : 'ninguno'));
  await ctx.close(); srv.closeAllConnections(); srv.close(); terminar('peticiones');
})().catch(romper);
