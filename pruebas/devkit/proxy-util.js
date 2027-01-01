// Lo que comparten proxy.js y proxy2.js: la extensión abierta, los proxies de mentira y un sitio que
// solo se alcanza sin proxy. Nada entra a internet.
const { RAIZ, TMP, ok, navegador, terminar } = require('./util.js');
const { crear, puertoCerrado, escuchar } = require('./proxies.js');
const fs = require('fs'); const http = require('http');
const EXT = RAIZ + '/extensiones/kiwi-proxy';

// masMapa(P, cerrado): direcciones de más para esa prueba, antes que las de siempre.
async function abrir({ masMapa = () => [], args = [], perfil }  = {}) {
  // El sitio que se visita sin proxy, y portquiz.net con unos puertos abiertos y otros no.
  const directos = []; const sitio = http.createServer((q, r) => { directos.push(q.headers.host + q.url); r.setHeader('content-type', 'text/html'); r.end(`<title>directo</title>${/portquiz/.test(q.headers.host) ? 'Outgoing port tester. You have reached this page on port' : ''}`); });
  const web = await escuchar(sitio); const cerrado = await puertoCerrado();
  const P = {
    http: await crear('http', TMP, { ip: '203.0.113.1', pais: 'US' }), https: await crear('https', TMP, { ip: '203.0.113.2', pais: 'MX' }),
    socks5: await crear('socks5', TMP, { ip: '203.0.113.3', pais: 'ES' }), socks4: await crear('socks4', TMP, { ip: '203.0.113.4', pais: 'AR' }),
    lento: await crear('http', TMP, { ip: '203.0.113.5', pais: 'CL', lento: 700 }),
    cuentas: await crear('http', TMP, { claves: { 'proxy-A1_area-US_session-abc123': { clave: 'c:1@x', ip: '198.51.100.1', pais: 'US' }, 'proxy-A1_area-MX_session-abc123': { clave: 'c:1@x', ip: '198.51.100.2', pais: 'MX' } } }),
    secreto: await crear('https', TMP, { ip: '203.0.113.7', pais: 'BR', usuario: 'ana', clave: 'z', secreto: 'secreto.test' }),
  };
  const mapa = [...masMapa(P, cerrado), `MAP portquiz.net:80 127.0.0.1:${web}`, `MAP portquiz.net:443 127.0.0.1:${web}`, `MAP portquiz.net:${P.http.puerto} 127.0.0.1:${web}`, `MAP portquiz.net 127.0.0.1:${cerrado}`, 'MAP noexiste.test ~NOTFOUND', `MAP *.test:80 127.0.0.1:${web}`, 'MAP *.cloudflare.com 127.0.0.1', 'MAP cloudflare.com 127.0.0.1'].join(', ');
  const ctx = await navegador(EXT, { colorScheme: 'light', viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, acceptDownloads: true }, ['--ignore-certificate-errors', `--host-resolver-rules=${mapa}`, ...args], perfil); ctx.setDefaultTimeout(20000);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker'); const id = new URL(sw.url()).host;
  const m = JSON.parse(fs.readFileSync(EXT + '/manifest.json', 'utf8'));
  ok(id === 'imdgcdkopomfgcdgjmdgfpdcigglmicp' && m.version === '0.0.6', `0) ID fijo ${id}, versión ${m.version}`);
  const errores = [];
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(String(e))); pg.on('console', (x) => { if (x.type() === 'error' && !/ERR_|Failed to load/.test(x.text())) errores.push(x.text()); });
  await pg.goto(`chrome-extension://${id}/pagina.html`);
  const pedir = (tipo, d = {}) => pg.evaluate(async ([t, x]) => { const r = await chrome.runtime.sendMessage({ tipo: t, ...x }); return r.error !== undefined ? { fallo: r.error } : r.valor; }, [tipo, d]);
  const guardar = (d) => pg.evaluate((x) => chrome.storage.local.set(x), d);
  const puesto = () => pg.evaluate(async () => (await chrome.proxy.settings.get({})).value);

  const S = (nombre, tipo, puerto, mas = {}) => ({ id: nombre, nombre, tipo, host: '127.0.0.1', puerto, puertosExtra: [], usuario: '', clave: '', dominioSecreto: '', entrada: '', entradaCuando: 'siempre', ...mas });
  const servidores = [S('http', 'http', P.http.puerto), S('https', 'https', P.https.puerto), S('socks5', 'socks5', P.socks5.puerto), S('socks4', 'socks4', P.socks4.puerto),
    S('us', 'http', P.cuentas.puerto, { usuario: 'proxy-A1_area-US_session-abc123', clave: 'c:1@x' }), S('mx', 'http', P.cuentas.puerto, { usuario: 'proxy-A1_area-MX_session-abc123', clave: 'c:1@x' }), S('mala', 'http', P.cuentas.puerto, { usuario: 'proxy-A1_area-US_session-abc123', clave: 'no' }),
    S('cerrado', 'http', cerrado), S('varios', 'http', cerrado, { puertosExtra: [P.lento.puerto, P.http.puerto] }), S('perdido', 'http', 8080, { host: 'noexiste.test' }), S('secreto', 'https', P.secreto.puerto, { usuario: 'ana', clave: 'z', dominioSecreto: 'secreto.test' })];
  await guardar({ servidores, perfiles: [] });
  const page = await ctx.newPage(); const titulo = async (h = 'tienda.test') => { try { await page.goto(`http://${h}/?${Math.random()}`, { timeout: 8000 }); return await page.title(); } catch (e) { return (/ERR_\w+/.exec(e.message) || ['?'])[0]; } };
  const leer = (texto, o) => pg.evaluate(async ([t, x]) => (await import('./importar.js')).leerLista(t, x), [texto, o]);
  // Espera a que lo guardado cumpla algo. (waitForFunction no espera a las funciones async.)
  const esperar = async (cumple, limite = 15000) => {
    for (const fin = Date.now() + limite; Date.now() < fin; await pg.waitForTimeout(100)) if (cumple(await pg.evaluate(async () => (await chrome.storage.local.get('estado')).estado))) return true;
    return false;
  };
  const cerrar = async (nombre) => { ok(!errores.length, `sin errores en la consola ${errores.slice(0, 3).join(' | ')}`); await ctx.close(); for (const p of Object.values(P)) p.cerrar(); sitio.close(); terminar(nombre); };
  return { ctx, sw, id, pg, page, P, S, servidores, directos, cerrado, errores, pedir, guardar, puesto, titulo, leer, esperar, cerrar };
}
module.exports = { abrir, EXT, RAIZ, TMP };
