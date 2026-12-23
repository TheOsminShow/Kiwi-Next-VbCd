// Kiwi NXT Tienda: el botón "Añadir a Kiwi NXT" en las tres tiendas, con tiendas de mentira.
const { RAIZ, TMP, ok, navegador, terminar, romper } = require('./util.js');
const fs = require('fs');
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
const EDGE = 'https://microsoftedge.microsoft.com/addons/detail'; const CHROME = 'https://tienda-chrome.test/detail'; const OPERA = 'https://addons.opera.com/es-419/extensions/details';

(async () => {
  const ctx = await navegador(EXT, { userAgent: TELEFONO, viewport: { width: 412, height: 800 }, isMobile: true, hasTouch: true, acceptDownloads: true }, [`--user-agent=${TELEFONO}`]);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 20000 });
  const m = JSON.parse(fs.readFileSync(EXT + '/manifest.json', 'utf8'));
  ok(new URL(sw.url()).host === 'hcjdabmnhcdmbbbhgpengebklglfamnc' && m.version === '0.1.1', `1) ID fijo ${new URL(sw.url()).host}, versión ${m.version}`);

  // Las respuestas tienen la forma de las reales (2026-12-23).
  await sw.evaluate(({ a, b }) => {
    self.pedidos = []; self.sinRed = false; self.sinHttps = false;
    self.fetch = async (url, opciones = {}) => {
      self.pedidos.push(`${opciones.method || 'GET'} ${url}`);
      if (self.sinRed) throw new TypeError('Failed to fetch');
      const u = new URL(url); const id = (/id=([a-z]+)/.exec(u.searchParams.get('x') || '') || [])[1];
      const xml = (app) => new Response(`<?xml version="1.0" encoding="UTF-8"?><gupdate protocol="2.0"><daystart elapsed_days="7296"/>${app}</gupdate>`);
      if (u.host === 'clients2.google.com') {
        return id === a ? xml(`<app appid="${id}" status="ok"><updatecheck _esbAllowlist="true" codebase="https://clients2.googleusercontent.com/crx/blobs/x/A_2_5.crx" size="9" status="ok" version="2.5"/></app>`)
          : xml(`<app appid="${id}" status="ok"><updatecheck _esbAllowlist="false" status="noupdate"/></app>`);
      }
      if (u.host === 'edge.microsoft.com') {
        return id === a || id === b ? xml(`<app appid="${id}" status="ok"><updatecheck status="ok" codebase="http://msedgeextensions.f.tlu.dl.delivery.mp.microsoft.com/filestreamingservice/files/${id}?P1=1&amp;P4=x%2fy%3d" version="3.1" hash_sha256="00" /></app>`)
          : xml(`<app appid="${id}" status="error-unknownApplication" />`);
      }
      if (u.host.startsWith('msedgeextensions.sf.')) return new Response(null, { status: self.sinHttps ? 503 : 200 });
      if (u.pathname.endsWith('/no-existe/')) return new Response('<html>', { status: 404, headers: { 'content-type': 'text/html' } });
      return new Response(null, { headers: { 'content-type': 'application/x-chrome-extension', 'content-disposition': 'inline; filename=mi-bloqueador-1.78.0-1.crx' } });
    };
  }, { a: A, b: B });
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
  await sw.evaluate(() => { self.sinHttps = true; });
  await abrir(`${EDGE}/mi-bloqueador/${A}`); await pedidos();
  const r = await sw.evaluate((id) => buscar({ tienda: 'edge', id }), A);
  ok(r.url.startsWith('http://msedgeextensions.f.tlu.'), '8) Edge: si ese servidor no contesta, usa la dirección que dio la tienda');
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
  await ctx.close(); terminar('tienda');
})().catch(romper);
