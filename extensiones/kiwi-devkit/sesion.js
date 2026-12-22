// "Pasar sesion": junta las cookies de un sitio (tambien las HttpOnly) y su
// almacenamiento en un texto que se copia o se guarda en un .txt, y lo carga en
// otro Kiwi. Nada sale del telefono por su cuenta: lo mueve la persona.
import { enviar } from './cdp.js';
import { ejecutarEnPagina } from './pagina.js';
import { cookiesDeSitio, esDelSitio, guardarCookie, borrarCookie } from './cookies.js';
import { base64DeBytes, bytesDeBase64 } from './ui.js';

const INICIO = '-----INICIO SESION KIWI NXT-----';
const FIN = '-----FIN SESION KIWI NXT-----';
const MAX_TEXTO = 40 * 1024 * 1024;

// ---------- Corren dentro de la pagina ----------
function pLeerTodo() {
  const leer = (s) => { const o = []; for (let i = 0; i < s.length; i++) o.push([s.key(i), s.getItem(s.key(i))]); return o; };
  return { local: leer(localStorage), sesion: leer(sessionStorage) };
}
function pIrASitio(url) { location.replace(url); }
function pEscribirTodo(datos, limpiar) {
  let malas = 0;
  for (const [s, filas] of [[localStorage, datos.local], [sessionStorage, datos.sesion]]) {
    if (limpiar) s.clear();
    for (const [k, v] of filas) { try { s.setItem(k, v); } catch (e) { malas++; } }
  }
  return malas;
}

// ---------- Texto <-> datos ----------
async function pasarPor(transformacion, datos) {
  return new Uint8Array(await new Response(new Blob([datos]).stream().pipeThrough(transformacion)).arrayBuffer());
}
// Va comprimido y en base64: los chats cambian comillas y guiones bajos (__Secure-...)
// del JSON a la vista, y gzip avisa si el texto llego cortado.
export async function empaquetar(paquete) {
  const gz = await pasarPor(new CompressionStream('gzip'), new TextEncoder().encode(JSON.stringify(paquete)));
  const codigo = base64DeBytes(gz).replace(/(.{76})/g, '$1\n');
  const cuantas = paquete.cookies.length;
  return `SESIÓN DE ${paquete.sitio} PARA KIWI NXT
Guardada: ${new Date(paquete.creado).toLocaleString('es')} · ${cuantas} ${cuantas === 1 ? 'cookie' : 'cookies'}

CUIDADO: esto funciona como tu contraseña. Quien lo tenga entra a tu cuenta.
Pásalo solo entre tus teléfonos y bórralo al terminar.

CÓMO USARLO EN EL OTRO TELÉFONO
1. Abre ${paquete.origen} en Kiwi NXT.
2. Toca el DevKit > Abrir DevKit > Aplicación > Pasar sesión.
3. En "Cargar una sesión" elige este archivo o pega todo este texto.
4. Toca "Cargar sesión". La página se recarga con tu cuenta abierta.

${INICIO}
${codigo}
${FIN}
`;
}

const texto = (v, max = 1e6) => typeof v === 'string' && v.length <= max;
const UNO_DE = (v, lista) => (lista.includes(v) ? v : undefined);
function limpiarCookie(c) {
  if (!c || !texto(c.name, 4096) || !texto(c.value, 8192) || !texto(c.domain, 255)) return null;
  if (!/^\.?([a-z0-9_-]+\.)*[a-z0-9_-]+$/i.test(c.domain) && !/^\[[0-9a-f:]+\]$/i.test(c.domain)) return null;
  const expira = Number(c.expires ?? c.expirationDate);
  const igual = { lax: 'Lax', strict: 'Strict', none: 'None', no_restriction: 'None' }[String(c.sameSite || '').toLowerCase()];
  const soloHost = c.hostOnly === true;
  const deDominio = c.hostOnly === false && !c.domain.startsWith('.');
  const limpia = { name: c.name, value: c.value, domain: soloHost ? c.domain.replace(/^\./, '') : deDominio ? '.' + c.domain : c.domain,
    path: texto(c.path, 4096) && c.path.startsWith('/') ? c.path : '/', secure: c.secure === true, httpOnly: c.httpOnly === true, sameSite: igual,
    session: !(expira > 0), expires: expira > 0 ? expira : -1, priority: UNO_DE(c.priority, ['Low', 'Medium', 'High']),
    sourceScheme: UNO_DE(c.sourceScheme, ['Secure', 'NonSecure']), sourcePort: Number.isInteger(c.sourcePort) ? c.sourcePort : undefined };
  const k = c.partitionKey;
  if (k && texto(k.topLevelSite, 500)) limpia.partitionKey = { topLevelSite: k.topLevelSite, hasCrossSiteAncestor: !!k.hasCrossSiteAncestor };
  return limpia;
}
const limpiarFilas = (f) => (Array.isArray(f) ? f.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string').map((x) => [x[0], x[1]]) : []);

// Acepta el texto de Kiwi NXT (completo o solo el codigo) y tambien la lista JSON
// de "Copiar todas" y de otros editores de cookies.
export async function desempaquetar(entrada) {
  if (entrada.length > MAX_TEXTO) throw new Error('El texto es demasiado grande.');
  const recortado = entrada.trim();
  if (!recortado) throw new Error('No hay nada que cargar.');
  let crudo;
  if (/^[[{]/.test(recortado)) {
    try { crudo = JSON.parse(recortado); } catch (e) { throw new Error('La lista de cookies está incompleta o tiene cambios.'); }
    if (Array.isArray(crudo)) crudo = { cookies: crudo };
  } else {
    const a = recortado.indexOf(INICIO);
    const b = recortado.indexOf(FIN);
    if (a >= 0 && b < 0) throw new Error('El texto llegó cortado: falta el final. Pásalo como archivo .txt.');
    const codigo = (a >= 0 ? recortado.slice(a + INICIO.length, b) : recortado).replace(/[^A-Za-z0-9+/=]/g, '');
    if (!codigo.startsWith('H4sI')) throw new Error('Este texto no es una sesión de Kiwi NXT.');
    try {
      crudo = JSON.parse(new TextDecoder().decode(await pasarPor(new DecompressionStream('gzip'), bytesDeBase64(codigo))));
    } catch (e) {
      throw new Error('El texto llegó cortado o cambiado. Vuelve a copiarlo o pásalo como archivo .txt.');
    }
    if (crudo.version > 1) throw new Error('Esta sesión es de un DevKit más nuevo. Actualiza el DevKit de este teléfono.');
  }
  const cookies = (Array.isArray(crudo.cookies) ? crudo.cookies : []).map(limpiarCookie).filter(Boolean);
  const local = limpiarFilas(crudo.local);
  const sesion = limpiarFilas(crudo.sesion);
  if (!cookies.length && !local.length && !sesion.length) throw new Error('No trae ninguna cookie.');
  let url = '';
  try { const u = new URL(crudo.url); if (/^https?:$/.test(u.protocol)) url = u.href; } catch (e) { /* lista sin direccion */ }
  const ahora = Date.now() / 1000;
  return { creado: Number(crudo.creado) || 0, sitio: texto(crudo.sitio, 255) ? crudo.sitio : '', url, origen: url ? new URL(url).origin : '', cookies, local, sesion,
    vencidas: cookies.filter((c) => !c.session && c.expires <= ahora).length, dominios: [...new Set(cookies.map((c) => c.domain.replace(/^\./, '')))].sort() };
}

// ---------- Leer y cargar ----------
export async function leerSesion(tabId, { origen, url, sitio, conAlmacen }) {
  const cookies = (await cookiesDeSitio(tabId, sitio)).map(({ size, ...c }) => c);
  const almacen = conAlmacen ? await ejecutarEnPagina(tabId, pLeerTodo) : { local: [], sesion: [] };
  return { formato: 'kiwi-nxt-sesion', version: 1, creado: Date.now(), sitio, origen, url, cookies, ...almacen };
}

function esperarCarga(tabId, ms = 20000) {
  return new Promise((listo, mal) => {
    const fin = (f, v) => { clearTimeout(reloj); chrome.debugger.onEvent.removeListener(oir); f(v); };
    const oir = (fuente, metodo) => { if (fuente.tabId === tabId && !fuente.sessionId && metodo === 'Page.domContentEventFired') fin(listo); };
    const reloj = setTimeout(() => fin(mal, new Error('la página tardó demasiado en abrir')), ms);
    chrome.debugger.onEvent.addListener(oir);
  });
}

export async function cargarSesion(tabId, s, { limpiar, origenActual }) {
  const ahora = Date.now() / 1000;
  const vigentes = s.cookies.filter((c) => c.session || c.expires > ahora);
  if (limpiar && vigentes.length) {
    // Solo las de los mismos dominios: mezclar una sesion vieja con la nueva suele dejarte fuera.
    const sitios = s.sitio && s.dominios.every((d) => esDelSitio(d, s.sitio)) ? [s.sitio] : s.dominios;
    for (const c of (await enviar(tabId, 'Network.getAllCookies')).cookies) {
      if (sitios.some((d) => esDelSitio(c.domain, d))) await borrarCookie(tabId, c);
    }
  }
  const malas = [];
  for (const c of vigentes) {
    try { await guardarCookie(tabId, c); } catch (e) { malas.push(c.name); }
  }
  const hayAlmacen = s.local.length + s.sesion.length > 0 && !!s.origen;
  const cruzado = !!s.url && s.origen !== origenActual;
  let filasMalas = 0;
  if (cruzado) {
    const abierta = esperarCarga(tabId);
    await enviar(tabId, 'Page.navigate', { url: s.url });
    await abierta;
  }
  if (hayAlmacen) filasMalas = await ejecutarEnPagina(tabId, pEscribirTodo, { local: s.local, sesion: s.sesion }, limpiar);
  const asentar = esperarCarga(tabId).catch(() => {});
  if (cruzado) { try { await ejecutarEnPagina(tabId, pIrASitio, s.url); } catch (e) { /* la navegacion corta el evaluate */ } }
  else await chrome.tabs.reload(tabId, { bypassCache: true });
  await asentar;
  return { puestas: vigentes.length - malas.length, malas, vencidas: s.cookies.length - vigentes.length, entradas: hayAlmacen ? s.local.length + s.sesion.length - filasMalas : 0, filasMalas };
}
