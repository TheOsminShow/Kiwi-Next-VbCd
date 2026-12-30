// Tema (Sistema, Claro, Oscuro) y tamanos por pantalla: el menu y la pestana comparten
// la eleccion, se conserva al reabrir, los colores se leen bien y nada se sale a lo ancho.
const { EXT, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http'); const fs = require('fs'); const path = require('path');
const srv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end('<!doctype html><title>Pagina de prueba del tema</title><script>localStorage.setItem("clave", "valor".repeat(40)); document.cookie = "galleta=1";</script><h1>Hola</h1>'); });
const CLARO = 'rgb(255, 255, 255)'; const OSCURO = 'rgb(21, 23, 26)';
const errores = [];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const ctx = await navegador(EXT, { hasTouch: true, isMobile: true, colorScheme: 'light', viewport: { width: 412, height: 915 } }, ['--no-proxy-server']);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker'); const extId = new URL(sw.url()).host;
  const page = await ctx.newPage(); await page.goto(base + '/');
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({})).find(t => t.url.startsWith(b)).id, base);
  const dk = await ctx.newPage(); dk.on('pageerror', e => errores.push('devkit: ' + e));
  await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`); await dk.waitForFunction(() => document.getElementById('conexion').classList.contains('si'));
  const menu = await ctx.newPage(); menu.on('pageerror', e => errores.push('menu: ' + e)); await menu.goto(`chrome-extension://${extId}/popup.html`);
  const fondo = (p) => p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  const esperar = (p, c) => p.waitForFunction((x) => getComputedStyle(document.documentElement).backgroundColor === x, c, { timeout: 5000 }).then(() => true, () => false);
  const marcada = (p) => p.$$eval('[data-tema-opcion][aria-checked="true"]', b => b.map(x => x.dataset.temaOpcion).join());
  const elegir = async (t) => { await dk.bringToFront(); if (!await dk.$('.ajustes[open]')) await dk.click('.ajustes > summary'); await dk.click(`[data-tema-opcion="${t}"]`); await dk.click('.ajustes > summary'); };

  // 1) Sin elegir nada sigue al sistema
  const manifest = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')); const version = manifest.version_name || manifest.version;
  ok(await dk.textContent('[data-version]') === version && await menu.textContent('[data-version]') === version, '1) el menú y la pestaña muestran la versión ' + version);
  ok(await marcada(dk) === 'sistema' && await fondo(dk) === CLARO, '1) empieza en Sistema, claro si el teléfono está en claro');
  await dk.emulateMedia({ colorScheme: 'dark' }); ok(await fondo(dk) === OSCURO, '1) pasa a oscuro cuando el teléfono pasa a oscuro');
  await dk.emulateMedia({ colorScheme: 'light' });

  // 2) Elegir en un lado cambia el otro
  await elegir('oscuro'); ok(await esperar(dk, OSCURO), '2) Oscuro gana aunque el teléfono esté en claro');
  ok(await esperar(menu, OSCURO) && await marcada(menu) === 'oscuro', '2) el menú abierto cambia solo');
  await menu.bringToFront(); await menu.emulateMedia({ colorScheme: 'dark' }); await menu.click('[data-tema-opcion="claro"]');
  ok(await esperar(menu, CLARO) && await esperar(dk, CLARO) && await marcada(dk) === 'claro', '2) Claro desde el menú llega a la pestaña y gana al sistema oscuro');

  // 3) Se conserva, tambien si se pierde la copia rapida
  await elegir('oscuro'); await dk.reload(); ok(await fondo(dk) === OSCURO && await marcada(dk) === 'oscuro', '3) se conserva al reabrir');
  await dk.evaluate(() => localStorage.clear()); await dk.reload(); ok(await esperar(dk, OSCURO), '3) se recupera de chrome.storage sin la copia de localStorage');
  await sw.evaluate(() => chrome.storage.local.set({ tema: 'morado' })); ok(await esperar(dk, CLARO) && await marcada(dk) === 'sistema', '3) un valor desconocido vuelve a Sistema');

  // 4) Contraste de los colores (WCAG AA: 4.5)
  const pares = [['texto', 'fondo'], ['texto', 'superficie'], ['texto-2', 'fondo'], ['texto-2', 'superficie'], ['acento', 'fondo'], ['sobre-acento', 'acento'], ['rojo', 'fondo'], ['verde', 'fondo'], ['sobre-peligro', 'peligro-fondo']];
  for (const t of ['claro', 'oscuro']) {
    await elegir(t); await esperar(dk, t === 'claro' ? CLARO : OSCURO);
    const bajos = await dk.evaluate((lista) => { const e = document.createElement('i'); document.body.append(e);
      const luz = (v) => { e.style.color = `var(--${v})`; const [r, g, b] = getComputedStyle(e).color.match(/[\d.]+/g).map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
      const r = lista.map(([a, b]) => { const x = luz(a); const y = luz(b); return [`${a}/${b}`, (Math.max(x, y) + .05) / (Math.min(x, y) + .05)]; }).filter(x => !(x[1] >= 4.5)).map(x => x[0] + ' ' + x[1].toFixed(2)); e.remove(); return r; }, pares);
    ok(!bajos.length, `4) ${t}: los textos tienen contraste de 4.5 o más ${bajos.join(', ')}`);
  }

  // 5) Tamanos: chico, normal, plegable, acostado y tablet
  // Hasta Chromium 158 la pantalla tactil simulada se pierde al abrir una pagina de extension:
  // se vuelve a pedir, para medir con los tamanos que ve el telefono.
  await (await ctx.newCDPSession(dk)).send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  ok(await dk.evaluate(() => matchMedia('(pointer: coarse)').matches), '5) la prueba mide como pantalla táctil');
  for (const [ancho, alto] of [[320, 640], [412, 915], [700, 900], [915, 412], [1200, 800]]) {
    await dk.setViewportSize({ width: ancho, height: alto }); const mal = [];
    for (const tab of await dk.$$eval('nav button', b => b.map(x => x.id))) {
      await dk.click('#' + tab); await dk.waitForTimeout(150);
      const sobra = await dk.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (sobra > 0) mal.push(`${tab} +${sobra}px`);
    }
    ok(!mal.length, `5) ${ancho}x${alto}: ningún panel se sale a lo ancho ${mal.join(', ')}`);
  }
  await dk.setViewportSize({ width: 915, height: 412 }); ok(await dk.$eval('header', h => getComputedStyle(h).position) === 'static', '5) acostado, la cabecera no se queda fija');
  await dk.setViewportSize({ width: 320, height: 640 }); await dk.click('.ajustes > summary');
  const caja = await dk.$eval('.ajustes > .menu', e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }); ok(caja, '5) los ajustes caben en 320 px');
  const alturas = await dk.$$eval('.ajustes > summary, .selector-tema button', b => b.map(x => x.getBoundingClientRect().height)); ok(alturas.length === 4 && alturas.every(a => a >= 44), '5) con el dedo, los botones del tema miden 44 px o más: ' + alturas.join(', '));

  ok(!errores.length, 'sin errores de JavaScript ' + errores.join(' | '));
  await ctx.close(); srv.close(); terminar('tema');
})().catch(romper);
