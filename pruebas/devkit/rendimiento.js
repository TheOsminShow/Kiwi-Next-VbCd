// Prueba de la Fase 4 (panel Rendimiento) en Chromium 158.
const { EXT, TMP, modulo, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http'); const fs = require('fs');
const png = fs.readFileSync(EXT + '/iconos/128.png');
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>SPA de prueba</title>
<style>body{font:16px sans-serif;margin:0} nav{padding:8px} .grande{font-size:28px} #hero{display:block;width:360px;height:270px}</style></head><body>
<nav><a id="ir" href="/pagina2">Ir a página 2</a> <button id="lento">Botón lento</button> <button id="rapido">Rápido</button>
<button id="mover">Mover</button> <button id="nodos">Nodos</button></nav>
<main id="main"><img id="hero" src="/hero.png" alt="hero"><h1 class="grande">Inicio de la app</h1><p>Contenido inicial.</p></main>
<script>
document.getElementById('ir').addEventListener('click', (e) => {
  e.preventDefault();
  history.pushState({}, '', '/pagina2');
  document.getElementById('main').innerHTML = '<h1 class="grande">Página 2 de la SPA</h1><p id="texto2">' + 'Texto nuevo de la página dos. '.repeat(60) + '</p>';
});
document.getElementById('lento').addEventListener('click', function lento() { const t = performance.now(); while (performance.now() - t < 300) {} document.body.append(' x'); });
// 40 ms: rápido (menos de 104), pero sobre los 16 desde los que Chromium avisa.
const ocupar = () => { const t = performance.now(); while (performance.now() - t < 40) {} };
document.getElementById('rapido').addEventListener('click', () => { ocupar(); document.body.append(' r'); });
document.getElementById('mover').addEventListener('click', () => { ocupar(); setTimeout(() => { const d = document.createElement('div'); d.style.height = '320px'; document.body.prepend(d); }, 1200); });
document.getElementById('nodos').addEventListener('click', () => { const f = document.createDocumentFragment(); for (let i = 0; i < 5000; i++) f.append(document.createElement('div')); document.body.append(f); });
</script></body></html>`;
const srv = http.createServer((q, r) => {
  if (q.url.startsWith('/hero.png')) { setTimeout(() => { r.writeHead(200, { 'Content-Type': 'image/png' }); r.end(png); }, 400); return; }
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(html);
});
const errores = [];

(async () => {
  const { analyzeEvents } = await import(modulo('@paulirish/trace_engine/analyze-trace.mjs'));
  const analizar = async (archivo) => {
    const ev = JSON.parse(fs.readFileSync(archivo, 'utf8')).traceEvents;
    const { parsedTrace } = await analyzeEvents(ev);
    const d = parsedTrace.data; const m = d.Meta;
    const plm = d.PageLoadMetrics.metricScoresByFrameId.get(m.mainFrameId);
    const metricas = plm ? [...plm.values()].flatMap((v) => [...v.entries()].map(([k, x]) => k + '=' + (x.timing !== undefined ? Math.round(Number(x.timing) / 1000) + 'ms' : '?'))) : [];
    const nombres = new Set(ev.map((e) => e.name));
    return { marco: m.mainFrameId, navegaciones: m.navigationsByNavigationId.size, metricas, eventos: ev.length, nombres };
  };
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const ctx = await navegador(EXT, { deviceScaleFactor: 2, acceptDownloads: true });
  const sw = ctx.serviceWorkers().find(w => w.url().startsWith('chrome-extension://')) || await ctx.waitForEvent('serviceworker', w => w.url().startsWith('chrome-extension://'));
  const extId = new URL(sw.url()).host;
  const page = await ctx.newPage(); page.on('pageerror', e => errores.push('pagina: ' + e));
  await page.goto(base + '/'); await page.waitForFunction(() => document.getElementById('hero')?.complete);
  const propias = await page.evaluate(() => ({
    ttfb: performance.getEntriesByType('navigation')[0].responseStart,
    fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime,
  }));
  // La imagen tarda 400 ms: se espera su LCP, que llega un cuadro después de cargar. waitForFunction no sirve, no espera promesas.
  propias.lcp = await page.evaluate(() => new Promise((ok) => {
    let ultimo = 0;
    new PerformanceObserver((l) => { ultimo = l.getEntries().at(-1).startTime; if (ultimo >= 400) ok(ultimo); }).observe({ type: 'largest-contentful-paint', buffered: true });
    setTimeout(() => ok(ultimo), 8000);
  }));
  await page.waitForTimeout(1600);
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({ url: b + '/*' }))[0].id, base);
  const dk = await ctx.newPage(); dk.on('pageerror', e => errores.push('devkit: ' + e));
  await dk.setViewportSize({ width: 412, height: 915 });
  await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`); await dk.waitForSelector('.perfil', { state: 'attached' });
  await dk.click('#tab-rend');
  await dk.waitForSelector('.nav-tarjeta[data-tipo="carga"]');
  const estado = () => dk.evaluate(() => kiwiDevKitPagina.rendimiento().estado());
  const valor = (tipo, k) => dk.$eval(`#navegaciones .nav-tarjeta[data-tipo="${tipo}"] .metrica[data-metrica="${k}"]`, (m) => ({ texto: m.querySelector('.valor-metrica').textContent, clase: m.className.replace('metrica ', '') }));
  const enPagina = async (fn) => { await page.bringToFront(); const r = await fn(); await dk.bringToFront(); await dk.waitForTimeout(1300); return r; };

  // 1) Carga: TTFB, FCP y LCP iguales a los que mide la propia pagina
  let e = await estado();
  const carga = e.actual.navs.find((n) => n.tipo === 'carga');
  const dif = (a, b) => Math.abs(a - b);
  ok(dif(carga.ttfb, propias.ttfb) < 1 && dif(carga.fcp, propias.fcp) < 1 && dif(carga.lcp, propias.lcp) < 1,
    `1) carga: TTFB ${carga.ttfb.toFixed(1)} / FCP ${carga.fcp.toFixed(1)} / LCP ${carga.lcp.toFixed(1)} ms = los de la página (${propias.ttfb.toFixed(1)} / ${propias.fcp.toFixed(1)} / ${propias.lcp.toFixed(1)})`);
  ok(/img#hero \(hero\.png\)/.test(carga.lcpEl) && carga.lcp >= 400, '1) elemento del LCP: ' + carga.lcpEl + ' (la imagen tarda 400 ms en llegar)');
  const pista = await dk.$eval('#rend-cuerpo', (c) => c.textContent);
  ok(/empezó a medir a los/.test(pista), '1) avisa que empezó a medir tarde (abierto a los ' + (e.actual.desde / 1000).toFixed(1) + ' s)');

  // 2) Toque lento: INP de la carga
  await enPagina(() => page.click('#lento'));
  let inp = await valor('carga', 'inp');
  ok(parseInt(inp.texto) >= 300 && inp.clase === 'medio', `2) toque lento: INP de la carga ${inp.texto} (${inp.clase} = mejorable)`);

  // 3) Navegacion suave
  await enPagina(() => page.click('#ir'));
  await dk.waitForSelector('#navegaciones .nav-tarjeta[data-tipo="suave"]', { timeout: 5000 }).catch(() => {});
  e = await estado();
  const suave = e.actual.navs.find((n) => n.tipo === 'suave');
  ok(suave && suave.url.endsWith('/pagina2') && suave.sub === 'push' && suave.fcp > 0 && suave.lcp >= suave.fcp && /texto2|h1/.test(suave.lcpEl || ''),
    `3) navegación suave detectada: ${suave && ruta(suave.url)} (${suave && suave.sub}) FCP ${suave && Math.round(suave.fcp)} ms, LCP ${suave && Math.round(suave.lcp)} ms en ${suave && suave.lcpEl}`);
  const primeraTarjeta = await dk.$eval('#navegaciones .nav-tarjeta', (t) => t.dataset.tipo);
  ok(primeraTarjeta === 'suave', '3) la navegación más nueva va arriba');

  // 4) Cambio de diseño y toque lento despues de la navegacion suave: cuentan para ella
  await enPagina(async () => { await page.click('#mover'); await page.waitForTimeout(1500); await page.click('#lento'); });
  const cls = await valor('suave', 'cls');
  const inpSuave = await valor('suave', 'inp');
  const clsCarga = await valor('carga', 'cls');
  // CLS que calcula la propia pagina para su navegacion suave
  const clsPagina = await page.evaluate(() => {
    const id = performance.getEntriesByType('soft-navigation')[0].navigationId;
    return new Promise((ok) => new PerformanceObserver((l) => ok(l.getEntries().filter((x) => x.navigationId === id && !x.hadRecentInput).reduce((s, x) => s + x.value, 0)))
      .observe({ type: 'layout-shift', buffered: true }));
  });
  ok(Math.abs(parseFloat(cls.texto) - clsPagina) < 0.001 && cls.clase === nota(clsPagina) && parseFloat(clsCarga.texto) === 0,
    `4) CLS de la navegación suave ${cls.texto} (${cls.clase}) = el de la página (${clsPagina.toFixed(3)}); la carga sigue en ${clsCarga.texto}`);
  ok(parseInt(inpSuave.texto) >= 300, '4) INP de la navegación suave: ' + inpSuave.texto + ' (el de la carga no se mezcla)');
  await dk.waitForTimeout(200); await dk.locator('body').screenshot({ path: TMP + '/rend-metricas.png' });

  // 5) Interacciones con desglose y script culpable
  await dk.click('.chip[data-seccion="interacciones"]');
  await dk.waitForSelector('#interacciones .interaccion');
  const lentas = await dk.$$eval('#interacciones .interaccion', (l) => l.map((x) => ({ obj: x.dataset.objetivo, dur: +x.dataset.dur, texto: x.textContent })));
  const lenta = lentas.find((x) => x.obj === 'button#lento');
  ok(lenta && lenta.dur >= 300 && /Código (29\d|3\d\d) ms/.test(lenta.texto) && /BUTTON#lento\.onclick/.test(lenta.texto),
    `5) interacción lenta: ${lenta && lenta.texto.replace(/\s+/g, ' ').slice(0, 140)}`);
  await dk.check('#solo-lentas');
  await dk.waitForTimeout(100);
  const soloLentas = await dk.$$eval('#interacciones .interaccion', (l) => l.map((x) => +x.dataset.dur));
  ok(soloLentas.length === 2 && soloLentas.every((d) => d > 200) && lentas.length > 2, `5) filtro "solo lentas": ${soloLentas.length} de ${lentas.length} (${soloLentas.join(', ')} ms)`);
  await dk.waitForTimeout(200); await dk.locator('body').screenshot({ path: TMP + '/rend-interacciones.png' });
  await dk.uncheck('#solo-lentas');

  // 6) Recargar y medir: mide desde el inicio y guarda la carga anterior
  await dk.click('.chip[data-seccion="metricas"]');
  await dk.click('[data-accion="recargar-medir"]');
  await page.waitForFunction(() => document.getElementById('hero')?.complete);
  await dk.waitForTimeout(1500);
  // La duración incluye lo que tarda la máquina en atender y pintar. Si se traba, ese toque sale lento y no
  // prueba nada: se toca otra vez. Si un toque no llega, el colector no ve los rápidos y la prueba falla.
  let rapida; let toques = [];
  for (let n = 1; n <= 5; n++) {
    await enPagina(() => page.click('#rapido'));
    // Chromium entrega la interacción cuando puede: se espera a que llegue, no un tiempo fijo.
    for (let i = 0; i < 40; i++) {
      e = await estado();
      toques = e.actual.interacciones.filter((x) => x.obj === 'button#rapido');
      if (toques.length >= n) break;
      await dk.waitForTimeout(200);
    }
    rapida = toques.find((x) => x.dur < 104);
    if (rapida || toques.length < n) break;
  }
  ok(e.actual.desde < 300 && e.anteriores.length === 1 && e.anteriores[0].navs.length === 2 && await dk.$('#anteriores .nav-tarjeta[data-tipo="suave"]'),
    `6) "Recargar y medir": empieza a medir a los ${e.actual.desde} ms; la carga anterior (con su navegación suave) queda en "Cargas anteriores"`);
  ok(rapida, '6) con el colector desde el inicio, también cuenta un toque rápido (' + (toques.map((x) => x.dur).join(', ') || 'ninguno') + ' ms)');

  // 7) Memoria y nodos
  await dk.click('.chip[data-seccion="memoria"]');
  await dk.waitForFunction(() => kiwiDevKitPagina.rendimiento().estado().muestras >= 2, null, { timeout: 8000 });
  const antes = (await estado()).ultima.Nodes;
  await enPagina(() => page.click('#nodos'));
  await dk.waitForTimeout(2200);
  const despues = (await estado()).ultima.Nodes;
  const datos = await dk.$$eval('#memoria div', (d) => Object.fromEntries(d.map((x) => [x.dataset.dato, x.querySelector('dd').textContent])));
  const graficos = await dk.$$eval('.grafico polyline', (p) => p.length);
  ok(despues - antes >= 5000 && /\d/.test(datos.heap) && graficos === 2, `7) memoria: nodos ${antes} → ${despues} tras agregar 5000; heap ${datos.heap}; hilo ocupado ${datos.ocupacion}; ${graficos} gráficos`);
  await dk.waitForTimeout(200); await dk.locator('body').screenshot({ path: TMP + '/rend-memoria.png' });

  // 8) Grabar traza y abrirla con el motor de DevTools
  await dk.click('.chip[data-seccion="traza"]');
  await dk.click('#grabar');
  await dk.waitForSelector('#detener-traza');
  await enPagina(async () => { await page.click('#lento'); await page.waitForTimeout(300); });
  const [d1] = await Promise.all([dk.waitForEvent('download', { timeout: 60000 }), dk.click('#detener-traza')]);
  const ruta1 = TMP + '/' + d1.suggestedFilename(); await d1.saveAs(ruta1);
  const a1 = await analizar(ruta1);
  ok(/^traza-127\.0\.0\.1_\d+-\d{8}-\d{6}\.json$/.test(d1.suggestedFilename()) && a1.marco && a1.nombres.has('EventDispatch') && a1.nombres.has('ProfileChunk'),
    `8) Grabar: ${d1.suggestedFilename()} (${(fs.statSync(ruta1).size / 1024).toFixed(0)} KB, ${a1.eventos} eventos); DevTools encuentra el marco y el clic`);
  t0 = Date.now();
  await dk.click('#grabar-recarga');
  const d2 = await dk.waitForEvent('download', { timeout: 60000 });
  const ruta2 = TMP + '/' + d2.suggestedFilename(); await d2.saveAs(ruta2);
  const a2 = await analizar(ruta2);
  ok(a2.marco && a2.navegaciones >= 1 && a2.metricas.some((x) => x.startsWith('LCP=')) && a2.metricas.some((x) => x.startsWith('FCP=')),
    `8) Grabar recarga: se detuvo sola en ${((Date.now() - t0) / 1000).toFixed(1)} s; DevTools lee ${a2.navegaciones} navegación y ${a2.metricas.join(' ')}`);
  const tarjeta = await dk.textContent('#ultima-traza');
  ok(/eventos/.test(tarjeta), '8) resumen: ' + tarjeta.replace(/Descargar otra vez/, '').replace(/\s+/g, ' '));
  await dk.waitForTimeout(200); await dk.locator('body').screenshot({ path: TMP + '/rend-traza.png' });

  // 9) Cerrar el DevKit con un perfil activo: se quita el colector y se apaga Performance
  await sw.evaluate((id) => kiwiDevKit.aplicar(id, '4g-rapido'), tabId);
  await dk.close();
  await page.waitForTimeout(800);
  await page.reload(); await page.waitForFunction(() => document.getElementById('hero')?.complete);
  const tras = await sw.evaluate(async (id) => {
    const s = (m, p) => chrome.debugger.sendCommand({ tabId: id }, m, p);
    const { frameTree } = await s('Page.getFrameTree');
    const { executionContextId } = await s('Page.createIsolatedWorld', { frameId: frameTree.frame.id, worldName: 'Kiwi NXT DevKit' });
    const v = await s('Runtime.evaluate', { expression: 'typeof globalThis.__kiwiRendimiento', contextId: executionContextId, returnByValue: true });
    let perf;
    perf = (await s('Performance.getMetrics')).metrics.length; // 0 = apagado
    const { colectores = {} } = await chrome.storage.session.get('colectores');
    return { colector: v.result.value, perf, guardado: colectores[id] };
  }, tabId);
  ok(tras.colector === 'undefined' && tras.guardado === undefined && tras.perf === 0, `9) DevKit cerrado con 4G+ activo: la página nueva ya no tiene colector (${tras.colector}) y Performance está apagado (${tras.perf} métricas)`);
  await sw.evaluate((id) => kiwiDevKit.aplicar(id, 'sin-modificacion'), tabId);

  ok(errores.length === 0, 'errores de JavaScript: ' + (errores.length ? errores.join(' / ') : 'ninguno'));
  await ctx.close(); srv.close(); terminar('rendimiento');
})().catch(romper);
function nota(v) { return v <= 0.1 ? 'bueno' : v <= 0.25 ? 'medio' : 'malo'; }
function ruta(u) { try { return new URL(u).pathname; } catch (e) { return u; } }
let t0;
