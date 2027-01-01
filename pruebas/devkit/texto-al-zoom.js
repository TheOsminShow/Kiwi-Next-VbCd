// "Ajustar el texto al hacer zoom": el script de verdad, sacado del parche, en un Chromium que se cree teléfono y con
// dos dedos simulados. Corre en un mundo aparte, como en el navegador.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { RAIZ, ok, terminar, romper } = require('./util.js');
const parche = fs.readFileSync(path.join(process.env.PARCHES || path.join(RAIZ, 'patches/KiwiNext'), 'helium/ui/kiwi-texto-al-zoom.patch'), 'utf8');
const SCRIPT = parche.match(/SCRIPT =\n\+ +"""\n([\s\S]*?)\n\+ +""";/)[1].replace(/^\+ {0,12}/gm, '').replace(/\\\\/g, '\\');
const dormir = (ms) => new Promise((r) => { setTimeout(r, ms); });
const L = 'Había una vez un texto largo que hay que leer con calma en el teléfono. '.repeat(6);
const parrafos = (e, a = '') => Array.from({ length: 30 }, (_, i) => `<${e} id=p${i} ${a}>${i}. ${L}</${e}>`).join('');
const movil = '<meta name=viewport content="width=device-width">';
const PAGINAS = {
  movil: `${movil}<style>body{margin:0;font:16px sans-serif}header{position:fixed;top:0;left:0;right:0;height:48px;background:#ccd}main{padding:60px 12px}</style><header>Encabezado que se queda</header><main>${parrafos('p')}<button id=b style="width:100%">Un botón muy ancho con bastante texto</button><input id=i style="width:100%"><pre id=pre style="overflow-x:auto">${'codigo '.repeat(30)}</pre></main>`,
  escritorio: `<meta name=viewport content="width=980"><style>body{margin:0;font:16px sans-serif}main{display:grid;grid-template-columns:640px 280px;gap:20px;padding:60px 12px}</style><main><div>${parrafos('p')}</div><div>${L}</div></main>`,
  'sin párrafos': `${movil}<style>body{margin:0}.c{padding:20px;min-width:300px;text-align:justify}</style>${parrafos('div', 'class=c style="color:red;max-width:900px"')}`,
  'caja que se mueve': `${movil}<style>html,body{margin:0;height:100%}#s{height:100%;overflow-y:auto;padding:10px;box-sizing:border-box}</style><div id=s>${parrafos('p')}</div>`,
  'movimiento suave': `${movil}<style>html{scroll-behavior:smooth}</style>${parrafos('p')}`,
  'de derecha a izquierda': `${movil}<body dir=rtl>${parrafos('p')}`,
};
// El atributo style sin espacios: al devolver un valor, Chromium lo escribe con otros.
const copia = () => document.documentElement.outerHTML.replace(/style="([^"]*)"/g, (_, c) => `style=${c.replace(/\s/g, '').replace(/;$/, '')}`);

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || chromium.executablePath(), args: ['--headless=new'] });
  await Promise.all(Object.entries(PAGINAS).map(async ([n, html]) => {
    const c = await b.newContext({ viewport: { width: 412, height: 800 }, isMobile: true, hasTouch: true }); const p = await c.newPage(); const s = await c.newCDPSession(p);
    const errores = []; p.on('pageerror', (e) => errores.push(e.message)); s.on('Runtime.exceptionThrown', (e) => errores.push(e.exceptionDetails.text)); await s.send('Runtime.enable');
    await p.setContent(`<!doctype html>${html}`); await p.evaluate(() => (document.querySelector('#s') || window).scrollTo({ top: 2500, behavior: 'instant' })); await dormir(300);
    const antes = await p.evaluate(copia); const { frameTree } = await s.send('Page.getFrameTree'); const { executionContextId } = await s.send('Page.createIsolatedWorld', { frameId: frameTree.frame.id, worldName: 'kiwi' });
    const correr = async () => { const r = await s.send('Runtime.evaluate', { expression: SCRIPT, contextId: executionContextId }); if (r.exceptionDetails) errores.push(r.exceptionDetails.exception.description); };
    const toque = (type, d) => s.send('Input.dispatchTouchEvent', { type, touchPoints: d ? [{ x: 200, y: 400 - d, id: 0 }, { x: 200, y: 400 + d, id: 1 }] : [] });
    const escala = () => p.evaluate(() => visualViewport.scale);
    const pellizcar = async (meta) => { const mas = meta > await escala(); let d = mas ? 40 : 200; await toque('touchStart', d); for (;;) { d += mas ? 2 : -2; if (d < 10 || d > 390) break; await toque('touchMove', d); await dormir(16); const z = await escala(); if (mas ? z >= meta : z <= meta) break; } };
    const quieto = async () => { let v = ''; for (let i = 0; i < 40; i++) { await dormir(300); const o = await p.evaluate(() => [document.querySelectorAll('[style*=max-width]').length, document.querySelector('#p14').getBoundingClientRect().top, document.querySelector('#p14').offsetWidth].join()); if (o === v) break; v = o; } };
    const soltar = async () => { await toque('touchEnd', 0); await correr(); await quieto(); };
    const lugar = () => p.evaluate(() => { const V = visualViewport; for (const y of [0.5, 0.45, 0.55]) { const r = document.caretRangeFromPoint(V.offsetLeft + V.width / 2, V.offsetTop + V.height * y); const e = r?.startContainer.parentElement?.closest('p,.c'); if (e) { const q = e.getBoundingClientRect(); return { letra: +e.id.slice(1) * 435 + r.startOffset, izq: Math.round(q.left - V.offsetLeft), der: Math.round(V.offsetLeft + V.width - q.right), ancho: Math.round(V.width) }; } } return {}; });
    const cabe = (x) => x.izq >= -1 && x.der >= -1;
    // Lo más que se mueve la lectura de un cuadro al siguiente mientras se acomoda.
    const vigilar = () => p.evaluate(() => { window.K = []; const g = () => { const V = visualViewport; const r = document.caretRangeFromPoint(V.offsetLeft + V.width / 2, V.offsetTop + V.height / 2); const e = r?.startContainer.parentElement?.closest('p,.c'); if (e) K.push(+e.id.slice(1) * 435 + Math.min(435, r.startOffset)); window.G = requestAnimationFrame(g); }; g(); });
    const salto = () => p.evaluate(() => { cancelAnimationFrame(G); return K.reduce((m, v, i) => Math.max(m, i ? Math.abs(v - K[i - 1]) : 0), 0); });
    const grande = n === 'escritorio'; const z1 = grande ? 1.1 : 1.8; const fin = grande ? 0.421 : 1;

    await pellizcar(z1); await dormir(400); const a = await lugar(); ok(!cabe(a) && await p.evaluate(copia) === antes, `${n}: con los dedos en la pantalla no cambia nada`);
    await vigilar(); await soltar(); let m = await salto(); const d = await lugar(); ok(cabe(d), `${n}: al soltarlos, el texto cabe a lo ancho (${JSON.stringify(d)})`); ok(m < 130, `${n}: y se sigue leyendo en la misma línea (${m} letras)`);
    if (n === 'movil') {
      const q = await p.evaluate(() => { const w = (i) => document.querySelector(i).offsetWidth; return { boton: w('#b'), caja: w('#i'), codigo: w('#pre'), barra: w('header'), ve: visualViewport.width }; });
      ok(q.boton <= q.ve && q.caja <= q.ve, `${n}: el botón y la caja de texto también caben (${JSON.stringify(q)})`); ok(q.codigo === 388 && q.barra === 412, `${n}: el código y la barra fija no se tocan`);
      const t = await p.evaluate(copia); await p.setViewportSize({ width: 412, height: 500 }); await dormir(600); ok(await p.evaluate(copia) === t, `${n}: abrir el teclado no mueve el texto`); await p.setViewportSize({ width: 412, height: 800 }); await dormir(600);
    }
    await pellizcar(z1 * 1.5); await soltar(); const e = await lugar(); ok(cabe(e) && e.ancho < d.ancho, `${n}: con más zoom vuelve a caber (${JSON.stringify(e)})`);
    for (let i = 0; i < 4 && await escala() > fin + 0.01; i++) { await pellizcar(fin); await vigilar(); await soltar(); m = await salto(); ok(m < 130, `${n}: al alejar se sigue en la misma línea (${m} letras)`); }
    ok(await p.evaluate(copia) === antes, `${n}: y la página queda como estaba`);
    if (n === 'sin párrafos') { await pellizcar(2); await soltar(); await p.evaluate(() => { document.querySelector('#p3').style.maxWidth = '77px'; }); for (let i = 0; i < 4 && await escala() > 1.01; i++) { await pellizcar(1); await soltar(); } ok(await p.evaluate(() => document.querySelector('#p3').style.maxWidth) === '77px', `${n}: lo que cambió el sitio mientras tanto se respeta`); }
    ok(await p.evaluate(() => typeof window.__kiwiZoomText) === 'undefined', `${n}: los scripts de la página no ven el nuestro`); ok(!errores.length, `${n}: sin errores (${errores})`);
    await c.close();
  }));
  await b.close(); terminar('texto-al-zoom');
})().catch(romper);
