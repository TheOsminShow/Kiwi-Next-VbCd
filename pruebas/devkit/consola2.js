// Consola con iframes de otro sitio, y cuándo se enciende: solo al abrir su pestaña, y se apaga al cerrar el DevKit.
const { EXT, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http');
let puerto;
const srv = http.createServer((q, r) => {
  const ajeno = (q.headers.host || '').startsWith('otro.');
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  if (ajeno) return r.end(`<!doctype html><title>marco ajeno</title><script>console.log('desde el marco', { precio: 5, lista: [7, 8] });</script>`);
  r.end(`<!doctype html><title>Tienda de prueba</title><h1>Hola</h1><script>console.log('al cargar', { a: 1 });</script>
    <iframe src="http://otro.prueba:${puerto}/marco"></iframe>`);
});
const errores = [];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); puerto = srv.address().port; const base = `http://tienda.prueba:${puerto}`;
  const ctx = await navegador(EXT, {}, ['--host-resolver-rules=MAP *.prueba 127.0.0.1', '--site-per-process', '--no-proxy-server']);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker'); const extId = new URL(sw.url()).host;
  const page = await ctx.newPage(); await page.goto(base + '/');
  const marco = () => page.frames().find(f => f.url().includes('otro.prueba'));
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({})).find(t => t.url.startsWith(b)).id, base);
  const abrirDevKit = async () => {
    const dk = await ctx.newPage(); dk.on('pageerror', e => errores.push('devkit: ' + e));
    await dk.addInitScript(() => { // Anota lo que el DevKit le pide a Chromium.
      window.pedidos = []; const original = chrome.debugger.sendCommand.bind(chrome.debugger);
      chrome.debugger.sendCommand = (destino, metodo, ...resto) => { window.pedidos.push((destino.sessionId ? 'marco ' : 'pagina ') + metodo); return original(destino, metodo, ...resto); };
    });
    await dk.setViewportSize({ width: 412, height: 915 });
    await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`);
    await dk.waitForFunction(() => document.getElementById('conexion').classList.contains('si'));
    await dk.waitForFunction(() => window.pedidos.includes('marco Network.enable'));
    return dk;
  };
  let dk = await abrirDevKit();
  const estado = () => dk.evaluate(() => kiwiDevKitPagina.consola().estado());
  const esperarTexto = (t) => dk.waitForFunction((x) => kiwiDevKitPagina.consola().estado().entradas.some(e => e.texto.includes(x)), t);
  const enciende = async () => (await dk.evaluate(() => window.pedidos)).filter(p => /Runtime\.enable|Log\.enable/.test(p));

  // 1) Al abrir el DevKit la Consola sigue apagada, y solo se ve Red.
  const vista = await dk.$$eval('[role="tabpanel"]', ps => ps.filter(p => !p.hidden).map(p => p.id));
  ok(vista.join() === 'panel-red', '1) al abrir el DevKit solo se ve Red: ' + vista.join(', '));
  await page.evaluate(() => console.log('antes de abrir la consola')); await dk.waitForTimeout(300);
  let e = await estado(); let pedidos = await enciende();
  ok((await dk.evaluate(() => window.pedidos)).includes('pagina Network.enable') && !pedidos.length && !e.activa && e.total === 0, '1) sin abrir su pestaña, la Consola no pide nada: ' + (pedidos.join(', ') || 'nada'));

  // 2) Al abrir la pestaña se enciende en la página y en el iframe, y trae lo que ya había pasado.
  await dk.click('#tab-consola'); await esperarTexto('antes de abrir la consola'); await esperarTexto('desde el marco');
  e = await estado(); pedidos = await enciende();
  ok(['pagina Runtime.enable', 'pagina Log.enable', 'marco Runtime.enable', 'marco Log.enable'].every(p => pedidos.includes(p)), '2) al abrir su pestaña se enciende en la página y en el iframe: ' + pedidos.join(', '));
  const cuantos = (t) => e.entradas.filter(x => x.texto.includes(t)).length;
  ok(cuantos('al cargar') === 1 && cuantos('antes de abrir la consola') === 1 && cuantos('desde el marco') === 1, '2) trae los registros de antes, una vez cada uno: ' + e.entradas.map(x => x.texto).join(' | '));
  await dk.click('#tab-red'); await dk.click('#tab-consola'); await dk.waitForTimeout(200);
  ok((await enciende()).length === pedidos.length && (await estado()).total === e.total, '2) volver a la pestaña no la enciende otra vez ni repite registros');

  // 3) Los objetos de un iframe de otro sitio se despliegan, también los de adentro.
  const fila = dk.locator('#consola-registros .consola-fila').filter({ hasText: 'desde el marco' });
  await fila.locator('.consola-obj').first().click(); await fila.locator('.consola-prop, .consola-hijos .consola-vacio').first().waitFor();
  const props = (await fila.locator('.consola-hijos').first().textContent());
  ok(/precio: 5/.test(props) && /lista: Array\(2\)/.test(props), '3) objeto del iframe desplegado: ' + props);
  let dentro = 'no hay lista que desplegar';
  if (await fila.locator('.consola-hijos .consola-obj').count()) {
    await fila.locator('.consola-hijos .consola-obj').first().click(); await fila.locator('.consola-hijos .consola-hijos .consola-prop, .consola-hijos .consola-hijos .consola-vacio').first().waitFor();
    dentro = await fila.locator('.consola-hijos .consola-hijos').first().textContent();
  }
  ok(/0: 7/.test(dentro) && /1: 8/.test(dentro), '3) lista de adentro: ' + dentro);

  // 4) Un iframe no vacía la consola: ni al recargarse ni con console.clear(). La página sí.
  await marco().evaluate(() => location.reload());
  await dk.waitForFunction(() => kiwiDevKitPagina.consola().estado().entradas.filter(x => x.texto.includes('desde el marco')).length !== 1);
  await dk.waitForTimeout(300); e = await estado();
  ok(cuantos('antes de abrir la consola') === 1 && cuantos('desde el marco') === 2, '4) el iframe se recarga y lo anterior sigue: ' + e.entradas.map(x => x.texto).join(' | '));
  await marco().evaluate(() => { console.clear(); console.log('marco después de limpiar'); }); await esperarTexto('marco después de limpiar'); e = await estado();
  ok(cuantos('antes de abrir la consola') === 1, '4) console.clear() del iframe no borra lo de la página');
  await page.evaluate(() => { console.clear(); console.log('página después de limpiar'); }); await esperarTexto('página después de limpiar'); e = await estado();
  ok(e.total === 1, '4) console.clear() de la página sí la vacía: ' + e.entradas.map(x => x.texto).join(' | '));
  await page.reload(); await esperarTexto('desde el marco'); e = await estado();
  ok(cuantos('página después de limpiar') === 0 && cuantos('al cargar') === 1 && cuantos('desde el marco') === 1, '4) recargar la página la vacía, y el iframe nuevo también se lee: ' + e.entradas.map(x => x.texto).join(' | '));

  // 5) Cerrar el DevKit con una velocidad activa: la extensión sigue conectada, pero la Consola se apaga.
  await sw.evaluate((id) => { self.avisos = []; chrome.debugger.onEvent.addListener((f, metodo) => { if (f.tabId === id && metodo === 'Runtime.consoleAPICalled') self.avisos.push(metodo); }); return kiwiDevKit.aplicar(id, '5g'); }, tabId);
  await page.evaluate(() => console.log('abierto')); await esperarTexto('abierto');
  const abierto = await sw.evaluate(() => self.avisos.length);
  await dk.close(); await new Promise(r => setTimeout(r, 800)); await sw.evaluate(() => { self.avisos = []; });
  await page.evaluate(() => console.log('cerrado')); await new Promise(r => setTimeout(r, 400));
  const cerrado = await sw.evaluate(() => self.avisos.length);
  const conectada = await sw.evaluate(async (id) => (await chrome.debugger.getTargets()).some(t => t.tabId === id && t.attached), tabId);
  ok(abierto > 0 && cerrado === 0 && conectada, `5) avisos de la Consola: ${abierto} con el DevKit abierto, ${cerrado} al cerrarlo con 5G activo (la velocidad ${conectada ? 'sigue' : 'se perdió'})`);
  dk = await abrirDevKit(); await dk.click('#tab-consola'); await esperarTexto('cerrado'); e = await estado();
  ok(cuantos('abierto') === 1 && cuantos('cerrado') === 1, '5) al abrirlo otra vez recupera lo que pasó mientras estaba cerrado');

  ok(!errores.length, 'sin errores de JavaScript en el DevKit ' + errores.join(' | '));
  srv.close(); terminar('consola2');
})().catch(romper);
