// Toma las capturas del DevKit y de Tamper Dev, tal como van dentro del navegador, sobre un sitio
// de prueba ("Café Kiwi") en Chromium a tamaño de teléfono. Quedan en marca/pantallas/.
//
//   node marca/capturar.js            las capturas (después: node marca/repositorio.js capturas)
//   node marca/capturar.js sitio 8099 en   solo sirve el sitio, en inglés o español (es), para capturar en un teléfono o emulador.
//                                     Anota cada petición, y las fotos van dentro de la página, para que siempre salgan
//
// Las del navegador (nav-*) se toman en Android y se guardan a mano en la misma carpeta.
const http = require('http'); const https = require('https'); const fs = require('fs'); const os = require('os'); const path = require('path'); const { execFileSync } = require('child_process');
const RAIZ = path.dirname(__dirname); const SALIDA = path.join(__dirname, 'pantallas');
const DEVKIT = 'daeaildgcdpanmpafgjopdcddbljnclm'; const TAMPER = 'daaabidocimgmoahfgmiekilfmenicke';

// ---- El sitio ----
const SITIO = process.argv[2] === 'sitio';
const INGLES = SITIO && process.argv[4] === 'en'; const en = (es, ingles) => (INGLES ? ingles : es);
const PRODUCTOS = [[en('Café de Apaneca', 'Apaneca coffee'), 6.5, '#7B4B2A'], [en('Miel de abeja', 'Raw honey'), 4.25, '#D9992B'], [en('Kiwi dorado', 'Golden kiwi'), 3, '#76A83A'], ['Horchata', 2.75, '#C9A27C'], [en('Semita de piña', 'Pineapple tart'), 3.5, '#C9772B'], [en('Quesadilla', 'Cheese bread'), 4, '#E0B34C']]
  .map(([nombre, precio, color], i) => ({ id: i + 1, nombre, precio, color, existencias: 12 - i }));
const dibujo = (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="${c}" opacity=".22"/><circle cx="80" cy="60" r="34" fill="${c}"/><circle cx="92" cy="50" r="9" fill="#fff" opacity=".45"/></svg>`;
const ESTILOS = `@font-face{font-family:Poppins;src:url(data:font/ttf;base64,${fs.readFileSync(path.join(__dirname, 'kit/09-tipografia/Poppins-Regular.ttf')).toString('base64')})}*{box-sizing:border-box}body{margin:0;font-family:Poppins,sans-serif;background:#F1F8FB;color:#10263F}header{background:#10263F;color:#fff;padding:14px 18px;font-size:20px}h1{font-size:25px;line-height:1.2;margin:18px 18px 6px}p{margin:0 18px 14px;color:#2B3A4D}#portada{display:block;width:calc(100% - 36px);margin:14px 18px;border-radius:16px}
#productos{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:0 18px 24px}article{background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 8px #10263f1a}article img{display:block;width:100%}article b,article span{display:block;padding:6px 10px 0;font-size:14px}article button{margin:8px 10px 10px;border:0;border-radius:9px;padding:8px 14px;background:#2F7FD6;color:#fff;font:inherit;font-size:13px}
@media (prefers-color-scheme:dark){body{background:#000;color:#E6EEF4}p{color:#B9C7D3}article{background:#111A22;box-shadow:none}a{color:#8AB8F2}}`;
const dentro = (svg) => 'data:image/svg+xml,' + encodeURIComponent(svg);
const PORTADA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#2F7FD6"/><stop offset=".6" stop-color="#38BDB8"/><stop offset="1" stop-color="#76DB93"/></linearGradient></defs><rect width="640" height="300" fill="url(#g)"/><path d="M230 130h150v50a60 60 0 0 1-60 60h-30a60 60 0 0 1-60-60z" fill="#fff"/><path d="M380 145h16a24 24 0 0 1 0 48h-18" fill="none" stroke="#fff" stroke-width="12"/><path d="M270 105q-14-18 0-36M305 105q-14-18 0-36M340 105q-14-18 0-36" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/></svg>';
if (SITIO) PRODUCTOS.forEach((p) => { p.foto = dentro(dibujo(p.color)); });
const APP = `const carrito=[];const pedir=async(ruta,opciones)=>{const r=await fetch(ruta,opciones);if(!r.ok)throw new Error(r.status);return r.json()};const dibujar=lista=>{document.getElementById('productos').innerHTML=lista.map(p=>'<article><img src="${SITIO ? `'+p.foto+'` : `/img/'+p.id+'.svg`}" alt=""><b>'+p.nombre+'</b><span>$'+p.precio.toFixed(2)+'</span><button data-id="'+p.id+'">${en('Agregar', 'Add')}</button></article>').join('');window.listo=1};const agregar=async id=>{const t=performance.now();while(performance.now()-t<230);carrito.push(id);await pedir('/api/carrito',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({producto:id,cantidad:1})})};document.addEventListener('click',e=>{const b=e.target.closest('button[data-id]');if(b)agregar(Number(b.dataset.id));const a=e.target.closest('#ofertas');if(a){e.preventDefault();history.pushState({},'','/ofertas');document.querySelector('h1').textContent='${en('Ofertas de la semana', 'Deals of the week')}';pedir('/api/productos?oferta=1').then(dibujar)}});pedir('/api/productos').then(dibujar);fetch('/api/cupon?codigo=KIWI').catch(()=>{});localStorage.setItem('tema','claro');localStorage.setItem('carrito','[]');if(window.isSecureContext&&navigator.serviceWorker)navigator.serviceWorker.register('/sw.js');const bd=indexedDB.open('cafe',2);bd.onupgradeneeded=()=>{const t=bd.result.createObjectStore('pedidos',{keyPath:'id'});t.createIndex('por_fecha','fecha');[['Ana',12.75],['Luis',6.5],['Marta',9]].forEach(([cliente,total],i)=>t.add({id:i+1,cliente,total,fecha:new Date(2026,11,20+i)}));bd.result.createObjectStore('ajustes')};`;
const MANIFIESTO = JSON.stringify({ name: 'Café Kiwi', short_name: 'Café', description: 'Pide en línea y recoge', start_url: '/', scope: '/', display: 'standalone', theme_color: '#2F7FD6', background_color: '#F1F8FB', icons: [{ src: '/icono.png', sizes: '512x512', type: 'image/png', purpose: 'any' }] }, null, 2);
const TRABAJADOR = `self.addEventListener('install',e=>e.waitUntil(caches.open('cafe-v1').then(c=>c.addAll(['/estilos.css','/portada.svg']))));self.addEventListener('fetch',()=>{});`;
const ANUNCIOS = ['https://securepubads.g.doubleclick.net/tag/js/gpt.js', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js', 'https://www.google-analytics.com/analytics.js', 'https://connect.facebook.net/en_US/fbevents.js', 'https://static.criteo.net/js/ld/publishertag.js', 'https://cdn.taboola.com/libtrc/loader.js'];
const inicio = (anuncios) => `<!doctype html><html lang="${en('es', 'en')}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Café Kiwi</title><link rel="stylesheet" href="/estilos.css"><link rel="icon" href="/img/3.svg"><link rel="manifest" href="/manifiesto.webmanifest">
<header>Café Kiwi</header><img id="portada" src="${SITIO ? dentro(PORTADA) : '/portada.svg'}" width="640" height="300" style="height:auto" alt=""><h1>${en('Lo de siempre, recién hecho', 'The usual, freshly made')}</h1><p>${en('Pide en línea y recoge en 20 minutos.', 'Order online, pick up in 20 minutes.')} <a id="ofertas" href="/ofertas">${en('Ver ofertas', 'See deals')}</a></p><div id="productos"></div><script src="/app.js"></script>
${anuncios ? ANUNCIOS.map((a) => `<script async src="${a}"></script>`).join('') : ''}</html>`;
// Paginas sueltas para llenar la vista de pestañas. Las recetas llevan texto de verdad, para las capturas de lectura.
const OTRAS = {
  recetas: [en('Recetas de pupusas', 'Pupusa recipes'), '#38813A', en('Revueltas, de queso y de loroco', 'Pork, cheese and loroco'), en([
    'La masa va primero. Mezcla dos tazas de harina de maíz con una y media de agua tibia y una pizca de sal, y amásala hasta que ya no se pegue en las manos.',
    'Déjala reposar diez minutos bajo un paño húmedo. Si al aplastar una bolita se le abren los bordes, le falta agua.',
    'Haz un hueco en cada bolita, pon el relleno y ciérrala. Después aplánala entre las palmas, girándola, hasta que quede del grueso de un dedo.',
    'El comal tiene que estar bien caliente. Dales unos cuatro minutos por lado, y no las muevas hasta que se despeguen solas.',
    'Sírvelas con curtido y salsa de tomate. Se comen con la mano, y siempre calientes.',
    'Para el curtido, pica repollo, zanahoria y cebolla, y déjalos en vinagre con orégano desde la noche anterior.',
    'La salsa sale de cuatro tomates, media cebolla y un diente de ajo. Hiérvelos diez minutos, licúalos y vuelve a ponerlos al fuego hasta que espesen.',
    'El loroco se encuentra fresco en temporada. Si no hay, el congelado funciona igual de bien: solo escúrrelo antes de mezclarlo con el queso.',
    'Si te sobran, guárdalas separadas con papel encerado. Al día siguiente se recalientan en el comal, nunca en el microondas.',
    'Con estas cantidades salen unas diez pupusas, suficientes para cuatro personas con hambre.'], [
    'Start with the dough. Mix two cups of corn flour with a cup and a half of warm water and a pinch of salt, then knead it until it stops sticking to your hands.',
    'Let it rest for ten minutes under a damp cloth. If the edges crack when you press a ball of dough, it needs more water.',
    'Make a hollow in each ball, add the filling and close it. Then flatten it between your palms, turning it, until it is as thick as a finger.',
    'The griddle has to be very hot. Give them about four minutes on each side, and do not move them until they come loose on their own.',
    'Serve them with pickled cabbage and tomato sauce. You eat them with your hands, and always hot.',
    'For the pickled cabbage, chop cabbage, carrot and onion, and leave them in vinegar with oregano overnight.',
    'The sauce takes four tomatoes, half an onion and a clove of garlic. Boil them for ten minutes, blend them and put them back on the heat until they thicken.',
    'Loroco is easy to find fresh in season. If there is none, frozen works just as well: drain it before you mix it with the cheese.',
    'If you have any left, store them with wax paper in between. The next day, warm them up on the griddle, never in the microwave.',
    'These amounts make about ten pupusas, enough for four hungry people.'])],
  noticias: [en('Noticias de hoy', 'News today'), '#7A4B3A', en('Lo que pasó mientras dormías', 'What happened while you slept')], tiempo: [en('El tiempo', 'Weather'), '#2F7FD6', en('San Salvador, 29 grados y sol', 'San Salvador, 84 degrees and sunny')],
  musica: ['Radio Volcán', '#6B3FA0', en('Cumbia toda la tarde', 'Cumbia all afternoon')], libros: [en('Biblioteca abierta', 'Open library'), '#B3541E', en('Novelas cortas para el bus', 'Short novels for the bus')],
};
const otra = ([titulo, color, frase, parrafos]) => `<!doctype html><html lang="${en('es', 'en')}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title><link rel="stylesheet" href="/estilos.css"><link rel="icon" href='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="${encodeURIComponent(color)}"/></svg>'>
<header style="background:${color}">${titulo}</header><h1>${frase}</h1>${parrafos ? parrafos.map((x) => `<p style="font-size:17px;line-height:1.6;margin-bottom:18px">${x}</p>`).join('') : [92, 84, 95, 60, 0, 90, 78, 88, 45, 0, 93, 81, 70].map((w) => `<div style="height:13px;margin:0 18px 13px;border-radius:7px;width:calc(${w}% - 36px);background:#10263f1f"></div>`).join('')}</html>`;
// Un video para el reproductor: VIDEO=archivo.webm node marca/capturar.js sitio 8099
const video = () => `<!doctype html><html lang="${en('es', 'en')}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${en('Atardecer en el volcán', 'Sunset at the volcano')}</title><link rel="stylesheet" href="/estilos.css"><link rel="icon" href="/img/3.svg">
<header style="background:#6B3FA0">Radio Volcán</header><video id="v" src="/video.webm" controls loop muted playsinline style="display:block;width:100%"></video><h1>${en('Atardecer en el volcán', 'Sunset at the volcano')}</h1><p>${en('Grabado hoy a las 5:40 de la tarde.', 'Recorded today at 5:40 pm.')}</p></html>`;
function responder(q, r) {
  const u = new URL(q.url, 'http://x'); const p = u.pathname;
  if (SITIO) console.log(q.method, q.headers.host + q.url);
  const dar = (tipo, cuerpo, estado = 200, mas = {}) => { r.writeHead(estado, { 'Content-Type': tipo, ...(SITIO && { 'Cache-Control': 'no-store' }), ...mas }); r.end(cuerpo); };
  if (p === '/estilos.css') return dar('text/css', ESTILOS);
  if (p === '/app.js') return dar('text/javascript; charset=utf-8', APP);
  if (p === '/manifiesto.webmanifest') return dar('application/manifest+json', MANIFIESTO);
  if (p === '/sw.js') return dar('text/javascript', TRABAJADOR);
  if (p === '/icono.png') return dar('image/png', fs.readFileSync(path.join(__dirname, 'kit/04-icono-app/png/kiwi-nxt-icono-cuadrado-512.png')));
  if (p === '/portada.svg') return setTimeout(() => dar('image/svg+xml', PORTADA), 220);
  if (p.startsWith('/img/')) return dar('image/svg+xml', dibujo(PRODUCTOS[parseInt(p.slice(5), 10) - 1]?.color || '#76A83A'), 200, { 'Cache-Control': 'max-age=600' });
  if (p === '/api/productos') return setTimeout(() => dar('application/json', JSON.stringify(u.search ? PRODUCTOS.slice(0, 4) : PRODUCTOS), 200, { 'Server-Timing': 'bd;desc="Base de datos";dur=38' }), 60);
  if (p === '/api/carrito') { q.resume(); return dar('application/json', '{"ok":true,"articulos":1}', 201, { 'Server-Timing': 'bd;desc="Base de datos";dur=12' }); }
  if (p === '/api/cupon') return dar('application/json', '{"error":"El cupón venció"}', 404);
  if (p === '/video') return dar('text/html; charset=utf-8', video());
  if (p === '/video.webm' && process.env.VIDEO) return servirVideo(q, r);
  if (OTRAS[p.slice(1)]) return dar('text/html; charset=utf-8', otra(OTRAS[p.slice(1)]));
  return dar('text/html; charset=utf-8', inicio(u.searchParams.has('anuncios')), 200, { 'Set-Cookie': ['sesion=a81f03c7e2; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800', 'idioma=es; Path=/; Max-Age=31536000', 'carrito=1; Path=/', 'visitas=3; Path=/; SameSite=Strict; Max-Age=86400'] });
}

// Chromium pide el video por partes.
function servirVideo(q, r) {
  const datos = fs.readFileSync(process.env.VIDEO); const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''); const a = m ? Number(m[1]) : 0; const b = m && m[2] ? Number(m[2]) : datos.length - 1;
  r.writeHead(m ? 206 : 200, { 'Content-Type': 'video/webm', 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1, ...(m && { 'Content-Range': `bytes ${a}-${b}/${datos.length}` }) }); r.end(datos.subarray(a, b + 1));
}

async function capturar() {
  const { chromium } = require('playwright'); const aWebp = require('./webp.js');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kn-capturas-'));
  execFileSync('python3', [path.join(RAIZ, 'scripts/07-extensiones-incluidas.py'), '--sacar', tmp + '/ext'], { stdio: 'ignore' });
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', tmp + '/k.pem', '-out', tmp + '/c.pem', '-days', '2', '-subj', '/CN=cafekiwi.test'], { stdio: 'ignore' });
  const srv = https.createServer({ key: fs.readFileSync(tmp + '/k.pem'), cert: fs.readFileSync(tmp + '/c.pem') }, responder);
  await new Promise((s) => srv.listen(0, '127.0.0.1', s)); const base = 'https://cafekiwi.test';
  const ext = [DEVKIT, TAMPER].map((id) => `${tmp}/ext/${id}`).join(',');
  const ctx = await chromium.launchPersistentContext(tmp + '/perfil', { headless: true, executablePath: process.env.CHROMIUM || chromium.executablePath(), ignoreHTTPSErrors: true, deviceScaleFactor: 2, viewport: { width: 400, height: 780 }, hasTouch: true, locale: 'es-419',
    args: ['--headless=new', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--ignore-certificate-errors', `--host-resolver-rules=MAP cafekiwi.test:443 127.0.0.1:${srv.address().port}`, '--no-proxy-server'] });
  const trabajador = async (id) => ctx.serviceWorkers().find((w) => w.url().includes(id)) || ctx.waitForEvent('serviceworker', { predicate: (w) => w.url().includes(id), timeout: 15000 });
  const sw = await trabajador(DEVKIT); await trabajador(TAMPER);
  const page = await ctx.newPage(); await page.goto(base + '/'); await page.waitForFunction(() => window.listo);
  const tab = await sw.evaluate(async (b) => (await chrome.tabs.query({})).find((t) => t.url.startsWith(b)).id, base);
  const otro = await chromium.launch(); // aparte, para no mover las pestañas que se capturan
  // Hasta Chromium 158 la pantalla tactil simulada se pierde al abrir una pagina de extension.
  const tactil = async (p) => { await (await ctx.newCDPSession(p)).send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); };
  // Espera a que se vaya el aviso flotante, para que no tape nada.
  const foto = async (p, nombre) => { await p.waitForTimeout(250); await p.waitForFunction(() => !document.getElementById('aviso')?.checkVisibility({ visibilityProperty: true }), null, { timeout: 9000 }); await aWebp(otro, p, path.join(SALIDA, nombre + '.webp'), 0.95); console.log('listo', nombre); };

  // Menú rápido
  const pop = await ctx.newPage(); await pop.goto(`chrome-extension://${DEVKIT}/popup.html?tabId=${tab}`); await pop.waitForSelector('#perfiles .perfil'); await tactil(pop);
  await foto(pop, 'devkit-menu'); await pop.close();

  const dk = await ctx.newPage(); await dk.goto(`chrome-extension://${DEVKIT}/devkit.html?tabId=${tab}`);
  await dk.waitForFunction(() => document.getElementById('conexion').classList.contains('si'));
  await tactil(dk);
  const recargar = async () => { await page.evaluate(() => { window.listo = 0; }); await dk.click('#recargar'); await page.waitForFunction(() => window.listo); await dk.waitForTimeout(900); };

  // Red: lista y detalle
  await recargar(); await page.click('button[data-id="1"]'); await dk.waitForTimeout(700);
  await foto(dk, 'devkit-red');
  const clave = await dk.evaluate(() => kiwiDevKitPagina.peticiones().find((r) => r.url.includes('/api/productos')).clave);
  await dk.click(`#peticiones li[data-clave="${clave}"] .fila-pet`); await dk.waitForSelector('#detalle-nombre'); await foto(dk, 'devkit-encabezados');
  await dk.click('[data-vista="tiempos"][role="tab"]'); await dk.waitForSelector('.detalle-cuerpo[data-vista="tiempos"]'); await foto(dk, 'devkit-tiempos');
  await dk.click('[data-vista="respuesta"][role="tab"]'); await dk.waitForSelector('.detalle-cuerpo[data-vista="respuesta"]'); await foto(dk, 'devkit-respuesta'); await dk.click('#cerrar-detalle');

  // Aplicación
  await dk.click('#tab-app'); await dk.click('.dato[data-nombre="sesion"] summary'); await dk.waitForTimeout(300); await foto(dk, 'devkit-cookies');
  for (const [seccion, nombre] of [['indexeddb', 'devkit-indexeddb'], ['uso', 'devkit-almacenamiento']]) { await dk.click(`.chip[data-seccion="${seccion}"]`); await dk.waitForTimeout(700); await foto(dk, nombre); }
  await dk.click('.chip[data-seccion="pasar"]'); await dk.waitForSelector('[data-modo="enviar"]'); await foto(dk, 'devkit-sesion');
  await dk.click('[data-modo="recibir"]'); await foto(dk, 'devkit-sesion-recibir');

  // Fuentes
  await dk.click('#tab-fuentes'); await dk.waitForTimeout(700); await foto(dk, 'devkit-fuentes');
  await dk.locator('#panel-fuentes [title$="/app.js"]').click(); await dk.click('#formatear'); await dk.waitForSelector('#formatear[aria-pressed="true"]'); await dk.fill('#buscar-texto', 'carrito'); await foto(dk, 'devkit-codigo');

  // Rendimiento
  await dk.click('#tab-rend'); await dk.waitForTimeout(400); await page.bringToFront(); const nueva = page.waitForEvent('load'); await dk.locator('#panel-rend').getByText('Recargar y medir').first().click(); await nueva; await page.waitForFunction(() => window.listo); await page.waitForTimeout(800);
  await page.click('button[data-id="2"]'); await page.waitForTimeout(500); await page.click('#ofertas'); await page.waitForTimeout(900); await page.click('button[data-id="3"]'); await page.waitForTimeout(700);
  await dk.bringToFront(); await dk.waitForTimeout(800); await foto(dk, 'devkit-rendimiento');
  await dk.locator('#panel-rend').getByText('Interacciones', { exact: true }).first().click(); await foto(dk, 'devkit-interacciones');
  await dk.locator('#panel-rend').getByText('Memoria', { exact: true }).first().click(); await dk.waitForTimeout(4000); await foto(dk, 'devkit-memoria');
  await dk.close();

  // Tamper Dev
  const tam = await ctx.newPage(); await tam.goto(`chrome-extension://${TAMPER}/ui/dist/ui/index.html?tabId=${tab}`); await tam.waitForTimeout(1500); await page.reload(); await tam.waitForTimeout(1500); await foto(tam, 'tamper-dev');
  await ctx.close(); await otro.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
}

if (SITIO) {
  const puerto = Number(process.argv[3] || 8099); const cert = process.env.CERT; // carpeta con k.pem y c.pem, para servirlo con https
  const srv = cert ? https.createServer({ key: fs.readFileSync(cert + '/k.pem'), cert: fs.readFileSync(cert + '/c.pem') }, responder) : http.createServer(responder);
  srv.listen(puerto, () => console.log(`${cert ? 'https' : 'http'}://localhost:${puerto}/  (con ?anuncios pide 6 anuncios y rastreadores)`));
} else capturar().catch((e) => { console.error(e); process.exit(1); });
