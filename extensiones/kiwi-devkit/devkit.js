// Pestana del DevKit: se conecta a la pagina inspeccionada (?tabId=N) y muestra
// sus peticiones y tiempos de carga, como la pestana Red de DevTools.
import { PERFILES } from './perfiles.js';
import { conectar, enviar } from './cdp.js';
import { pintarPerfiles, pedir } from './perfiles-ui.js';
import { bytes } from './ui.js';
import { crearPanelAplicacion } from './aplicacion.js';
import { crearPanelFuentes } from './fuentes.js';
import { crearPanelRendimiento } from './rendimiento.js';

const tabId = Number(new URLSearchParams(location.search).get('tabId'));
const $ = (id) => document.getElementById(id);
const aviso = $('aviso');

const TIPOS = { Document: 'Documento', Stylesheet: 'CSS', Image: 'Imagen', Media: 'Media', Font: 'Fuente',
  Script: 'Script', XHR: 'XHR', Fetch: 'Fetch', WebSocket: 'WebSocket', Manifest: 'Manifiesto', Other: 'Otro' };

let peticiones = new Map(); // requestId -> datos
let marcoPrincipal = null;
let inicioNavegacion = null;
let dcl = null;
let carga = null;
let pendiente = false;

function avisar(texto, error = false) {
  aviso.className = 'aviso' + (error ? ' error' : '');
  aviso.textContent = texto;
}
function tiempo(s) {
  if (s === null || s === undefined) return 'n/a';
  return s < 1 ? Math.round(s * 1000) + ' ms' : s.toFixed(2) + ' s';
}
function nombreCorto(url) {
  try {
    const u = new URL(url);
    const ultimo = u.pathname.split('/').filter(Boolean).pop();
    return (ultimo || u.host) + (u.search.length > 1 ? u.search.slice(0, 40) : '');
  } catch (e) {
    return url.slice(0, 80);
  }
}

function pintar() {
  pendiente = false;
  const todas = [...peticiones.values()];
  $('r-peticiones').textContent = String(todas.length);
  $('r-transferido').textContent = bytes(todas.reduce((s, r) => s + (r.tamano || 0), 0));
  $('r-dcl').textContent = tiempo(dcl);
  $('r-carga').textContent = tiempo(carga);
  const filtro = $('filtro').value.trim().toLowerCase();
  const visibles = todas.filter((r) => !filtro || r.url.toLowerCase().includes(filtro));
  if (!visibles.length) {
    const li = document.createElement('li');
    li.className = 'vacio';
    li.textContent = todas.length ? 'Ninguna petición coincide.' : 'Recarga la página para ver sus peticiones.';
    $('peticiones').replaceChildren(li);
    return;
  }
  $('peticiones').replaceChildren(...visibles.map((r) => {
    const li = document.createElement('li');
    if (r.error || (r.estado >= 400)) li.className = 'error';
    const n = document.createElement('span');
    n.className = 'nombre';
    n.textContent = nombreCorto(r.url);
    n.title = r.url;
    const d = document.createElement('span');
    d.className = 'datos';
    const partes = [
      ['estado', r.error ? r.error : (r.estado ? String(r.estado) : '...')],
      ['metodo', r.metodo],
      ['tipo', TIPOS[r.tipo] || r.tipo || 'Otro'],
      ['tamano', r.cache ? 'caché' : bytes(r.tamano)],
      ['tiempo', r.fin ? tiempo(r.fin - r.inicio) : '...'],
    ];
    for (const [clase, texto] of partes) {
      const s = document.createElement('span');
      s.className = clase;
      s.textContent = texto;
      d.append(s);
    }
    li.append(n, d);
    return li;
  }));
}
const repintar = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };

function limpiar() {
  peticiones = new Map();
  dcl = null;
  carga = null;
  repintar();
}

chrome.debugger.onEvent.addListener((fuente, metodo, p) => {
  if (fuente.tabId !== tabId) return;
  switch (metodo) {
    case 'Network.requestWillBeSent': {
      if (p.type === 'Document' && (!marcoPrincipal || p.frameId === marcoPrincipal) && p.documentURL === p.request.url) {
        if (!$('conservar').checked) limpiar();
        inicioNavegacion = p.timestamp;
        dcl = null;
        carga = null;
      }
      const previa = peticiones.get(p.requestId);
      peticiones.set(p.requestId, { ...(previa || {}), url: p.request.url, metodo: p.request.method, tipo: p.type,
        inicio: previa ? previa.inicio : p.timestamp });
      break;
    }
    case 'Network.responseReceived': {
      const r = peticiones.get(p.requestId);
      if (r) {
        r.estado = p.response.status;
        r.cache = !!(p.response.fromDiskCache || p.response.fromServiceWorker || p.response.fromPrefetchCache);
        r.tipo = p.type || r.tipo;
      }
      break;
    }
    case 'Network.loadingFinished': {
      const r = peticiones.get(p.requestId);
      if (r) { r.fin = p.timestamp; r.tamano = p.encodedDataLength; }
      break;
    }
    case 'Network.loadingFailed': {
      const r = peticiones.get(p.requestId);
      if (r) { r.fin = p.timestamp; r.error = p.canceled ? 'cancelada' : (p.errorText || 'error'); }
      break;
    }
    case 'Page.domContentEventFired':
      if (inicioNavegacion !== null) dcl = p.timestamp - inicioNavegacion;
      break;
    case 'Page.loadEventFired':
      if (inicioNavegacion !== null) carga = p.timestamp - inicioNavegacion;
      if (panelAplicacion && !$('panel-app').hidden) panelAplicacion.cargar();
      break;
    case 'Page.frameNavigated':
      if (!p.frame.parentId) marcoPrincipal = p.frame.id;
      break;
    default:
      return;
  }
  repintar();
});

chrome.debugger.onDetach.addListener((fuente) => {
  if (fuente.tabId !== tabId) return;
  $('conexion').className = 'punto no';
  avisar('Desconectado de la página. Toca "Recargar la página" para volver a conectar.', true);
});

async function prepararConexion() {
  await conectar(tabId);
  await enviar(tabId, 'Network.enable');
  await enviar(tabId, 'Page.enable');
  const { frameTree } = await enviar(tabId, 'Page.getFrameTree');
  marcoPrincipal = frameTree.frame.id;
  $('conexion').className = 'punto si';
}

// Puerto con el service worker: asi sabe que esta pestana sigue abierta.
function abrirPuerto() {
  const puerto = chrome.runtime.connect({ name: 'devkit:' + tabId });
  puerto.onDisconnect.addListener(() => setTimeout(abrirPuerto, 500));
}

async function mostrarPagina() {
  try {
    const t = await chrome.tabs.get(tabId);
    $('titulo').textContent = t.title || 'Sin título';
    $('url').textContent = t.url || '';
    document.title = 'DevKit: ' + (t.title || t.url || 'página');
  } catch (e) {
    $('titulo').textContent = 'La página se cerró';
    $('url').textContent = '';
    $('conexion').className = 'punto no';
  }
}
chrome.tabs.onUpdated.addListener((id) => { if (id === tabId) mostrarPagina(); });
chrome.tabs.onRemoved.addListener((id) => {
  if (id === tabId) { mostrarPagina(); avisar('La página que revisabas se cerró.', true); }
});

async function elegirPerfil(id) {
  try {
    await pedir({ tipo: 'aplicar', tabId, id, recargar: false });
    pintarPerfiles($('perfiles'), id, elegirPerfil);
    avisar(PERFILES[id].insignia ? PERFILES[id].nombre + ' activo. Recarga la página para medir la carga completa.' : 'Velocidad real.');
  } catch (e) {
    avisar('No se pudo aplicar: ' + e.message, true);
  }
}
chrome.storage.onChanged.addListener(async (cambios, area) => {
  if (area === 'session' && cambios.estado) {
    const id = (cambios.estado.newValue || {})[tabId] || 'sin-modificacion';
    pintarPerfiles($('perfiles'), id, elegirPerfil);
  }
});

$('recargar').addEventListener('click', async () => {
  try {
    await prepararConexion();
    avisar('');
    await chrome.tabs.reload(tabId, { bypassCache: true });
  } catch (e) {
    avisar('No se pudo recargar: ' + e.message, true);
  }
});
$('limpiar').addEventListener('click', limpiar);

// Secciones (Red, Aplicacion, Fuentes, Rendimiento)
let panelAplicacion = null;
let panelFuentes = null;
let panelRendimiento = null;
function mostrarSeccion(id) {
  for (const b of document.querySelectorAll('nav [role="tab"]')) {
    const activa = b.dataset.panel === id;
    b.setAttribute('aria-selected', String(activa));
    $('panel-' + b.dataset.panel).hidden = !activa;
  }
  if (id === 'app') {
    if (!panelAplicacion) panelAplicacion = crearPanelAplicacion({ tabId, contenedor: $('panel-app'), avisar });
    panelAplicacion.cargar();
  }
  if (id === 'fuentes') {
    if (!panelFuentes) {
      const idDeRed = (url) => { let id = null; for (const [k, r] of peticiones) if (r.url === url) id = k; return id; };
      panelFuentes = crearPanelFuentes({ tabId, contenedor: $('panel-fuentes'), avisar, idDeRed });
    }
    panelFuentes.cargar();
  }
  if (id === 'rend') {
    if (!panelRendimiento) panelRendimiento = crearPanelRendimiento({ tabId, contenedor: $('panel-rend'), avisar });
    panelRendimiento.cargar();
  }
}
for (const b of document.querySelectorAll('nav [role="tab"]')) {
  b.addEventListener('click', () => mostrarSeccion(b.dataset.panel));
}
$('filtro').addEventListener('input', repintar);

if (!Number.isInteger(tabId) || tabId <= 0) {
  $('titulo').textContent = 'Abre el DevKit desde el botón de la extensión en la página que quieres revisar.';
} else {
  abrirPuerto();
  await mostrarPagina();
  try {
    await prepararConexion();
  } catch (e) {
    $('conexion').className = 'punto no';
    avisar('No pude conectarme a la página: ' + e.message, true);
  }
  const { id } = await pedir({ tipo: 'estado', tabId });
  pintarPerfiles($('perfiles'), id, elegirPerfil);
  pintar();
}

// Para las pruebas automaticas.
globalThis.kiwiDevKitPagina = { peticiones: () => [...peticiones.values()], tiempos: () => ({ dcl, carga }), mostrarSeccion,
  fuentes: () => panelFuentes, rendimiento: () => panelRendimiento };
