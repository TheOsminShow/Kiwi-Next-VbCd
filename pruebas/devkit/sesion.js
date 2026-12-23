// Pasar sesion en formato estandar: dos navegadores (dos "telefonos"). El primero
// entra, exporta sus cookies en JSON / cadena de encabezado / Netscape; el segundo
// las carga y queda dentro. https de mentira para probar Secure, __Host- y particionadas.
const { EXT, TMP, ok, navegador, terminar, romper } = require('./util.js');
const https = require('https'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', TMP + '/k.pem', '-out', TMP + '/c.pem', '-days', '2', '-subj', '/CN=tienda.test'], { stdio: 'ignore' });
const galletas = (q) => Object.fromEntries((q.headers.cookie || '').split('; ').filter(Boolean).map(c => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]));
const RARO = 'a%20b=="c__d__*e*';
const srv = https.createServer({ key: fs.readFileSync(TMP + '/k.pem'), cert: fs.readFileSync(TMP + '/c.pem') }, (q, r) => {
  const u = new URL(q.url, 'https://x'); const c = galletas(q);
  if (u.pathname === '/entrar') { r.writeHead(302, { Location: '/', 'Set-Cookie': ['__Secure-sid=llave-de-ana; Domain=tienda.test; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400', '__Host-csrf=token1; Path=/; Secure; HttpOnly; SameSite=Strict',
    'chips=p1; Path=/; Secure; SameSite=None; Partitioned', `raro=${RARO}; Path=/`, 'solo=ruta; Path=/cuenta; HttpOnly', 'vieja=x; Path=/; Max-Age=86400'] }); return r.end(); }
  if (u.pathname === '/robots.txt') { r.writeHead(200, { 'Set-Cookie': 'api=sub; Path=/; HttpOnly' }); return r.end('ok'); }
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  const dentro = c['__Secure-sid'] === 'llave-de-ana' && c['__Host-csrf'] === 'token1' && c.chips === 'p1' && c.raro === RARO && !c.impostora;
  r.end(`<!doctype html><title>Tienda</title><h1 id=estado>${dentro ? 'Hola, Ana' : 'Entra a tu cuenta'}</h1><script>window.cookies=${JSON.stringify(c)}</script>`);
});
const errores = [];
async function telefono(nombre, base) {
  const ctx = await navegador(EXT, { deviceScaleFactor: 2, ignoreHTTPSErrors: true, acceptDownloads: true }, ['--ignore-certificate-errors', '--host-resolver-rules=MAP *.test 127.0.0.1', '--no-proxy-server'], nombre);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker'); const extId = new URL(sw.url()).host;
  const page = await ctx.newPage(); await page.goto(base);
  const tabId = await sw.evaluate(async (b) => (await chrome.tabs.query({})).find(t => t.url.startsWith(b)).id, new URL(base).origin);
  const dk = await ctx.newPage(); dk.on('pageerror', e => errores.push(nombre + ': ' + e)); await dk.setViewportSize({ width: 412, height: 915 });
  await dk.goto(`chrome-extension://${extId}/devkit.html?tabId=${tabId}`); await dk.waitForFunction(() => document.getElementById('conexion').classList.contains('si'));
  await dk.evaluate(() => { const real = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (t) => { globalThis.copiado = t; return real(t).catch(() => {}); }; });
  const pasar = async (modo) => { await dk.click('#tab-app'); await dk.click('.chip[data-seccion="pasar"]'); await dk.waitForSelector('[data-modo="enviar"]'); await dk.click(`[data-modo="${modo}"]`); await dk.waitForSelector(`[data-modo="${modo}"][aria-selected="true"]`); await dk.waitForTimeout(150); };
  const cdp = (m, p = {}) => sw.evaluate(([t, a, b]) => chrome.debugger.sendCommand({ tabId: t }, a, b), [tabId, m, p]);
  return { ctx, page, dk, pasar, cdp, estado: () => page.textContent('#estado') };
}
const campos = (cookies) => cookies.filter(c => c.domain.endsWith('tienda.test') && c.name !== 'vieja').map(({ size, ...c }) => JSON.stringify(c, Object.keys({ ...c, topLevelSite: 1, hasCrossSiteAncestor: 1 }).sort())).sort();
async function todas(t) { return (await t.cdp('Network.getAllCookies')).cookies; }
async function entrar(t, base, P) { await t.page.goto(`https://api.tienda.test:${P}/robots.txt`); await t.page.goto(base + '/'); }

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const P = srv.address().port; const base = `https://www.tienda.test:${P}`;
  const [a, b] = await Promise.all([telefono('uno', base + '/entrar'), telefono('dos', base + '/')]);
  await entrar(a, base, P);
  ok(await a.estado() === 'Hola, Ana' && await b.estado() === 'Entra a tu cuenta', '1) el primer teléfono está dentro y el segundo no');

  // 1) Enviar: los tres formatos salen en texto plano, no "encriptado"
  await a.pasar('enviar');
  const resumen = await a.dk.textContent('#resumen-sesion'); ok(/7\s*cookies/.test(resumen) && resumen.includes('4 HttpOnly'), '1) resumen: ' + resumen.replace(/\s+/g, ' '));
  const salida = async (f) => { await a.dk.click(`[data-formato="${f}"]`); await a.dk.waitForTimeout(120); return a.dk.inputValue('#salida-sesion'); };
  const json = await salida('json');
  const arr = JSON.parse(json);
  ok(Array.isArray(arr) && arr.length === 7, '1) JSON es una lista de 7 cookies');
  const sid = arr.find(c => c.name === '__Secure-sid');
  ok(sid.value === 'llave-de-ana' && sid.httpOnly === true && sid.secure === true && sid.sameSite === 'lax' && sid.domain === '.tienda.test' && typeof sid.expirationDate === 'number', '1) JSON trae la HttpOnly con todos sus campos (estilo Cookie-Editor)');
  await a.dk.screenshot({ path: TMP + '/sesion-enviar.png', fullPage: true });
  const header = await salida('header');
  ok(/(^|; )__Host-csrf=token1(;|$)/.test(header) && header.includes(`raro=${RARO}`) && !header.includes('{'), '1) cadena de encabezado: name=value; ... ');
  const netscape = await salida('netscape');
  ok(netscape.startsWith('# Netscape') && netscape.includes('#HttpOnly_') && netscape.split('\n').some(l => l.split('\t').length === 7), '1) Netscape: cabecera, #HttpOnly_ y columnas por tabulador');
  ok(!json.includes('H4sI') && !netscape.includes('H4sI'), '1) nada va comprimido ni en base64');

  // 2) Guardar .json y cargarlo en el segundo: queda dentro, cookies idénticas
  await salida('json');
  const bajada = a.dk.waitForEvent('download'); await a.dk.click('#guardar-sesion'); const d = await bajada; const archivo = path.join(TMP, 'cookies.json'); await d.saveAs(archivo);
  // La cookie "vieja" vence entre un teléfono y el otro. Se vence a mano: esperar a que pasara
  // su tiempo hacía fallar la prueba en un equipo ocupado, que la perdía antes de exportarla.
  const ayer = Math.floor(Date.now() / 1000) - 86400;
  fs.writeFileSync(archivo, JSON.stringify(JSON.parse(fs.readFileSync(archivo, 'utf8')).map(c => c.name === 'vieja' ? { ...c, expirationDate: ayer } : c)));
  const netscapeVencida = netscape.replace(/\t\d+\tvieja\t/, `\t${ayer}\tvieja\t`);
  await a.cdp('Network.deleteCookies', { name: 'vieja', url: base + '/' });
  ok(d.suggestedFilename() === 'cookies-tienda.test.json', '2) archivo nombrado por el sitio: ' + d.suggestedFilename());
  await b.pasar('recibir'); await b.dk.setInputFiles('#archivo-sesion', archivo); await b.dk.waitForSelector('#vista-sesion');
  ok((await b.dk.textContent('#vista-sesion')).includes('JSON') && (await b.dk.textContent('#vista-sesion')).includes('tienda.test'), '2) antes de cargar dice el formato y los dominios');
  await b.dk.screenshot({ path: TMP + '/sesion-recibir.png', fullPage: true });
  await b.dk.click('#cargar-sesion'); await b.dk.waitForSelector('#resultado-sesion', { timeout: 10000 });
  await b.page.waitForFunction(() => document.querySelector('#estado')?.textContent === 'Hola, Ana', null, { timeout: 8000 }).catch(() => {});
  ok(await b.estado() === 'Hola, Ana', '2) el segundo teléfono queda dentro: ' + await b.dk.textContent('#resultado-sesion'));
  ok(!(await todas(b)).some(c => c.name === 'vieja'), '2) la cookie vencida no se carga');
  const ca = campos(await todas(a)); const cb = campos(await todas(b));
  ok(ca.length === 6 && JSON.stringify(ca) === JSON.stringify(cb), `2) las ${cb.length} cookies quedan idénticas en todos sus campos` + (JSON.stringify(ca) === JSON.stringify(cb) ? '' : '\n' + ca.join('\n') + '\n---\n' + cb.join('\n')));
  await b.dk.screenshot({ path: TMP + '/sesion-lista.png', fullPage: true });

  // 3) Importar Netscape (pegado): también entra
  await b.cdp('Network.clearBrowserCookies'); await b.page.goto(base + '/'); ok(await b.estado() === 'Entra a tu cuenta', '3) tras limpiar, el segundo vuelve a estar fuera');
  await b.pasar('recibir'); await b.dk.fill('#texto-sesion', netscapeVencida); await b.dk.click('#leer-texto'); await b.dk.waitForSelector('#vista-sesion');
  ok((await b.dk.textContent('#vista-sesion')).includes('Netscape'), '3) reconoce el formato Netscape');
  await b.dk.click('#cargar-sesion'); await b.dk.waitForSelector('#resultado-sesion', { timeout: 10000 });
  await b.page.waitForFunction(() => document.querySelector('#estado')?.textContent === 'Hola, Ana', null, { timeout: 8000 }).catch(() => {});
  ok(netscapeVencida !== netscape && !(await todas(b)).some(c => c.name === 'vieja'), '3) con Netscape tampoco se carga la vencida');
  ok(await b.estado() === 'Hola, Ana', '3) con Netscape también entra: ' + await b.dk.textContent('#resultado-sesion'));

  // 4) Importar cadena de encabezado (se aplica al sitio abierto): entra
  await b.cdp('Network.clearBrowserCookies'); await b.page.goto(base + '/');
  await b.pasar('recibir'); await b.dk.fill('#texto-sesion', header); await b.dk.click('#leer-texto'); await b.dk.waitForSelector('#vista-sesion');
  ok((await b.dk.textContent('#vista-sesion')).includes('encabezado'), '4) reconoce la cadena de encabezado');
  await b.dk.click('#cargar-sesion'); await b.dk.waitForSelector('#resultado-sesion', { timeout: 10000 });
  await b.page.waitForFunction(() => document.querySelector('#estado')?.textContent === 'Hola, Ana', null, { timeout: 8000 }).catch(() => {});
  ok(await b.estado() === 'Hola, Ana', '4) con la cadena de encabezado también entra: ' + await b.dk.textContent('#resultado-sesion'));

  // 5) Textos con problemas
  const err = (t) => b.dk.evaluate(async (x) => { const m = await import('./formato-cookies.js'); try { m.parsear(x, 'https://www.tienda.test/'); return ''; } catch (e) { return e.message; } }, t);
  ok(/incompleto|cambios/.test(await err('[{"name":"a"')) && /nada que cargar/.test(await err('   ')) && /no reconocí|formato/i.test(await err('hola mundo')), '5) textos rotos o vacíos: avisa en vez de cargar a medias');
  const okJson = await b.dk.evaluate(async () => { const m = await import('./formato-cookies.js'); return m.parsear(JSON.stringify([{ name: 'n', value: 'v', domain: '.ejemplo.com', hostOnly: false, httpOnly: true, secure: true, sameSite: 'no_restriction', expirationDate: Date.now() / 1000 + 99 }, { name: 'mala', value: 1, domain: 'x/y' }])).cookies; });
  ok(okJson.length === 1 && okJson[0].sameSite === 'None' && okJson[0].httpOnly, '5) acepta el JSON de otros editores y descarta lo mal formado');

  // 6) "Copiar todas" en Cookies da JSON importable
  await a.dk.click('.chip[data-seccion="cookies"]'); await a.dk.waitForSelector('#todo-el-sitio'); await a.dk.check('#todo-el-sitio'); await a.dk.waitForSelector('.tarjeta[data-nombre="api"]');
  await a.dk.click('[data-accion="copiar-todas"]'); await a.dk.waitForFunction(() => document.getElementById('aviso').textContent.includes('JSON'));
  const copiado = JSON.parse(await a.dk.evaluate(() => globalThis.copiado));
  const reales = copiado.filter(c => c.name !== 'vieja');
  ok(Array.isArray(copiado) && reales.length === 6 && copiado.find(c => c.name === '__Secure-sid').value === 'llave-de-ana' && copiado.find(c => c.name === '__Secure-sid').httpOnly, '6) "Copiar todas" da un JSON con las 6, HttpOnly incluidas');

  if (process.env.CAPTURAS) for (const f of fs.readdirSync(TMP)) if (f.endsWith('.png')) fs.copyFileSync(path.join(TMP, f), path.join(process.env.CAPTURAS, f));
  ok(errores.length === 0, 'errores de JavaScript: ' + (errores.length ? errores.join(' / ') : 'ninguno'));
  await Promise.all([a.ctx.close(), b.ctx.close()]); srv.closeAllConnections(); srv.close(); terminar('sesion');
})().catch(romper);
