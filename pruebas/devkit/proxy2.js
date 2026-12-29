// Kiwi NXT Proxy: elegir camino, sin salida directa, cambiar solo cuando se cae, qué bloquea la red, y
// la página y el menú como los usa una persona.
const { ok, romper } = require('./util.js');
const { abrir, TMP } = require('./proxy-util.js');
const { crear } = require('./proxies.js');
const fs = require('fs');

(async () => {
  const { ctx, sw, id, pg, P, S, servidores, directos, errores, pedir, guardar, puesto, titulo, leer, esperar, cerrar } = await abrir();
  let e; let r; let g;

  // 5) Caminos: puertos, respaldo y nada de salida directa
  await guardar({ servidores }); e = await pedir('conectar', { id: 's:varios' });
  ok(e.fase === 'conectado' && e.camino.puerto === P.http.puerto, '5) con el puerto cerrado usa otro del mismo servidor, y el más rápido');
  const vistos = directos.length; e = await pedir('conectar', { id: 's:cerrado' });
  ok(e.fase === 'sin-conexion' && /PROXY_CONNECTION_FAILED/.test(e.error) && /PROXY/.test(await titulo()) && directos.length === vistos, '5) si nada conecta, las páginas no cargan: nunca sale con tu IP');
  ok(await sw.evaluate(() => chrome.action.getBadgeText({})) === '!', '5) y el botón lo avisa');
  const perfil = { id: 'p1', nombre: 'Tiendas', servidores: ['cerrado', 'http'], inteligente: false, alcance: 'solo', sitios: ['tienda.test'] };
  await guardar({ perfiles: [perfil] }); e = await pedir('conectar', { id: 'p1' });
  ok(e.fase === 'conectado' && await titulo('www.tienda.test') === 'por 203.0.113.1' && await titulo('otra.test') === 'directo', '5) perfil en orden, solo para sus sitios: pasa al segundo servidor y lo demás va directo');
  await guardar({ perfiles: [{ ...perfil, inteligente: true, alcance: 'menos' }] }); await esperar((x) => x.fase === 'conectado' && x.camino);
  g = [await titulo(), await titulo('otra.test'), (await puesto()).mode].join(); ok(g === 'directo,por 203.0.113.1,fixed_servers', `5) al editar el perfil puesto se aplica solo (${g})`);
  // Se cae el que está puesto: busca otro camino sin que nadie toque nada.
  const cae = await crear('http', TMP, { ip: '203.0.113.20', pais: 'PE' }); await guardar({ servidores: [...servidores, S('cae', 'http', cae.puerto), S('lento', 'http', P.lento.puerto)], perfiles: [{ ...perfil, id: 'p2', servidores: ['cae', 'lento'], inteligente: true, alcance: 'todo', sitios: [] }] });
  e = await pedir('conectar', { id: 'p2' }); const primero = e.ip;
  cae.cortar(); await pg.waitForTimeout(3300); await titulo();
  const cambio = await esperar((x) => x.fase === 'conectado' && x.ip === '203.0.113.5');
  ok(primero === '203.0.113.20' && cambio && await titulo() === 'por 203.0.113.5', '5) Conexión inteligente: si el servidor se cae, pasa a otro sola'); cae.cerrar();
  await pedir('desconectar');

  // 6) Detectar el tipo y revisar la red
  for (const tipo of ['http', 'https', 'socks5', 'socks4']) { r = await pedir('detectar', { servidor: S('x', 'http', P[tipo].puerto) }); ok(r.filter((x) => x.ok).map((x) => x.camino.tipo).join() === tipo, `6) detecta que es ${tipo}`); }
  r = await pedir('puertos', { puertos: [80, 443, 1000, 7777, 6000] }); ok(JSON.stringify(r) === '{"80":true,"443":true,"1000":false,"6000":null,"7777":false}', `6) puertos de la red: ${JSON.stringify(r)}`);
  await guardar({ servidores: [...servidores, S('tapado', 'socks5', P.http.puerto)] });
  const revisar = async (x) => { const v = await pedir('revisar', { id: x }); return v.causa || v.fallo; };
  const causas = []; for (const x of ['http', 'mala', 'cerrado', 'perdido', 'tapado']) causas.push(await revisar(x));
  ok(causas.join() === 'bien,clave,puerto,nombre,contenido', `6) dice qué pasa en cada caso: ${causas.join(', ')}`);
  ok(await titulo() === 'directo' && (await pedir('estado')).estado.fase === 'apagado', '6) después de revisar sigue apagado');
  const v = await pg.evaluate(async () => { const { veredicto } = await import('./explicar.js'); const no = { ok: false, error: 'net::ERR_PROXY_CONNECTION_FAILED' }; const b = { nombre: true, tipo: 'http', puertoNum: 1000 };
    return [veredicto({ ...b, puerto: false, enGeneral: true, proxy: no }).causa, veredicto({ ...b, nombre: false, nombreAfuera: ['1.2.3.4'], proxy: no }), veredicto({ ...b, puerto: false, enGeneral: null, proxy: no }).causa, veredicto({ ...b, tipo: 'https', puerto: true, proxy: { ok: false, error: 'net::ERR_PROXY_CERTIFICATE_INVALID' } }).causa]; });
  ok(v[0] === 'servidor' && v[1].causa === 'dns' && v[1].consejos[1].includes('1.2.3.4') && v[2] === 'puerto' && v[3] === 'certificado', '6) distingue servidor apagado, DNS bloqueado, puerto y certificado');

  // 7) La página y el menú, como los usa una persona
  await guardar({ servidores: [], perfiles: [] }); await pg.reload(); await pg.getByRole('button', { name: 'Pegar lista' }).click();
  await pg.fill('#l-texto', `127.0.0.1:${P.cuentas.puerto}@proxy-A1_area-US_session-abc123:c:1@x\nvmess://abc`);
  ok(/1 servidor nuevo\. .*VMess/.test((await pg.innerText('#l-resumen')).replace(/\s+/g, ' ')), '7) al pegar dice cuántos entendió y qué necesita una app');
  await pg.click('#l-agregar'); await pg.getByRole('button', { name: 'Editar' }).click();
  ok(await pg.inputValue('#s-pais') === 'US' && await pg.inputValue('#s-clave') === 'c:1@x' && await pg.getAttribute('#s-clave', 'type') === 'password', '7) la contraseña va tapada y saca el país del usuario');
  await pg.fill('#s-nombre', 'Tienda'); await pg.fill('#s-otros', 'mx'); await pg.locator('#d-servidor button[type=submit]').click(); await pg.getByRole('button', { name: 'Probar todos' }).click(); await pg.waitForSelector('.resultado:nth-of-type(2)', { timeout: 15000 }).catch(() => {}); await pg.waitForFunction(() => document.querySelectorAll('.resultado').length === 2);
  const textos = await pg.$$eval('#lista-servidores .resultado', (l) => l.map((x) => x.innerText)); ok(/198\.51\.100\.1 · Estados Unidos/.test(textos[0]) && /198\.51\.100\.2 · México/.test(textos[1]), `7) copia el servidor para otro país y prueba los dos (${textos.join(' | ')})`);
  await pg.click('#t-perfiles'); await pg.getByRole('button', { name: 'Nuevo perfil' }).click(); await pg.fill('#pf-nombre', 'Vuelos'); await pg.getByLabel('Tienda MX').check(); await pg.locator('#d-perfil button[type=submit]').click(); await pg.waitForSelector('#lista-perfiles li');
  const menu = await ctx.newPage(); menu.on('pageerror', (x) => errores.push(String(x))); await menu.setViewportSize({ width: 340, height: 600 }); await menu.goto(`chrome-extension://${id}/popup.html`);
  await menu.getByRole('radio', { name: /Vuelos/ }).click(); await menu.waitForFunction(() => /México/.test(document.getElementById('detalle').textContent));
  ok(await menu.innerText('#fase') === 'Conectado por Vuelos' && await titulo() === 'por 198.51.100.2', '7) el menú conecta un perfil con un toque');
  await menu.screenshot({ path: TMP + '/menu.png' }); await menu.getByRole('button', { name: 'Apagar' }).click(); await menu.waitForFunction(() => document.getElementById('fase').textContent === 'Apagado');
  ok(await titulo() === 'directo', '7) y lo apaga con otro');
  const [bajada] = await Promise.all([pg.waitForEvent('download'), (async () => { await pg.click('#t-mas'); await pg.getByRole('button', { name: 'Guardar sin contraseñas' }).click(); })()]);
  const copia = fs.readFileSync(await bajada.path(), 'utf8'); ok(!copia.includes('c:1@x') && JSON.parse(copia).servidores.length === 2, '7) la copia va sin contraseñas si no pides lo contrario');
  r = await leer(copia); ok(r.servidores.length === 2 && r.perfiles.length === 1 && r.perfiles[0].servidores[0] === r.servidores[1].id, '7) y se puede volver a poner con sus perfiles');
  for (const [ancho, secciones] of [[320, ['servidores', 'perfiles', 'red', 'mas']], [412, ['servidores', 'red']]]) {
    await pg.setViewportSize({ width: ancho, height: 700 }); const anchos = []; for (const s of secciones) { await pg.click(`#t-${s}`); anchos.push(await pg.evaluate(() => document.documentElement.scrollWidth)); }
    ok(anchos.every((x) => x <= ancho), `7) en ${ancho} px nada se sale de la pantalla`);
  }
  // Hay versiones de Chromium donde una página de extensión no hereda la pantalla táctil, y la olvida al recargar.
  await (await ctx.newCDPSession(pg)).send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const tactil = await pg.evaluate(() => matchMedia('(pointer: coarse)').matches);
  const chicos = await pg.evaluate(() => [...document.querySelectorAll('main section:not([hidden]) button, nav button, .campo')].filter((b) => b.checkVisibility() && b.getBoundingClientRect().height < 43.5).map((b) => b.textContent));
  ok(tactil && !chicos.length, `7) con el dedo, todo lo que se toca mide 44 px o más ${chicos.join()}`);
  if (process.env.CAPTURAS) { // para verlas: CAPTURAS=carpeta node proxy.js
    await guardar({ servidores: [{ ...servidores[0], nombre: 'NaProxy EE. UU.', host: 'us.naproxy.net', puerto: 1000, usuario: 'proxy-A1_area-US', clave: 'x' }, { ...servidores[1], nombre: 'Mi entrada', host: 'entrada.ejemplo.com', puerto: 443 }, { ...servidores[2], nombre: 'Salida SOCKS5', entrada: 'https' }] });
    for (const tema of ['light', 'dark']) { await pg.emulateMedia({ colorScheme: tema }); await pg.setViewportSize({ width: 412, height: 915 }); for (const s of ['servidores', 'perfiles', 'red', 'mas']) { await pg.click(`#t-${s}`); await pg.screenshot({ path: `${process.env.CAPTURAS}/${s}-${tema}.png` }); }
      await pg.click('#t-servidores'); await pg.getByRole('button', { name: 'Editar' }).first().click(); await pg.screenshot({ path: `${process.env.CAPTURAS}/editar-${tema}.png` }); await pg.locator('#d-servidor [data-cerrar]').click(); }
    fs.copyFileSync(TMP + '/menu.png', `${process.env.CAPTURAS}/menu.png`);
  }
  await cerrar('proxy2');
})().catch(romper);
