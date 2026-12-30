// Pestana del DevKit: se conecta a la pagina inspeccionada (?tabId=N) y muestra
// sus peticiones y tiempos de carga, como la pestana Red de DevTools.
import { PERFILES } from './perfiles.js';
import { conectar, enviar, enviarA } from './cdp.js';
import { pintarPerfiles, pedir } from './perfiles-ui.js';
import { crearPanelRed } from './red.js';
import { crearPanelConsola } from './consola.js';
import { crearPanelAplicacion } from './aplicacion.js';
import { crearPanelFuentes } from './fuentes.js';
import { crearPanelRendimiento } from './rendimiento.js';
import { cerrarMenusAfuera } from './ui.js';

const tabId = Number(new URLSearchParams(location.search).get('tabId'));
const $ = (id) => document.getElementById(id);
const aviso = $('aviso');

// Aviso flotante, abajo: no mueve lo que se esta leyendo. Los errores se quedan hasta tocarlos.
let relojAviso;
function avisar(texto, error = false) {
  clearTimeout(relojAviso);
  aviso.className = 'aviso' + (error ? ' error' : '');
  aviso.textContent = texto;
  if (texto && !error) relojAviso = setTimeout(() => aviso.classList.add('ida'), Math.max(4000, texto.length * 70));
}
aviso.addEventListener('click', () => aviso.classList.add('ida'));
cerrarMenusAfuera();

const panelRed = crearPanelRed({ tabId, contenedor: $('red'), avisar, alRecargar: recargar,
  pagina: () => ({ titulo: $('titulo').textContent, url: $('url').textContent }) });
const panelConsola = crearPanelConsola({ tabId, contenedor: $('panel-consola'), avisar, marcos: () => [...marcos.keys()] });

chrome.debugger.onEvent.addListener((fuente, metodo, p) => {
  if (fuente.tabId !== tabId) return;
  if (metodo === 'Target.attachedToTarget') { seguirMarco(p.sessionId, p.targetInfo); return; }
  if (metodo === 'Target.targetInfoChanged') { for (const m of marcos.values()) if (m.id === p.targetInfo.targetId) m.url = p.targetInfo.url; return; }
  if (metodo === 'Target.detachedFromTarget') { marcos.delete(p.sessionId); return; }
  if (fuente.sessionId) {
    if (!marcos.has(fuente.sessionId)) return;
    if (metodo.startsWith('Network.')) panelRed.evento(metodo, p, fuente.sessionId);
    else if (metodo.startsWith('Runtime.') || metodo === 'Log.entryAdded') panelConsola.evento(metodo, p, fuente.sessionId);
    return;
  }
  panelRed.evento(metodo, p);
  panelConsola.evento(metodo, p);
  if (metodo === 'Page.loadEventFired' && panelAplicacion && !$('panel-app').hidden) panelAplicacion.alCargarPagina();
});

chrome.debugger.onDetach.addListener((fuente) => {
  if (fuente.tabId !== tabId) return;
  $('conexion').className = 'punto no';
  panelConsola.desconectar();
  avisar('Desconectado de la página. Toca "Recargar la página" para volver a conectar.', true);
});

// Los iframes de otros sitios corren aparte: hay que pedir sus peticiones por separado.
// No se les hace esperar (waitForDebuggerOnStart), asi que se puede escapar la primera.
const marcos = new Map(); // sesion -> { id, url }
async function seguirMarco(sesion, info) {
  marcos.set(sesion, { id: info.targetId, url: info.url });
  try {
    await enviarA(tabId, sesion, 'Network.enable');
    await panelConsola.encenderMarco(sesion);
    if ($('sin-cache').checked) await enviarA(tabId, sesion, 'Network.setCacheDisabled', { cacheDisabled: true });
    await cerrarDocumento(sesion, info.targetId);
  } catch (e) {
    marcos.delete(sesion); // Se cerro antes de tiempo.
  }
}

// El documento del iframe puede terminar antes de Network.enable: su "loadingFinished" se pierde y la
// fila se queda cargando para siempre. Se le pregunta a el mismo cuando termino. Si aun no termina
// (responseEnd en 0), el aviso normal si va a llegar porque Network ya esta encendido.
async function cerrarDocumento(sesion, marco) {
  const { result } = await enviarA(tabId, sesion, 'Runtime.evaluate', { returnByValue: true,
    expression: `(() => { const n = performance.getEntriesByType('navigation')[0]; return n && n.responseEnd > 0 ? { url: n.name, fin: (performance.timeOrigin + n.responseEnd) / 1000, tamano: n.transferSize } : null; })()` });
  if (result && result.value) panelRed.terminarDocumento(marco, result.value);
}

async function prepararConexion() {
  await conectar(tabId);
  await enviar(tabId, 'Network.enable');
  await enviar(tabId, 'Page.enable');
  await panelConsola.encender();
  const { frameTree } = await enviar(tabId, 'Page.getFrameTree');
  panelRed.ponerMarco(frameTree.frame.id);
  await panelRed.reconectar();
  try {
    await enviar(tabId, 'Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true, filter: [{ type: 'iframe' }] });
  } catch (e) {
    // Sin esto solo faltan las peticiones de los iframes de otros sitios.
  }
  $('conexion').className = 'punto si';
}

// La cabecera del detalle se queda pegada justo debajo de la de la pagina.
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--alto-cabeza', Math.round(e.borderBoxSize[0].blockSize) + 'px')).observe(document.querySelector('header'));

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

function mostrarPerfil(id) {
  pintarPerfiles($('perfiles'), id, elegirPerfil);
  $('velocidad-actual').textContent = PERFILES[id].nombre;
  $('velocidad-corta').textContent = PERFILES[id].insignia;
  $('velocidad').classList.toggle('activa', !!PERFILES[id].insignia);
}
async function elegirPerfil(id) {
  try {
    await pedir({ tipo: 'aplicar', tabId, id, recargar: false });
    mostrarPerfil(id);
    $('velocidad').open = false;
    avisar(PERFILES[id].insignia ? PERFILES[id].nombre + ' activo. Recarga la página para medir la carga completa.' : 'Velocidad real.');
  } catch (e) {
    avisar('No se pudo aplicar: ' + e.message, true);
  }
}
chrome.storage.onChanged.addListener(async (cambios, area) => {
  if (area === 'session' && cambios.estado) {
    const id = (cambios.estado.newValue || {})[tabId] || 'sin-modificacion';
    mostrarPerfil(id);
  }
});

async function recargar() {
  try {
    await prepararConexion();
    avisar('');
    await chrome.tabs.reload(tabId, { bypassCache: true });
  } catch (e) {
    avisar('No se pudo recargar: ' + e.message, true);
  }
}

// Secciones (Red, Consola, Aplicacion, Fuentes, Rendimiento)
let panelAplicacion = null;
let panelFuentes = null;
let panelRendimiento = null;
function mostrarSeccion(id) {
  for (const b of document.querySelectorAll('nav [role="tab"]')) {
    const activa = b.dataset.panel === id;
    b.setAttribute('aria-selected', String(activa));
    $('panel-' + b.dataset.panel).hidden = !activa;
  }
  if (id === 'consola') panelConsola.mostrar();
  if (id === 'app') {
    if (!panelAplicacion) panelAplicacion = crearPanelAplicacion({ tabId, contenedor: $('panel-app'), avisar, marcosExternos: () => [...marcos.values()] });
    panelAplicacion.cargar();
  }
  if (id === 'fuentes') {
    if (!panelFuentes) {
      panelFuentes = crearPanelFuentes({ tabId, contenedor: $('panel-fuentes'), avisar, idDeRed: panelRed.idDeRed });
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
  mostrarPerfil(id);
}

// Para las pruebas automaticas.
globalThis.kiwiDevKitPagina = { peticiones: panelRed.peticiones, tiempos: panelRed.tiempos, curl: panelRed.curl, har: panelRed.har, mostrarSeccion,
  consola: () => panelConsola, aplicacion: () => panelAplicacion, fuentes: () => panelFuentes, rendimiento: () => panelRendimiento };
