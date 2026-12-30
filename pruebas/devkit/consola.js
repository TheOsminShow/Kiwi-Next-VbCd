// Prueba del panel Consola (registros, excepciones y REPL) en Chromium.
const { EXT, TMP, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http');
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Consola de prueba</title></head>
<body><h1>Hola</h1><img src="/no-existe.png" alt=""><script>window.saluda = (n) => 'hola ' + n;</script></body></html>`;
const otra = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Otra página</title></head>
<body><script>console.log('pagina nueva', 7);</script>Otra</body></html>`;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/no-existe.png') { r.writeHead(404, { 'Content-Type': 'text/plain' }); return r.end('no'); }
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  r.end(u === '/otra' ? otra : html);
});
const errores = [];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const ctx = await navegador(EXT);
  const sw = ctx.serviceWorkers().find(w => w.url().startsWith('chrome-extension://')) || await ctx.waitForEvent('serviceworker', w => w.url().startsWith('chrome-extension://'));
  const extId = new URL(sw.url()).host;
  const page = await ctx.newPage();
  await page.goto(base + '/');
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({ url: b + '/*' }))[0].id, base);
  const dk = await ctx.newPage();
  dk.on('pageerror', e => errores.push('devkit: ' + e));
  await dk.setViewportSize({ width: 412, height: 915 });
  await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`);
  await dk.waitForSelector('.perfil', { state: 'attached' });
  await dk.waitForFunction(() => document.querySelector('#conexion').classList.contains('si'));
  await dk.click('#tab-consola');
  await dk.waitForSelector('#panel-consola:not([hidden]) #consola-entrada');

  const estado = () => dk.evaluate(() => kiwiDevKitPagina.consola().estado());
  const filas = () => dk.$$eval('#consola-registros .consola-fila', fs => fs.map(f => {
    const c = f.querySelector('.consola-cuerpo').cloneNode(true);
    c.querySelectorAll('details, .consola-hijos, .consola-fuente').forEach(n => n.remove());
    return { nivel: f.dataset.nivel, tipo: f.dataset.tipo, texto: c.textContent.replace(/\s+/g, ' ').trim() };
  }));
  const esperarTotal = (n) => dk.waitForFunction((x) => kiwiDevKitPagina.consola().estado().total >= x, n);

  // 1) Registros de consola de todos los niveles, con formato y objeto desplegable.
  await page.evaluate(() => {
    console.log('%s tiene %d cosas', 'la caja', 3.9, { a: 1, b: [2, 3] });
    console.warn('cuidado');
    console.error('fallo');
    console.info('dato');
    console.debug('detalle');
    console.assert(false, 'aserción');
  });
  await esperarTotal(6);
  let e = await estado();
  let f = await filas();
  const log = e.entradas.find(x => x.tipo === 'log' && x.texto.startsWith('la caja'));
  ok(log && /la caja tiene 3 cosas Object \{a: 1, b: Array\(2\)\}/.test(log.texto), '1) console.log con %s/%d y objeto: ' + (log && log.texto));
  ok(e.entradas.some(x => x.tipo === 'warning' && x.nivel === 'aviso' && x.texto === 'cuidado')
    && e.entradas.some(x => x.tipo === 'error' && x.nivel === 'error' && x.texto === 'fallo')
    && e.entradas.some(x => x.tipo === 'info' && x.nivel === 'log' && x.texto === 'dato')
    && e.entradas.some(x => x.tipo === 'debug' && x.nivel === 'log' && x.texto === 'detalle'), '1) niveles log/warn/error/info/debug con su nivel y tipo');
  ok(e.entradas.some(x => x.tipo === 'assert' && x.nivel === 'error' && /aserción/.test(x.texto)), '1) console.assert: ' + e.entradas.find(x => x.tipo === 'assert').texto);
  const err404 = e.entradas.find(x => x.tipo === 'log-network');
  ok(!!err404 && /404/.test(err404.texto) && f.some(x => x.tipo === 'log-network' && x.nivel === 'error'), '1) Log.entryAdded del 404: ' + (err404 && err404.texto));
  ok(f.some(x => x.nivel === 'aviso') && f.some(x => x.nivel === 'error'), '1) filas pintadas con su nivel');

  // 2) Desplegar objetos con Runtime.getProperties (y un array dentro).
  const filaLog = dk.locator('#consola-registros .consola-fila[data-tipo="log"]').filter({ hasText: 'la caja' }).first();
  await filaLog.locator('.consola-obj').first().click();
  await filaLog.locator('.consola-hijos:not([hidden]) .consola-prop').first().waitFor();
  let props = await filaLog.locator('.consola-hijos:not([hidden]) .consola-prop').allTextContents();
  ok(props.some(p => /^a: 1$/.test(p.trim())) && props.some(p => /^b: Array\(2\)/.test(p.trim())), '2) objeto desplegado: ' + props.map(p => p.trim()).join(' | '));
  await filaLog.locator('.consola-hijos:not([hidden]) .consola-obj').first().click();
  await filaLog.locator('.consola-prop .consola-hijos .consola-prop').first().waitFor();
  props = await filaLog.locator('.consola-prop .consola-hijos .consola-prop').allTextContents();
  ok(props.some(p => /^0: 2$/.test(p.trim())) && props.some(p => /^1: 3$/.test(p.trim())), '2) array anidado desplegado: ' + props.map(p => p.trim()).join(' | '));

  // 3) REPL: expresión, string, promesa, error y efecto lateral.
  const ejecutar = async (expr) => {
    const antes = (await estado()).total;
    await dk.fill('#consola-entrada', expr);
    await dk.press('#consola-entrada', 'Enter');
    await dk.waitForFunction((n) => kiwiDevKitPagina.consola().estado().total > n && !document.querySelector('#consola-ejecutar').disabled, antes);
    return (await estado()).entradas.slice(antes);
  };
  let r = await ejecutar('1 + 2');
  ok(r.length === 1 && r[0].nivel === 'resultado' && r[0].texto === '3', '3) REPL 1 + 2 → ' + r[0].texto);
  r = await ejecutar("saluda('Ana')");
  ok(r.length === 1 && r[0].texto === 'hola Ana', '3) REPL llama a la página: ' + r[0].texto);
  r = await ejecutar("new Promise(x => setTimeout(() => x('listo'), 40))");
  ok(r.length === 1 && r[0].texto === 'listo', '3) REPL awaitPromise: ' + r[0].texto);
  r = await ejecutar("throw new Error('roto')");
  ok(r.length === 1 && r[0].nivel === 'error' && r[0].texto === 'Uncaught Error: roto', '3) REPL con excepción: ' + r[0].texto);
  const pilaVisible = await dk.locator('#consola-registros .consola-fila[data-nivel="error"] .consola-pila').count();
  ok(pilaVisible > 0, '3) la excepción muestra su pila desplegable (' + pilaVisible + ')');
  r = await ejecutar("console.log('desde eval', 9)");
  ok(r.length === 2 && r[0].tipo === 'log' && /desde eval 9/.test(r[0].texto) && r[1].nivel === 'resultado' && r[1].texto === 'undefined',
    '3) REPL con console.log: ' + r.map(x => x.texto).join(' / '));

  // 4) Excepción no capturada y promesa rechazada de la página.
  await page.evaluate(() => { setTimeout(() => { throw new Error('excepcion de la pagina'); }, 0); });
  await dk.waitForFunction(() => kiwiDevKitPagina.consola().estado().entradas.some(x => /excepcion de la pagina/.test(x.texto)));
  await page.evaluate(() => { setTimeout(() => { Promise.reject(new Error('promesa rota')); }, 0); });
  await dk.waitForFunction(() => kiwiDevKitPagina.consola().estado().entradas.some(x => /promesa rota/.test(x.texto)));
  e = await estado();
  const exc = e.entradas.find(x => /excepcion de la pagina/.test(x.texto));
  const rej = e.entradas.find(x => /promesa rota/.test(x.texto));
  ok(exc && exc.nivel === 'error' && exc.tipo === 'excepcion' && exc.texto.startsWith('Uncaught '), '4) excepción no capturada: ' + (exc && exc.texto));
  ok(rej && rej.nivel === 'error' && /Uncaught \(in promise\) Error: promesa rota/.test(rej.texto), '4) promesa rechazada: ' + (rej && rej.texto));

  // 5) Filtros por nivel, búsqueda y teclas del REPL.
  await dk.click('#consola-filtros .chip[data-filtro-consola="error"]');
  let vis = await filas();
  ok(vis.length > 0 && vis.every(x => x.nivel === 'error'), `5) filtro Errores: ${vis.length} visibles, todos error`);
  await dk.click('#consola-filtros .chip[data-filtro-consola="todo"]');
  await dk.fill('#consola-buscar', 'cuidado');
  vis = await filas();
  ok(vis.length === 1 && vis[0].texto === 'cuidado', '5) buscar "cuidado": ' + vis.map(x => x.texto).join(', '));
  await dk.fill('#consola-buscar', '');
  await dk.click('#consola-filtros .chip[data-filtro-consola="aviso"]');
  vis = await filas();
  ok(vis.length === 1 && vis[0].tipo === 'warning', '5) filtro Avisos: ' + vis.map(x => x.texto).join(', '));
  await dk.click('#consola-filtros .chip[data-filtro-consola="todo"]');
  const chipTodo = await dk.textContent('#consola-filtros .chip[data-filtro-consola="todo"]');
  ok(/^Todo \d+$/.test(chipTodo), '5) contador del chip: ' + chipTodo);

  await dk.fill('#consola-entrada', '');
  await dk.click('.consola-teclas button:nth-child(1)'); // (
  await dk.click('.consola-teclas button:nth-child(2)'); // )
  let valor = await dk.inputValue('#consola-entrada');
  ok(valor === '()', '5) teclas JS insertan: ' + valor);
  await dk.fill('#consola-entrada', '');
  await ejecutar('1+1');
  await ejecutar('2+2');
  await dk.fill('#consola-entrada', '');
  await dk.press('#consola-entrada', 'ArrowUp');
  const h1 = await dk.inputValue('#consola-entrada');
  await dk.press('#consola-entrada', 'ArrowUp');
  const h2 = await dk.inputValue('#consola-entrada');
  await dk.press('#consola-entrada', 'ArrowDown');
  const h3 = await dk.inputValue('#consola-entrada');
  ok(h1 === '2+2' && h2 === '1+1' && h3 === '2+2', `5) historial con flechas: ${h1} → ${h2} → ${h3}`);
  await dk.fill('#consola-entrada', '');

  // 6) Muchos registros: se guardan como máximo 1000 y el último queda a la vista.
  let t0 = Date.now();
  await page.evaluate(() => { for (let i = 0; i < 1050; i++) console.log('relleno ' + i); });
  await dk.waitForFunction(() => { const s = kiwiDevKitPagina.consola().estado(); return s.entradas.length && s.entradas[s.entradas.length - 1].texto === 'relleno 1049'; });
  const ms = Date.now() - t0;
  e = await estado();
  const ultimaFila = await dk.locator('#consola-registros .consola-fila').last().textContent();
  ok(e.total === 1000 && /relleno 1049/.test(ultimaFila), `6) 1050 registros → quedan ${e.total}, último "${ultimaFila.trim()}" en ${ms} ms`);
  await dk.waitForTimeout(150); await dk.locator('body').screenshot({ path: TMP + '/consola.png' });

  // 7) Limpiar a mano y con console.clear().
  await dk.click('#consola-limpiar');
  e = await estado();
  ok(e.total === 0 && e.visibles === 0, '7) botón Limpiar: ' + e.total + ' registros');
  await page.evaluate(() => console.log('para borrar'));
  await esperarTotal(1);
  await page.evaluate(() => console.clear());
  await dk.waitForFunction(() => kiwiDevKitPagina.consola().estado().total === 0);
  ok((await estado()).total === 0, '7) console.clear() vacía el panel');

  // 8) Conservar al navegar.
  await dk.check('#consola-conservar');
  await page.evaluate(() => console.log('antes de navegar'));
  await esperarTotal(1);
  await page.goto(base + '/otra');
  await dk.waitForFunction(() => kiwiDevKitPagina.consola().estado().entradas.some(x => x.tipo === 'navegacion')
    && kiwiDevKitPagina.consola().estado().entradas.some(x => /pagina nueva 7/.test(x.texto)));
  e = await estado();
  const nav = e.entradas.find(x => x.tipo === 'navegacion');
  ok(e.entradas.some(x => x.texto === 'antes de navegar') && nav && nav.texto.startsWith('Navegó a ' + base + '/otra')
    && e.entradas.some(x => /pagina nueva 7/.test(x.texto)), '8) Conservar: separador "' + (nav && nav.texto) + '" y registros de ambas páginas');
  await dk.uncheck('#consola-conservar');
  await page.goto(base + '/');
  await dk.waitForFunction(() => kiwiDevKitPagina.consola().estado().entradas.some(x => x.tipo === 'log-network'));
  e = await estado();
  ok(!e.entradas.some(x => x.texto === 'antes de navegar' || /pagina nueva/.test(x.texto)) && e.entradas.some(x => /404/.test(x.texto)),
    '8) sin Conservar la navegación limpia lo anterior (quedan ' + e.total + ' registros nuevos)');

  ok(errores.length === 0, 'sin errores de JavaScript en el DevKit' + (errores.length ? ': ' + errores.join(' | ') : ''));
  srv.close();
  terminar('consola');
})().catch(romper);
