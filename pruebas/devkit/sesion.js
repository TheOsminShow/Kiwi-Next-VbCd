// Pasar sesion: dos navegadores separados (dos "telefonos"). El primero entra a su
// cuenta, guarda la sesion y el segundo la carga y queda dentro. Usa https de mentira
// para poder probar cookies Secure, __Host- y particionadas.
const { EXT, TMP, ok, navegador, terminar, romper } = require('./util.js');
const https = require('https'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', TMP + '/k.pem', '-out', TMP + '/c.pem', '-days', '2', '-subj', '/CN=tienda.test'], { stdio: 'ignore' });
const galletas = (q) => Object.fromEntries((q.headers.cookie || '').split('; ').filter(Boolean).map(c => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]));
const RARO = 'a%20b=="c__d__*e*';
const srv = https.createServer({ key: fs.readFileSync(TMP + '/k.pem'), cert: fs.readFileSync(TMP + '/c.pem') }, (q, r) => {
  const u = new URL(q.url, 'https://x'); const c = galletas(q);
  if (u.pathname === '/entrar') { r.writeHead(302, { Location: '/', 'Set-Cookie': ['__Secure-sid=llave-de-ana; Domain=tienda.test; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400', '__Host-csrf=token1; Path=/; Secure; HttpOnly; SameSite=Strict',
    'chips=p1; Path=/; Secure; SameSite=None; Partitioned', `raro=${RARO}; Path=/`, 'solo=ruta; Path=/cuenta; HttpOnly', 'vieja=x; Path=/; Max-Age=4'] }); return r.end(); }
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
  // Leer el portapapeles pide permiso: se anota lo que el DevKit copia.
  await dk.evaluate(() => { const real = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (t) => { globalThis.copiado = t; return real(t); }; });
  const pasar = async (modo) => { await dk.click('#tab-app'); await dk.click('.chip[data-seccion="pasar"]'); await dk.waitForSelector('[data-modo="enviar"]'); await dk.click(`[data-modo="${modo}"]`); await dk.waitForSelector(`[data-modo="${modo}"][aria-selected="true"]`); await dk.waitForTimeout(150); };
  const cdp = (m, p = {}) => sw.evaluate(([t, a, b]) => chrome.debugger.sendCommand({ tabId: t }, a, b), [tabId, m, p]);
  return { ctx, page, dk, pasar, cdp, estado: () => page.textContent('#estado'), aviso: () => dk.textContent('#aviso') };
}
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const P = srv.address().port; const base = `https://www.tienda.test:${P}`;
  const [a, b] = await Promise.all([telefono('uno', base + '/entrar'), telefono('dos', base + '/')]);

  // 1) El primero entra a su cuenta y guarda la sesion
  await a.page.goto(`https://api.tienda.test:${P}/robots.txt`); await a.page.goto(base + '/');
  await a.page.evaluate(() => { localStorage.setItem('token', 'ñ-"comillas"'); sessionStorage.setItem('paso', '2'); });
  ok(await a.estado() === 'Hola, Ana' && await b.estado() === 'Entra a tu cuenta', '1) el primer teléfono está dentro y el segundo no');
  await a.pasar('enviar'); const resumen = await a.dk.textContent('#resumen-sesion'); ok(/HttpOnly/.test(resumen) && resumen.includes('tienda.test') && resumen.includes('2 entradas'), '1) resumen: ' + resumen);
  ok((await a.dk.textContent('.pasos')).includes('Recibir') && (await a.dk.textContent('.cuidado')).includes('sin contraseña'), '1) muestra los pasos y el aviso');
  await a.dk.screenshot({ path: TMP + '/sesion-enviar.png', fullPage: true });
  const bajada = a.dk.waitForEvent('download'); await a.dk.click('#guardar-sesion'); const d = await bajada; const txt = path.join(TMP, 'sesion.txt'); await d.saveAs(txt); const texto = fs.readFileSync(txt, 'utf8');
  ok(/^sesion-tienda\.test-\d{4}-\d\d-\d\d\.txt$/.test(d.suggestedFilename()), '1) archivo: ' + d.suggestedFilename());
  ok(texto.includes('CÓMO USARLO EN EL OTRO TELÉFONO') && texto.includes('como tu contraseña') && !texto.includes('llave-de-ana'), '1) el .txt trae los pasos y el aviso');
  await a.dk.click('#copiar-sesion'); await a.dk.waitForFunction(() => document.getElementById('aviso').textContent.includes('copiada')); const copiado = await a.dk.evaluate(() => globalThis.copiado); ok(copiado.split('-----')[1] === texto.split('-----')[1] && copiado.includes('H4sI'), '1) Copiar al portapapeles da el mismo formato');

  // 2) El segundo lo carga desde el archivo
  await b.page.evaluate(() => { document.cookie = 'impostora=1; path=/'; localStorage.setItem('basura', '1'); }); await b.page.waitForTimeout(3500); // "vieja" vence a los 4 s
  await b.pasar('recibir'); await b.dk.setInputFiles('#archivo-sesion', txt); await b.dk.waitForSelector('#vista-sesion'); const vista = await b.dk.textContent('#vista-sesion');
  ok(vista.includes('tienda.test') && vista.includes('api.tienda.test') && vista.includes('guardada el'), '2) antes de cargar enseña de qué sitio es: ' + vista.slice(0, 160)); await b.dk.screenshot({ path: TMP + '/sesion-recibir.png', fullPage: true });
  await b.dk.click('#cargar-sesion'); await b.dk.waitForSelector('#resultado-sesion', { timeout: 10000 }); await b.page.waitForFunction(() => document.querySelector('#estado')?.textContent === 'Hola, Ana', null, { timeout: 5000 }).catch(() => {});
  ok(await b.estado() === 'Hola, Ana', '2) el segundo teléfono queda dentro de la cuenta: ' + await b.dk.textContent('#resultado-sesion')); await b.dk.screenshot({ path: TMP + '/sesion-lista.png', fullPage: true });
  const alm = await b.page.evaluate(() => [localStorage.getItem('token'), sessionStorage.getItem('paso'), localStorage.getItem('basura')]); ok(alm[0] === 'ñ-"comillas"' && alm[1] === '2' && alm[2] === null, '2) el almacenamiento llega igual y lo viejo se quita: ' + JSON.stringify(alm));
  const campos = (l) => l.cookies.filter(c => c.domain.endsWith('tienda.test') && c.name !== 'vieja').map(({ size, ...c }) => JSON.stringify(c, Object.keys({ ...c, topLevelSite: 1, hasCrossSiteAncestor: 1 }).sort())).sort();
  const [ca, cb] = [campos(await a.cdp('Network.getAllCookies')), campos(await b.cdp('Network.getAllCookies'))]; ok(ca.length === 6 && JSON.stringify(ca) === JSON.stringify(cb), `2) las ${cb.length} cookies quedan idénticas en todos sus campos` + (JSON.stringify(ca) === JSON.stringify(cb) ? '' : '\n' + ca.join('\n') + '\n---\n' + cb.join('\n')));
  ok(cb.some(c => c.includes('"api"') && c.includes('api.tienda.test')) && cb.some(c => c.includes('"solo"') && c.includes('/cuenta')), '2) también las de subdominios y otras rutas');

  // 3) Textos con problemas
  const desempaquetar = (t) => b.dk.evaluate(async (x) => { const m = await import('./sesion.js'); try { const s = await m.desempaquetar(x); return { n: s.cookies.length, cookies: s.cookies, url: s.url }; } catch (e) { return { error: e.message }; } }, t);
  const total = (await desempaquetar(texto)).n; const espacios = texto.replace(/\n/g, ' \u200b\r\n  '); ok((await desempaquetar(espacios)).n === total && (await desempaquetar(texto.split('-----')[2])).n === total, '3) aguanta saltos de línea cambiados y pegar solo el código');
  ok(/cortado/.test((await desempaquetar(texto.slice(0, -60))).error) && /cortado|cambiado/.test((await desempaquetar(texto.replace(/(H4sI[^]{40})[^]{8}/, '$1'))).error), '3) texto cortado: avisa en vez de cargar a medias'); ok(/no es una sesión/.test((await desempaquetar('hola')).error) && /nada que cargar/.test((await desempaquetar('  ')).error), '3) texto cualquiera: lo dice');
  const otra = await desempaquetar(JSON.stringify([{ name: 'n', value: 'v', domain: '.ejemplo.com', hostOnly: false, expirationDate: Date.now() / 1000 + 99, httpOnly: true, secure: true, sameSite: 'no_restriction' }, { name: 'h', value: '1', domain: 'ejemplo.com', hostOnly: true }, { name: 'mala', value: 1, domain: 'x' }, { name: 'm2', value: '1', domain: 'a/b?c' }]));
  ok(otra.n === 2 && otra.cookies[0].sameSite === 'None' && otra.cookies[0].httpOnly && otra.cookies[1].domain === 'ejemplo.com', '3) acepta la lista JSON de otros editores y descarta lo mal formado'); ok((await desempaquetar(JSON.stringify({ url: 'javascript:alert(1)', cookies: [{ name: 'a', value: 'b', domain: 'x.com' }] }))).url === '', '3) no acepta direcciones que no sean http o https');

  // 4) Desde otra pagina: mueve la pestana y llega dentro; "Copiar todas" tambien sirve
  await b.cdp('Network.clearBrowserCookies'); await b.page.goto(`https://otro.test:${P}/`); await b.pasar('recibir'); await b.dk.fill('#texto-sesion', texto); await b.dk.click('#leer-texto'); await b.dk.waitForSelector('#vista-sesion'); ok((await b.dk.textContent('#vista-sesion')).includes('se va a mover a ' + base), '4) desde otro sitio avisa que mueve la pestaña');
  await b.dk.click('#cargar-sesion'); await b.dk.waitForSelector('#resultado-sesion', { timeout: 10000 }); await b.page.waitForFunction(() => document.querySelector('#estado')?.textContent === 'Hola, Ana', null, { timeout: 8000 }).catch(() => {}); const vio4 = await b.page.evaluate(() => window.cookies || {}); const res4 = await b.dk.textContent('#resultado-sesion');
  ok(await b.estado() === 'Hola, Ana' && b.page.url().startsWith(base) && await b.page.evaluate(() => localStorage.getItem('token')) === 'ñ-"comillas"', '4) y llega con la cuenta abierta (' + await b.estado() + ' · ' + b.page.url() + ' · servidor vio: ' + Object.keys(vio4).join(',') + ' · ' + res4 + ')');
  await a.dk.click('.chip[data-seccion="cookies"]'); await a.dk.waitForSelector('#todo-el-sitio'); await a.dk.check('#todo-el-sitio'); await a.dk.waitForSelector('.tarjeta[data-nombre="api"]'); await a.dk.click('[data-accion="copiar-todas"]'); await a.dk.waitForFunction(() => document.getElementById('aviso').textContent.includes('HttpOnly')); const lista = JSON.parse(await a.dk.evaluate(() => globalThis.copiado));
  ok(lista.length === 6 && lista.find(c => c.name === '__Secure-sid').value === 'llave-de-ana' && (await desempaquetar(JSON.stringify(lista))).n === 6, '4) "Copiar todas" copia las 6, HttpOnly incluidas, y se pueden cargar'); await a.dk.fill('.buscar-lista', 'llave'); ok((await a.dk.$$('.lista > li:not([hidden])')).length === 1, '4) buscar cookie por su valor');
  if (process.env.CAPTURAS) for (const f of fs.readdirSync(TMP)) if (f.endsWith('.png')) fs.copyFileSync(path.join(TMP, f), path.join(process.env.CAPTURAS, f));
  ok(errores.length === 0, 'errores de JavaScript: ' + (errores.length ? errores.join(' / ') : 'ninguno'));
  await Promise.all([a.ctx.close(), b.ctx.close()]); srv.closeAllConnections(); srv.close(); terminar('sesion');
})().catch(romper);
