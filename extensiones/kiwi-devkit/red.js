// Panel Red (como "Network" de DevTools): lista de peticiones con filtros y, al
// tocar una, sus encabezados, cookies, datos enviados, respuesta y tiempos.
import { enviar, enviarA } from './cdp.js';
import { el, bytes, botonIcono, ponerPestanas, enfocarPestana, descargarBlob, copiarTexto, bytesDeBase64, visorCodigo } from './ui.js';
import { icono } from './iconos.js';
import { lenguajeDe } from './lexico.js';
import { formatear } from './formatear.js';

const TIPOS = { Document: 'Documento', Stylesheet: 'CSS', Image: 'Imagen', Media: 'Media', Font: 'Fuente', Script: 'Script',
  XHR: 'XHR', Fetch: 'Fetch', WebSocket: 'WebSocket', EventSource: 'EventSource', Manifest: 'Manifiesto', TextTrack: 'Subtítulos',
  Ping: 'Ping', Preflight: 'Preflight', Prefetch: 'Precarga', Other: 'Otro' };
const FILTROS = [['todo', 'Todo'], ['xhr', 'Fetch/XHR'], ['doc', 'Doc'], ['css', 'CSS'], ['js', 'JS'], ['font', 'Fuente'], ['img', 'Img'],
  ['media', 'Media'], ['man', 'Manifiesto'], ['ws', 'Socket'], ['wasm', 'Wasm'], ['otro', 'Otro'], ['mal', 'Con error']];
const GRUPO = { XHR: 'xhr', Fetch: 'xhr', EventSource: 'xhr', Preflight: 'xhr', Document: 'doc', Stylesheet: 'css', Script: 'js', Font: 'font',
  Image: 'img', Media: 'media', TextTrack: 'media', Manifest: 'man', WebSocket: 'ws' };
const COLUMNAS = [['nombre', 'Nombre'], ['estado', 'Estado'], ['metodo', 'Método'], ['tipo', 'Tipo'], ['iniciador', 'Iniciador'],
  ['tamano', 'Tamaño'], ['tiempo', 'Tiempo'], ['cascada', 'Cascada']];
const MAX_MENSAJES = 500; // de cada WebSocket o EventSource
const SENSIBLES = /^(cookie|set-cookie|authorization|proxy-authorization|x-csrf-token|x-xsrf-token|x-api-key)$/i;

// Por que Chromium no mando o no guardo una cookie.
const MOTIVOS = { SecureOnly: 'es Secure y la petición va por http', NotOnPath: 'su ruta no coincide', DomainMismatch: 'es de otro dominio',
  SameSiteStrict: 'SameSite=Strict', SameSiteLax: 'SameSite=Lax', SameSiteUnspecifiedTreatedAsLax: 'sin SameSite (cuenta como Lax)',
  SameSiteNoneInsecure: 'SameSite=None necesita Secure', UserPreferences: 'la bloquean tus ajustes', ThirdPartyPhaseout: 'cookies de terceros bloqueadas',
  ThirdPartyBlockedInFirstPartySet: 'cookies de terceros bloqueadas', SchemefulSameSiteStrict: 'SameSite=Strict (http y https)',
  SchemefulSameSiteLax: 'SameSite=Lax (http y https)', SchemefulSameSiteUnspecifiedTreatedAsLax: 'sin SameSite (http y https)',
  PortMismatch: 'es de otro puerto', SchemeMismatch: 'se creó en http y esto es https (o al revés)', InvalidDomain: 'dominio no válido',
  InvalidPrefix: 'no cumple la regla de __Host- o __Secure-', OverwriteSecure: 'pisaría una cookie Secure', SyntaxError: 'está mal escrita',
  NameValuePairExceedsMaxSize: 'es demasiado grande', AnonymousContext: 'contexto anónimo' };
const motivo = (m) => MOTIVOS[m] || m;

export function tiempo(s) {
  if (s === null || s === undefined || Number.isNaN(s)) return 'n/a';
  if (s < 0.001 && s > 0) return '<1 ms';
  return s < 1 ? Math.round(s * 1000) + ' ms' : s.toFixed(2) + ' s';
}
function nombreCorto(url) {
  if (/^(data|blob):/.test(url)) return url.slice(0, 60);
  try {
    const u = new URL(url);
    const ultimo = u.pathname.split('/').filter(Boolean).pop();
    return (ultimo || u.host) + (u.search.length > 1 ? u.search.slice(0, 40) : '');
  } catch (e) {
    return url.slice(0, 80);
  }
}
const grupoDe = (r) => (/wasm/.test((r.respuesta && r.respuesta.mimeType) || '') ? 'wasm' : GRUPO[r.tipo] || 'otro');
const fallo = (r) => !!r.error || r.estado >= 400;

// Encabezados reales (los que de verdad salieron o llegaron); si no hay, los provisionales.
function encabezados(r, lado) {
  const extra = lado === 'peticion' ? r.extraPeticion : r.extraRespuesta;
  const base = lado === 'peticion' ? r.peticion.headers : r.respuesta && r.respuesta.headers;
  return Object.entries((extra && extra.headers) || base || {}).sort((a, b) => a[0].toLowerCase().localeCompare(b[0].toLowerCase()));
}
function valorDe(lista, nombre) {
  const e = lista.find(([k]) => k.toLowerCase() === nombre);
  return e ? e[1] : '';
}
function iniciadorDe(r) {
  const i = r.iniciador || {};
  const marco = (function buscar(s) { return s ? (s.callFrames && s.callFrames[0]) || buscar(s.parent) : null; })(i.stack);
  if (marco) return { texto: `${nombreCorto(marco.url) || 'script'}:${marco.lineNumber + 1}`, completo: `${marco.url}:${marco.lineNumber + 1}:${marco.columnNumber + 1}`, pila: i.stack };
  if (i.url) return { texto: nombreCorto(i.url) + (i.lineNumber !== undefined ? ':' + (i.lineNumber + 1) : ''), completo: i.url };
  return { texto: i.type === 'preflight' ? 'Preflight' : 'Otro', completo: '' };
}
function cookiesDeRespuesta(r) {
  const crudo = encabezados(r, 'respuesta').filter(([k]) => k.toLowerCase() === 'set-cookie').map(([, v]) => v).join('\n');
  return crudo.split('\n').filter(Boolean).map((linea) => {
    const [par, ...resto] = linea.split(';');
    const corte = par.indexOf('=');
    const attr = resto.map((x) => x.trim()).filter(Boolean);
    const bloqueo = ((r.extraRespuesta && r.extraRespuesta.blockedCookies) || []).find((b) => b.cookieLine === linea);
    return { nombre: par.slice(0, corte).trim(), valor: par.slice(corte + 1).trim(), marcas: attr, motivos: bloqueo ? bloqueo.blockedReasons : [] };
  });
}
function cookiesEnviadas(r) {
  return ((r.extraPeticion && r.extraPeticion.associatedCookies) || []).map(({ cookie: c, blockedReasons }) => ({
    nombre: c.name, valor: c.value, motivos: blockedReasons,
    marcas: [c.domain + c.path, c.httpOnly && 'HttpOnly', c.secure && 'Secure', c.sameSite && 'SameSite=' + c.sameSite, c.partitionKey && 'Particionada',
      c.session ? 'Sesión' : 'Expira ' + new Date(c.expires * 1000).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' })].filter(Boolean),
  }));
}

// Comillas para bash. La página escribe parte del comando, y una terminal obedece un Ctrl+C, un Escape o un "!" al pegarlos,
// antes de que bash mire las comillas. En otro idioma, también los bytes de una tilde. Por eso, si hay algo de eso, el valor va
// como $'...' y sale solo con ASCII visible: lo demás se escribe byte por byte en octal. Un \000 corta el valor: bash no los admite.
function comillas(valor) {
  const v = String(valor);
  if (!/[^ -~]|!/.test(v)) return "'" + v.replace(/'/g, "'\\''") + "'";
  const octal = (b) => '\\' + b.toString(8).padStart(3, '0');
  return "$'" + Array.from(new TextEncoder().encode(v), (b) => {
    const letra = String.fromCharCode(b);
    if (letra === "'" || letra === '\\') return '\\' + letra;
    return b < 32 || b > 126 || letra === '!' ? octal(b) : letra;
  }).join('') + "'";
}
// Como "Copy as cURL (bash)" de DevTools. --globoff: sin eso, unos [1-9] o {a,b} en la dirección son muchas peticiones, o un error.
// La cookie va con -H y no con -b, porque -b lee un archivo si el valor no lleva "=" o empieza con "@".
export function aCurl(r) {
  const c = comillas;
  const partes = ['curl --globoff ' + c(r.url)];
  const cuerpo = r.peticion.postData;
  if (r.metodo !== (cuerpo ? 'POST' : 'GET')) partes.push('-X ' + c(r.metodo));
  for (const [k, v] of encabezados(r, 'peticion')) {
    if (k.startsWith(':') || /^(content-length|connection|host|accept-encoding)$/i.test(k)) continue;
    partes.push('-H ' + c(`${k}: ${v}`));
  }
  if (cuerpo) partes.push('--data-raw ' + c(cuerpo));
  partes.push('--compressed');
  return partes.join(' \\\n  ');
}

const aISO = (s) => new Date(s * 1000).toISOString();
// Sin secretos, el HAR lleva solo encabezados conocidos que no traen claves. Una lista de los que si las
// traen nunca se completa: cada sitio inventa el suyo.
const INOFENSIVOS = new RegExp('^(:method|:scheme|:authority|:status|accept|accept-(encoding|language|ranges)|age|allow|cache-control|connection|'
  + 'content-(type|length|encoding|language|range)|date|expires|host|last-modified|origin|pragma|range|retry-after|'
  + 'sec-ch-ua(-mobile|-platform)?|sec-fetch-(dest|mode|site|user|storage)|server|strict-transport-security|timing-allow-origin|'
  + 'transfer-encoding|upgrade|upgrade-insecure-requests|user-agent|vary|via|x-content-type-options|x-frame-options|'
  + 'access-control-(allow-(origin|methods|headers|credentials)|expose-headers|max-age|request-(method|headers)))$', 'i');
// La direccion sin lo que va despues de "#", sin usuario ni contrasena y sin los valores de la consulta.
// En "?clave" o "?clave==" lo que parece nombre es el dato.
function direccionLimpia(texto) {
  let u;
  try { u = new URL(texto); } catch (e) { return ''; }
  u.hash = ''; u.username = ''; u.password = '';
  if (u.search) u.search = new URLSearchParams([...u.searchParams].map(([k, v]) => (/^=*$/.test(v) ? ['oculto', ''] : [k, 'oculto']))).toString();
  return u.href;
}
// HAR 1.2: se abre en DevTools de una PC (Network > Import HAR).
export function aHAR(lista, { titulo, url, dcl, carga, conSecretos }) {
  const dir = (t) => (conSecretos || !t ? t || '' : direccionLimpia(t));
  const limpiar = (h) => h.filter(([k]) => conSecretos || INOFENSIVOS.test(k)).map(([name, value]) => ({ name, value: String(value) }));
  const entradas = lista.filter((r) => /^https?:/.test(r.url)).map((r) => {
    const f = fases(r);
    const ms = (n) => (f[n] === undefined ? -1 : f[n] * 1000);
    const pet = encabezados(r, 'peticion');
    const res = encabezados(r, 'respuesta');
    return {
      pageref: 'page_1', startedDateTime: aISO(r.reloj), time: r.fin ? (r.fin - r.inicio) * 1000 : 0,
      request: { method: r.metodo, url: dir(r.url), httpVersion: (r.respuesta && r.respuesta.protocol) || '', headers: limpiar(pet),
        queryString: [...new URL(dir(r.url)).searchParams].map(([name, value]) => ({ name, value })),
        cookies: conSecretos ? cookiesEnviadas(r).filter((c) => !c.motivos.length).map((c) => ({ name: c.nombre, value: c.valor })) : [],
        headersSize: -1, bodySize: r.peticion.postData ? r.peticion.postData.length : 0,
        ...(r.peticion.postData && conSecretos ? { postData: { mimeType: valorDe(pet, 'content-type'), text: r.peticion.postData } } : {}) },
      response: { status: r.estado || 0, statusText: (r.respuesta && r.respuesta.statusText) || '', httpVersion: (r.respuesta && r.respuesta.protocol) || '',
        headers: limpiar(res), cookies: conSecretos ? cookiesDeRespuesta(r).map((c) => ({ name: c.nombre, value: c.valor })) : [],
        content: { size: r.recurso || 0, mimeType: (r.respuesta && r.respuesta.mimeType) || '' }, redirectURL: dir(r.redirige),
        headersSize: -1, bodySize: r.tamano || 0, _transferSize: r.tamano || 0, _error: r.error || null },
      cache: {}, serverIPAddress: (r.respuesta && r.respuesta.remoteIPAddress) || '', _resourceType: (r.tipo || 'other').toLowerCase(),
      timings: { blocked: ms('cola'), dns: ms('dns'), connect: ms('conexion'), ssl: ms('tls'), send: Math.max(0, ms('envio')), wait: Math.max(0, ms('espera')), receive: Math.max(0, ms('descarga')) },
    };
  });
  const m = globalThis.chrome && chrome.runtime ? chrome.runtime.getManifest() : { version: '' };
  return { log: { version: '1.2', creator: { name: 'Kiwi NXT DevKit', version: m.version_name || m.version },
    pages: [{ id: 'page_1', startedDateTime: entradas.length ? entradas[0].startedDateTime : new Date().toISOString(), title: (conSecretos && titulo) || dir(url),
      pageTimings: { onContentLoad: dcl === null ? -1 : dcl * 1000, onLoad: carga === null ? -1 : carga * 1000 } }], entries: entradas } };
}

// Reparto del tiempo de una peticion, en segundos.
export function fases(r) {
  const t = r.respuesta && r.respuesta.timing;
  if (!t || !r.fin) return {};
  const tramo = (a, b) => (t[a] >= 0 && t[b] >= 0 ? (t[b] - t[a]) / 1000 : undefined);
  const primero = [t.dnsStart, t.connectStart, t.sendStart].find((x) => x >= 0) || 0;
  const f = { cola: Math.max(0, t.requestTime - r.inicio + primero / 1000), dns: tramo('dnsStart', 'dnsEnd'), conexion: tramo('connectStart', 'connectEnd'),
    tls: tramo('sslStart', 'sslEnd'), envio: tramo('sendStart', 'sendEnd'), espera: tramo('sendEnd', 'receiveHeadersEnd'),
    descarga: Math.max(0, r.fin - (t.requestTime + t.receiveHeadersEnd / 1000)) };
  for (const k of Object.keys(f)) if (f[k] === undefined) delete f[k];
  return f;
}

export function crearPanelRed({ tabId, contenedor, avisar, alRecargar, pagina }) {
  let filas = [];               // en orden de llegada
  let porId = new Map();        // requestId -> saltos (una redireccion reutiliza el id)
  const sueltos = new Map();    // datos "ExtraInfo" que llegan antes que su peticion
  let marcoPrincipal = null;
  let inicioNavegacion = null;
  let dcl = null;
  let carga = null;
  let grupo = 'todo';
  let orden = 'llegada';
  let abierta = null;           // peticion con el detalle abierto
  let pestana = 'encabezados';
  let verNoEnviadas = false;
  let sucias = new Set();
  let programado = false;
  let ultimaPintada = 0;
  let desplazado = 0;

  // ---------- Estructura ----------
  const filtro = el('input', { id: 'filtro', clase: 'campo', type: 'search', placeholder: 'Filtrar por URL', title: 'Con - al inicio, excluye', 'aria-label': 'Filtrar peticiones por URL. Con un guion al inicio, excluye.', oninput: () => pintarTodo() });
  const conservar = el('input', { type: 'checkbox', id: 'conservar', onchange: () => marcarOpciones() });
  const sinCache = el('input', { type: 'checkbox', id: 'sin-cache', onchange: async () => {
    marcarOpciones();
    try {
      await enviar(tabId, 'Network.setCacheDisabled', { cacheDisabled: sinCache.checked });
      avisar(sinCache.checked ? 'Caché apagada mientras el DevKit esté abierto.' : 'Caché normal.');
    } catch (e) {
      sinCache.checked = !sinCache.checked;
      marcarOpciones();
      avisar('No se pudo cambiar la caché: ' + e.message, true);
    }
  } });
  const harSecretos = el('input', { type: 'checkbox', id: 'har-secretos' });
  const chips = el('div', { clase: 'chips', role: 'tablist', 'aria-label': 'Tipos de petición' });
  const selectorOrden = el('select', { clase: 'campo', id: 'orden', onchange: () => { orden = selectorOrden.value; marcarOpciones(); pintarTodo(); } },
    ...[['llegada', 'Como llegaron'], ['tamano', 'Más pesadas'], ['tiempo', 'Más lentas']].map(([v, t]) => el('option', { value: v, texto: t })));
  const resumen = el('dl', { id: 'resumen', clase: 'cifras' }, ...[['peticiones', 'Peticiones'], ['transferido', 'Transferido'], ['recursos', 'Recursos'], ['dcl', 'DOM', 'DOMContentLoaded'], ['carga', 'Carga']]
    .map(([id, t, completo]) => el('div', { title: completo }, el('dt', { texto: t }), el('dd', { id: 'r-' + id, texto: 'n/a' }))));
  const lista = el('ol', { id: 'peticiones', clase: 'peticiones', 'aria-label': 'Peticiones' });
  const textoVacio = el('p', {});
  const botonVacio = el('button', { clase: 'primario', texto: 'Recargar la página', onclick: () => alRecargar() });
  const vacio = el('div', { clase: 'vacio centrado', id: 'red-vacio' }, textoVacio, botonVacio);
  // Velocidad y Opciones se abren encima de la lista, no la empujan.
  const velocidad = el('details', { id: 'velocidad', clase: 'desplegable', name: 'barra-red' },
    el('summary', { clase: 'boton con-icono', title: 'Velocidad de red' }, icono('velocidad'), el('span', { id: 'velocidad-corta' }), el('strong', { id: 'velocidad-actual', clase: 'rotulo', texto: 'Sin modificación' })),
    el('div', { clase: 'menu' }, el('h2', { texto: 'Velocidad de red' }), el('div', { id: 'perfiles', role: 'radiogroup', 'aria-label': 'Velocidad de red' })));
  const opciones = el('details', { id: 'opciones-red', clase: 'desplegable', name: 'barra-red' },
    el('summary', { clase: 'boton con-icono', title: 'Opciones' }, icono('opciones'), el('span', { clase: 'rotulo', texto: 'Opciones' })),
    el('div', { clase: 'menu' },
      el('h2', { texto: 'Lista' }),
      el('label', { clase: 'opcion lados' }, 'Ordenar', selectorOrden),
      el('label', { clase: 'opcion' }, conservar, 'Conservar la lista al recargar'),
      el('label', { clase: 'opcion' }, sinCache, 'Sin caché'),
      el('h2', { texto: 'Guardar HAR' }),
      el('p', { clase: 'meta', texto: 'Se abre en DevTools de una PC: Network > importar HAR.' }),
      el('label', { clase: 'opcion' }, harSecretos, 'Incluir cookies, claves y valores de las direcciones (no lo compartas)'),
      el('button', { clase: 'boton', id: 'guardar-har', texto: 'Guardar HAR', onclick: () => guardarHAR() })));
  const zonaLista = el('div', { id: 'red-lista' },
    el('div', { clase: 'barra-herramientas' },
      botonIcono('recargar', 'Recargar la página', { id: 'recargar', clase: 'primario-chico', onclick: () => alRecargar() }),
      botonIcono('limpiar', 'Limpiar lista', { id: 'limpiar', onclick: () => limpiar() }),
      filtro, velocidad, opciones),
    chips, resumen,
    el('div', { clase: 'cabeza-pet', 'aria-hidden': 'true' }, ...COLUMNAS.map(([c, t]) => el('span', { clase: c, texto: t }))),
    vacio, lista);
  const zonaDetalle = el('div', { id: 'red-detalle', hidden: true });
  contenedor.replaceChildren(zonaLista, zonaDetalle);

  // Un punto en el boton avisa que alguna opcion cambia lo que se ve.
  function marcarOpciones() { opciones.classList.toggle('activa', conservar.checked || sinCache.checked || orden !== 'llegada'); }

  function pintarChips() {
    ponerPestanas(chips, ...FILTROS.map(([id, nombre]) => el('button', { clase: 'chip', role: 'tab', 'aria-selected': String(id === grupo), 'data-grupo': id, texto: nombre,
      onclick: () => { grupo = id; pintarChips(); pintarTodo(); } })));
  }

  // ---------- Lista ----------
  function visible(r) {
    if (grupo === 'mal' ? !fallo(r) : grupo !== 'todo' && grupoDe(r) !== grupo) return false;
    return filtro.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
      .every((p) => (p.length > 1 && p[0] === '-' ? !r.url.toLowerCase().includes(p.slice(1)) : r.url.toLowerCase().includes(p)));
  }
  function textoTamano(r) {
    if (r.cache) return `(${r.cache})`;
    return r.tamano === undefined ? (r.fin ? 'n/a' : '...') : bytes(r.tamano);
  }
  function crearFila(r) {
    const c = {};
    for (const [clase] of COLUMNAS) c[clase] = el('span', { clase });
    c.barra = el('i');
    c.cascada.append(c.barra);
    c.boton = el('button', { clase: 'fila-pet', onclick: () => abrir(r) }, ...COLUMNAS.map(([k]) => c[k]));
    r.li = el('li', { 'data-clave': r.clave }, c.boton);
    r.celdas = c;
  }
  function pintarFila(r) {
    if (!r.li) crearFila(r);
    const c = r.celdas;
    const ini = iniciadorDe(r);
    c.nombre.textContent = nombreCorto(r.url);
    c.nombre.title = r.url;
    c.estado.textContent = r.error && !(r.estado >= 400) ? r.error : (r.estado ? String(r.estado) : (r.tipo === 'WebSocket' && !r.fin ? 'abierto' : '...'));
    c.metodo.textContent = r.metodo;
    c.tipo.textContent = TIPOS[r.tipo] || r.tipo || 'Otro';
    c.iniciador.textContent = ini.texto;
    c.iniciador.title = ini.completo;
    c.tamano.textContent = textoTamano(r);
    c.tiempo.textContent = r.fin ? tiempo(r.fin - r.inicio) : '...';
    const espera = r.respuesta && r.respuesta.timing && r.fin ? (r.respuesta.timing.requestTime + r.respuesta.timing.receiveHeadersEnd / 1000 - r.inicio) / Math.max(1e-6, r.fin - r.inicio) : 1;
    r.li.style.setProperty('--espera', Math.round(Math.min(1, Math.max(0, espera)) * 100) + '%');
    r.li.className = (fallo(r) ? 'error' : '') + (abierta === r ? ' abierta' : '') + (r.cache ? ' de-cache' : '');
    r.li.hidden = !visible(r);
  }
  function pintarResumen() {
    const vistas = filas.filter((r) => !r.li || !r.li.hidden);
    const poner = (id, t) => { document.getElementById('r-' + id).textContent = t; };
    poner('peticiones', vistas.length === filas.length ? String(filas.length) : `${vistas.length} de ${filas.length}`);
    poner('transferido', bytes(vistas.reduce((s, r) => s + (r.cache ? 0 : r.tamano || 0), 0)));
    poner('recursos', bytes(vistas.reduce((s, r) => s + (r.recurso || 0), 0)));
    poner('dcl', tiempo(dcl));
    poner('carga', tiempo(carga));
    vacio.hidden = vistas.length > 0;
    textoVacio.textContent = filas.length ? 'Ninguna petición coincide.' : 'Recarga la página para ver sus peticiones.';
    botonVacio.hidden = filas.length > 0;
    // Posicion de cada barra de la cascada, relativa a todo lo que se ve.
    const desde = Math.min(...vistas.map((r) => r.inicio));
    const total = Math.max(0.001, Math.max(...vistas.map((r) => r.fin || r.inicio)) - desde);
    for (const r of vistas) {
      if (!r.li) continue;
      r.celdas.barra.style.left = ((r.inicio - desde) / total) * 100 + '%';
      r.celdas.barra.style.width = Math.max(0.6, (((r.fin || r.inicio) - r.inicio) / total) * 100) + '%';
    }
  }
  function ordenar() {
    if (orden === 'llegada') { filas.forEach((r, i) => { if (lista.children[i] !== r.li) lista.insertBefore(r.li, lista.children[i] || null); }); return; }
    const medida = orden === 'tamano' ? (r) => (r.cache ? 0 : r.tamano || 0) : (r) => (r.fin ? r.fin - r.inicio : 0);
    lista.append(...[...filas].sort((a, b) => medida(b) - medida(a)).map((r) => r.li));
  }
  function pintar() {
    programado = false;
    ultimaPintada = performance.now();
    const lote = sucias;
    sucias = new Set();
    for (const r of lote) if (porId.get(r.id) && filas.includes(r)) pintarFila(r);
    ordenar();
    pintarResumen();
    if (abierta && lote.has(abierta) && (pestana !== 'respuesta' || !abierta.cuerpo)) pintarDetalle();
  }
  function marcar(r) {
    if (r) sucias.add(r);
    if (programado) return;
    programado = true;
    setTimeout(() => requestAnimationFrame(pintar), Math.max(0, 120 - (performance.now() - ultimaPintada)));
  }
  function pintarTodo() { filas.forEach((r) => sucias.add(r)); marcar(); }

  function limpiar() {
    filas = [];
    porId = new Map();
    sucias = new Set();
    dcl = null;
    carga = null;
    lista.replaceChildren();
    if (abierta) cerrar();
    marcar();
  }

  // ---------- Eventos ----------
  const ultimo = (id) => { const s = porId.get(id); return s && s[s.length - 1]; };
  function ponerExtra(id, campo, p) {
    const r = (porId.get(id) || []).find((x) => !x[campo] && !x.sinExtra);
    if (!r) { sueltos.set(id, [...(sueltos.get(id) || []), [campo, p]]); return; }
    r[campo] = p;
    if (campo === 'extraRespuesta' && p.statusCode) r.estado = p.statusCode;
    marcar(r);
  }
  function nueva(p, sesion, datos) {
    const saltos = porId.get(p.requestId) || [];
    const r = { id: p.requestId, sesion, clave: p.requestId + ':' + saltos.length, mensajes: [], recurso: 0, reloj: p.wallTime || Date.now() / 1000, iniciador: p.initiator, ...datos };
    saltos.push(r);
    porId.set(p.requestId, saltos);
    filas.push(r);
    const pendientes = sueltos.get(p.requestId) || [];
    sueltos.delete(p.requestId);
    for (const [campo, extra] of pendientes) ponerExtra(p.requestId, campo, extra);
    marcar(r);
    return r;
  }
  function ponerRespuesta(r, respuesta) {
    r.respuesta = respuesta;
    r.estado = (r.extraRespuesta && r.extraRespuesta.statusCode) || respuesta.status;
    if (respuesta.fromServiceWorker) r.cache = 'service worker';
    else if (respuesta.fromPrefetchCache) r.cache = 'precarga';
    else if (respuesta.fromDiskCache) r.cache = 'caché de disco';
  }
  function mensaje(id, m) {
    const r = ultimo(id);
    if (!r) return;
    r.mensajes.push(m);
    if (r.mensajes.length > MAX_MENSAJES) { r.mensajes.shift(); r.recortados = (r.recortados || 0) + 1; }
    r.recurso += (m.texto || '').length;
    marcar(r);
  }

  // Para el documento de un iframe de otro sitio que termino antes de poder escucharlo.
  // "fin" llega en hora de reloj; se pasa a la escala de los eventos con la propia peticion.
  function terminarDocumento(marco, { url, fin, tamano }) {
    const sinAncla = (u) => String(u).split('#')[0];
    const r = filas.findLast((x) => x.tipo === 'Document' && x.marco === marco);
    if (!r || r.fin || sinAncla(r.url) !== sinAncla(url) || !Number.isFinite(fin)) return;
    r.fin = Math.max(r.inicio, r.inicio + fin - r.reloj);
    if (tamano > 0) r.tamano = tamano;
    marcar(r);
  }

  function evento(metodo, p, sesion) {
    switch (metodo) {
      case 'Network.requestWillBeSent': {
        if (p.redirectResponse) {
          const previa = ultimo(p.requestId);
          if (previa) {
            ponerRespuesta(previa, p.redirectResponse);
            previa.fin = p.timestamp;
            previa.tamano = p.redirectResponse.encodedDataLength;
            previa.redirige = p.request.url;
            if (p.redirectHasExtraInfo === false) previa.sinExtra = true;
            marcar(previa);
          }
        } else if (p.type === 'Document' && p.requestId === p.loaderId && !sesion && (!marcoPrincipal || p.frameId === marcoPrincipal)) {
          if (!conservar.checked) limpiar();
          inicioNavegacion = p.timestamp;
          dcl = null;
          carga = null;
        }
        nueva(p, sesion, { url: p.request.url + (p.request.urlFragment || ''), metodo: p.request.method, tipo: p.type, inicio: p.timestamp, peticion: p.request, documento: p.documentURL, marco: p.frameId });
        break;
      }
      case 'Network.requestWillBeSentExtraInfo': ponerExtra(p.requestId, 'extraPeticion', p); break;
      case 'Network.responseReceivedExtraInfo': ponerExtra(p.requestId, 'extraRespuesta', p); break;
      case 'Network.requestServedFromCache': {
        const r = ultimo(p.requestId);
        if (r) { r.cache = 'caché de memoria'; marcar(r); }
        break;
      }
      case 'Network.responseReceived': {
        const r = ultimo(p.requestId);
        if (!r) break;
        if (p.hasExtraInfo === false) r.sinExtra = true;
        const previo = r.cache;
        ponerRespuesta(r, p.response);
        if (previo) r.cache = previo;
        r.tipo = p.type || r.tipo;
        marcar(r);
        break;
      }
      case 'Network.dataReceived': {
        const r = ultimo(p.requestId);
        if (r) { r.recurso += p.dataLength; marcar(r); }
        break;
      }
      case 'Network.loadingFinished': {
        const r = ultimo(p.requestId);
        if (r) { r.fin = p.timestamp; r.tamano = p.encodedDataLength; marcar(r); }
        break;
      }
      case 'Network.loadingFailed': {
        const r = ultimo(p.requestId);
        if (!r) break;
        r.fin = p.timestamp;
        r.error = p.blockedReason ? 'bloqueada' : p.canceled ? 'cancelada' : (p.errorText || 'error').replace(/^net::/, '');
        r.detalleError = [p.blockedReason && 'Motivo: ' + p.blockedReason, p.corsErrorStatus && 'CORS: ' + p.corsErrorStatus.corsError, p.errorText].filter(Boolean).join(' · ');
        marcar(r);
        break;
      }
      case 'Network.webSocketCreated':
        nueva(p, sesion, { url: p.url, metodo: 'GET', tipo: 'WebSocket', inicio: performance.now() / 1000, peticion: { headers: {} } });
        break;
      case 'Network.webSocketWillSendHandshakeRequest': {
        const r = ultimo(p.requestId);
        if (r) { r.inicio = p.timestamp; r.reloj = p.wallTime; r.peticion = p.request; marcar(r); }
        break;
      }
      case 'Network.webSocketHandshakeResponseReceived': {
        const r = ultimo(p.requestId);
        if (r) { r.respuesta = p.response; r.estado = p.response.status; marcar(r); }
        break;
      }
      case 'Network.webSocketFrameSent': mensaje(p.requestId, { sentido: '↑', texto: p.response.payloadData, binario: p.response.opcode === 2, t: p.timestamp }); break;
      case 'Network.webSocketFrameReceived': mensaje(p.requestId, { sentido: '↓', texto: p.response.payloadData, binario: p.response.opcode === 2, t: p.timestamp }); break;
      case 'Network.webSocketFrameError': mensaje(p.requestId, { sentido: '!', texto: p.errorMessage, t: p.timestamp }); break;
      case 'Network.webSocketClosed': {
        const r = ultimo(p.requestId);
        if (r) { r.fin = p.timestamp; marcar(r); }
        break;
      }
      case 'Network.eventSourceMessageReceived': mensaje(p.requestId, { sentido: '↓', texto: (p.eventName && p.eventName !== 'message' ? `[${p.eventName}] ` : '') + p.data, t: p.timestamp }); break;
      case 'Page.domContentEventFired': if (inicioNavegacion !== null) { dcl = p.timestamp - inicioNavegacion; marcar(); } break;
      case 'Page.loadEventFired': if (inicioNavegacion !== null) { carga = p.timestamp - inicioNavegacion; marcar(); } break;
      case 'Page.frameNavigated': if (!p.frame.parentId) marcoPrincipal = p.frame.id; break;
      default:
    }
  }

  // ---------- Detalle ----------
  function abrir(r) {
    const previa = abierta;
    if (!previa) desplazado = window.scrollY;
    abierta = r;
    if (previa) pintarFila(previa);
    pintarFila(r);
    if (pestana === 'mensajes' && !esCanal(r)) pestana = 'encabezados';
    contenedor.classList.add('con-detalle');
    zonaDetalle.hidden = false;
    pintarDetalle();
    if (!previa && getComputedStyle(zonaLista).display === 'none') window.scrollTo(0, 0);
  }
  function cerrar() {
    const r = abierta;
    abierta = null;
    contenedor.classList.remove('con-detalle');
    zonaDetalle.hidden = true;
    zonaDetalle.replaceChildren();
    if (r && r.li) { r.li.classList.remove('abierta'); window.scrollTo(0, desplazado); }
  }
  const esCanal = (r) => r.tipo === 'WebSocket' || r.tipo === 'EventSource';
  async function copiar(texto, aviso) {
    try { await copiarTexto(texto); avisar(aviso); } catch (e) { avisar('No se pudo copiar: ' + e.message, true); }
  }
  function tabla(filasTabla, clase = '') {
    return el('dl', { clase: 'pares ' + clase }, ...filasTabla.filter((f) => f && f[1] !== '' && f[1] !== undefined && f[1] !== null)
      .map(([k, v]) => el('div', { 'data-clave': k }, el('dt', { texto: k }), el('dd', {}, v instanceof Node ? v : String(v)))));
  }
  function seccion(titulo, contenido, texto) {
    return el('details', { clase: 'seccion', open: true }, el('summary', {}, el('span', { texto: titulo }),
      texto ? el('button', { clase: 'boton chico', texto: 'Copiar', onclick: (ev) => { ev.preventDefault(); copiar(texto, 'Copiado: ' + titulo.toLowerCase() + '.'); } }) : null), contenido);
  }
  const comoTexto = (h) => h.map(([k, v]) => String(v).split('\n').map((l) => `${k}: ${l}`).join('\n')).join('\n');

  async function traerDatos(r) { // datos enviados que Chromium no mando en el evento
    if (r.peticion.hasPostData && r.peticion.postData === undefined) {
      try {
        const d = await enviarA(tabId, r.sesion, 'Network.getRequestPostData', { requestId: r.id });
        r.peticion.postData = d.base64Encoded ? new TextDecoder().decode(bytesDeBase64(d.postData)) : d.postData;
      } catch (e) {
        r.peticion.postData = '';
        r.datosPerdidos = true;
      }
    }
    return r.peticion.postData || '';
  }
  async function traerCuerpo(r) {
    if (r.cuerpo) return r.cuerpo;
    const { body, base64Encoded } = await enviarA(tabId, r.sesion, 'Network.getResponseBody', { requestId: r.id });
    r.cuerpo = { texto: body, base64: base64Encoded };
    return r.cuerpo;
  }

  const VISTAS = {
    encabezados(r) {
      const pet = encabezados(r, 'peticion');
      const res = encabezados(r, 'respuesta');
      const s = r.respuesta || {};
      const ini = iniciadorDe(r);
      const pila = [];
      for (let t = ini.pila; t; t = t.parent) for (const m of t.callFrames || []) pila.push(`${m.functionName || '(anónima)'}  ${nombreCorto(m.url)}:${m.lineNumber + 1}`);
      return [
        seccion('General', tabla([['URL', r.url], ['Método', r.metodo], ['Estado', r.error && !(r.estado >= 400) ? (r.detalleError || r.error) : r.estado ? `${r.estado} ${s.statusText || ''}`.trim() : 'en curso'],
          ['Redirige a', r.redirige], ['Servidor', s.remoteIPAddress ? `${s.remoteIPAddress}:${s.remotePort}` : ''], ['Protocolo', s.protocol],
          ['Conexión segura', s.securityDetails ? `${s.securityDetails.protocol} · certificado de ${s.securityDetails.issuer}` : ''], ['Vino de', r.cache],
          ['Tipo', `${TIPOS[r.tipo] || r.tipo || 'Otro'}${s.mimeType ? ' · ' + s.mimeType : ''}`], ['Tamaño', `${textoTamano(r)} transferidos · ${bytes(r.recurso)} de recurso`],
          ['Política de referrer', r.peticion.referrerPolicy], ['Prioridad', r.peticion.initialPriority], ['Iniciador', ini.completo || ini.texto]])),
        pila.length > 1 ? seccion('Quién la pidió', el('pre', { clase: 'pila', texto: pila.slice(0, 30).join('\n') })) : null,
        r.respuesta ? seccion(`Encabezados de respuesta (${res.length})`, tabla(res, 'crudo'), comoTexto(res)) : null,
        seccion(`Encabezados de petición (${pet.length})`, tabla(pet, 'crudo'), comoTexto(pet)),
        !r.extraPeticion && /^http/.test(r.url) ? el('p', { clase: 'meta', texto: r.cache ? 'Salió de la caché: no se mandó al servidor, así que solo hay encabezados provisionales.' : 'Encabezados provisionales: Chromium no mostró los definitivos.' }) : null,
      ];
    },
    cookies(r) {
      const enviadas = cookiesEnviadas(r);
      const si = enviadas.filter((c) => !c.motivos.length);
      const no = enviadas.filter((c) => c.motivos.length);
      const recibidas = cookiesDeRespuesta(r);
      const tarjetas = (cs) => el('ul', { clase: 'lista' }, ...cs.map((c) => el('li', { clase: 'tarjeta' + (c.motivos.length ? ' apagada' : ''), 'data-nombre': c.nombre },
        el('div', { clase: 'titulo' }, el('strong', { texto: c.nombre }), ...c.marcas.map((m) => el('span', { clase: 'etiqueta', texto: m }))),
        el('pre', { clase: 'valor abierto', texto: c.valor || '(vacío)' }),
        c.motivos.length ? el('div', { clase: 'motivo', texto: 'No se usó: ' + c.motivos.map(motivo).join(', ') }) : null)));
      const casilla = el('input', { type: 'checkbox', id: 'ver-no-enviadas', onchange: () => { verNoEnviadas = casilla.checked; pintarDetalle(); } });
      casilla.checked = verNoEnviadas;
      return [
        seccion(`Cookies enviadas (${si.length})`, si.length ? tarjetas(si) : el('p', { clase: 'vacio', texto: 'No se mandó ninguna cookie.' }), si.map((c) => `${c.nombre}=${c.valor}`).join('; ')),
        no.length ? el('label', { clase: 'opcion' }, casilla, ` Ver las ${no.length} que no se mandaron y por qué`) : null,
        no.length && verNoEnviadas ? tarjetas(no) : null,
        seccion(`Cookies que puso la respuesta (${recibidas.length})`, recibidas.length ? tarjetas(recibidas) : el('p', { clase: 'vacio', texto: 'La respuesta no puso cookies.' })),
      ];
    },
    async carga(r) {
      const partes = [];
      let consulta = [];
      try { consulta = [...new URL(r.url).searchParams]; } catch (e) { /* url rara */ }
      if (consulta.length) partes.push(seccion(`Parámetros de la URL (${consulta.length})`, tabla(consulta.map(([k, v]) => [k, v || '(vacío)']), 'crudo'), consulta.map(([k, v]) => `${k}=${v}`).join('\n')));
      const datos = await traerDatos(r);
      if (datos) {
        const tipo = valorDe(encabezados(r, 'peticion'), 'content-type');
        if (/x-www-form-urlencoded/i.test(tipo)) {
          const campos = [...new URLSearchParams(datos)];
          partes.push(seccion(`Formulario (${campos.length})`, tabla(campos.map(([k, v]) => [k, v || '(vacío)']), 'crudo'), datos));
        } else {
          let texto = datos;
          let lenguaje = 'texto';
          try { texto = JSON.stringify(JSON.parse(datos), null, 2); lenguaje = 'json'; } catch (e) { /* no es JSON */ }
          partes.push(seccion('Datos enviados · ' + bytes(datos.length), visorCodigo(texto, lenguaje), datos));
        }
      } else if (r.datosPerdidos) partes.push(el('p', { clase: 'vacio', texto: 'Se mandaron datos, pero Chromium ya no los tiene (pasa con archivos).' }));
      return partes.length ? partes : [el('p', { clase: 'vacio', texto: 'Esta petición no mandó datos ni parámetros.' })];
    },
    async respuesta(r) {
      if (r.redirige) return [el('p', { clase: 'vacio', texto: 'Es una redirección: no trae contenido.' })];
      if (!r.fin) return [el('p', { clase: 'vacio', texto: 'Todavía está cargando.' })];
      let c;
      try {
        c = await traerCuerpo(r);
      } catch (e) {
        return [el('p', { clase: 'vacio', texto: r.error ? 'No hubo respuesta: ' + (r.detalleError || r.error) : 'Chromium ya no guarda esta respuesta. Recarga la página con el DevKit abierto para verla.' })];
      }
      const mime = (r.respuesta && r.respuesta.mimeType) || '';
      const nombre = (nombreCorto(r.url).split('?')[0] || 'respuesta').replace(/[\\/:*?"<>|]/g, '_');
      const guardar = el('button', { clase: 'boton', texto: 'Descargar', 'data-accion': 'descargar', onclick: () => {
        descargarBlob(new Blob([c.base64 ? bytesDeBase64(c.texto) : c.texto], { type: mime || 'text/plain' }), nombre);
        avisar('Descarga iniciada: ' + nombre);
      } });
      if (mime.startsWith('image/')) {
        const img = el('img', { clase: 'imagen', alt: nombre, src: `data:${mime};base64,${c.base64 ? c.texto : btoa(unescape(encodeURIComponent(c.texto)))}` });
        return [el('div', { clase: 'botones' }, guardar), el('div', { clase: 'marco-imagen' }, img)];
      }
      if (c.base64) return [el('p', { clase: 'vacio', texto: `Contenido binario (${mime || 'sin tipo'}), ${bytes(bytesDeBase64(c.texto).length)}.` }), guardar];
      if (!c.texto) return [el('p', { clase: 'vacio', texto: 'La respuesta llegó vacía.' })];
      const lenguaje = lenguajeDe(r.url, r.tipo === 'Fetch' || r.tipo === 'XHR' ? '' : r.tipo, mime);
      if (r.conFormato === undefined) r.conFormato = lenguaje === 'json';
      let texto = c.texto;
      if (r.conFormato && lenguaje !== 'texto') { try { texto = formatear(c.texto, lenguaje); } catch (e) { r.conFormato = false; } }
      return [el('div', { clase: 'botones' },
        lenguaje === 'texto' ? null : el('button', { clase: 'boton', id: 'formatear-respuesta', 'aria-pressed': String(r.conFormato), texto: '{ } Formatear', onclick: () => { r.conFormato = !r.conFormato; pintarDetalle(); } }),
        el('button', { clase: 'boton', texto: 'Copiar', 'data-accion': 'copiar-respuesta', onclick: () => copiar(texto, 'Respuesta copiada.') }), guardar),
      visorCodigo(texto, lenguaje)];
    },
    tiempos(r) {
      const f = fases(r);
      const NOMBRES = { cola: 'En cola', dns: 'Buscar el servidor (DNS)', conexion: 'Conectar', tls: 'Conexión segura (TLS)', envio: 'Enviar', espera: 'Esperar al servidor (TTFB)', descarga: 'Descargar' };
      const total = r.fin ? r.fin - r.inicio : null;
      const claves = Object.keys(NOMBRES).filter((k) => f[k] !== undefined);
      const suma = Math.max(1e-6, claves.filter((k) => k !== 'tls').reduce((s, k) => s + f[k], 0));
      let antes = 0;
      const servidor = String(valorDe(encabezados(r, 'respuesta'), 'server-timing') || '').split(/,|\n/).map((x) => x.trim()).filter(Boolean);
      return [
        claves.length ? el('ul', { clase: 'fases' }, ...claves.map((k) => {
          // TLS va dentro de "Conectar": se dibuja al final de ese tramo.
          const x = k === 'tls' ? antes - f.tls : antes;
          if (k !== 'tls') antes += f[k];
          return el('li', { 'data-fase': k }, el('span', { texto: NOMBRES[k] }), el('span', { clase: 'pista-fase' },
            el('i', { clase: 'fase-' + k, style: `left:${(x / suma) * 100}%;width:${Math.max(0.5, (f[k] / suma) * 100)}%` })), el('span', { clase: 'ms', texto: tiempo(f[k]) }));
        })) : el('p', { clase: 'vacio', texto: r.cache ? 'Salió de la caché: no usó la red.' : 'Sin desglose para esta petición.' }),
        el('p', { clase: 'uso' }, el('strong', { texto: 'Total: ' + tiempo(total) })),
        inicioNavegacion !== null && r.inicio >= inicioNavegacion ? el('p', { clase: 'meta', texto: `Empezó a los ${tiempo(r.inicio - inicioNavegacion)} de abrir la página.` }) : null,
        servidor.length ? seccion('Tiempos que reportó el servidor', el('ul', { clase: 'desglose' }, ...servidor.map((s) => {
          const [nombre, ...resto] = s.split(';').map((x) => x.trim());
          const dur = (resto.find((x) => x.startsWith('dur=')) || '').slice(4);
          const desc = (resto.find((x) => x.startsWith('desc=')) || '').slice(5).replace(/^"|"$/g, '');
          return el('li', {}, el('span', { texto: desc || nombre }), el('span', { texto: dur ? dur + ' ms' : '' }));
        }))) : null,
      ];
    },
    mensajes(r) {
      return [el('p', { clase: 'meta', texto: `${r.mensajes.length} mensajes` + (r.recortados ? ` (se quitaron los ${r.recortados} más viejos)` : '') }),
        el('ol', { clase: 'mensajes' }, ...r.mensajes.map((m) => el('li', { clase: m.sentido === '↑' ? 'sale' : m.sentido === '!' ? 'error' : 'entra' }, el('span', { clase: 'sentido', texto: m.sentido }),
          el('pre', { clase: 'valor', texto: m.binario ? `(binario en base64) ${m.texto.slice(0, 2000)}` : m.texto.slice(0, 20000), onclick: (ev) => ev.currentTarget.classList.toggle('abierto') }))))];
    },
  };

  let turno = 0;
  async function pintarDetalle() {
    const r = abierta;
    if (!r) return;
    const mio = ++turno;
    const pestanas = [['encabezados', 'Encabezados'], ['cookies', 'Cookies'], ['carga', 'Carga'], esCanal(r) ? ['mensajes', 'Mensajes'] : ['respuesta', 'Respuesta'], ['tiempos', 'Tiempos']];
    if (!pestanas.some(([id]) => id === pestana)) pestana = 'encabezados';
    let partes;
    try {
      partes = await VISTAS[pestana](r);
    } catch (e) {
      partes = [el('p', { clase: 'vacio', texto: 'No se pudo mostrar: ' + e.message })];
    }
    if (mio !== turno || abierta !== r) return;
    const cerradas = new Set([...zonaDetalle.querySelectorAll('details.seccion:not([open]) > summary > span')].map((x) => x.textContent.replace(/\s*\(.*/, '')));
    const lado = zonaDetalle.querySelector('.chips')?.scrollLeft || 0;
    zonaDetalle.replaceChildren(
      el('div', { clase: 'detalle-cabeza' },
        el('div', { clase: 'barra-visor' },
          botonIcono('volver', 'Volver a las peticiones', { id: 'cerrar-detalle', clase: 'plano', onclick: () => cerrar() }),
          el('h3', { id: 'detalle-nombre', texto: nombreCorto(r.url), title: r.url }),
          el('button', { clase: 'boton', title: 'Copiar URL', 'data-accion': 'copiar-url', onclick: () => copiar(r.url, 'URL copiada.') }, icono('copiar'), 'URL'),
          el('button', { clase: 'boton', title: 'Copiar cURL', 'data-accion': 'copiar-curl', onclick: async () => {
            await traerDatos(r);
            const secreto = encabezados(r, 'peticion').some(([k]) => SENSIBLES.test(k));
            copiar(aCurl(r), 'cURL copiado.' + (secreto ? ' Lleva tus cookies o claves: no lo compartas.' : ''));
          } }, icono('copiar'), 'cURL')),
        el('div', { clase: 'chips', role: 'tablist', 'aria-label': 'Detalle de la petición' }, ...pestanas.map(([id, n]) => el('button', { clase: 'chip', role: 'tab', 'data-vista': id,
          'aria-selected': String(id === pestana), texto: n, onclick: () => { pestana = id; pintarDetalle(); } })))),
      el('div', { clase: 'detalle-cuerpo', 'data-vista': pestana }, ...partes.filter(Boolean)));
    enfocarPestana(zonaDetalle.querySelector('.chips'), lado);
    for (const d of zonaDetalle.querySelectorAll('details.seccion')) if (cerradas.has(d.querySelector('summary > span').textContent.replace(/\s*\(.*/, ''))) d.open = false;
  }

  function guardarHAR() {
    if (!filas.length) { avisar('No hay peticiones que guardar.', true); return; }
    const p = pagina();
    const har = aHAR(filas, { ...p, dcl, carga, conSecretos: harSecretos.checked });
    let sitio = 'pagina';
    try { sitio = new URL(p.url).hostname; } catch (e) { /* sin url */ }
    descargarBlob(new Blob([JSON.stringify(har, null, 1)], { type: 'application/json' }), `${sitio}.har`);
    avisar(`HAR guardado con ${har.log.entries.length} peticiones` + (harSecretos.checked ? '. Lleva tus cookies: no lo compartas.' : '. Sin cookies, datos enviados ni valores de las direcciones. Las rutas sí van: revísalas antes de compartirlo.'));
  }

  pintarChips();
  pintarResumen();
  return { evento, terminarDocumento, limpiar,
    ponerMarco: (id) => { marcoPrincipal = id; },
    reconectar: () => (sinCache.checked ? enviar(tabId, 'Network.setCacheDisabled', { cacheDisabled: true }) : null),
    peticiones: () => filas, tiempos: () => ({ dcl, carga }), curl: (r) => aCurl(r),
    har: (conSecretos) => aHAR(filas, { ...pagina(), dcl, carga, conSecretos }),
    idDeRed: (url) => { let id = null; for (const r of filas) if (r.url === url && !r.redirige && !r.sesion) id = r.id; return id; } };
}
