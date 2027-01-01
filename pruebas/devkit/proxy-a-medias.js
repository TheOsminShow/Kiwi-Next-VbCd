// Kiwi NXT Proxy: una revisión que se queda a medias, porque se cierra el navegador o solo el trabajador de la
// extensión, no deja puestas sus reglas de prueba. Nada entra a internet.
// El cierre del navegador se imita: el ajuste del proxy se queda (Chromium lo guarda en el disco), lo de
// storage.session se pierde y llega el aviso de arranque.
const { ok, romper } = require('./util.js'); const { abrir } = require('./proxy-util.js'); const { escuchar } = require('./proxies.js'); const net = require('net');
const dormir = (ms) => new Promise((r) => { setTimeout(r, ms); });

(async () => {
  const mudo = net.createServer(() => {}); const pMudo = await escuchar(mudo); // acepta y nunca contesta: la revisión se queda esperando
  const x = await abrir({ masMapa: () => ['uno.test', 'dos.test'].map((h) => `MAP ${h}:443 127.0.0.1:${pMudo}`) }); const { ctx, pg, pedir, guardar, titulo } = x;
  const puesto = () => pg.evaluate(async () => { const v = (await chrome.proxy.settings.get({})).value; return `${v.mode} ${(/"pruebas":(\{[^}]*\})/.exec((v.pacScript && v.pacScript.data) || '') || [])[1] || ''}`.trim(); });
  const revisar = async (host) => { await pg.evaluate((h) => { chrome.runtime.sendMessage({ tipo: 'mirar-vps', host: h }).catch(() => {}); }, host); await dormir(700); };
  const parar = async () => { const c = await ctx.newCDPSession(pg); await c.send('ServiceWorker.enable'); await c.send('ServiceWorker.stopAllWorkers'); await dormir(400); };
  const libre = async () => { await dormir(300); for (let i = 0; i < 80 && (await pedir('estado')).ocupado; i++) await dormir(250); };
  const reabrir = async () => { await pg.evaluate(() => chrome.storage.session.clear()); await pedir('estado'); await ctx.serviceWorkers().at(-1).evaluate(() => { chrome.runtime.onStartup.dispatch(); }); await dormir(600); await libre(); };

  // 1) Se cierra el navegador
  for (const [nombre, id, espera] of [['con un servidor', 's:http', 'por 203.0.113.1'], ['con un perfil de varios', 'p1', 'por 203.0.113.1'], ['apagado', '', 'directo']]) {
    await guardar({ perfiles: [{ id: 'p1', nombre: 'varios', servidores: ['http', 'cerrado'], inteligente: false, alcance: 'todo', sitios: [] }] });
    await pedir(id ? 'conectar' : 'desconectar', { id }); await libre(); const antes = await puesto();
    await revisar('uno.test'); const durante = await puesto(); await parar(); await reabrir(); const despues = await puesto(); const t = await titulo('uno.test');
    ok(/uno\.test/.test(durante) && despues === antes && t === espera, `1) ${nombre}: al reabrir vuelve lo de antes (${antes} > ${durante} > ${despues}; ${t})`);
  }

  // 2) Se cierra solo el trabajador, y lo despierta otra revisión
  await pedir('conectar', { id: 's:http' }); await libre(); const antes = await puesto(); let quedaron = 0;
  for (let i = 0; i < 3; i++) { await revisar('dos.test'); await parar(); await pedir('mirar-vps', { host: 'tres.test' }); await libre(); if (await puesto() !== antes) { quedaron++; await pedir('conectar', { id: 's:http' }); } }
  ok(!quedaron, `2) si lo despierta otra revisión, primero se arregla lo que quedó a medias (quedaron ${quedaron} de 3)`);

  // 3) Aunque nadie las quite, las reglas de prueba caducan solas
  const pac = await pg.evaluate(async () => { const { pacDe } = await import('./pac.js'); const r = { alcance: 'todo', sitios: [], local: false }; return [pacDe('PROXY p:1', r, { 'uno.test': 'DIRECT' }, { 'n.invalid': 'uno.test' }), pacDe('PROXY p:1', r)]; });
  const correr = (t, ms, host) => { const f = new Function('Date', 'dnsResolve', `${t}; return FindProxyForURL;`)({ now: () => Date.now() + ms }, () => '192.0.2.1'); try { return f('https://x/', host); } catch (e) { return 'nombre'; } };
  const da = [[0, 'uno.test'], [0, 'n.invalid'], [45000, 'uno.test'], [61000, 'uno.test'], [61000, 'n.invalid']].map(([ms, h]) => correr(pac[0], ms, h)).join();
  ok(da === 'DIRECT,nombre,DIRECT,PROXY p:1,PROXY p:1' && !pac[1].includes('"caduca"'), `3) al minuto manda otra vez el perfil (${da})`);
  mudo.close(); await x.cerrar('proxy-a-medias');
})().catch(romper);
