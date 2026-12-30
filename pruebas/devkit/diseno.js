// Diseno de la pestana (0.2.1): la lista empieza arriba, los menus se abren encima y se cierran
// solos, los datos son filas que se abren, los avisos flotan y todo el texto visible se lee bien.
const { EXT, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http');
const srv = http.createServer((q, r) => {
  if (q.url === '/lento') return setTimeout(() => { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end('{"ok":true}'); }, 60);
  if (q.url !== '/') { r.writeHead(q.url.startsWith('/falta') ? 404 : 200, { 'Content-Type': q.url.endsWith('.js') ? 'text/javascript' : 'text/css' }); return r.end(q.url.endsWith('.js') ? '// comentario\nconst uno = "texto"; let n = 12; function sumar(a) { return a + 1; }\n' : 'body{color:#222}'); }
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': ['sesion=' + 'abc123'.repeat(40) + '; HttpOnly; Path=/', ...['idioma=es', 'tema=oscuro', 'uno=1', 'dos=2', 'tres=3'].map(c => c + '; Path=/')] });
  r.end('<!doctype html><title>Una página con un título bastante largo para probar</title><link rel=stylesheet href=/estilo.css><script src=/app.js></script><script src=/falta.js></script><script>fetch("/lento"); localStorage.setItem("carrito", "[1,2,3]"); localStorage.setItem("usuario", "ana");</script><h1>Hola</h1>');
});
const errores = [];
// Contraste real de cada texto visible, sumando los fondos que tiene detras.
const contrastes = () => {
  const lienzo = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); lienzo.canvas.width = lienzo.canvas.height = 1;
  const color = (c) => { lienzo.clearRect(0, 0, 1, 1); lienzo.fillStyle = c; lienzo.fillRect(0, 0, 1, 1); const d = lienzo.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const encima = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const luz = (c) => { const [r, g, b] = c.map(x => x / 255).map(x => (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
  const malos = new Set(); let n = 0; const pasos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (pasos.nextNode()) {
    const t = pasos.currentNode; const e = t.parentElement; if (!t.data.trim() || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.closest('.rotulo, option, :disabled, .marco-imagen')) continue;
    const capas = []; for (let p = e; p; p = p.parentElement) capas.push(color(getComputedStyle(p).backgroundColor));
    const fondo = capas.reverse().reduce((f, c) => encima(c, f), [255, 255, 255, 1]); const letra = encima(color(getComputedStyle(e).color), fondo);
    const [a, b] = [luz(letra), luz(fondo)]; const c = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); n++;
    if (c < 4.5) malos.add(`"${t.data.trim().slice(0, 20)}" (${e.className || e.tagName}) ${c.toFixed(2)}`);
  }
  return { n, malos: [...malos] };
};
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const ctx = await navegador(EXT, { hasTouch: true, isMobile: true, colorScheme: 'light', viewport: { width: 412, height: 915 } }, ['--no-proxy-server']); ctx.setDefaultTimeout(8000);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker'); const extId = new URL(sw.url()).host;
  const page = await ctx.newPage(); await page.goto(base + '/');
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({})).find(t => t.url.startsWith(b)).id, base);
  const dk = await ctx.newPage(); dk.on('pageerror', e => errores.push(String(e))); dk.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`); await dk.waitForFunction(() => document.getElementById('conexion').classList.contains('si'));
  await (await ctx.newCDPSession(dk)).send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const arriba = (s) => dk.$eval(s, e => Math.round(e.getBoundingClientRect().top));
  const abierto = (s) => dk.$eval(s, e => e.open);
  const datosListos = async (s) => { await dk.click(`.chip[data-seccion="${s}"]`); await dk.waitForFunction(() => !document.querySelector('.app-cuerpo[aria-busy]') && document.querySelector('.dato')); };

  // 1) La lista empieza arriba
  ok(await dk.isVisible('#red-vacio button'), '1) sin peticiones, un botón grande invita a recargar');
  await dk.click('#red-vacio button'); await dk.waitForFunction(() => document.querySelectorAll('#peticiones li').length >= 5);
  ok(!await dk.isVisible('#red-vacio'), '1) al llegar las peticiones, el botón se va');
  // DOM y Carga dependen de lo rápida que sea la máquina: con 3 cifras y una letra ancha, el resumen
  // pasa a 2 renglones en 320 px. Se dejan fijos para medir el diseño y no la velocidad.
  const arribaConTiemposFijos = () => dk.evaluate(() => { for (const id of ['r-dcl', 'r-carga']) document.getElementById(id).textContent = '88 ms'; return Math.round(document.querySelector('#peticiones li').getBoundingClientRect().top); });
  for (const [ancho, alto] of [[412, 915], [320, 640]]) {
    await dk.setViewportSize({ width: ancho, height: alto }); await dk.waitForTimeout(100); const y = await arribaConTiemposFijos(); const entran = await dk.$$eval('#peticiones li', l => l.filter(x => x.getBoundingClientRect().bottom <= innerHeight).length);
    ok(y <= 250, `1) ${ancho}x${alto}: la primera petición está a ${y} px de arriba y se ven ${entran}`);
  }

  // 2) Los menus se abren encima, uno a la vez, y se cierran solos
  await dk.setViewportSize({ width: 412, height: 915 }); const y0 = await arriba('#peticiones li');
  await dk.click('#velocidad > summary'); ok(await dk.isVisible('.perfil[data-id="2g"]') && await arriba('#peticiones li') === y0, '2) Velocidad se abre encima y no empuja la lista');
  await dk.click('#opciones-red > summary'); ok(await abierto('#opciones-red') && !await abierto('#velocidad'), '2) abrir Opciones cierra Velocidad');
  await dk.keyboard.press('Escape'); ok(!await abierto('#opciones-red') && await dk.evaluate(() => document.activeElement.closest('#opciones-red') !== null), '2) Escape lo cierra y el foco vuelve a su botón');
  await dk.click('.ajustes > summary'); await dk.touchscreen.tap(200, 890); ok(!await abierto('.ajustes'), '2) tocar afuera cierra los ajustes');
  await dk.click('#opciones-red > summary'); await dk.selectOption('#orden', 'tamano'); ok(await abierto('#opciones-red') && await dk.$eval('#opciones-red', e => e.classList.contains('activa')), '2) elegir una opción no lo cierra y deja un punto en el botón');
  await dk.selectOption('#orden', 'llegada'); ok(!await dk.$eval('#opciones-red', e => e.classList.contains('activa')), '2) el punto se quita al volver a lo normal'); await dk.keyboard.press('Escape');
  await dk.setViewportSize({ width: 320, height: 640 }); await dk.click('#velocidad > summary');
  ok(await dk.$eval('#velocidad .menu', e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }), '2) en 320 px el menú de velocidad cabe completo'); await dk.keyboard.press('Escape');

  // 3) Elegir velocidad: se cierra, se nota en el boton y el aviso flota sin mover nada
  const y1 = await arriba('#peticiones li'); await dk.click('#velocidad > summary'); await dk.click('.perfil[data-id="3g-lento"]'); await dk.waitForFunction(() => document.getElementById('aviso').textContent);
  ok(!await abierto('#velocidad') && await dk.textContent('#velocidad-corta') === '3G', '3) al elegir se cierra y el botón dice 3G');
  ok(await arriba('#peticiones li') === y1 && await dk.$eval('#aviso', e => getComputedStyle(e).position) === 'fixed', '3) el aviso flota y la lista no se mueve');
  await dk.click('#aviso'); await dk.waitForTimeout(300); ok(!await dk.isVisible('#aviso'), '3) el aviso se quita al tocarlo');
  await dk.click('#velocidad > summary'); await dk.click('.perfil[data-id="sin-modificacion"]'); await dk.waitForFunction(() => !document.getElementById('velocidad-corta').textContent);
  await dk.waitForFunction(() => !document.getElementById('aviso').checkVisibility({ visibilityProperty: true })); ok(true, '3) y si no se toca, se va solo');

  // 4) La pestana elegida del detalle no queda escondida
  await dk.click('#peticiones li:has-text("app.js") .fila-pet'); await dk.waitForSelector('#detalle-nombre');
  await dk.$eval('[data-vista="tiempos"][role="tab"]', e => e.click()); await dk.waitForSelector('.detalle-cuerpo[data-vista="tiempos"]');
  ok(await dk.$eval('[data-vista="tiempos"][role="tab"]', e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), '4) en 320 px, Tiempos queda a la vista al elegirla'); await dk.click('#cerrar-detalle');

  // 5) Cookies y almacenamiento en filas que se abren
  await dk.setViewportSize({ width: 412, height: 915 }); await dk.click('#tab-app'); await dk.waitForSelector('.dato');
  const altos = await dk.$$eval('.dato', l => l.map(x => Math.round(x.getBoundingClientRect().height))); ok(altos.length === 6 && altos.every(a => a <= 48), '5) 6 cookies en filas de una línea: ' + altos.join(', '));
  ok(await dk.isVisible('.dato[data-nombre="sesion"] .marca-dato') && !await dk.$('.dato[data-nombre="idioma"] .marca-dato'), '5) el candado marca solo la HttpOnly');
  await dk.click('.dato[data-nombre="idioma"] summary'); await dk.click('.dato[data-nombre="idioma"] [data-accion="copiar-valor"]'); await dk.waitForFunction(() => document.getElementById('aviso').textContent === 'Valor copiado.'); ok(true, '5) al abrirla se puede copiar el valor');
  await dk.click('.dato[data-nombre="idioma"] [data-accion="editar"]'); await dk.fill('.dato[data-nombre="idioma"] textarea', 'pt'); await dk.click('.dato[data-nombre="idioma"] [data-accion="guardar"]');
  await dk.waitForFunction(() => document.querySelector('.dato[data-nombre="idioma"] .vista')?.textContent === 'pt'); ok(await abierto('.dato[data-nombre="idioma"] details') && !await abierto('.dato[data-nombre="tema"] details'), '5) después de guardar, la fila sigue abierta');
  await datosListos('local'); ok(await dk.$$eval('.dato', l => l.map(x => x.dataset.nombre).sort().join()) === 'carrito,usuario', '5) Local Storage usa las mismas filas');

  // 6) Borrar todas pide confirmar sin salirse de la pantalla
  await dk.setViewportSize({ width: 320, height: 640 }); await dk.click('[data-accion="borrar-todo"]');
  ok(await dk.$eval('.armado', b => { const r = b.getBoundingClientRect(); const t = b.querySelector('.rotulo').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && t.width > 100 && b.textContent.includes('Seguro'); }), '6) en 320 px, "¿Seguro?" se lee completo');
  ok(await page.evaluate(() => localStorage.length) === 2, '6) con un solo toque no borra nada');

  // 7) Con el dedo: tamano y nombre de cada boton, y contraste de todo el texto, panel por panel
  const chicos = []; const sinNombre = []; const bajos = []; let textos = 0;
  const revisar = async (donde) => {
    const r = await dk.evaluate(() => [...document.querySelectorAll('button, summary, select, input[type="search"]')].filter(b => b.checkVisibility()).map(b => { const c = b.getBoundingClientRect(); return { n: (b.getAttribute('aria-label') || b.textContent || b.title || b.closest('label')?.textContent || '').trim(), alto: c.height, ancho: c.width, chip: b.matches('.chip, .chico') }; }));
    for (const b of r) { if (!b.n) sinNombre.push(donde); if (b.alto < (b.chip ? 38 : 44) - .5 || b.ancho < 43.5) chicos.push(`${donde}: ${b.n} ${Math.round(b.ancho)}x${Math.round(b.alto)}`); }
    const c = await dk.evaluate(contrastes); textos += c.n; bajos.push(...c.malos.map(m => `${donde} ${m}`));
  };
  await dk.setViewportSize({ width: 412, height: 915 });
  for (const tema of ['claro', 'oscuro']) {
    await dk.evaluate((t) => chrome.storage.local.set({ tema: t }), tema); await dk.waitForFunction((t) => document.documentElement.dataset.tema === t, tema);
    await dk.click('#tab-red'); await revisar(tema + ' Red'); await dk.click('#opciones-red > summary'); await revisar(tema + ' Opciones'); await dk.click('#velocidad > summary'); await revisar(tema + ' Velocidad'); await dk.keyboard.press('Escape');
    await dk.click('#peticiones li:has-text("lento") .fila-pet'); await dk.waitForSelector('#detalle-nombre'); await dk.click('[data-vista="encabezados"][role="tab"]'); await revisar(tema + ' Detalle'); await dk.click('#cerrar-detalle');
    await dk.click('#tab-app'); await datosListos('cookies'); await revisar(tema + ' Cookies'); await dk.click('.chip[data-seccion="pasar"]'); await dk.waitForSelector('.segmentos'); await revisar(tema + ' Pasar sesión');
    await dk.click('#tab-fuentes'); await dk.waitForSelector('.archivo'); await revisar(tema + ' Fuentes'); await dk.click('.archivo:has-text("app.js")'); await dk.waitForSelector('#visor .codigo .s-co, .codigo .s-co'); await revisar(tema + ' Visor'); await dk.click('#volver');
    await dk.click('#tab-rend'); await dk.waitForSelector('.metrica'); await revisar(tema + ' Rendimiento');
    await dk.click('#tab-consola'); await dk.waitForSelector('#consola-entrada'); await page.evaluate(() => { console.log('hola', { a: 1 }); console.warn('aviso'); console.error('fallo'); }); await dk.waitForTimeout(150); await revisar(tema + ' Consola');
  }
  ok(!sinNombre.length, '7) todos los botones tienen nombre para el lector de pantalla ' + sinNombre.join(', '));
  ok(!chicos.length, '7) con el dedo, todo mide 44 px de ancho o más, y de alto 44 (38 las pestañas chicas) ' + [...new Set(chicos)].join(' | '));
  ok(textos > 300 && !bajos.length, `7) ${textos} textos visibles, claro y oscuro, con contraste de 4.5 o más ${bajos.join(' | ')}`);

  ok(!errores.length, 'errores de JavaScript: ' + (errores.join(' / ') || 'ninguno'));
  await ctx.close(); srv.close(); terminar('diseno');
})().catch(romper);
