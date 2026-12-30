// Consola con lo que la trababa o la hacía mentir: un await sin fin, errores que no son Error, Map y Set, grupos,
// miles de registros, listas enormes, volver a conectar y el teclado abierto.
const { EXT, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http');
let puerto;
const srv = http.createServer((q, r) => {
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  r.end((q.headers.host || '').startsWith('otro.') ? '<!doctype html><title>marco ajeno</title>'
    : `<!doctype html><title>Página de prueba</title><h1>Hola</h1><iframe src="http://otro.prueba:${puerto}/"></iframe>`);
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
    const pg = await ctx.newPage(); pg.setDefaultTimeout(15000); pg.on('pageerror', e => errores.push('devkit: ' + e));
    await pg.setViewportSize({ width: 412, height: 915 }); await pg.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`);
    await pg.waitForFunction(() => document.getElementById('conexion').classList.contains('si')); await pg.click('#tab-consola');
    await pg.waitForFunction(() => kiwiDevKitPagina.consola().estado().activa); return pg;
  };
  let dk = await abrirDevKit();
  const estado = () => dk.evaluate(() => kiwiDevKitPagina.consola().estado());
  const hay = (t, ms) => dk.waitForFunction((x) => kiwiDevKitPagina.consola().estado().entradas.some(e => e.texto.includes(x)), t, ms ? { timeout: ms } : {}).then(() => true, () => false);
  const textos = async () => (await estado()).entradas.map(e => e.texto);
  const ejecutar = async (t) => { await dk.fill('#consola-entrada', t); await dk.press('#consola-entrada', 'Enter'); };
  const alFinal = () => dk.evaluate(() => { const r = document.getElementById('consola-registros'); return Math.round(r.scrollHeight - r.scrollTop - r.clientHeight); });
  const limpiar = async () => { await dk.click('#consola-limpiar'); await dk.waitForTimeout(150); };

  // 1) Un await que nunca termina no traba la Consola.
  await ejecutar('await new Promise(() => {})');
  ok(await hay('Esperando el resultado de: await new Promise', 4000), '1) avisa que sigue en espera');
  await ejecutar('40 + 2'); ok(await hay('42', 4000) && !await dk.isDisabled('#consola-ejecutar'), '1) y lo siguiente sí se ejecuta');
  await ejecutar("await new Promise(r => setTimeout(() => r('tarde'), 1500))"); await hay('tarde'); await hay('Terminó'); let t = await textos();
  ok(t.at(-1) === 'tarde' && t.at(-2).startsWith('Terminó: await new Promise(r') && t.filter(x => x.startsWith('Esperando')).length === 1, '1) lo que tarda dice de quién es la respuesta: ' + t.slice(-2).join(' → '));
  await ejecutar('new Promise(() => {})'); ok(await hay("[[PromiseState]]: 'pending'", 4000), '1) una promesa pendiente se puede ver');
  await dk.check('#consola-conservar'); await page.reload(); // sin Conservar, la lista se vacía con la página
  ok(await hay('Sin resultado, porque la página se recargó o se cerró: await new Promise', 4000) && await dk.evaluate(() => document.getElementById('aviso').classList.contains('ida') || !document.getElementById('aviso').textContent), '1) recargar la página la cancela, y lo dice sin alarma');
  await dk.uncheck('#consola-conservar'); await limpiar();

  // 2) Se puede lanzar cualquier cosa, no solo un Error: el motivo siempre se ve.
  await page.evaluate(() => {
    setTimeout(() => { throw 'lanzado como texto'; }); setTimeout(() => { throw { codigo: 7 }; }); setTimeout(() => { throw new Error('línea uno\nlínea dos'); });
    setTimeout(() => { Promise.reject('motivo de texto'); }); setTimeout(() => { Promise.reject({ codigo: 5 }); }); setTimeout(() => console.log('fin'), 80);
  }); await hay('fin'); t = await textos();
  for (const x of ['Uncaught lanzado como texto', 'Uncaught Object {codigo: 7}', 'Uncaught Error: línea uno\nlínea dos', 'Uncaught (in promise) motivo de texto', 'Uncaught (in promise) Object {codigo: 5}']) ok(t.includes(x), '2) ' + JSON.stringify(x));
  await dk.locator('.consola-fila', { hasText: 'codigo: 5' }).locator('.consola-obj').first().click(); await dk.waitForTimeout(200);
  ok(/codigo: 5/.test(await dk.locator('.consola-fila', { hasText: 'codigo: 5' }).locator('.consola-hijos').first().textContent()), '2) el objeto lanzado se despliega');
  await page.evaluate(() => { const p = Promise.reject(new Error('atendida después')); setTimeout(() => p.catch(() => {}), 300); });
  const salio = await hay('atendida después'); await dk.waitForTimeout(600);
  ok(salio && !(await textos()).some(x => x.includes('atendida después')) && /^Errores 5$/.test(await dk.textContent('[data-filtro-consola="error"]')), '2) si la página atiende la promesa un poco después, deja de salir como error');
  await limpiar();

  // 3) Resúmenes que dicen lo que hay.
  await page.evaluate(() => { console.log(new Map([['clave', { a: 1 }], [2, 'dos']])); console.log(new Set(['x', 7])); console.log(new Uint8Array([1, 2])); console.log([1, , 3]); console.log({ get g() { return 1; } }); console.error(new Error('un error')); console.log('fin'); });
  await hay('fin'); t = await textos();
  ok(t[0] === "Map(2) {'clave' => {a: 1}, 2 => 'dos'}" && t[1] === "Set(2) {'x', 7}", '3) Map y Set: ' + t.slice(0, 2).join(' | '));
  ok(t[2] === 'Uint8Array(2) [1, 2]' && t[3] === 'Array(3) [1, vacío, 3]' && t[4] === 'Object {g: (...)}', '3) listas y propiedades calculadas: ' + t.slice(2, 5).join(' | '));
  ok(t[5].startsWith('Error: un error') && !t[5].includes('{stack'), '3) un Error no repite su pila');
  const mapa = dk.locator('.consola-fila', { hasText: 'Map(2)' }); await mapa.locator('.consola-obj').first().click(); await mapa.locator('.consola-hijos .consola-obj').first().click(); await dk.waitForTimeout(250);
  const entradas = await mapa.locator('.consola-hijos .consola-prop .consola-prop').allTextContents(); ok(entradas[0] === '0: {"clave" => Object}' && entradas[1] === '1: {2 => "dos"}', '3) un Map se despliega hasta sus entradas: ' + entradas.join(' | '));
  await limpiar();

  // 4) Los grupos de un iframe, o de la página anterior, no corren lo de la página.
  await marco().evaluate(() => { console.group('grupo del marco'); console.log('dentro del marco'); }); await hay('dentro del marco');
  await page.evaluate(() => { console.log('de la página'); console.group('grupo'); console.log('dentro'); }); await hay('dentro');
  await dk.check('#consola-conservar'); await page.reload(); await page.evaluate(() => console.log('página nueva')); await hay('página nueva');
  const sangria = Object.fromEntries((await estado()).entradas.map(e => [e.texto, e.profundidad]));
  ok(sangria['dentro del marco'] === 1 && sangria['de la página'] === 0 && sangria['dentro'] === 1 && sangria['página nueva'] === 0, '4) sangría de cada quien: ' + JSON.stringify(sangria));

  // 5) Conservar: console.clear() no borra, y volver a conectar no repite.
  await page.evaluate(() => { console.log('se queda', { a: 1 }); console.clear(); }); await hay('No se hizo porque Conservar'); ok((await textos()).some(x => x.startsWith('se queda')), '5) con Conservar, console.clear() de la página no borra y se avisa');
  await limpiar(); await page.evaluate(() => { console.group('abierto'); console.log('único', { b: 2 }); }); await hay('único');
  await sw.evaluate((id) => chrome.debugger.detach({ tabId: id }), tabId); await dk.evaluate(() => kiwiDevKitPagina.consola().desconectar()); // así avisa devkit.js cuando Chromium corta
  await dk.click('#tab-red'); await dk.click('#recargar'); await hay('Navegó a'); await dk.click('#tab-consola'); await page.evaluate(() => console.log('después de volver')); await hay('después de volver'); let e = await estado();
  ok(e.entradas.filter(x => x.texto.startsWith('único')).length === 1 && e.entradas.at(-1).profundidad === 0, '5) volver a conectar no repite registros: ' + e.entradas.map(x => x.texto).join(' | '));
  await dk.uncheck('#consola-conservar');

  // 6) Lo borrado con Limpiar no vuelve al abrir otra vez el DevKit.
  await page.evaluate(() => console.log('bórrame')); await hay('bórrame'); await limpiar(); await dk.close(); await new Promise(r => setTimeout(r, 800));
  dk = await abrirDevKit(); await page.evaluate(() => console.log('nuevo')); await hay('nuevo'); t = await textos(); ok(!t.includes('bórrame'), '6) tras Limpiar y volver a abrir: ' + t.join(' | '));

  // 7) Miles de registros en un procesador 4 veces más lento, y una lista enorme.
  const cdp = await ctx.newCDPSession(dk); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); let inicio = Date.now();
  await page.evaluate(() => { for (let i = 0; i < 4000; i++) console.log('ráfaga ' + i, { i }); }); const llego = await hay('ráfaga 3999'); const ms = Date.now() - inicio; await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); e = await estado();
  ok(llego && ms < 12000 && e.total === 1000 && e.visibles === 1000 && await alFinal() < 5, `7) 4000 registros en ${ms} ms; quedan ${e.total}, y a la vista lo más nuevo`);
  await page.evaluate(() => console.log('enorme', Array.from({ length: 50000 }, (_, i) => i))); await hay('enorme'); const enorme = dk.locator('.consola-fila', { hasText: 'enorme' });
  await enorme.locator('.consola-obj').first().click(); await enorme.locator('.consola-mas').waitFor(); const primeras = await enorme.locator('.consola-prop').count(); const faltan = await enorme.locator('.consola-mas').textContent();
  await enorme.locator('.consola-mas').click(); await dk.waitForFunction(() => document.querySelectorAll('.consola-prop').length === 200); ok(primeras === 100 && faltan === 'Ver más (faltan 49900)' && /^199: 199$/.test(await enorme.locator('.consola-prop').last().textContent()), `7) una lista de 50000 se abre por trozos: ${primeras}, "${faltan}", y sigue hasta la 199`);

  // 8) La lista se queda en lo más nuevo, y no se mueve si se está leyendo algo.
  await page.evaluate(() => { console.log('otro'); }); await hay('otro'); await dk.waitForTimeout(100); ok(await alFinal() > 64, '8) con un objeto abierto, un registro nuevo no mueve la lista');
  await dk.click('[data-filtro-consola="log"]'); await dk.waitForTimeout(100); ok(await alFinal() < 5, '8) al filtrar se ve lo más nuevo');
  await dk.setViewportSize({ width: 412, height: 420 }); await dk.waitForTimeout(200); ok(await alFinal() < 5 && await dk.evaluate(() => document.getElementById('consola-entrada').getBoundingClientRect().bottom <= innerHeight), '8) con el teclado abierto (420 px) se ven lo más nuevo y el campo');
  await dk.setViewportSize({ width: 412, height: 915 }); await page.evaluate(() => { window.reloj = setInterval(() => console.log('tic'), 5); }); await dk.waitForTimeout(100);
  const chip = await dk.locator('[data-filtro-consola="todo"]').boundingBox(); await dk.mouse.move(chip.x + 10, chip.y + 10); await dk.mouse.down(); await dk.waitForTimeout(120); await dk.mouse.up(); await page.evaluate(() => clearInterval(window.reloj));
  ok((await estado()).filtro === 'todo', '8) los filtros responden aunque la página no pare de escribir');

  ok(!errores.length, 'sin errores de JavaScript en el DevKit ' + errores.join(' | '));
  srv.close(); terminar('consola3');
})().catch(romper);
