// Prueba de la Fase 3 (panel Fuentes) en Chromium 158.
const { EXT, TMP, modulo, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http'); const fs = require('fs');
const acorn = require('acorn');
const preact = fs.readFileSync(modulo('preact/dist/preact.min.js'), 'utf8');
const d3 = fs.readFileSync(modulo('d3/dist/d3.min.js'), 'utf8');
const css = 'body{margin:0;font-family:"Prueba",serif}a:hover>b{color:#c00}@font-face{font-family:"Prueba";src:url(/fuente.ttf)}@media (min-width:600px){.x{display:grid}}';
const png = fs.readFileSync(EXT + '/iconos/48.png');
const fuente = fs.readFileSync('/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf');  // paquete fonts-liberation
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="10"><rect width="20" height="10" fill="#2F7FD6"/></svg>';
// HTML con saltos \r\n, un "debugger;", una plantilla de varias lineas, eval y un intento de inyeccion.
const html = [
  '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Fuentes de prueba</title>',
  '<link rel="stylesheet" href="/estilos.min.css">',
  '<script>debugger; window.despuesDelDebugger = true; var plantilla = `uno', '', 'dos`;',
  'var trampa = "</scr" + "ipt><img src=x onerror=window.__inyectado=1>";',
  'eval("var evaluado = 41 + 1;");</script>',
  '<script src="/app.min.js"></script><script src="/d3.min.js"></script>',
  '</head><body class="x"><h1>Hola</h1><img src="/logo.png" alt="logo"><img src="/logo.svg" alt="svg">',
  '<b>Texto con la fuente de prueba</b><iframe src="/marco.html"></iframe>',
  '<p>Palabra final buscable: kiwifinal</p></body></html>',
].join('\r\n');
const marco = '<!doctype html><title>Marco</title><script>window.enMarco = 1;</script><p>iframe</p>';
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  const enviar = (tipo, cuerpo) => { r.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-store' }); r.end(cuerpo); };
  if (u === '/app.min.js') return enviar('text/javascript', preact);
  if (u === '/d3.min.js') return enviar('text/javascript', d3);
  if (u === '/estilos.min.css') return enviar('text/css', css);
  if (u === '/logo.png') return enviar('image/png', png);
  if (u === '/logo.svg') return enviar('image/svg+xml', svg);
  if (u === '/fuente.ttf') return enviar('font/ttf', fuente);
  if (u === '/marco.html') return enviar('text/html; charset=utf-8', marco);
  enviar('text/html; charset=utf-8', html);
});
const errores = [];
const arbol = (s) => JSON.stringify(acorn.parse(s, { ecmaVersion: 'latest' }), (k, v) => (['start', 'end', 'loc', 'range'].includes(k) ? undefined : v));

(async () => {
  const { formatear } = await import(EXT + '/formatear.js');
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const ctx = await navegador(EXT, { deviceScaleFactor: 2, acceptDownloads: true });
  const sw = ctx.serviceWorkers().find(w => w.url().startsWith('chrome-extension://')) || await ctx.waitForEvent('serviceworker', w => w.url().startsWith('chrome-extension://'));
  const extId = new URL(sw.url()).host;
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  const page = await ctx.newPage(); page.on('pageerror', e => errores.push('pagina: ' + e));
  await page.goto(base + '/'); await page.waitForFunction(() => window.despuesDelDebugger === true && document.fonts.status === 'loaded');
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({ url: b + '/*' }))[0].id, base);
  const dk = await ctx.newPage(); dk.on('pageerror', e => errores.push('devkit: ' + e));
  await dk.setViewportSize({ width: 412, height: 915 });
  await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`); await dk.waitForSelector('.perfil', { state: 'attached' });
  await dk.click('#tab-fuentes');
  await dk.waitForSelector('#archivos .archivo');
  await dk.waitForSelector('#scripts-extra .archivo');
  const estado = () => dk.evaluate(() => { const e = kiwiDevKitPagina.fuentes().estado(); return { ...e, abierto: e.abierto && { ...e.abierto, texto: undefined, formateadoTexto: undefined } }; });
  const mostrado = () => dk.evaluate(() => kiwiDevKitPagina.fuentes().estado().mostrado);
  const abrir = async (sel) => {
    await dk.click(sel);
    await dk.waitForFunction(() => { const m = document.querySelector('#visor-meta').textContent; return m && m !== 'Cargando...'; });
  };
  const volver = async () => { await dk.click('#volver'); await dk.waitForSelector('#fuentes-lista:not([hidden])'); };

  // 1) Lista de archivos
  const nombres = await dk.$$eval('#archivos .archivo .nombre', n => n.map(x => x.textContent));
  const esperados = ['(índice)', 'app.min.js', 'd3.min.js', 'estilos.min.css', 'logo.png', 'logo.svg', 'fuente.ttf', 'marco.html'];
  ok(esperados.every(n => nombres.includes(n)), '1) archivos listados: ' + nombres.filter(n => !n.includes('línea') && !n.startsWith('eval')).join(', '));
  const grupos = await dk.$$eval('.grupo', g => g.map(x => x.textContent));
  ok(grupos[0].startsWith('127.0.0.1:') && grupos.some(g => g.startsWith('Scripts en línea y eval')), '1) agrupados por servidor: ' + grupos.join(' | '));
  const extra = await dk.$$eval('#scripts-extra .nombre', n => n.map(x => x.textContent));
  ok(extra.some(n => /en línea, línea 3$/.test(n)) && extra.some(n => /en línea, línea 1$/.test(n)) && extra.some(n => n.startsWith('eval · VM')),
    '2) scripts en línea (página e iframe) y eval: ' + extra.join(' | '));
  // 3) Filtros y buscador
  const chipsTexto = await dk.$$eval('.chip', c => c.map(x => x.textContent));
  await dk.click('.chip[data-filtro="css"]');
  const soloCss = await dk.$$eval('#archivos .archivo .nombre', n => n.map(x => x.textContent));
  await dk.click('.chip[data-filtro="todo"]');
  await dk.fill('#buscar-archivo', 'logo');
  const conLogo = await dk.$$eval('#archivos .archivo .nombre', n => n.map(x => x.textContent));
  await dk.fill('#buscar-archivo', '');
  ok(soloCss.join() === 'estilos.min.css' && conLogo.join() === 'logo.png,logo.svg', `3) filtros (${chipsTexto.join(', ')}): Estilos → ${soloCss.join()}; buscar "logo" → ${conLogo.join()}`);
  await dk.waitForTimeout(200); await dk.locator('body').screenshot({ path: TMP + '/fuentes-lista.png' });

  // 4) Visor: JS minificado
  await abrir('.archivo[data-url$="/app.min.js"]');
  let e = await estado();
  const meta = await dk.textContent('#visor-meta');
  const pista = await dk.textContent('#visor-pista');
  const colores = await dk.$$eval('#codigo-texto span', s => s.length);
  const numeros = await dk.$eval('.numeros', n => n.textContent.split('\n').length);
  ok(e.mostrado === preact && colores > 500 && numeros === preact.replace(/\n$/, '').split('\n').length, `4) app.min.js: ${meta}; ${colores} colores; ${numeros} números de línea`);
  ok(/minificado/.test(pista), '4) pista de minificado: ' + pista);
  // 5) Formatear
  let t0 = Date.now();
  await dk.click('#formatear');
  await dk.waitForFunction(() => document.querySelector('#formatear').getAttribute('aria-pressed') === 'true');
  const msFormatear = Date.now() - t0;
  e = await estado();
  const lineasF = e.mostrado.split('\n').length;
  ok(e.formateado && lineasF > 200 && e.mostrado === formatear(preact, 'js') && arbol(e.mostrado) === arbol(preact),
    `5) Formatear: ${preact.split('\n').length} → ${lineasF} líneas en ${msFormatear} ms, mismo árbol sintáctico`);
  // 6) Buscar en el archivo
  await dk.fill('#buscar-texto', 'function');
  await dk.waitForTimeout(400);
  const esperadas = e.mostrado.toLowerCase().split('function').length - 1;
  let contador = await dk.textContent('#contador');
  await dk.click('#siguiente');
  const contador2 = await dk.textContent('#contador');
  const resaltado = await dk.evaluate(() => [...CSS.highlights.get('kiwi-actual')][0].toString());
  const todas = await dk.evaluate(() => CSS.highlights.get('kiwi-coincidencias').size);
  ok(contador === `1/${esperadas}` && contador2 === `2/${esperadas}` && resaltado === 'function' && todas === esperadas,
    `6) buscar "function": ${contador} → ${contador2}, ${todas} resaltadas, la actual dice "${resaltado}"`);
  await dk.waitForTimeout(200); await dk.screenshot({ path: TMP + '/fuentes-visor.png' });
  // 7) Copiar y Descargar (lo que se ve: formateado)
  await dk.evaluate(() => { const original = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = (t) => original(t).then(() => { window.__copiado = t; }); });
  await dk.click('#copiar');
  await dk.waitForFunction(() => typeof window.__copiado === 'string');
  const copiado = await dk.evaluate(() => window.__copiado);
  ok(copiado === formatear(preact, 'js') && /Copiado/.test(await dk.textContent('#aviso')), `7) Copiar: ${copiado.length} caracteres (texto formateado) al portapapeles`);
  const [descarga] = await Promise.all([dk.waitForEvent('download'), dk.click('#descargar')]);
  const ruta = await descarga.path();
  ok(descarga.suggestedFilename() === 'app.min.js' && fs.readFileSync(ruta, 'utf8') === formatear(preact, 'js'), '7) Descargar: ' + descarga.suggestedFilename() + ' con el texto formateado');
  await dk.click('#formatear');
  e = await estado();
  ok(!e.formateado && e.mostrado === preact, '5) Formatear otra vez vuelve al original');
  await volver();

  // 8) Script en linea: escapado (nada se ejecuta en el DevKit) y "debugger;" visible
  await dk.fill('#buscar-archivo', 'línea 3');
  await abrir('#scripts-extra .archivo');
  e = await estado();
  const img = await dk.$$eval('#codigo-texto img, #codigo-texto script', x => x.length);
  const inyectado = await dk.evaluate(() => window.__inyectado);
  ok(e.mostrado.includes('debugger;') && e.mostrado.includes('<img src=x onerror') && img === 0 && inyectado === undefined,
    '8) script en línea: se ve "debugger;" y el <img onerror> como texto (0 elementos creados, nada ejecutado)');
  ok(e.mostrado.includes('uno\n\ndos'), '8) la plantilla de varias líneas se ve exacta (CRLF normalizado)');
  await volver();
  // 9) eval
  await dk.fill('#buscar-archivo', 'eval');
  await abrir('#scripts-extra .archivo');
  e = await estado();
  ok(e.mostrado.includes('var evaluado = 41 + 1;'), '9) eval: ' + JSON.stringify(e.mostrado));
  await volver();
  await dk.fill('#buscar-archivo', '');

  // 10) CSS y HTML con colores
  await abrir('.archivo[data-url$="/estilos.min.css"]');
  const cssColores = await dk.evaluate(() => ['s-se', 's-pr', 's-va', 's-pc', 's-nu'].map(c => c + ':' + document.querySelectorAll('#codigo-texto .' + c).length).join(' '));
  await dk.click('#formatear'); await dk.waitForFunction(() => document.querySelector('#formatear').getAttribute('aria-pressed') === 'true');
  e = await estado();
  ok(/s-se:[1-9].*s-pr:[1-9].*s-va:[1-9]/.test(cssColores) && e.mostrado.includes('a:hover>b {\n  color: #c00\n}'), '10) CSS: ' + cssColores + '; formateado ok');
  await volver();
  await abrir('.archivo[data-url="' + base + '/"]');
  const htmlColores = await dk.evaluate(() => ['s-et', 's-at', 's-va', 's-pc', 's-ca'].map(c => c + ':' + document.querySelectorAll('#codigo-texto .' + c).length).join(' '));
  e = await estado();
  const pistaHtml = await dk.textContent('#visor-pista');
  ok(/s-et:[1-9].*s-at:[1-9].*s-va:[1-9]/.test(htmlColores) && e.mostrado === html.replace(/\r\n/g, '\n'), '10) HTML (índice): ' + htmlColores + ' · ' + await dk.textContent('#visor-meta'));
  ok(/descargó otra vez/.test(pistaHtml), '10) HTML con "Cache-Control: no-store": se descarga otra vez y lo avisa');
  // 11) Busqueda con texto que tenia \r\n: la coincidencia cae en el lugar correcto
  await dk.fill('#buscar-texto', 'KIWIFINAL');
  await dk.waitForTimeout(400);
  const marcada = await dk.evaluate(() => [...CSS.highlights.get('kiwi-actual')][0].toString());
  ok(marcada === 'kiwifinal' && (await dk.textContent('#contador')) === '1/1', '11) buscar sin importar mayúsculas: "' + marcada + '" ' + await dk.textContent('#contador'));
  await dk.fill('#buscar-texto', '');
  await volver();

  // 12) Imagenes y tipografia
  await abrir('.archivo[data-url$="/logo.png"]');
  await dk.waitForFunction(() => document.querySelector('#imagen-medidas').textContent);
  const medidas = await dk.textContent('#imagen-medidas');
  const [dPng] = await Promise.all([dk.waitForEvent('download'), dk.click('#descargar')]);
  ok(medidas === '48 × 48 px' && fs.readFileSync(await dPng.path()).equals(png) && await dk.$eval('#codigo', c => c.hidden), '12) logo.png: ' + medidas + ', descarga idéntica byte a byte');
  await dk.waitForTimeout(150); await dk.locator('body').screenshot({ path: TMP + '/fuentes-imagen.png' });
  await volver();
  await abrir('.archivo[data-url$="/logo.svg"]');
  await dk.waitForFunction(() => document.querySelector('#imagen-medidas').textContent);
  const svgMedidas = await dk.textContent('#imagen-medidas');
  const svgColores = await dk.$$eval('#codigo-texto .s-et', s => s.length);
  ok(svgMedidas === '20 × 10 px' && svgColores > 0, '12) logo.svg: ' + svgMedidas + ' y su código con colores');
  await volver();
  await abrir('.archivo[data-url$="/fuente.ttf"]');
  await dk.waitForSelector('#muestra-fuente', { timeout: 5000 }).catch(() => {});
  const muestra = await dk.$('#muestra-fuente');
  ok(!!muestra && (await dk.textContent('#visor-meta')).includes('Tipografía'), '12) fuente.ttf: muestra con la tipografía · ' + await dk.textContent('#visor-meta'));
  await volver();

  // 13) Archivo grande: d3 (280 KB)
  t0 = Date.now();
  await abrir('.archivo[data-url$="/d3.min.js"]');
  await dk.evaluate(() => document.body.offsetHeight);
  const msAbrir = Date.now() - t0;
  // Tiempo real dentro de la pagina: clic, formatear, colorear y maquetar.
  const msD3 = await dk.evaluate(() => { const t0 = performance.now(); document.querySelector('#formatear').click(); document.body.offsetHeight; return Math.round(performance.now() - t0); });
  e = await estado();
  ok(arbol(e.mostrado) === arbol(d3), `13) d3.min.js (${Math.round(d3.length / 1024)} KB): abrir ${msAbrir} ms, formatear y pintar ${msD3} ms (${e.mostrado.split('\n').length} líneas)`);
  await volver();

  // 14) "debugger;" no detiene la pagina con Fuentes abierto
  t0 = Date.now();
  await page.reload();
  const siguio = await page.waitForFunction(() => window.despuesDelDebugger === true, null, { timeout: 5000 }).then(() => true, () => false);
  ok(siguio, `14) recargar con Fuentes abierto: el "debugger;" de la página no la detuvo (${Date.now() - t0} ms)`);
  await dk.waitForTimeout(800);
  const extra2 = await dk.$$eval('#scripts-extra .nombre', n => n.map(x => x.textContent));
  ok(extra2.filter(n => n.includes('en línea')).length === 2 && extra2.some(n => n.startsWith('eval')), '14) la lista se actualizó sola tras la recarga: ' + extra2.filter(n => !n.startsWith('eval')).join(' | ') + ' + eval');
  // Con el DevKit abierto durante la carga, el HTML sale de lo que vio Red (el original, sin descargar otra vez)
  await abrir('.archivo[data-url="' + base + '/"]');
  e = await estado();
  ok(e.mostrado === html.replace(/\r\n/g, '\n') && !/descargó otra vez/.test(await dk.textContent('#visor-pista')), '14) HTML tras recargar con el DevKit abierto: sale de lo que capturó Red, sin aviso');
  await volver();

  // 15) Al cerrar el DevKit con un perfil activo, el Debugger se apaga (la red sigue limitada)
  await sw.evaluate((id) => kiwiDevKit.aplicar(id, '3g-rapido'), tabId);
  // Prueba de comportamiento: si el Debugger esta activo, un script nuevo en la pagina llega como Debugger.scriptParsed.
  await sw.evaluate((id) => { self.__parseados = 0; chrome.debugger.onEvent.addListener((f, m) => { if (f.tabId === id && m === 'Debugger.scriptParsed') self.__parseados++; }); }, tabId);
  const scriptsVistos = async () => { await sw.evaluate(() => { self.__parseados = 0; }); await page.addScriptTag({ content: 'window.__sonda = (window.__sonda || 0) + 1;' }); await page.waitForTimeout(400); return sw.evaluate(() => self.__parseados); };
  const antes = await scriptsVistos();
  ok(antes > 0, '15) control: con Fuentes abierto la extensión ve los scripts nuevos (' + antes + ')');
  await dk.close();
  await page.waitForTimeout(800);
  const despues = await scriptsVistos();
  const perfil = await sw.evaluate((id) => kiwiDevKit.perfilDe(id), tabId);
  const conectada = await sw.evaluate(async (id) => { try { await chrome.debugger.sendCommand({ tabId: id }, 'Runtime.evaluate', { expression: '1' }); return true; } catch (e) { return false; } }, tabId);
  ok(despues === 0 && perfil === '3g-rapido' && conectada, `15) DevKit cerrado con 3G+ activo: Debugger apagado (${despues} scripts vistos), sigue conectada con el perfil ${perfil}`);
  await sw.evaluate((id) => kiwiDevKit.aplicar(id, 'sin-modificacion'), tabId);
  await page.waitForTimeout(500);
  const suelta = await sw.evaluate(async (id) => { try { await chrome.debugger.sendCommand({ tabId: id }, 'Runtime.evaluate', { expression: '1' }); return 'conectada'; } catch (e) { return 'suelta'; } }, tabId);
  ok(suelta === 'suelta', '15) sin perfil y sin DevKit: la extensión suelta la pestaña');

  ok(errores.length === 0, 'errores de JavaScript: ' + (errores.length ? errores.join(' / ') : 'ninguno'));
  await ctx.close(); srv.close(); terminar('fuentes');
})().catch(romper);
