// Kiwi NXT Proxy: importar listas de proveedores, reglas, conectar con cada tipo, y usuario y contraseña.
const { ok, romper } = require('./util.js');
const { abrir, EXT, RAIZ } = require('./proxy-util.js');
const fs = require('fs');

(async () => {
  for (const f of ['tema.css', 'tema.js']) ok(fs.readFileSync(`${EXT}/${f}`, 'utf8') === fs.readFileSync(`${RAIZ}/extensiones/kiwi-devkit/${f}`, 'utf8'), `0) ${f} es el mismo del DevKit`);

  const { pg, P, pedir, guardar, puesto, titulo, leer, cerrar } = await abrir();

  // 1) Listas
  const corto = (s) => `${s.tipo} ${s.host} ${s.puerto} ${s.usuario} ${s.clave}`;
  let r = await leer(`203.0.113.9:1000@proxy-A1_area-US:c1
    us.naproxy.net:1000:proxy-A12345678_area-US_state-alabama:cl:ave
    CUENTA-zone-res-region-us:CLAVE:super.novada.pro:7777
    ana:p@ss@proxy.test:8810
    socks5://ana%40x:z%3A1@10.0.0.1:1080#Casa%20uno
    https://ana:z@proxy.test
    [2001:db8::1]:9919
    203.0.113.10 3128 u c
    203.0.113.9:1000@proxy-A1_area-US:c1
    vless://x@y:443?security=reality#Mi%20VLESS
    esto no es nada`);
  ok(r.servidores.map(corto).join('|') === ['http 203.0.113.9 1000 proxy-A1_area-US c1', 'http us.naproxy.net 1000 proxy-A12345678_area-US_state-alabama cl:ave', 'http super.novada.pro 7777 CUENTA-zone-res-region-us CLAVE', 'http proxy.test 8810 ana p@ss',
    'socks5 10.0.0.1 1080 ana@x z:1', 'https proxy.test 443 ana z', 'http 2001:db8::1 9919  ', 'http 203.0.113.10 3128 u c'].join('|'), `1) entiende los formatos de los proveedores (${r.servidores.length}), sin repetir`);
  ok(r.servidores[4].nombre === 'Casa uno' && r.ajenos[0].tipo === 'VLESS' && r.ajenos[0].nombre === 'Mi VLESS' && r.malas.length === 1, '1) los VLESS van aparte y dice qué línea no entendió');
  r = await leer('1.2.3.4:1080:u:c', { tipo: 'socks5' }); ok(corto(r.servidores[0]) === 'socks5 1.2.3.4 1080 u c', '1) usa el tipo elegido si la lista no lo dice');
  r = await leer(`mixed-port: 7890
proxies:
  - {name: "Entrada, casa", type: http, server: entrada.test, port: 443, tls: true, username: ana, password: 'z''1'}
  - name: Salida # nota
    type: socks5
    server: 203.0.113.8
    port: 1000
    username: u
    password: "c:#1"
    dialer-proxy: Entrada, casa
    opciones:
      port: 5
  - { name: Otro, type: vless, server: a.test, port: 443 }
rules:
  - MATCH,Salida
`);
  ok(r.servidores.map(corto).join('|') === "https entrada.test 443 ana z'1|socks5 203.0.113.8 1000 u c:#1" && r.servidores[1].entrada === r.servidores[0].id && r.ajenos.length === 1, '1) lee un archivo de Clash, y dialer-proxy pasa a servidor de entrada');
  const u = await pg.evaluate(async () => { const i = await import('./importar.js'); return { a: i.ponerPais('proxy-A1_area-US_state-alabama_session-ab12', 'mx'), b: i.ponerPais('CUENTA-zone-res-region-us-session-x9', 'ES'), c: i.paisDe('CUENTA-zone-res-region-us-session-x9'), d: i.ponerSesion('A-region-us-session-abc123-sessTime-5', () => 0), e: i.paisDe('ana') }; });
  ok(u.a === 'proxy-A1_area-MX_session-ab12' && u.b === 'CUENTA-zone-res-region-es-session-x9' && u.c === 'US' && u.d === 'A-region-us-session-aaaaaa-sessTime-5' && u.e === '', '1) cambia el país y la sesión dentro del usuario, como los pide cada proveedor');

  const secreto = await pg.evaluate(async () => { const { limpiarServidor } = await import('./datos.js');
    return ['oculto.test', 'oculto.localhost', 'LOCALHOST'].map((dominioSecreto) => { try { return limpiarServidor({ tipo: 'https', host: 'e.test', puerto: 443, usuario: 'u', clave: 'c', dominioSecreto }, []).dominioSecreto; } catch (e) { return /localhost/.test(e.message) ? 'no' : e.message; } }); });
  ok(secreto.join() === 'oculto.test,no,no', `1) avisa si el dominio secreto termina en .localhost, que Chromium nunca manda al proxy (${secreto.join()})`);

  // 2) Reglas: el PAC se corre de verdad
  const reglas = await pg.evaluate(async () => {
    const { pacDe, valorDe, listaDe } = await import('./pac.js');
    const correr = (...a) => new URL(`data:text/javascript,${encodeURIComponent(`${pacDe(...a)}`)}`);
    const casos = ['tienda.com', 'www.tienda.com', 'mitienda.com', '192.168.1.1', '172.32.0.1', '10.1.1.1', 'router', 'nas.local', 'fe80::1', '2001:db8::1', 'fc.com'];
    const con = async (...a) => { const t = pacDe(...a); const d = JSON.parse(/^const DATOS = (.*);$/m.exec(t)[1]); return { ascii: /^[\x00-\x7F]*$/.test(t), t, d }; };
    const c = { servidor: 'a', tipo: 'http', host: '1.2.3.4', puerto: 1000 }; const e = { ...c, tipo: 'socks5', entrada: { servidor: 'b', host: 'e.test', puerto: 443 } };
    void correr;
    return { casos, todo: await con('X', { alcance: 'todo', sitios: [], local: true }), solo: await con('X', { alcance: 'solo', sitios: ['tienda.com'], local: true }), menos: await con('X', { alcance: 'menos', sitios: ['tienda.com'], local: false }),
      fijo: valorDe([c], { alcance: 'menos', sitios: ['tienda.com'], local: false }), solito: valorDe([c], { alcance: 'solo', sitios: ['tienda.com'], local: false }).mode, cadena: listaDe([e]) };
  });
  const correr = (t) => { const f = new Function(`${t}; return FindProxyForURL;`)(); return reglas.casos.map((h) => (f('https://x/', h) === 'DIRECT' ? '-' : 'X')).join(''); };
  ok(correr(reglas.todo.t) === 'XXX-X----XX' && correr(reglas.solo.t) === 'XX---------' && correr(reglas.menos.t) === '--XXXXXXXXX' && reglas.todo.ascii, `2) todo, solo y menos, con la red local aparte (${correr(reglas.todo.t)}, ${correr(reglas.solo.t)}, ${correr(reglas.menos.t)})`);
  ok(reglas.fijo.mode === 'fixed_servers' && reglas.fijo.rules.bypassList.join() === 'tienda.com,*.tienda.com' && reglas.solito === 'pac_script', '2) con un servidor no usa PAC, salvo "solo estos sitios"');
  ok(reglas.cadena === '[https://e.test:443 socks5://1.2.3.4:1000]; PROXY 127.0.0.1:9', '2) la entrada va en cadena y nunca termina en salida directa');

  // 3) Cada tipo conecta de verdad
  ok(await titulo() === 'directo' && (await puesto()).mode !== 'fixed_servers', '3) apagado: el navegador sale directo');
  for (const [tipo, ip, pais] of [['http', '203.0.113.1', 'US'], ['https', '203.0.113.2', 'MX'], ['socks5', '203.0.113.3', 'ES'], ['socks4', '203.0.113.4', 'AR']]) {
    const e = await pedir('conectar', { id: `s:${tipo}` }); const v = await puesto();
    ok(e.fase === 'conectado' && e.ip === ip && e.pais === pais && v.mode === 'fixed_servers' && v.rules.singleProxy.scheme === tipo && await titulo() === `por ${ip}`, `3) ${tipo}: conecta, dice su IP y su país, y las páginas salen por él`);
  }
  const rtc = () => pg.evaluate(async () => (await chrome.privacy.network.webRTCIPHandlingPolicy.get({})).value);
  ok(await rtc() === 'disable_non_proxied_udp', '3) con el proxy puesto, WebRTC no puede enseñar la IP de verdad');
  await pedir('desconectar'); ok(await titulo() === 'directo' && await rtc() !== 'disable_non_proxied_udp', '3) al apagar todo queda como antes');

  // 4) Usuario y contraseña: misma dirección con otro usuario
  let e = await pedir('conectar', { id: 's:us' }); ok(e.ip === '198.51.100.1' && await titulo() === 'por 198.51.100.1', '4) da el usuario y la contraseña sin preguntar');
  const antes = P.cuentas.pedidas; await titulo('otra.test'); ok(P.cuentas.pedidas === antes, '4) el navegador recuerda la clave: no se la piden otra vez');
  e = await pedir('conectar', { id: 's:mx' }); ok(e.ip === '198.51.100.2' && await titulo() === 'por 198.51.100.2', '4) misma dirección con otro usuario: cambia de país de verdad');
  r = await pedir('probar', { ids: ['us', 'mx', 'http', 'mala'] });
  ok(r.map((x) => x.ip).join() === '198.51.100.1,203.0.113.1,198.51.100.2,' || r.filter((x) => x.ok).map((x) => `${x.camino.servidor}${x.ip}`).sort().join() === 'http203.0.113.1,mx198.51.100.2,us198.51.100.1', `4) probar varios a la vez no mezcla las claves (${r.map((x) => `${x.camino.servidor} ${x.ip || x.error}`).join(', ')})`);
  ok(await titulo() === 'por 198.51.100.2', '4) después de probar otros sigue puesto el de antes, con su clave');
  e = await pedir('conectar', { id: 's:mala' }); ok(e.fase === 'sin-conexion', `4) con la clave mala no se queda pidiéndola (${e.error})`);
  P.cuentas.pedidas = 0;
  await pedir('conectar', { id: 's:us' });
  e = await pedir('otra-ip'); let g = await pg.evaluate(async () => (await chrome.storage.local.get('servidores')).servidores.find((s) => s.id === 'us').usuario);
  ok(/^proxy-A1_area-US_session-[a-z0-9]{6}$/.test(g) && g !== 'proxy-A1_area-US_session-abc123', `4) Otra IP cambia solo la sesión del usuario (${g})`);
  e = await pedir('conectar', { id: 's:secreto' }); ok(e.ip === '203.0.113.7' && await titulo() === 'por 203.0.113.7', '4) el dominio secreto despierta a un Caddy que finge ser una web');
  await cerrar('proxy');
})().catch(romper);
