// "Qué bloquea esta red" de Kiwi NXT Proxy, contra una red de mentira que bloquea de maneras distintas:
// por DNS, por el nombre del sitio, por IP, por puerto, por protocolo, con la "cortina" de 16 KB, abriendo
// las conexiones seguras, con portal y sin internet. Nada entra a internet.
const { RAIZ, TMP, ok, navegador, conElDedo, terminar, romper } = require('./util.js');
const { certificado, puertoCerrado, escuchar } = require('./proxies.js');
const net = require('net'); const https = require('https'); const http = require('http'); const dgram = require('dgram'); const os = require('os'); const crypto = require('crypto'); const fs = require('fs'); const path = require('path');

// El nombre que va sin cifrar en el inicio de una conexión segura (SNI), o '' si no lleva.
function nombreDelSaludo(d) {
  let i = 43; i += 1 + d[i]; i += 2 + d.readUInt16BE(i); i += 1 + d[i]; const fin = i + 2 + d.readUInt16BE(i); i += 2;
  while (i + 4 <= fin) { const tipo = d.readUInt16BE(i); const largo = d.readUInt16BE(i + 2); if (tipo === 0) return d.toString('latin1', i + 9, i + 9 + d.readUInt16BE(i + 7)); i += 4 + largo; }
  return '';
}

(async () => {
  const bueno = certificado(TMP); fs.mkdirSync(path.join(TMP, 'ajeno')); const ajeno = certificado(path.join(TMP, 'ajeno'));
  const huella = crypto.createHash('sha256').update(new crypto.X509Certificate(bueno.cert).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
  let como = {}; const abiertas = new Set(); let pedidos = [];
  const VERDAD = { 'abre.test': '203.0.113.8', 'sni.test': '203.0.113.9', 'ip.test': '203.0.113.10', 'dnsnada.test': '203.0.113.11', 'dnsfalso.test': '203.0.113.12', 'otrared.test': '203.0.113.13' };
  const contesta = (q, r) => {
    const host = (q.headers.host || '').replace(/:\d+$/, ''); pedidos.push(host + q.url.split('?')[0]); r.setHeader('connection', 'close');
    if (como.portal) { r.writeHead(302, { location: 'http://entrar.red.test/' }); r.end(); return; }
    if (/trace/.test(q.url)) { r.end(`ip=192.0.2.50\nts=${Date.now() / 1000 - (como.atraso || 0)}\nloc=SV\n`); return; }
    if (/dns-query/.test(q.url)) { const n = new URL(q.url, 'http://x').searchParams.get('name'); r.setHeader('content-type', 'application/dns-json'); r.end(JSON.stringify({ Status: VERDAD[n] ? 0 : 3, Answer: VERDAD[n] ? [{ name: n, type: 1, data: VERDAD[n] }] : undefined })); return; }
    if (host === 'detectportal.firefox.com') { r.end('success\n'); return; }
    if (host === 'nmcheck.gnome.org') { r.end('NetworkManager is online\n'); return; }
    if (host === 'portquiz.net') { r.end('Outgoing port tester. You have reached this page on port'); return; }
    if (/vultr|hetzner|ovh|linode/.test(host)) { r.writeHead(200, { 'content-length': 200000 }); if (como.cortina) r.write(Buffer.alloc(16000)); else r.end(Buffer.alloc(200000)); return; }
    r.end('hola');
  };
  const conConnect = (s) => { s.on('connect', (q, x) => { x.end('HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\nConnection: close\r\n\r\n'); }); return s; };
  const plano = conConnect(http.createServer(contesta)); const pPlano = await escuchar(plano);
  const seguro = https.createServer({ ...bueno, ALPNProtocols: ['http/1.1'] }, contesta); const pSeguro = await escuchar(seguro);
  const falso = https.createServer({ ...ajeno, ALPNProtocols: ['http/1.1'] }, contesta); const pFalso = await escuchar(falso);

  // La red: una caja por puerto, que mira los primeros bytes y decide. Es lo que hace un filtro de verdad.
  const caja = async (puerto) => escuchar(net.createServer((s) => {
    abiertas.add(s); s.on('close', () => abiertas.delete(s)); s.on('error', () => s.destroy());
    if (como.nada || (como.cerrados || []).includes(puerto)) { s.resetAndDestroy(); return; }
    s.once('data', (d) => {
      const cifrado = d[0] === 0x16; const nombre = cifrado ? nombreDelSaludo(d) : ''; const texto = d.toString('latin1', 0, 300);
      if (como.portal && cifrado) { s.resetAndDestroy(); return; }
      if (!cifrado && como.soloCifrado && puerto === 443) { s.resetAndDestroy(); return; }
      if (!cifrado && como.protocolo && /^CONNECT /.test(texto)) { s.resetAndDestroy(); return; }
      if (cifrado && (como.nombres || []).some((n) => nombre.endsWith(n))) { s.resetAndDestroy(); return; }
      const b = net.connect(cifrado ? (como.intercepta ? pFalso : pSeguro) : pPlano, '127.0.0.1'); b.on('error', () => s.destroy()); b.write(d); s.pipe(b); b.pipe(s); s.on('close', () => b.destroy()); b.on('close', () => s.destroy());
    });
  }));
  const P = {}; for (const p of [80, 443, 853, 2053, 8080, 8443, 1080, 3128, 1000, 7777]) P[p] = await caja(p);
  const cerrado = await puertoCerrado();
  // Un servidor STUN: contesta con la dirección pública de quien pregunta.
  const ip = Object.values(os.networkInterfaces()).flat().find((x) => x.family === 'IPv4' && !x.internal)?.address || '127.0.0.1'; const udp = dgram.createSocket('udp4');
  udp.on('message', (d, r) => { if (como.sinUdp || d.readUInt16BE(0) !== 1) return; const b = Buffer.alloc(32); b.writeUInt16BE(0x0101, 0); b.writeUInt16BE(12, 2); d.copy(b, 4, 4, 20); b.writeUInt16BE(0x0020, 20); b.writeUInt16BE(8, 22); b[25] = 1; b.writeUInt16BE(40000 ^ 0x2112, 26); [192, 0, 2, 50].forEach((x, i) => { b[28 + i] = x ^ [0x21, 0x12, 0xa4, 0x42][i]; }); udp.send(b, r.port, r.address); });
  await new Promise((r) => { udp.bind(3478, '0.0.0.0', r); });

  const a = (n, puertos) => puertos.map((p) => `MAP ${n}:${p} 127.0.0.1:${P[p]}`);
  const mapa = [...a('portquiz.net', [80, 443, 8080, 8443, 1080, 3128, 1000, 7777]), 'MAP portquiz.net 127.0.0.1:' + cerrado,
    ...a('www.cloudflare.com', [443, 8080, 8443, 2053]), ...a('1.1.1.1', [443, 853]), ...a('cloudflare-dns.com', [443]), ...['detectportal.firefox.com', 'nmcheck.gnome.org'].flatMap((n) => a(n, [80])),
    ...['fl-us-ping.vultr.com', 'tx-us-ping.vultr.com', 'ash-speed.hetzner.com', 'proof.ovh.ca', 'speedtest.atlanta.linode.com', 'abre.test', 'sni.test', 'otrared.test', '203.0.113.9', '203.0.113.13'].flatMap((n) => a(n, [443])),
    `MAP dnsfalso.test:443 127.0.0.1:${cerrado}`, `MAP ip.test:443 127.0.0.1:${cerrado}`, `MAP 203.0.113.10 127.0.0.1:${cerrado}`, 'MAP 203.0.113.12 127.0.0.1:' + P[443],
    'MAP abre.test 203.0.113.8', 'MAP sni.test 203.0.113.9', 'MAP ip.test 203.0.113.10', 'MAP dnsfalso.test 10.10.34.34', 'MAP otrared.test 198.51.100.77', 'MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'].join(', ');
  const ctx = await navegador(`${RAIZ}/extensiones/kiwi-proxy`, { colorScheme: 'light', viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true }, [`--ignore-certificate-errors-spki-list=${huella}`, `--host-resolver-rules=${mapa}`]); ctx.setDefaultTimeout(20000);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker'); const id = new URL(sw.url()).host; const errores = [];
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(String(e))); await pg.goto(`chrome-extension://${id}/pagina.html#red`);
  // WebRTC no usa los nombres inventados de esta prueba: se le da el servidor STUN de mentira por su dirección.
  const udpEs = async (servidor) => pg.evaluate(async ([a]) => { const De = globalThis.De || RTCPeerConnection; globalThis.De = De; globalThis.RTCPeerConnection = class extends De { constructor(c) { super({ iceServers: [{ urls: c.iceServers[0].urls.map((u) => (a ? `stun:${a}:3478` : u)) }] }); } }; return (await import('./diagnostico.js')).probarUdp(2500); }, [servidor]);
  const proxy = () => pg.evaluate(async () => (await chrome.proxy.settings.get({})).value.mode);

  // Mira la red de mentira y devuelve lo que diría la pantalla.
  const mirar = async (red, sitios = 'abre.test', contexto = {}) => {
    for (const s of abiertas) s.destroy(); como = red; pedidos = [];
    return pg.evaluate(async ([s, c, sinUdp]) => {
      const r = await chrome.runtime.sendMessage({ tipo: 'diagnostico', sitios: s, udp: !sinUdp }); if (r.error) return { fallo: r.error };
      const { leerRed } = await import('./leer-red.js'); const l = leerRed(r.valor, c);
      return { hechos: r.valor, tipos: l.tipos.map((t) => t.id).join(), textos: l.tipos.map((t) => `${t.titulo} ${t.detalle}`).join(' '), salidas: Object.fromEntries(l.salidas.map((x) => [x.id, x.estado])), porque: Object.fromEntries(l.salidas.map((x) => [x.id, x.porque])), pasos: Object.fromEntries(l.pasos.map((x) => [x.nombre, x.texto])) };
    }, [sitios, contexto, !!red.sinUdp]);
  };
  const antes = await proxy();
  let r = await mirar({ cerrados: [] });
  // 9000, 12321 y 32325 apuntan a un puerto cerrado: así se ve que esta red de mentira cierra algunos.
  ok(r.tipos === 'puertos' && /Pasan 80, 443, 1000, 1080, 3128, 7777, 8080 y 8443\. No pasan 9000, 12321 y 32325/.test(r.textos), `1) puertos: dice cuáles pasan y cuáles no (${r.fallo || r.textos})`);
  ok(r.pasos['abre.test'] === 'abre' && r.pasos['Saludo de un proxy HTTP'] === 'pasa' && r.pasos['Conexiones seguras'] === 'sin tocar' && /ms$/.test(r.pasos['Vultr (Miami)']), '1) y lo demás sale bien, sin inventar bloqueos');
  ok(await proxy() === antes && !(await sw.evaluate(() => chrome.webRequest.onErrorOccurred.hasListeners())), '1) al terminar deja el navegador como estaba');
  const serv = [{ id: 'a', nombre: 'A', tipo: 'http', puerto: 9000 }, { id: 'b', nombre: 'B', tipo: 'http', puerto: 443 }, { id: 'c', nombre: 'C', tipo: 'https', puerto: 443 }, { id: 'd', nombre: 'D', tipo: 'socks5', puerto: 10808, local: true }];

  r = await mirar({}, 'dnsnada.test dnsfalso.test noexiste.test abre.test');
  ok(/^dns,/.test(r.tipos) && /verdadera de dnsnada\.test y dnsfalso\.test/.test(r.textos) && r.pasos['noexiste.test'] === 'ese nombre no existe' && r.pasos['abre.test'] === 'abre' && r.salidas.dns === 'si', `2) DNS: ve el que no contesta y el que miente, y no culpa a la red de un nombre que no existe (${r.tipos})`);
  ok(r.hechos.sitios[1].local === '10.10.34.34', '2) sabe qué dirección da el DNS del teléfono, sin visitarla');
  r = await mirar({ nombres: ['sni.test', 'otrared.test'] }, 'sni.test ip.test otrared.test abre.test');
  ok(r.pasos['sni.test'] === 'bloqueado por el nombre' && r.pasos['ip.test'] === 'bloqueado por IP, o caído' && /^sni,nombre,ip/.test(r.tipos) && r.salidas.partir === 'quiza', `3) distingue el bloqueo por nombre (SNI) del bloqueo por IP (${r.tipos})`);
  r = await mirar({ protocolo: true }, undefined, { servidores: serv });
  ok(/protocolo/.test(r.tipos) && r.salidas['servidor-b'] === 'no' && r.salidas['servidor-c'] === 'si' && r.salidas.puerto === 'no' && r.salidas['servidor-d'] === undefined, `4) reconoce el saludo de un proxy: el HTTP no sirve en ningún puerto, el HTTPS sí (${r.tipos})`);
  r = await mirar({ soloCifrado: true, cerrados: [8080, 8443, 1080, 3128, 1000, 7777] }, undefined, { servidores: serv, conexion: 'wifi' });
  ok(/puertos,solo-cifrado/.test(r.tipos) && r.salidas['servidor-a'] === 'no' && r.salidas['servidor-b'] === 'no' && r.salidas['servidor-c'] === 'si' && r.salidas['vps-https'] === 'si' && r.salidas.datos === 'si', `4) universidad: en el 443 solo pasa lo cifrado, y manda al servidor propio (${r.tipos})`);
  r = await mirar({ cortina: true });
  ok(/^cortina/.test(r.tipos) && r.salidas['vps-reality'] === 'quiza' && r.pasos['OVH (Canadá)'] === 'se corta a los 16 KB', `5) cortina de 16 KB: la ve en varias empresas (${r.tipos})`);
  r = await mirar({ intercepta: true });
  ok(/^intercepta/.test(r.tipos) && r.salidas['vps-https'] === 'no' && r.salidas['vps-reality'] === 'no', `6) red que abre las conexiones seguras: avisa y dice que un servidor propio no sirve (${r.tipos})`);
  r = await mirar({ portal: true }); ok(r.tipos === 'portal' && r.salidas.red === 'si', `7) red que pide iniciar sesión (${r.tipos})`);
  r = await mirar({ nada: true }); ok(r.tipos === 'sin-internet', `7) sin internet (${r.tipos})`);
  r = await mirar({ atraso: 7200 }); ok(/reloj/.test(r.tipos) && /2 horas adelantada/.test(r.textos), `8) la hora mal puesta (${r.tipos})`);
  r = await mirar({ nombres: ['vultr.com', 'hetzner.com', 'ovh.ca', 'linode.com', '.test'], cerrados: [8080, 8443, 1080, 3128, 1000, 7777, 853, 2053], sinUdp: true }, 'sni.test');
  ok(/^lista-blanca/.test(r.tipos) && r.salidas['vps-https'] === 'no' && r.salidas.udp === 'no', `9) red que solo deja algunos sitios (${r.tipos})`);
  r = await mirar({ cerrados: [80, 443, 8080, 8443, 1080, 3128, 1000, 7777, 853] }); // también se cae el 443 de todo
  ok(r.tipos === 'sin-internet', '9) con el 80 y el 443 cerrados no hay internet que revisar');

  como = {}; const udpSi = await udpEs(ip); como = { sinUdp: true }; const udpNo = await udpEs(ip); const udpNose = await udpEs('');
  ok(udpSi === true && udpNo === false && udpNose === null, `9) UDP: pasa, no pasa, y "no se sabe" si no se encuentra el servidor (${udpSi}, ${udpNo}, ${udpNose})`);

  // En la pantalla
  await udpEs(ip);
  como = { nombres: ['sni.test'], cerrados: [1080, 3128, 1000, 7777, 8080, 8443] };
  await pg.locator('#d-sitios').fill('sni.test, abre.test'); ok(/www\.cloudflare\.com.*sni\.test, abre\.test$/.test(await pg.locator('#d-visitas').textContent()), '10) antes de empezar dice qué sitios visita');
  await pg.locator('#d-revisar').tap(); await pg.locator('#d-salida .veredicto').waitFor({ timeout: 45000 });
  const pantalla = await pg.evaluate(() => ({ tipos: document.querySelector('#d-salida .veredicto').dataset.tipos, salidas: [...document.querySelectorAll('.salidas > li')].map((x) => x.dataset.id), pasos: [...document.querySelectorAll('#d-salida .pasos li')].map((x) => x.textContent).join('|'), sobra: document.documentElement.scrollWidth - innerWidth }));
  ok(pantalla.tipos === 'sni puertos' && pantalla.salidas[0] === 'vps-https' && /UDP \(Hysteria2, TUIC\)pasa/.test(pantalla.pasos), `10) en la pantalla: el tipo, qué hacer y el UDP probado de verdad (${pantalla.tipos}; ${pantalla.salidas.join()})`);
  const dedo = await conElDedo(pg); let medidos = 0; // sin contarlos, un selector equivocado pasaría siempre
  const mal = []; for (const width of [320, 412]) { await pg.setViewportSize({ width, height: 800 }); await pg.waitForTimeout(100); const m = await pg.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, vistos: [...document.querySelectorAll('#red button, #red summary')].filter((b) => b.offsetParent).length, bajos: [...document.querySelectorAll('#red button, #red summary')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.textContent) })); medidos += m.vistos; if (m.sobra > 0 || m.bajos.length) mal.push(`${width}: ${JSON.stringify(m)}`); }
  ok(dedo && medidos > 8 && !mal.length, `10) cabe en 320 px y los botones miden 44 px o más (${medidos} medidos) ${mal.join(' ')}`);
  const guardado = JSON.stringify(await sw.evaluate(() => chrome.storage.local.get(null)));
  ok(!/192\.0\.2\.50|203\.0\.113/.test(guardado), '10) no guarda tu IP ni las de los sitios');
  if (process.env.CAPTURAS) for (const [t, w] of [['light', 412], ['dark', 412]]) { await pg.setViewportSize({ width: w, height: 1900 }); await pg.emulateMedia({ colorScheme: t }); await pg.waitForTimeout(200); await pg.screenshot({ path: `${process.env.CAPTURAS}/red-${t}.png` }); }
  ok(!errores.length, `sin errores de JavaScript ${errores.join(' | ')}`);
  await ctx.close(); terminar('red-bloqueada');
})().catch(romper);
