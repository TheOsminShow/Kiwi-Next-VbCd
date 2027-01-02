// Kiwi NXT Proxy: mientras revisa algo sin proxy, ninguna otra página puede usar esas direcciones para ver
// la IP de verdad. Nada entra a internet: "espia.test" contesta "directo" si se llega sin proxy.
const { ok, romper } = require('./util.js'); const { abrir } = require('./proxy-util.js'); const { crear, escuchar } = require('./proxies.js'); const { TMP } = require('./util.js'); const net = require('net');
const dormir = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function caso(nombre, { otro = false } = {}) {
  const mudo = net.createServer(() => {}); const pMudo = await escuchar(mudo); // la revisión se queda esperando aquí
  const ajeno = await crear('http', TMP, { ip: '203.0.113.99' });
  // "trampa.test" cuenta cualquier conexión que le llegue sin proxy, aunque no pida nada.
  let toques = 0; const trampa = net.createServer((s) => { toques++; s.on('error', () => {}); setTimeout(() => s.destroy(), 500); }); const pTrampa = await escuchar(trampa);
  const x = await abrir({ masMapa: () => [`MAP trampa.test 127.0.0.1:${pTrampa}`, `MAP *.test:443 127.0.0.1:${pMudo}`], perfil: otro ? 'otro' : 'suyo', args: otro ? [`--proxy-server=127.0.0.1:${ajeno.puerto}`] : [] }); const { ctx, pg, pedir, directos } = x;
  const pagina = await ctx.newPage(); await pagina.goto('http://pagina.test/');
  const libre = async () => { await dormir(300); for (let i = 0; i < 80 && (await pedir('estado')).ocupado; i++) await dormir(250); };
  const revisar = async (h) => { await pg.evaluate((host) => { chrome.runtime.sendMessage({ tipo: 'mirar-vps', host }).catch(() => {}); }, h); await dormir(900); };
  const reglas = () => pg.evaluate(async () => (await chrome.declarativeNetRequest?.getSessionRules() || []).length);
  // Las formas en que una página puede pedir algo a otro sitio.
  const espiar = (h) => pagina.evaluate(async (host) => {
    const u = (q) => `http://${host}/${q}`; const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });
    fetch(u('fetch'), { mode: 'no-cors' }).catch(() => {}); fetch(`http://${host}./punto`, { mode: 'no-cors' }).catch(() => {}); fetch(`http://${host.toUpperCase()}:80/mayus`, { mode: 'no-cors' }).catch(() => {});
    navigator.sendBeacon(u('beacon')); new Image().src = u('img'); try { const s = new WebSocket(`ws://${host}/ws`); s.onerror = () => {}; } catch (e) { /* no importa */ }
    const marco = (o) => { const f = document.createElement('iframe'); Object.assign(f, o); document.body.append(f); return f; };
    marco({ src: u('marco') }); const aislado = marco({ srcdoc: `<script>fetch('${u('aislado')}',{mode:'no-cors'}).catch(()=>{})</scr` + 'ipt>' }); aislado.sandbox = 'allow-scripts'; aislado.srcdoc += ' ';
    window.open(u('ventana')); const enlace = document.createElement('a'); enlace.href = u('enlace'); enlace.target = '_blank'; enlace.click();
    new Worker(URL.createObjectURL(new Blob([`fetch('${u('obrero')}',{mode:'no-cors'}).catch(()=>{})`]))); await espera(1200);
  }, h);
  // Conexiones que no son pedidos: las que se abren por adelantado y las de las llamadas.
  const tocar = async () => { toques = 0; await pagina.evaluate(async () => {
    for (const href of ['http://trampa.test/', 'https://trampa.test/']) { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = `${href}?${Math.random()}`; document.head.append(l); }
    const p = new RTCPeerConnection({ iceServers: [{ urls: 'turn:trampa.test:80?transport=tcp', username: 'a', credential: 'b' }] }); p.createDataChannel('x'); await p.setLocalDescription(await p.createOffer());
    await new Promise((r) => { setTimeout(r, 1500); }); p.close();
  }); return toques; };
  const cerrarVentanas = async () => { for (const p of ctx.pages()) if (p !== pg && p !== pagina && p !== x.page) await p.close(); };
  const llego = (h) => directos.filter((d) => d.toLowerCase().startsWith(h)).map((d) => d.replace(/^[^/]*/, '')).sort().join(' ');
  if (!otro) {
    await pedir('conectar', { id: 's:http' }); await libre(); directos.length = 0;
    await espiar('espia.test'); ok(!llego('espia.test'), `${nombre}: sin revisar, todo va por el proxy (${llego('espia.test')})`);
    await cerrarVentanas(); await dormir(300); // la revisión empieza sin esas ventanas
    await revisar('espia.test'); await espiar('espia.test'); ok(!llego('espia.test'), `${nombre}: durante la revisión, ninguna página llega directo (${llego('espia.test')})`);
    directos.length = 0; const t = await pagina.evaluate(() => fetch('http://sub.espia.test/', { mode: 'no-cors' }).then(() => 'carga', () => 'no')); ok(t === 'carga' && !directos.length, `${nombre}: los demás sitios siguen cargando, por el proxy (${t})`);
  } else {
    directos.length = 0; await pagina.goto('http://pagina.test/'); ok(!directos.length, `${nombre}: el navegador usa su propio proxy (${directos})`);
    const antes = await tocar();
    await revisar('espia.test'); const durante = await tocar(); ok(!antes && !durante, `${nombre}: tampoco conexiones por adelantado ni llamadas (antes ${antes}, durante ${durante})`);
    await libre(); await revisar('espia.test'); await espiar('otra.test'); await espiar('espia.test'); ok(!llego('otra.test') && !llego('espia.test'), `${nombre}: con la extensión apagada, durante la revisión nada sale directo (${llego('otra.test')} ${llego('espia.test')})`);
  }
  ok(await reglas() > 0, `${nombre}: la revisión estaba en marcha`);
  const c = await ctx.newCDPSession(pg); await c.send('ServiceWorker.enable'); const parar = async () => { await c.send('ServiceWorker.stopAllWorkers'); await dormir(300); };
  if (otro) {
    // Se cierra el navegador a media revisión: el proxy de prueba se queda en el disco y los bloqueos se pierden. Hasta
    // que la extensión despierta, una pestaña no carga. Después manda otra vez el proxy de la persona.
    await parar(); await pg.evaluate(async () => { const r = await chrome.declarativeNetRequest.getSessionRules(); await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: r.map((q) => q.id) }); await chrome.storage.session.clear(); });
    const cargar = async () => { directos.length = 0; const n = ajeno.visitas.length; const t = await pagina.goto('http://pagina.test/?reabrir').then(() => 'carga', () => 'no carga'); return `${t}${directos.length ? ' directo' : ''}${ajeno.visitas.length > n ? ' por su proxy' : ''}`; };
    const dormida = await cargar(); await pedir('estado'); await ctx.serviceWorkers().at(-1).evaluate(() => { chrome.runtime.onStartup.dispatch(); }); await libre(); const despierta = await cargar();
    ok(dormida === 'no carga' && despierta === 'carga por su proxy', `${nombre}: si se cierra el navegador a medias, al reabrir nada sale directo (${dormida} > ${despierta})`);
    await revisar('espia.test');
  }
  // Se cierra solo el trabajador a media revisión: al volver se sueltan.
  await parar(); await pedir('estado'); await libre();
  ok(await reglas() === 0, `${nombre}: si se cierra a medias, al volver no deja nada bloqueado`);
  const r = await pedir('mirar-vps', { host: 'noexiste.test' }); await libre(); ok(r.fallo === undefined && await reglas() === 0, `${nombre}: al terminar tampoco (${JSON.stringify(r).slice(0, 80)})`);
  directos.length = 0; await espiar('espia.test'); ok(!llego('espia.test'), `${nombre}: y todo sigue por el proxy`);
  await cerrarVentanas(); mudo.close(); trampa.close(); ajeno.cerrar(); return x;
}
(async () => {
  const a = await caso('con un perfil'); await a.ctx.close(); for (const p of Object.values(a.P)) p.cerrar();
  const b = await caso('con otro proxy', { otro: true }); await b.cerrar('solo-la-extension');
})().catch(romper);
