// Kiwi NXT Tienda: el botón "Añadir a Kiwi NXT" en las tres tiendas, con tiendas de mentira.
const { RAIZ, TMP, ok, navegador, terminar, romper } = require('./util.js');
const fs = require('fs'); const crypto = require('crypto');
const EXT = TMP + '/tienda';
// El Chromium de escritorio no deja que una extensión escriba en la tienda de Chrome (Kiwi NXT sí):
// se prueba una copia que la busca en otro sitio. "open" es para que la prueba pueda leer la barra.
fs.cpSync(RAIZ + '/extensiones/kiwi-tienda', EXT, { recursive: true });
const cambiar = (archivo, ...cambios) => {
  let texto = fs.readFileSync(`${EXT}/${archivo}`, 'utf8');
  for (const [de, a] of cambios) { if (!texto.includes(de)) throw new Error(`${archivo} ya no dice ${de}`); texto = texto.replaceAll(de, a); }
  fs.writeFileSync(`${EXT}/${archivo}`, texto);
};
cambiar('manifest.json', ['chromewebstore.google.com', 'tienda-chrome.test']);
cambiar('tienda.js', ['chromewebstore.google.com', 'tienda-chrome.test'], ["mode: 'closed'", "mode: 'open'"]);

const TELEFONO = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36';
const A = 'a'.repeat(32); const B = 'b'.repeat(32); const C = 'c'.repeat(32);
const O = 'c'.repeat(31) + 'a'; const P = 'c'.repeat(31) + 'b';
const EDGE = 'https://microsoftedge.microsoft.com/addons/detail'; const CHROME = 'https://tienda-chrome.test/detail'; const OPERA = 'https://addons.opera.com/es-419/extensions/details';

(async () => {
  // Ningún nombre se busca de verdad: las tiendas son de mentira y nada sale a la red.
  const ctx = await navegador(EXT, { userAgent: TELEFONO, viewport: { width: 412, height: 800 }, isMobile: true, hasTouch: true, acceptDownloads: true }, [`--user-agent=${TELEFONO}`, '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND']);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 20000 });
  const m = JSON.parse(fs.readFileSync(EXT + '/manifest.json', 'utf8'));
  ok(new URL(sw.url()).host === 'hcjdabmnhcdmbbbhgpengebklglfamnc' && m.version === '0.2.7', `1) ID fijo ${new URL(sw.url()).host}, versión ${m.version}`);

  // Las respuestas tienen la forma de las reales (2026-12-23).
  await sw.evaluate(({ a, b, o }) => {
    self.pedidos = []; self.sinRed = false; self.sinHttps = false;
    self.fetch = async (url, opciones = {}) => {
      self.pedidos.push(`${opciones.method || 'GET'} ${url}`);
      if (self.sinRed) throw new TypeError('Failed to fetch');
      const u = new URL(url); const id = (/id=([a-z]+)/.exec(u.searchParams.get('x') || '') || [])[1];
      const xml = (app) => new Response(`<?xml version="1.0" encoding="UTF-8"?><gupdate protocol="2.0"><daystart elapsed_days="7296"/>${app}</gupdate>`);
      if (u.host === 'api.github.com') return self.github ? Response.json(self.github) : new Response('{}', { status: 403 });
      if (u.host === 'clients2.google.com') {
        return id === a ? xml(`<app appid="${id}" status="ok"><updatecheck _esbAllowlist="true" codebase="https://clients2.googleusercontent.com/crx/blobs/x/A_2_5.crx" size="9" status="ok" version="2.5"/></app>`)
          : xml(`<app appid="${id}" status="ok"><updatecheck _esbAllowlist="false" status="noupdate"/></app>`);
      }
      if (u.host === 'edge.microsoft.com') {
        return id === a || id === b ? xml(`<app appid="${id}" status="ok"><updatecheck status="ok" codebase="http://msedgeextensions.f.tlu.dl.delivery.mp.microsoft.com/filestreamingservice/files/${id}?P1=1&amp;P4=x%2fy%3d" version="${self.versionDeEdge || '3.1'}" hash_sha256="00" /></app>`)
          : xml(`<app appid="${id}" status="error-unknownApplication" />`);
      }
      // La ficha de Edge: 6 KB con el manifest de la extensión como texto (2026-12-24).
      if (u.host === 'microsoftedge.microsoft.com') return self.fichaDeEdge ? Response.json({ version: '1.78.0', manifest: JSON.stringify(self.fichaDeEdge) }) : new Response('Status Code: 404', { status: 404 });
      if (u.host.startsWith('msedgeextensions.sf.')) {
        if (self.sinHttps === 'corte') throw new TypeError('Failed to fetch');
        return new Response(null, { status: self.sinHttps ? 503 : 200 });
      }
      // Opera: con el ID manda a la ficha con nombre, como la tienda real (2026-12-24).
      const porId = /\/extensions\/details\/app_id\/([a-p]+)\/$/.exec(u.pathname);
      if (porId) {
        if (porId[1] !== o) return new Response(null, { status: 404 });
        const ficha = new Response(null); Object.defineProperty(ficha, 'url', { value: 'https://addons.opera.com/en/extensions/details/mi-bloqueador/' });
        return ficha;
      }
      if (u.pathname.endsWith('/no-existe/')) return new Response('<html>', { status: 404, headers: { 'content-type': 'text/html' } });
      return new Response(null, { headers: { 'content-type': 'application/x-chrome-extension', 'content-disposition': 'inline; filename=mi-bloqueador-1.78.0-1.crx' } });
    };
  }, { a: A, b: B, o: O });
  const pedidos = () => sw.evaluate(() => self.pedidos.splice(0));

  // Una tienda con las reglas de la de Edge (CSP con Trusted Types) y más ancha que el teléfono.
  let bajadas = [];
  await ctx.route(/^https?:\/\//, (r) => {
    const u = new URL(r.request().url());
    if (/crx/.test(u.pathname) || /\/extensions\/download\//.test(u.pathname) || u.host.startsWith('msedgeextensions')) {
      bajadas.push(u.href); return r.fulfill({ status: 200, contentType: 'application/x-chrome-extension', headers: { 'content-disposition': 'attachment; filename=extension.crx' }, body: 'Cr24' });
    }
    return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8',
      headers: { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; require-trusted-types-for 'script'; trusted-types nada" },
      body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mi Bloqueador - Complementos</title><h1>Mi  Bloqueador</h1><div style="width:640px;height:2400px;background:#eee">tienda</div>' });
  });
  const page = await ctx.newPage(); const errores = [];
  page.on('console', (x) => { if (x.type() === 'error') errores.push(x.text()); });
  const leer = () => page.evaluate(() => {
    const barra = document.querySelectorAll('kiwi-nxt-tienda'); if (!barra.length) return null;
    const s = barra[0].shadowRoot; const visto = (e) => (getComputedStyle(e).display === 'none' ? '' : e.innerText.replace(/\s+/g, ' '));
    const caja = s.querySelector('section').getBoundingClientRect(); const v = visualViewport;
    return { cuantas: barra.length, nombre: s.querySelector('b').innerText, estado: s.querySelector('p').innerText, boton: visto(s.querySelector('.principal')), apagado: s.querySelector('.principal').disabled,
      otra: visto(s.querySelector('.otra')), enlace: s.querySelector('.otra').href,
      seVe: caja.left >= v.offsetLeft && caja.right <= v.offsetLeft + v.width + 1 && caja.top >= v.offsetTop && caja.bottom <= v.offsetTop + v.height + 1 };
  });
  const lista = async () => { await page.waitForFunction(() => { const b = document.querySelector('kiwi-nxt-tienda'); return b && !/Preguntando/.test(b.shadowRoot.querySelector('p').innerText); }, null, { timeout: 10000 }); return leer(); };
  const abrir = async (url) => { await page.goto(url); return lista(); };
  const bajar = async () => { bajadas = []; const [d] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.locator('kiwi-nxt-tienda .principal').tap()]); return d.url(); };

  // Opera
  let e = await abrir(`${OPERA}/mi-bloqueador/`);
  ok(e.nombre === 'Mi Bloqueador' && e.estado === 'Versión 1.78.0' && e.boton === 'Añadir a Kiwi NXT' && !e.apagado && !e.otra, `2) Opera: sale el botón con el nombre y la versión (${e.nombre}, ${e.estado})`);
  const fondoBarra = () => page.evaluate(() => getComputedStyle(document.querySelector('kiwi-nxt-tienda').shadowRoot.querySelector('section')).backgroundColor);
  const temas = [await fondoBarra()]; // sin elegir, luego Oscuro, y Sistema con el teléfono en oscuro
  await sw.evaluate(() => chrome.storage.local.set({ tema: 'oscuro' })); await page.waitForTimeout(200); temas.push(await fondoBarra());
  await sw.evaluate(() => chrome.storage.local.set({ tema: 'sistema' })); await page.waitForTimeout(200); temas.push(await fondoBarra());
  await page.emulateMedia({ colorScheme: 'dark' }); temas.push(await fondoBarra()); await page.emulateMedia({ colorScheme: 'light' });
  ok(temas.join('|') === 'rgb(255, 255, 255)|rgb(31, 35, 41)|rgb(255, 255, 255)|rgb(31, 35, 41)', `3) la barra usa el tema elegido en la extensión, y sin elegir sigue al navegador (${temas.join(' ')})`);
  ok(e.seVe, '3) la barra se ve entera aunque la página sea más ancha que el teléfono');
  await page.screenshot({ path: TMP + '/tienda.png' });
  let d = await bajar(); e = await leer();
  ok(d === 'https://addons.opera.com/extensions/download/mi-bloqueador/' && page.url().endsWith('/mi-bloqueador/'), '4) Opera: al tocarlo baja la .crx oficial y la página sigue abierta');
  ok(/crx4chrome/.test(e.otra) && /Sitio externo, revisa la versión/.test(e.otra) && e.enlace === 'https://www.crx4chrome.com/s.php?s=Mi%20Bloqueador', '5) y ofrece crx4chrome con el nombre ya escrito, por si no se instala');
  e = await abrir(`${OPERA}/no-existe/`);
  ok(!e.boton && /no entrega/.test(e.estado) && /crx4chrome/.test(e.otra) && e.enlace.endsWith('?s=no%20existe'), '6) Opera sin descarga: solo queda "Descargar desde crx4chrome"');

  // Edge
  e = await abrir(`${EDGE}/mi-bloqueador/${A}`); d = await bajar();
  ok(e.estado === 'Versión 3.1' && d.startsWith('https://msedgeextensions.sf.tlu.') && d.endsWith('?P1=1&P4=x%2fy%3d'), '7) Edge: baja por https:// en vez de la dirección http:// que da la tienda');
  const sinHttps = []; bajadas = [];
  for (const como of [true, 'corte']) { // contesta 503, o alguien en la red corta la conexión
    await sw.evaluate((c) => { self.sinHttps = c; }, como);
    e = await abrir(`${EDGE}/mi-bloqueador/${A}`);
    const r = await sw.evaluate((id) => buscar({ tienda: 'edge', id }), A);
    sinHttps.push(r.estado === 'error' && !r.url && /no contestó/.test(e.estado) && e.boton === 'Reintentar' && !e.apagado && /crx4chrome/.test(e.otra));
    await page.locator('kiwi-nxt-tienda .principal').tap(); await page.waitForTimeout(300); e = await lista();
    sinHttps.push(e.boton === 'Reintentar' && !bajadas.length);
  }
  await pedidos();
  ok(sinHttps.every(Boolean), '8) Edge: si ese servidor no contesta por https://, da error y ofrece reintentar, y no baja nada por http://');
  await sw.evaluate(() => { self.sinHttps = false; });
  e = await abrir(`${EDGE}/otra/${C}`);
  ok(!e.boton && /crx4chrome/.test(e.otra) && e.nombre === 'otra', '9) Edge sin descarga: queda crx4chrome, y no usa el título de otra extensión');
  const regla = await sw.evaluate(async () => (await chrome.declarativeNetRequest.getDynamicRules())[0]);
  const agente = regla.action.requestHeaders[0];
  const toca = (url) => sw.evaluate(async (u) => (await chrome.declarativeNetRequest.testMatchOutcome({ url: u, type: 'main_frame' })).matchedRules.length, url);
  ok(agente.header === 'user-agent' && !/Android|Mobile/.test(agente.value) && /Chrome\/158/.test(agente.value), '10) Edge se pide como en una computadora (a los teléfonos los manda a bajar la app de Edge)');
  ok(await toca(`${EDGE}/x/${A}`) === 1 && await toca('https://addons.opera.com/') === 0 && await toca('https://example.com/') === 0 && await toca('https://www.microsoft.com/') === 0, '11) y solo esa tienda: en los demás sitios no cambia el user agent');

  // Cambiar de ficha sin recargar, como hacen las tiendas de Chrome y Edge
  const ir = (url) => page.evaluate((u) => history.pushState({}, '', u), url);
  await page.goto(`${CHROME.replace('/detail', '')}/`); await page.waitForTimeout(400);
  ok(await leer() === null, '12) en la portada de la tienda no sale nada');
  await ir(`/detail/mi-bloqueador/${A}`); e = await lista(); await pedidos();
  ok(e.cuantas === 1 && e.estado === 'Versión 2.5' && e.boton === 'Añadir a Kiwi NXT', '13) Chrome: al entrar a una ficha sin recargar, sale el botón');
  d = await bajar(); e = await leer();
  ok(d.startsWith('https://clients2.google.com/service/update2/crx?response=redirect&') && d.includes(`id%3D${A}`) && !e.otra, '14) Chrome: baja de la dirección oficial de Google, sin crx4chrome');
  await ir(`/detail/${B}?hl=es`); await page.waitForTimeout(300); e = await lista();
  ok(e.cuantas === 1 && /no entrega/.test(e.estado) && !e.boton && !e.otra, '15) otra ficha que Google ya no entrega: lo dice, y hay una sola barra');
  await ir('/category/extensions'); await page.waitForTimeout(300);
  ok(await leer() === null, '16) al salir de la ficha la barra se quita');

  // Sin red
  await sw.evaluate(() => { self.sinRed = true; });
  e = await abrir(`${EDGE}/mi-bloqueador/${A}`);
  ok(/no contestó/.test(e.estado) && e.boton === 'Reintentar' && !e.apagado, '17) sin conexión: lo dice y ofrece reintentar');
  await sw.evaluate(() => { self.sinRed = false; });
  await page.locator('kiwi-nxt-tienda .principal').tap(); await page.waitForTimeout(300); e = await lista();
  ok(e.boton === 'Añadir a Kiwi NXT' && e.estado === 'Versión 3.1' && !e.otra, '18) Reintentar funciona');
  await page.locator('kiwi-nxt-tienda .cerrar').tap();
  ok(await leer() === null, '19) la ✕ cierra la barra');

  await pedidos();
  const raros = await sw.evaluate(async () => [await buscar({ tienda: 'chrome', id: 'x&y' }), await buscar({ tienda: 'opera', id: '../otra' })]);
  ok(raros.every((x) => x.estado === 'no-esta') && (await pedidos()).length === 0, '20) un identificador raro no llega a ninguna tienda');
  ok(!errores.length, `21) sin errores en la página, aun con la CSP más estricta${errores.length ? ': ' + errores[0] : ''}`);

  const pop = await ctx.newPage(); await pop.goto(new URL('popup.html', sw.url()).href);
  const enlaces = await pop.$$eval('a', (x) => x.map((a) => a.host));
  ok(enlaces.join() === 'chromewebstore.google.com,microsoftedge.microsoft.com,addons.opera.com', '22) el menú del icono lleva a las tres tiendas');

  // Buscar actualizaciones: solo al tocar el botón, y a cada tienda solo por lo suyo.
  const incluidas = JSON.parse(fs.readFileSync(RAIZ + '/extensiones/incluidas.json', 'utf8')).extensiones.map(({ key }) =>
    [...crypto.createHash('sha256').update(Buffer.from(key, 'base64')).digest('hex').slice(0, 32)].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join(''));
  ok((await sw.evaluate(() => INCLUIDAS)).sort().join() === incluidas.sort().join(), '23) sabe cuáles vienen con Kiwi NXT (las mismas de incluidas.json)');
  ok((await pedidos()).length === 0, '24) abrir el menú no le pregunta nada a ninguna tienda');
  ok(await sw.evaluate(() => [['1.10', '1.9'], ['2', '1.99.9'], ['1.0.1', '1']].every(([x, y]) => esMayor(x, y) && !esMayor(y, x)) && !esMayor('1.0', '1') && !esMayor('3.1', '3.1.0.0')), '25) compara versiones por número: 1.10 es mayor que 1.9');
  await sw.evaluate(({ a, b, c, o, p, u }) => {
    const DE = { chrome: 'https://clients2.google.com/service/update2/crx', edge: 'https://edge.microsoft.com/extensionwebstorebase/v1/crx', opera: 'https://extension-updates.opera.com/api/omaha/update/' };
    const una = (id, name, version, tienda, type = 'extension') => ({ id, name, version, type, ...(tienda && { updateUrl: DE[tienda] || tienda }) });
    chrome.management.getAll = async () => [una(u, 'uBlock Origin', '1.0'), una(a, 'Vieja de Chrome', '2.4', 'chrome'), una(b, 'Al día de Edge', '3.1', 'edge'), una(c, 'Retirada de Edge', '1.0', 'edge'),
      una(o, 'Vieja de Opera', '1.9.9', 'opera'), una(p, 'Retirada de Opera', '1.0', 'opera'), una('d'.repeat(32), 'Bajada <b>a mano</b>', '5.0'), una('e'.repeat(32), 'De otro sitio', '6.0', 'https://ejemplo.test/update.xml'), una('f'.repeat(32), 'App vieja', '1', 'chrome', 'packaged_app')];
  }, { a: A, b: B, c: C, o: O, p: P, u: incluidas.find((x) => x.startsWith('bnci')) });
  await pop.setViewportSize({ width: 360, height: 740 });
  const revisar = async () => { await pop.locator('#actualizaciones').tap(); await pop.waitForFunction(() => !document.getElementById('actualizaciones').disabled); return pop.evaluate(() => ({ resumen: document.getElementById('resumen').innerText,
    filas: [...document.querySelectorAll('li')].map((li) => ({ nombre: li.querySelector('b').textContent, que: li.querySelector('small').textContent, ir: li.querySelector('a')?.href || '' })), ancho: document.documentElement.scrollWidth <= innerWidth })); };
  let x = await revisar(); const fila = (n) => x.filas.find((f) => f.nombre === n) || {}; const hechos = await pedidos();
  ok(fila('Vieja de Chrome').que === 'Tienes la 2.4. En Chrome Web Store está la 2.5.' && fila('Vieja de Chrome').ir === `https://chromewebstore.google.com/detail/${A}`, '26) Chrome: dice las dos versiones y Actualizar lleva a su ficha');
  ok(fila('Vieja de Opera').que === 'Tienes la 1.9.9. En Opera Addons está la 1.78.0.' && fila('Vieja de Opera').ir === 'https://addons.opera.com/extensions/details/mi-bloqueador/', '27) Opera: encuentra la ficha con el ID, y 1.78 es más nueva que 1.9.9');
  ok(fila('Al día de Edge').que === 'Al día: 3.1, de Edge Add-ons.' && !fila('Al día de Edge').ir, '28) Edge: al día, sin botón');
  ok(/no la entrega/.test(fila('Retirada de Edge').que) && /no la entrega/.test(fila('Retirada de Opera').que), '29) dice cuáles ya no entrega su tienda');
  ok(/No vino de una tienda/.test(fila('Bajada <b>a mano</b>').que) && /No vino de una tienda/.test(fila('De otro sitio').que) && /GitHub no contestó/.test(fila('uBlock Origin').que), '30) las puestas a mano y las incluidas se explican aparte, y un nombre con HTML no se interpreta');
  ok(x.filas.length === 8 && x.filas[0].nombre === 'uBlock Origin' && x.filas[1].nombre === 'Vieja de Chrome' && x.filas[2].nombre === 'Vieja de Opera' && x.resumen.startsWith('Hay 2 actualizaciones.') && x.ancho, '31) primero lo que se puede actualizar, y cabe en 360 px');
  const deLa = (host) => hechos.filter((h) => h.includes(host)).map((h) => decodeURIComponent(decodeURIComponent(h)));
  ok(deLa('clients2.google.com').length === 1 && deLa('clients2.google.com')[0].includes(A) && !deLa('edge.microsoft.com').some((h) => h.includes(A)) && !hechos.some((h) => /d{32}|e{32}|f{32}|ejemplo|bncimfm/.test(h)), '32) a cada tienda solo se le pregunta por lo que vino de ella');
  ok(hechos.every((h) => !/v(=|%3D)[1-9]/.test(h)), '33) y no se le dice qué versión tienes');
  await pop.screenshot({ path: process.env.CAPTURA || TMP + '/actualizaciones.png' });
  await sw.evaluate(() => { self.sinRed = true; }); x = await revisar();
  ok(/Faltó revisar/.test(x.resumen) && fila('Vieja de Chrome').que === 'Tienes la 2.4. Chrome Web Store no contestó.', '34) sin conexión lo dice, y no afirma que todo está al día');
  const espia = await page.evaluate(() => typeof chrome.management);
  ok(espia === 'undefined' && await sw.evaluate(() => chrome.runtime.getManifest().externally_connectable === undefined), '35) las páginas no pueden ver lo que tienes instalado');

  // Dos formas de numerar: 1.78.0 y 2026.1220.78.0 (uBlock Origin en Edge, 2026-12-24).
  const caso = async (instaladas, edge, manifest) => {
    await sw.evaluate(([lista, e, f]) => { self.sinRed = false; self.versionDeEdge = e; self.fichaDeEdge = f;
      chrome.management.getAll = async () => lista.map(([id, version, versionName, propia]) => ({ id, name: propia ? 'uBlock Origin' : 'Bloqueador', version, versionName, enabled: true, type: 'extension', ...(!propia || propia === 'edge' ? { updateUrl: 'https://edge.microsoft.com/extensionwebstorebase/v1/crx' } : {}) })); }, [instaladas, edge, manifest]);
    await pedidos(); return revisar();
  };
  const DE_EDGE = { version: '2026.1220.78.0', version_name: '1.78.0' };
  x = await caso([[A, '1.70.0']], '2026.1220.78.0', DE_EDGE);
  ok(x.filas[0].que === 'Tienes la 1.70.0. En Edge Add-ons está la 1.78.0, enlistada como 2026.1220.78.0.' && x.filas[0].ir.endsWith(A), '36) Edge numera por fecha: manda la versión de siempre, 1.78.0');
  x = await caso([[A, '1.78.0']], '2026.1220.78.0', DE_EDGE);
  ok(/^Al día: 1\.78\.0/.test(x.filas[0].que) && !x.filas[0].ir, '37) si ya tienes la 1.78.0, la 2026.1220.78.0 no se ofrece como nueva');
  x = await caso([[A, '2026.1120.77.0', '1.77.0']], '2026.1220.78.0', DE_EDGE);
  ok(/^Tienes la 1\.77\.0\. En Edge Add-ons está la 1\.78\.0/.test(x.filas[0].que), '38) instalada desde Edge: enseña 1.77.0 y 1.78.0, no las fechas');
  x = await caso([[A, '1.70.0']], '2026.1220.78.0', { version: '2026.1220.78.0' });
  ok(/numerar las versiones de otra forma/.test(x.filas[0].que) && x.filas[0].ir.endsWith(A) && x.resumen === '1 numera sus versiones de otra forma: revisa su ficha.', '39) sin la versión de siempre: avisa y manda a la ficha, no dice que hay actualización');
  await pop.screenshot({ path: TMP + '/linea.png' });
  x = await caso([[A, '1.70.0']], '2026.1220.78.0', null);
  ok(/numerar las versiones de otra forma/.test(x.filas[0].que), '40) y también si la ficha de Edge no contesta');
  x = await caso([[A, '2026.1.1']], '2026.11.2.0', { version: '2026.11.2' });
  ok(x.filas[0].que === 'Tienes la 2026.1.1. En Edge Add-ons está la 2026.11.2.', '41) si las dos van por fecha se comparan normal, sin el cero que agrega Edge');
  x = await caso([[A, '2026.1220.78.0', '1.78.0']], '1.79.0', null);
  ok(/numerar las versiones de otra forma/.test(x.filas[0].que), '42) una que baja de número tampoco se ofrece: el navegador no la dejaría instalar encima');
  const UBO = incluidas.find((z) => z.startsWith('bnci'));
  x = await caso([[UBO, '1.78.2', undefined, 'incluida'], [A, '1.70.0', undefined, 'edge']], '2026.1220.78.0', DE_EDGE);
  ok(x.filas[1].que === 'Tienes la 1.70.0. Kiwi NXT ya trae la 1.78.2 y en Edge Add-ons está la 1.78.0. Te basta con la que ya viene.' && !x.filas[1].ir && x.filas[0].nombre === 'uBlock Origin', '43) otra copia de una incluida: prevalece la 1.78.2 que ya viene');
  x = await caso([[UBO, '1.78.2', undefined, 'incluida'], [A, '1.70.0', undefined, 'edge']], '2027.105.80.0', { version_name: '1.80.0' });
  ok(/está la 1\.80\.0/.test(x.filas[1].que) && x.filas[1].ir.endsWith(A), '44) salvo que la tienda ya tenga una más nueva');
  x = await caso([[A, '3.0']], '3.1', DE_EDGE);
  ok(!(await pedidos()).some((h) => h.includes('getproductdetails')), '45) la ficha solo se consulta cuando la versión va por fecha');
  await sw.evaluate((f) => { self.versionDeEdge = '2026.1220.78.0'; self.fichaDeEdge = f; }, DE_EDGE);
  e = await abrir(`${EDGE}/mi-bloqueador/${A}`);
  ok(e.estado === 'Versión 1.78.0, enlistada como 2026.1220.78.0', '46) la barra de la ficha también dice las dos');
  // Sin el servidor de descargas, la tienda igual dice la versión, y la lista no baja nada.
  const sinDescarga = [];
  for (const como of [true, 'corte']) {
    await sw.evaluate((c) => { self.sinHttps = c; }, como);
    x = await caso([[A, '3.1']], '3.1', null);
    sinDescarga.push(x.filas[0].que === 'Al día: 3.1, de Edge Add-ons.' && !x.filas[0].ir && x.resumen === 'No hay actualizaciones.');
    x = await caso([[A, '3.0']], '3.1', null);
    sinDescarga.push(x.filas[0].que === 'Tienes la 3.0. En Edge Add-ons está la 3.1.' && x.filas[0].ir.endsWith(A) && x.resumen.startsWith('Hay 1 actualización.'));
    x = await caso([[A, '1.70.0']], '2026.1220.78.0', DE_EDGE);
    sinDescarga.push(x.filas[0].que === 'Tienes la 1.70.0. En Edge Add-ons está la 1.78.0, enlistada como 2026.1220.78.0.' && x.filas[0].ir.endsWith(A));
  }
  ok(sinDescarga.every(Boolean), '47) Buscar actualizaciones da el mismo resultado aunque el servidor de descargas de Edge no conteste');
  await ctx.close(); terminar('tienda');
})().catch(romper);
