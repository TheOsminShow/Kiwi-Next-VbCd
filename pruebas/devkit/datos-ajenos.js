// El DevKit no toca datos de otro sitio, y el HAR "sin claves" no las lleva: un archivo de cookies
// con dominios ajenos, una pestaña que cambia de sitio con la lista a la vista, y claves en la red.
const { EXT, TMP, ok, navegador, terminar, romper } = require('./util.js');
const https = require('https'); const fs = require('fs'); const { execFileSync } = require('child_process');
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', TMP + '/k.pem', '-out', TMP + '/c.pem', '-days', '2', '-subj', '/CN=x.test'], { stdio: 'ignore' });
const srv = https.createServer({ key: fs.readFileSync(TMP + '/k.pem'), cert: fs.readFileSync(TMP + '/c.pem') }, (q, r) => {
  const u = new URL(q.url, 'https://x');
  if (u.pathname === '/nunca.png') return; // no contesta: la página sigue cargando
  if (u.pathname === '/sw.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end('// nada'); }
  if (u.pathname === '/api') { r.writeHead(200, { 'X-Auth-Token': 'CLAVE-respuesta', 'X-Cualquiera': 'CLAVE-rara', 'Access-Control-Clave': 'CLAVE-disfrazada', 'Content-Type': 'text/plain', Link: '</a?k=CLAVE-link>; rel=x' }); return r.end('ok'); }
  if (u.pathname === '/entrar') { r.writeHead(302, { Location: '/vuelta?code=CLAVE-codigo#access_token=CLAVE-fragmento' }); return r.end(); }
  r.writeHead(200, { 'Content-Type': 'text/html' });
  r.end(`<!doctype html><title>CLAVE-titulo</title><h1>${q.headers.host}</h1>${u.pathname === '/lenta' ? '<img src=/nunca.png>' : ''}`);
});
const espera = (ms) => new Promise((f) => setTimeout(f, ms));
(async () => {
  await new Promise((f) => srv.listen(0, '127.0.0.1', f)); const P = srv.address().port; const B = (h) => `https://${h}:${P}`;
  const ctx = await navegador(EXT, { ignoreHTTPSErrors: true }, ['--ignore-certificate-errors', '--host-resolver-rules=MAP * 127.0.0.1', '--no-proxy-server']);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker'); const errores = [];
  const page = await ctx.newPage(); await page.goto(B('www.tienda.test') + '/');
  const tabId = await sw.evaluate(async () => (await chrome.tabs.query({})).find((t) => t.url.includes('tienda')).id);
  const dk = await ctx.newPage(); dk.on('pageerror', (e) => errores.push(String(e))); await dk.setViewportSize({ width: 412, height: 915 });
  await dk.goto(`chrome-extension://${new URL(sw.url()).host}/devkit.html?tabId=${tabId}`); await dk.waitForFunction(() => document.getElementById('conexion').classList.contains('si'));
  const cdp = (m, p = {}) => sw.evaluate(([t, a, b]) => chrome.debugger.sendCommand({ tabId: t }, a, b), [tabId, m, p]);
  const todas = async () => (await cdp('Network.getAllCookies')).cookies.map((c) => `${c.domain} ${c.name}=${c.value}`).sort().join(', ');
  const aviso = () => dk.textContent('#aviso');
  const seccion = async (id) => { await dk.click('#tab-app'); await dk.click('.chip[data-seccion="uso"]'); await dk.waitForSelector('.desglose', { state: 'attached' }); if (id !== 'uso') await dk.click(`.chip[data-seccion="${id}"]`); };

  // ---------- Cargar cookies ----------
  const revisar = async (lista) => {
    await dk.click('#tab-app'); await dk.click('.chip[data-seccion="uso"]'); await dk.waitForSelector('.desglose', { state: 'attached' });
    await dk.click('.chip[data-seccion="pasar"]'); await dk.click('[data-modo="recibir"]'); await dk.waitForSelector('#texto-sesion');
    await dk.fill('#texto-sesion', JSON.stringify(lista)); await dk.click('#leer-texto'); await dk.waitForSelector('#vista-sesion'); return dk.textContent('#vista-sesion');
  };
  const cargar = async () => {
    await dk.evaluate(() => { document.getElementById('aviso').textContent = ''; }); await dk.click('#cargar-sesion');
    await dk.waitForFunction(() => /./.test(document.getElementById('aviso').textContent)); await espera(150);
    return `${(await dk.$('#resultado-sesion')) ? await dk.textContent('#resultado-sesion') : ''} ${await aviso()}`;
  };
  const poner = async () => { await cdp('Network.clearBrowserCookies'); await ctx.addCookies(['correo.test', 'banco.test', 'tienda.test', 'ana.github.io'].map((h) => ({ name: 'mia', value: '1', url: B(h) }))); };
  const ajenas = ['ana.github.io mia=1', 'banco.test mia=1', 'correo.test mia=1'];
  const intactas = (t) => ajenas.every((x) => t.includes(x)) && t.split(', ').filter((x) => !x.includes('tienda.test')).length === ajenas.length;
  const buena = { name: 'mia', value: '2', domain: 'tienda.test' };
  for (const [que, mala] of [['otro sitio', { name: 'mia', value: 'X', domain: 'correo.test' }], ['otro sitio, con punto', { name: 'mia', value: 'X', domain: '.Correo.test', hostOnly: false }],
    ['un dominio general', { name: 'mia', value: 'X', domain: '.test' }], ['un dominio general sin punto', { name: 'mia', value: 'X', domain: 'test', hostOnly: false }], ['un nombre que termina igual', { name: 'mia', value: 'X', domain: 'mitienda.test' }],
    ['una vencida de otro sitio', { name: 'mia', value: 'X', domain: 'banco.test', expirationDate: 5 }]]) {
    await poner(); const v = await revisar([buena, mala]); const r = await cargar(); const t = await todas();
    ok(intactas(t) && t.includes('tienda.test mia=2'), `1) con ${que}, las cookies ajenas quedan igual y la del sitio entra: ${t}`);
    ok(/no es de tienda\.test/.test(v) && /1 de otros sitios, sin cargar/.test(r), `1) y lo dice antes y después (${que})`);
  }
  await poner(); let v = await revisar([{ name: 'mia', value: 'X', domain: 'correo.test' }]); let r = await cargar(); let t = await todas();
  ok(intactas(t) && t.includes('tienda.test mia=1') && /son de otro sitio/.test(v) && /No se pudo/.test(r), '1) si ninguna es del sitio abierto, no carga ni borra nada: ' + r.trim());
  await poner(); await ctx.addCookies([{ name: 'sub', value: '1', url: B('api.tienda.test') }]); await revisar([{ ...buena, domain: '.tienda.test', hostOnly: false }, { name: 'n', value: '3', domain: 'cuentas.tienda.test' }]); await cargar(); t = await todas();
  ok(intactas(t) && t.includes('.tienda.test mia=2') && t.includes('cuentas.tienda.test n=3') && !t.includes('sub=1') && !t.includes('tienda.test mia=1'), '1) los subdominios del sitio se cargan y se limpian como antes: ' + t);
  // Lo revisado era para un sitio y la pestaña ya está en otro.
  await poner(); await revisar([buena, { name: 'mia', value: 'X', domain: 'correo.test' }]); await page.goto(B('correo.test') + '/'); r = await cargar(); t = await todas();
  ok(intactas(t) && t.includes('tienda.test mia=1') && /ahora está en correo\.test/.test(r), '1) si la pestaña cambió de sitio, pide revisar otra vez: ' + r.trim());
  // "github.io" es un dominio compartido: ana.github.io es de otra persona.
  await poner(); await page.goto(B('github.io') + '/'); await revisar([{ name: 'a', value: '1', domain: 'github.io' }, { name: 'mia', value: 'X', domain: 'ana.github.io' }]); await cargar(); t = await todas();
  ok(t.includes('ana.github.io mia=1'), '1) en un dominio compartido tampoco toca los de otras personas: ' + t);

  // ---------- La pestaña cambia de sitio con la lista a la vista ----------
  const llenar = async (valor) => page.evaluate(async (x) => {
    localStorage.setItem('config', x); sessionStorage.setItem('config', x); document.cookie = 'galleta=' + x;
    await new Promise((f) => { indexedDB.deleteDatabase('bd').onsuccess = f; });
    await new Promise((f, mal) => { const q = indexedDB.open('bd', 1); q.onupgradeneeded = () => q.result.createObjectStore('t'); q.onerror = mal; q.onsuccess = () => { const tx = q.result.transaction('t', 'readwrite'); tx.objectStore('t').put(x, 'config'); tx.oncomplete = () => { q.result.close(); f(); }; }; });
    await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
  }, valor);
  const estado = () => page.evaluate(async () => [localStorage.config, sessionStorage.config, document.cookie.includes('galleta=buena') ? 'buena' : 'sin galleta',
    await new Promise((f) => { const q = indexedDB.open('bd'); q.onsuccess = () => { const b = q.result; if (!b.objectStoreNames.length) { b.close(); return f('sin bd'); } const g = b.transaction('t').objectStore('t').get('config'); g.onsuccess = () => { b.close(); f(g.result); }; }; }),
    (await navigator.serviceWorker.getRegistrations()).length].join(' '));
  const abrir = async () => { const d = '.dato[data-nombre="config"]'; await dk.waitForSelector(d); if (!await dk.$(d + ' > [open]')) await dk.click(d + ' summary'); return d; };
  const confirmar = async (sel) => { const b = dk.locator(sel).first(); await b.click(); await espera(60); await b.click().catch(() => {}); };
  const boton = (accion) => `#panel-app [data-accion="${accion}"]`;
  const CASOS = [
    ['local', 'editar una entrada', async () => { await dk.click(await abrir() + ' [data-accion="editar"]'); }, () => dk.click('.dato [data-accion="guardar"]')],
    ['sesion', 'borrar una entrada', abrir, () => dk.click('.dato[data-nombre="config"] [data-accion="borrar"]')],
    ['local', 'borrar todo', abrir, () => confirmar(boton('borrar-todo'))],
    ['indexeddb', 'vaciar una tienda', () => dk.waitForSelector(boton('vaciar')), () => confirmar(boton('vaciar'))],
    ['indexeddb', 'borrar la base', () => dk.waitForSelector(boton('borrar-base-de-datos')), () => confirmar(boton('borrar-base-de-datos'))],
    ['sw', 'desregistrar', () => dk.waitForSelector(boton('desregistrar')), () => confirmar(boton('desregistrar'))],
    ['uso', 'borrar los datos del sitio', async () => { await dk.uncheck('#panel-app input[type="checkbox"]'); }, () => confirmar(boton('borrar-datos-del-sitio'))],
  ];
  for (const [id, que, antes, accion] of CASOS) {
    await page.goto(B('victima.test') + '/'); await llenar('buena'); const debe = await estado();
    await page.goto(B('mala.test') + '/'); await llenar('MALA');
    await seccion(id); await antes(); await espera(150);
    await page.goto(B('victima.test') + '/lenta', { waitUntil: 'commit' }); await espera(200);
    await dk.evaluate(() => { document.getElementById('aviso').textContent = ''; }); await accion();
    await dk.waitForFunction(() => /./.test(document.getElementById('aviso').textContent), null, { timeout: 4000 }).catch(() => {});
    const hay = await estado(); const a = await aviso();
    ok(debe === 'buena buena buena buena 1' && hay === debe && /ya está en otro sitio/.test(a), `2) ${que}, con la pestaña ya en otro sitio, no le hace nada: ${hay} (${a})`);
  }
  // En el mismo sitio, aunque la página se haya vuelto a abrir, sigue sirviendo.
  await page.goto(B('mala.test') + '/'); await llenar('uno'); await seccion('local'); await dk.click(await abrir() + ' [data-accion="editar"]'); await dk.fill('.dato .editor textarea', 'dos');
  await page.goto(B('mala.test') + '/lenta', { waitUntil: 'commit' }); await espera(200); await dk.click('.dato [data-accion="guardar"]'); await espera(400);
  ok(await page.evaluate(() => localStorage.config) === 'dos', '2) otra página del mismo sitio sí se puede editar');

  // ---------- HAR ----------
  await dk.click('#tab-red'); await dk.evaluate(() => { const c = document.getElementById('conservar'); if (!c.checked) c.click(); }); await page.goto(B('www.tienda.test') + '/entrar'); await page.waitForURL(/vuelta/);
  await page.evaluate(async () => {
    const pedir = (u, o) => fetch(u, o).then((x) => x.text());
    await pedir('/api?talla=CLAVE-consulta&talla=CLAVE-doble', { headers: { 'X-Auth-Token': 'CLAVE-cabecera', apikey: 'CLAVE-apikey', 'X-Session': 'CLAVE-sesion', 'Access-Control-Algo': 'CLAVE-acceso' } }).catch(() => {});
    await pedir('/api?talla=1', { headers: { 'X-Auth-Token': 'CLAVE-cabecera', apikey: 'CLAVE-apikey' } }); await pedir('/api?CLAVE-sola'); await pedir('/api?CLAVE-base64=='); await pedir('/api?a=1;b=CLAVE-punto%26c=2');
    await pedir('/api', { method: 'POST', body: 'CLAVE-cuerpo' });
  });
  await page.goto(`https://ana:CLAVE-contrasena@www.tienda.test:${P}/otra?ref=CLAVE-url`); await espera(600);
  const [sin, con] = await dk.evaluate(() => [kiwiDevKitPagina.har(false), kiwiDevKitPagina.har(true)]); 
  const quedan = [...new Set(JSON.stringify(sin).match(/CLAVE-\w+/g) || [])];
  ok(quedan.length === 0 && sin.log.entries.length >= 9 && ['CLAVE-codigo', 'CLAVE-consulta', 'CLAVE-apikey', 'CLAVE-sola', 'CLAVE-cuerpo', 'CLAVE-respuesta'].every((x) => JSON.stringify(con).includes(x)), '3) el HAR sin claves no lleva ninguna: ' + (quedan.join(' ') || `${sin.log.entries.length} peticiones limpias`));
  ok(/CLAVE-url/.test(JSON.stringify(con)) && con.log.pages[0].title !== sin.log.pages[0].title, '3) y con la casilla puesta sale completo');
  const e = sin.log.entries.find((x) => x.request.url.includes('/otra')); const nombres = e.response.headers.map((h) => h.name.toLowerCase());
  ok(nombres.includes('content-type') && e.request.headers.some((h) => /^user-agent$/i.test(h.name)) && e.request.url.includes('/otra?ref=oculto') && e.request.queryString[0].name === 'ref', '3) conserva la ruta, los nombres y los encabezados comunes: ' + e.request.url);
  ok(errores.length === 0, 'errores de JavaScript: ' + (errores.join(' / ') || 'ninguno'));
  await ctx.close(); srv.closeAllConnections(); srv.close(); terminar('datos-ajenos');
})().catch(romper);
