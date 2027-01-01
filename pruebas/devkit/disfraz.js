// Opciones de Kiwi NXT Proxy contra bloqueos: qué caminos usar, buscar un camino, lo que se sabe de cada
// proveedor y el ruido en la conexión. Con proxies de mentira: nada entra a internet.
const { ok, conElDedo, romper } = require('./util.js');
const { abrir } = require('./proxy-util.js');
const { escuchar } = require('./proxies.js');
const net = require('net');

(async () => {
  // Alguien en medio de la red: corta lo cifrado, pide la clave a quien salude como proxy sin cifrar y, si se la dan,
  // deja pasar. "oido" es lo que le llegó sin cifrar.
  const oido = []; let destino = 0;
  const enMedio = net.createServer((s) => {
    s.on('error', () => s.destroy());
    const leer = (d) => {
      const t = d.toString('latin1');
      if (d[0] === 0x16) { s.destroy(); return; }
      if (t.startsWith('GET ')) { s.end('HTTP/1.1 200 OK\r\nContent-Length: 0\r\nConnection: close\r\n\r\n'); return; }
      oido.push(t);
      if (!t.startsWith('CONNECT ')) { s.destroy(); return; }
      if (!/^proxy-authorization:/im.test(t)) { s.write('HTTP/1.1 407 Proxy Authentication Required\r\nProxy-Authenticate: Basic realm="proxy"\r\nContent-Length: 0\r\n\r\n'); return; }
      s.off('data', leer); const b = net.connect(destino, '127.0.0.1'); b.on('error', () => s.destroy()); b.write(d); s.pipe(b); b.pipe(s); s.on('close', () => b.destroy());
    };
    s.on('data', leer);
  });
  const medio = await escuchar(enMedio);
  const x = await abrir({ masMapa: (P, cerrado) => [`MAP 203.0.113.50:443 127.0.0.1:${P.https.puerto}`, `MAP 203.0.113.50 127.0.0.1:${medio}`, `MAP 203.0.113.51 127.0.0.1:${medio}`, `MAP prov.test:443 127.0.0.1:${P.https.puerto}`, `MAP prov.test:8080 127.0.0.1:${P.http.puerto}`, `MAP prov.test 127.0.0.1:${cerrado}`, `MAP claro.test 127.0.0.1:${P.http.puerto}`, `MAP cifrado.test 127.0.0.1:${P.https.puerto}`] });
  const { pg, sw, page, P, S, pedir, guardar, puesto, titulo, esperar, directos } = x;

  // 1) Lo que no toca la red
  const puro = await pg.evaluate(async () => {
    const { segunModo, vaCifrado } = await import('./datos.js'); const { listaDe, valorDe } = await import('./pac.js'); const { proveedorDe, puertosPosibles } = await import('./proveedores.js');
    const { paisDelServidor, conPais, conSesion, tieneSesion } = await import('./importar.js'); const { planDeRuido, usadoHoy, limpiarRuido, RUIDO, diaDe } = await import('./ruido.js');
    const c = (tipo, mas = {}) => ({ servidor: tipo, tipo, host: 'p.test', puerto: 1, ...mas }); const l = [c('http'), c('https'), c('socks5', { entrada: { servidor: 'e', host: 'e.test', puerto: 443 } }), c('socks5', { host: '127.0.0.1' }), c('socks5')];
    const ip = { usuario: 'ana', clave: 'Clave9_country-us_session-abcd1234_lifetime-30m' }; const otra = conSesion(ip); const mil = (f) => Array.from({ length: 1000 }, f);
    const reglas = { alcance: 'todo', sitios: [] }; const planes = mil(() => planDeRuido(RUIDO, reglas, 0)); const visitas = planes.flat();
    const tira = (r) => { try { limpiarRuido(r); return 'pasa'; } catch (e) { return 'avisa'; } };
    return { cifrados: l.map(vaCifrado).join(), primero: segunModo(l, 'primero').map(vaCifrado).join(), solo: segunModo(l, 'solo').length, rapido: segunModo(l, 'rapido') === l,
      pared: listaDe([]), paredPac: valorDe([], reglas).pacScript.data.includes('"salida":"PROXY 127.0.0.1:9"'),
      prov: [proveedorDe('pr.oxylabs.io').nombre, proveedorDe('GEO.iproyal.com').nombre, proveedorDe('nooxylabs.io')], puertos: [puertosPosibles({ host: 'geo.iproyal.com', puerto: 12321, puertosExtra: [] }).join(), puertosPosibles({ host: '127.0.0.1', puerto: 10808, puertosExtra: [] }).join()],
      pais: [paisDelServidor(ip), conPais(ip, 'mx').clave, tieneSesion(ip), otra.usuario, /^Clave9_country-us_session-[a-z0-9]{8}_lifetime-30m$/.test(otra.clave) && otra.clave !== ip.clave, conPais({ usuario: 'proxy-A_area-US', clave: 'x' }, 'ES').usuario],
      ruido: { media: visitas.length / 1000, varios: new Set(visitas.map((v) => v.bytes)).size > 500, bien: visitas.every((v) => v.bytes >= 8192 && v.bytes <= 409600 && v.espera <= 15000 && /^https:\/\//.test(v.url)), solo: planDeRuido({ ...RUIDO, nivel: 'mucho' }, { alcance: 'solo', sitios: ['tienda.com'] }, 0).length,
        menos: mil(() => planDeRuido(RUIDO, { alcance: 'menos', sitios: ['wikipedia.org'] }, 0)).flat().some((v) => /wikipedia/.test(v.url)), lleno: planDeRuido({ ...RUIDO, nivel: 'mucho' }, reglas, 20 * 1048576).length, casi: Math.max(...mil(() => planDeRuido({ ...RUIDO, nivel: 'mucho' }, reglas, 20 * 1048576 - 100000).reduce((a, v) => a + v.bytes, 0))) <= 100000 },
      uso: [usadoHoy({ dia: diaDe(), bytes: 5 }), usadoHoy({ dia: '2020-1-1', bytes: 5 }), usadoHoy()].join(), avisa: [tira({ ...RUIDO, tope: 0 }), tira({ ...RUIDO, sitios: '' }), tira({ ...RUIDO, tope: '30', sitios: 'a.com' })].join() };
  });
  ok(puro.cifrados === 'false,true,true,true,false' && puro.primero === 'true,true,true,false,false' && puro.solo === 3 && puro.rapido, '1) sabe qué caminos van cifrados y los ordena');
  ok(puro.pared === 'PROXY 127.0.0.1:9' && puro.paredPac, '1) sin ningún camino no sale directo: se queda sin conexión');
  ok(puro.prov.join() === 'Oxylabs,IPRoyal,' && puro.puertos.join(' ') === '12321,32325,443,80,8443,8080 10808', `1) puertos de cada proveedor (${puro.puertos[0]})`);
  ok(puro.pais.join() === 'US,Clave9_country-mx_session-abcd1234_lifetime-30m,true,ana,true,proxy-A_area-ES', `1) país y sesión también dentro de la contraseña, como en IPRoyal (${puro.pais.slice(1, 2)})`);
  ok(puro.ruido.media > 1.3 && puro.ruido.media < 1.7 && puro.ruido.varios && puro.ruido.bien, `1) ruido: tamaños y esperas al azar, ${puro.ruido.media} visitas por página en Normal`);
  ok(puro.ruido.solo === 0 && !puro.ruido.menos && puro.ruido.lleno === 0 && puro.ruido.casi && puro.uso === '5,0,0' && puro.avisa === 'avisa,avisa,pasa', '1) ruido: nunca visita un sitio que saldría sin proxy, y respeta el tope del día');

  // 2) Qué caminos usar
  const dos = { id: 'dos', nombre: 'Dos', servidores: ['claro', 'cifrado'], inteligente: true, alcance: 'todo', sitios: [] };
  const conNombre = [...x.servidores, S('claro', 'http', 9000, { host: 'claro.test' }), S('cifrado', 'https', 443, { host: 'cifrado.test' })];
  await guardar({ servidores: conNombre, perfiles: [dos, { ...dos, id: 'sin', servidores: ['claro'] }], caminos: 'primero' });
  let e = await pedir('conectar', { id: 'dos' }); ok(e.ip === '203.0.113.2' && await titulo() === 'por 203.0.113.2', '2) Primero los cifrados: usa el HTTPS aunque haya otro');
  e = await pedir('conectar', { id: 'sin' }); ok(e.fase === 'conectado', '2) Primero los cifrados: si no hay ninguno, usa los demás');
  await guardar({ caminos: 'solo' }); await esperar((s) => s.fase === 'sin-conexion'); directos.length = 0;
  const t = await titulo(); const m = await puesto();
  ok(/ERR_/.test(t) && !directos.length && m.mode !== 'system', `2) Solo los cifrados: al cambiarlo con uno sin cifrar puesto, se corta y no sale con tu IP (${t})`);
  const dice = await pg.evaluate(async () => (await import('./explicar.js')).explicar((await chrome.storage.local.get('estado')).estado.error)); ok(/Ninguno de sus caminos va cifrado/.test(dice), '2) y lo explica');
  e = await pedir('conectar', { id: 'dos' }); ok(e.ip === '203.0.113.2', '2) Solo los cifrados: el que tiene uno HTTPS sí conecta');
  await pedir('desconectar'); await guardar({ caminos: 'rapido' });

  // 3) Buscar un camino, en la pantalla
  await guardar({ servidores: [...x.servidores, S('prov', 'http', 5000, { host: 'prov.test' })] });
  await pg.evaluate(() => { location.hash = '#red'; location.reload(); }); await pg.waitForSelector('#r-servidor option[value="prov"]', { state: 'attached' });
  await pg.locator('#r-servidor').selectOption('prov'); await pg.locator('#r-camino').tap(); await pg.locator('#r-salida .veredicto').waitFor({ timeout: 60000 });
  const c = await pg.locator('#r-salida .veredicto').getAttribute('data-caminos'); ok(c === 'https:443 http:8080', `3) encuentra por dónde se llega, primero lo cifrado (${c})`);
  await pg.locator('.caminos button').first().tap(); await pg.waitForTimeout(200); await pg.locator('.caminos button').nth(1).tap(); await pg.waitForTimeout(200);
  const quedo = await pg.evaluate(async () => (await chrome.storage.local.get('servidores')).servidores.filter((s) => s.host === 'prov.test').map((s) => `${s.nombre} ${s.tipo} ${s.puerto} ${s.puertosExtra}`).join('|'));
  ok(quedo === 'prov http 5000 8080|prov (HTTPS 443) https 443 ', `3) Usar suma el puerto, o hace otro servidor si cambia el tipo (${quedo})`);
  e = await pedir('conectar', { id: 's:prov' }); ok(e.fase === 'conectado' && e.camino.puerto === 8080, '3) y el servidor de antes ya conecta por el puerto nuevo');
  await pedir('desconectar');
  await guardar({ servidores: x.servidores }); const perdido = await pedir('camino', { id: 'cerrado' }); ok(perdido.resultados.length > 0 && perdido.resultados.every((r) => !r.ok), '3) si no hay camino lo dice');

  // 3) La clave no sale sin cifrar si la persona no lo eligió
  destino = P.http.puerto; const conClave = { host: '203.0.113.50', usuario: 'ana', clave: 'inventada' };
  await guardar({ servidores: [...x.servidores, S('puente', 'https', 443, conClave), S('plano', 'http', 8080, conClave)] });
  await pg.waitForSelector('#r-servidor option[value="puente"]', { state: 'attached' }); await pg.locator('#r-servidor').selectOption('puente'); await pg.locator('#r-camino').tap(); await pg.locator('#r-salida .veredicto').waitFor({ timeout: 60000 });
  const cifrado = await pg.locator('#r-salida .veredicto').getAttribute('data-caminos');
  ok(cifrado === 'https:443' && !oido.length && /Solo se probó HTTPS/.test(await pg.innerText('#r-salida')), `3) a un servidor HTTPS con clave le busca camino solo por HTTPS, y lo dice (${cifrado}; sin cifrar llegó ${oido.length})`);
  const tipos = async (id) => [...new Set((await pedir('camino', { id })).resultados.map((r) => r.camino.tipo))].sort().join();
  await guardar({ caminos: 'solo' }); const conSolo = await tipos('plano'); ok(conSolo === 'https' && !oido.length, `3) con Solo los cifrados, también a uno HTTP (${conSolo}; sin cifrar llegó ${oido.length})`);
  // Probar, Probar todos y Mi red, Revisar: con Solo los cifrados tampoco la mandan, y dicen que no se probó.
  const conPuente = S('mixto', 'http', 8080, { ...conClave, entrada: 'https', entradaCuando: 'bloqueo' });
  await guardar({ servidores: [S('https', 'https', P.https.puerto), S('puente', 'https', 443, conClave), S('plano', 'http', 8080, conClave), conPuente, S('calcetin', 'socks5', 8081, conClave), S('libre', 'http', 8080, { host: '203.0.113.50' })] });
  let p = await pedir('probar', { ids: ['plano', 'calcetin'] });
  ok(!oido.length && p.length === 2 && p.every((r) => !r.ok && r.error === 'CLAVE_SIN_CIFRAR'), `3) Probar con Solo los cifrados: no manda la clave sin cifrar (llegó ${oido.length}; ${p.map((r) => r.error || 'conecta')})`); oido.length = 0;
  p = await pedir('probar', { ids: ['mixto'] });
  ok(!oido.length && p.length === 2 && p[0].camino.entrada && p[0].error !== 'CLAVE_SIN_CIFRAR' && p[1].error === 'CLAVE_SIN_CIFRAR', `3) si tiene un puente, prueba solo por dentro de él, y ese resultado va primero (llegó ${oido.length})`); oido.length = 0;
  let v = await pedir('revisar', { id: 'plano' });
  ok(!oido.length && v.causa === 'sin-cifrar' && v.puerto === true && !v.proxy.ok, `3) Revisar un servidor: mira el puerto, pero no manda la clave (llegó ${oido.length}; ${v.causa})`); oido.length = 0;
  v = await pedir('revisar', { id: 'mixto' }); ok(!oido.length && v.conEntrada === true, `3) y con un puente revisa el puente, que es lo que usaría al conectar (llegó ${oido.length})`); oido.length = 0;
  await pedir('probar', { ids: ['libre'] }); ok(oido.length > 0 && !oido.some((t) => /^proxy-authorization:/im.test(t)), '3) uno sin usuario se prueba como siempre: no hay clave que cuidar'); oido.length = 0;
  await pg.click('#t-servidores'); await pg.locator('#lista-servidores [data-id="plano"]').getByRole('button', { name: 'Probar' }).click(); await pg.locator('#lista-servidores [data-id="plano"] .resultado').waitFor();
  const fila = await pg.innerText('#lista-servidores [data-id="plano"] .resultado'); ok(/^No se probó: .*sin cifrar/.test(fila) && !oido.length, `3) la lista lo explica (${fila})`);
  await pg.getByRole('button', { name: 'Probar todos' }).click(); await pg.waitForFunction(() => /conectan desde esta red/.test(document.getElementById('aviso').textContent), null, { timeout: 60000 });
  const total = await pg.innerText('#aviso'); ok(/^2 de 6 conectan desde esta red\. 2 no se probaron/.test(total) && !oido.some((t) => /^proxy-authorization:/im.test(t)), `3) Probar todos cuenta aparte los que no se probaron (${total})`);
  await pg.click('#t-red'); await pg.locator('#r-servidor').selectOption('plano'); await pg.locator('#r-revisar').tap(); await pg.locator('#r-salida [data-causa="sin-cifrar"]').waitFor({ timeout: 60000 });
  const dicho = await pg.innerText('#r-salida'); ok(/Conexión con el proxy\s+no se probó/.test(dicho) && /abierto/.test(dicho), '3) y Mi red dice que la conexión no se probó, no que falla'); oido.length = 0;
  await guardar({ caminos: 'rapido' }); const conTodos = await tipos('plano'); ok(conTodos === 'http,https,socks5', `3) uno que ya va sin cifrar se busca con todos los tipos, como siempre (${conTodos})`);
  oido.length = 0; p = await pedir('probar', { ids: ['plano'] }); ok(p[0].ok && oido.some((t) => /^proxy-authorization:/im.test(t)), '3) y con El más rápido, Probar sigue probándolo');
  const detectar = async (host, puerto) => {
    await pg.click('#t-servidores'); await pg.getByRole('button', { name: 'Agregar', exact: true }).click();
    for (const [campo, valor] of Object.entries({ host, puerto, usuario: 'ana', clave: 'inventada' })) await pg.fill(`#s-${campo}`, valor);
    oido.length = 0; await pg.click('#s-detectar'); await pg.waitForFunction(() => !document.getElementById('s-detectar').disabled);
  };
  const aceptar = pg.getByRole('button', { name: 'Probar sin cifrar' });
  await detectar('203.0.113.50', '443'); ok(await pg.inputValue('#s-tipo') === 'https' && !oido.length && !await aceptar.count(), '3) Detectar el tipo con clave: si es HTTPS lo dice, sin probar los demás'); await pg.locator('#d-servidor [data-cerrar]').click();
  await detectar('203.0.113.51', '8080'); const aviso = await pg.innerText('#s-aviso');
  ok(await pg.inputValue('#s-tipo') === 'http' && !oido.length && /sin cifrar a 203\.0\.113\.51:8080.*puede leerlos/.test(aviso) && await aceptar.count() === 1, `3) si HTTPS no conecta avisa del riesgo, y todavía no manda nada sin cifrar (llegó ${oido.length})`);
  await pg.fill('#s-puerto', '8443'); const quitado = await aceptar.count() === 0;
  await pg.click('#s-detectar'); await aceptar.click(); await pg.waitForFunction(() => /^Es HTTP\./.test(document.getElementById('aviso').textContent));
  ok(quitado && oido.some((t) => t.startsWith('CONNECT ')) && await pg.inputValue('#s-tipo') === 'http', '3) al cambiar el formulario el aviso se quita, y al aceptarlo prueba los demás tipos'); await pg.locator('#d-servidor [data-cerrar]').click();
  await guardar({ servidores: x.servidores });

  // 4) Ruido
  const rapido = () => sw.evaluate(() => { Math.random = () => 0.02; }); // esperas de 0.3 segundos en vez de hasta 15
  const cdp = await x.ctx.newCDPSession(pg); await cdp.send('ServiceWorker.enable'); let anda = true; cdp.on('ServiceWorker.workerVersionUpdated', ({ versions }) => { for (const v of versions) anda = v.runningStatus !== 'stopped'; });
  const dormirlo = async () => { await cdp.send('ServiceWorker.stopAllWorkers'); for (let i = 0; i < 50 && anda; i++) await pg.waitForTimeout(50); return !anda; };
  await pedir('conectar', { id: 's:http' }); P.http.visitas.length = 0;
  const durmio = await dormirlo(); await titulo(); await pg.waitForTimeout(700); ok(durmio && !anda, '4) apagado: navegar no despierta a la extensión, no gasta batería');
  await pedir('estado'); await rapido(); await titulo(); await pg.waitForTimeout(800); ok(!P.http.visitas.some((v) => /wikipedia|mozilla/.test(v)), '4) viene apagado');
  await pg.evaluate(() => { location.hash = '#mas'; location.reload(); }); await pg.waitForSelector('#n-nivel button', { state: 'attached' });
  await pg.locator('#n-activo').tap(); await pg.locator('#n-nivel button', { hasText: 'Mucho' }).tap(); await pg.waitForTimeout(200);
  P.http.visitas.length = 0; P.http.cabeceras.length = 0; directos.length = 0; await titulo(); await pg.waitForTimeout(1500);
  const relleno = P.http.visitas.filter((v) => /wikipedia/.test(v)).length; ok(relleno === 2 && !directos.length, `4) encendido: al abrir una página hace visitas de relleno por el proxy, y ninguna sin él (${P.http.visitas.join(', ')})`);
  const cab = P.http.cabeceras.find((h) => /wikipedia/.test(h.host)); ok(cab && !/chrome-extension|imdgcdkopomfgcdgjmdgfpdcigglmicp/.test(JSON.stringify(cab)) && !cab.cookie && !cab.referer, `4) el sitio no se entera de que es la extensión (${Object.keys(cab || {}).join()})`);
  await pg.waitForTimeout(200); ok(/Hoy van cerca de .* de 20/.test(await pg.locator('#n-uso').textContent()) && await pg.evaluate(async () => (await chrome.storage.local.get('ruidoUso')).ruidoUso.bytes) > 0, '4) lleva la cuenta de lo que gasta');
  const desperto = await dormirlo(); await titulo(); await pg.waitForTimeout(700); ok(desperto && anda, '4) encendido: abrir una página sí la despierta');
  await guardar({ ruidoUso: { dia: await pg.evaluate(async () => (await import('./ruido.js')).diaDe()), bytes: 21 * 1048576 } }); await pedir('estado'); await rapido(); P.http.visitas.length = 0; await titulo(); await pg.waitForTimeout(800);
  ok(!P.http.visitas.some((v) => /wikipedia/.test(v)), '4) con el tope del día lleno se detiene');
  await pg.evaluate(() => chrome.storage.local.remove('ruidoUso')); await pedir('desconectar'); await rapido();
  await sw.evaluate(() => { globalThis.pedidos = []; const f = globalThis.fetch; globalThis.fetch = (u, o) => { globalThis.pedidos.push(String(u)); return f(u, o); }; }); await titulo(); await pg.waitForTimeout(800);
  const sueltos = await sw.evaluate(() => globalThis.pedidos); ok(!sueltos.length, `4) sin proxy puesto no hace nada: nunca sale con tu IP ${sueltos.join()}`);
  if (process.env.CAPTURAS) { await pg.setViewportSize({ width: 412, height: 1500 }); await pg.waitForTimeout(200); await pg.screenshot({ path: `${process.env.CAPTURAS}/mas.png` }); }
  const dedo = await conElDedo(pg);
  const mal = []; for (const width of [320, 412]) { await pg.setViewportSize({ width, height: 800 }); await pg.waitForTimeout(100); const d = await pg.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, bajos: [...document.querySelectorAll('#mas button, #mas summary, #mas select')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.textContent || b.id) })); if (d.sobra > 0 || d.bajos.length) mal.push(`${width}: ${JSON.stringify(d)}`); }
  ok(dedo && !mal.length, `5) cabe en 320 px y los botones miden 44 px o más ${mal.join(' ')}`);
  enMedio.close(); void page; await x.cerrar('disfraz');
})().catch(romper);
