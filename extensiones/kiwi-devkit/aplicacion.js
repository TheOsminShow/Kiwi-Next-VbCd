// Panel "Aplicacion" del DevKit, como la pestana Application de DevTools:
// cookies, pasar la sesion a otro telefono, localStorage, sessionStorage,
// IndexedDB, Cache Storage, service workers, manifiesto, marcos, cache de
// atras/adelante, uso del almacenamiento y "Borrar datos del sitio".
import { enviar } from './cdp.js';
import { fijarPagina, origenDe } from './pagina.js';
import { el, botonConfirmar, botonIcono, ponerPestanas, bytes, valorLargo, copiarTexto, bytesDeBase64, visorCodigo } from './ui.js';
import { sitioDe, cookiesDePagina, cookiesDeSitio, guardarCookie, borrarCookie } from './cookies.js';
import { aJSON } from './formato-cookies.js';
import { crearPasarSesion } from './pasar-sesion.js';
import { lenguajeDe } from './lexico.js';
import { icono } from './iconos.js';

const GRUPOS = [
  ['Datos guardados', [['cookies', 'Cookies'], ['pasar', 'Pasar sesión'], ['local', 'Local Storage'], ['sesion', 'Session Storage'],
    ['indexeddb', 'IndexedDB'], ['cache', 'Cache Storage'], ['uso', 'Almacenamiento']]],
  ['Aplicación', [['manifiesto', 'Manifiesto'], ['sw', 'Service workers']]],
  ['Página', [['marcos', 'Marcos'], ['atras', 'Atrás/adelante']]],
];

const PANTALLA = { kBrowser: 'browser (como página normal)', kStandalone: 'standalone (como app)', kMinimalUi: 'minimal-ui', kFullscreen: 'fullscreen', kUndefined: '' };
const INSTALACION = { 'not-from-secure-origin': 'La página no usa HTTPS.', 'no-manifest': 'La página no tiene manifiesto.', 'manifest-empty': 'El manifiesto está vacío o no se pudo leer.',
  'manifest-missing-name-or-short-name': 'Falta "name" o "short_name".', 'manifest-missing-suitable-icon': 'Falta un icono de al menos 144 px.', 'no-acceptable-icon': 'Ningún icono sirve para instalar.',
  'manifest-display-not-supported': 'El valor de "display" no permite instalar.', 'start-url-not-valid': 'La "start_url" no es válida.', 'cannot-download-icon': 'No se pudo bajar el icono.',
  'no-icon-available': 'El icono bajó vacío o dañado.', 'in-incognito': 'En una ventana privada no se instala.' };
// Por que la pagina no se guardo entera al ir atras o adelante (las causas mas comunes).
const ATRAS = { WebSocket: 'tiene un WebSocket abierto', WebRTC: 'usa WebRTC', UnloadHandlerExistsInMainFrame: 'la página usa el evento "unload"', UnloadHandlerExistsInSubFrame: 'un iframe usa el evento "unload"',
  MainResourceHasCacheControlNoStore: 'el servidor manda Cache-Control: no-store', WebLocks: 'tiene un candado (Web Locks)', IndexedDBEvent: 'tiene una operación de IndexedDB pendiente', KeepaliveRequest: 'dejó una petición keepalive pendiente',
  OutstandingNetworkRequestFetch: 'tenía un fetch sin terminar', OutstandingNetworkRequestXHR: 'tenía un XHR sin terminar', JsNetworkRequestReceivedCacheControlNoStoreResource: 'un fetch recibió no-store y cambió cookies',
  BroadcastChannel: 'usa BroadcastChannel', HTTPStatusNotOK: 'la página no respondió 200', SchemeNotHTTPOrHTTPS: 'no es http ni https', BrowsingInstanceNotSwapped: 'otra ventana sigue ligada a esta página', RelatedActiveContentsExist: 'otra ventana sigue ligada a esta página',
  BackForwardCacheDisabled: 'el navegador la tiene apagada', BackForwardCacheDisabledByLowMemory: 'el teléfono tiene poca RAM', BackForwardCacheDisabledByCommandLine: 'el navegador la tiene apagada', CacheLimit: 'ya había demasiadas páginas guardadas', Timeout: 'pasó demasiado tiempo guardada' };

// ---------- Funciones que corren dentro de la pagina (sin variables de afuera) ----------

function pLeerAlmacen(tipo) {
  const s = tipo === 'local' ? localStorage : sessionStorage;
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    out.push([k, s.getItem(k)]);
  }
  return out;
}
function pEscribirAlmacen(tipo, clave, valor) {
  (tipo === 'local' ? localStorage : sessionStorage).setItem(clave, valor);
}
function pBorrarAlmacen(tipo, clave) {
  const s = tipo === 'local' ? localStorage : sessionStorage;
  if (clave === null) s.clear(); else s.removeItem(clave);
}

async function pLeerIndexedDB() {
  const abrir = (nombre) => new Promise((ok, mal) => {
    const q = indexedDB.open(nombre);
    q.onsuccess = () => ok(q.result);
    q.onerror = () => mal(q.error);
    q.onblocked = () => mal(new Error('La base de datos está bloqueada por la página.'));
  });
  const out = [];
  for (const { name, version } of await indexedDB.databases()) {
    const bd = await abrir(name);
    const tiendas = [];
    for (const n of bd.objectStoreNames) {
      const st = bd.transaction(n, 'readonly').objectStore(n);
      const cuenta = await new Promise((ok) => { const c = st.count(); c.onsuccess = () => ok(c.result); c.onerror = () => ok(-1); });
      tiendas.push({ nombre: n, keyPath: st.keyPath === null ? null : String(st.keyPath),
        autoIncrement: st.autoIncrement, indices: [...st.indexNames], cuenta });
    }
    bd.close();
    out.push({ nombre: name, version, tiendas });
  }
  return out;
}

async function pLeerRegistros(bdNombre, tienda, desde, cuantos) {
  function vista(v, d) {
    if (v === null || v === undefined) return String(v);
    if (typeof v === 'string') return JSON.stringify(v);
    if (typeof v !== 'object') return String(v);
    if (d > 3) return '…';
    if (v instanceof Date) return 'Date(' + (isNaN(v) ? 'inválida' : v.toISOString()) + ')';
    if (typeof Blob !== 'undefined' && v instanceof Blob) return 'Blob(' + v.size + ' B' + (v.type ? ', ' + v.type : '') + ')';
    if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) return v.constructor.name + '(' + v.byteLength + ' B)';
    if (v instanceof Map) return 'Map(' + v.size + ')';
    if (v instanceof Set) return 'Set(' + v.size + ')';
    if (Array.isArray(v)) return '[' + v.slice(0, 20).map((x) => vista(x, d + 1)).join(', ') + (v.length > 20 ? ', …' : '') + ']';
    const ks = Object.keys(v);
    return '{' + ks.slice(0, 30).map((k) => k + ': ' + vista(v[k], d + 1)).join(', ') + (ks.length > 30 ? ', …' : '') + '}';
  }
  function codificar(k) {
    if (k instanceof Date) return { t: 'fecha', v: k.getTime() };
    if (Array.isArray(k)) return { t: 'lista', v: k.map(codificar) };
    if (k instanceof ArrayBuffer || ArrayBuffer.isView(k)) {
      const b = k instanceof ArrayBuffer ? new Uint8Array(k) : new Uint8Array(k.buffer, k.byteOffset, k.byteLength);
      return { t: 'bin', v: Array.from(b) };
    }
    return { t: typeof k, v: k };
  }
  const bd = await new Promise((ok, mal) => { const q = indexedDB.open(bdNombre); q.onsuccess = () => ok(q.result); q.onerror = () => mal(q.error); });
  try {
    const st = bd.transaction(tienda, 'readonly').objectStore(tienda);
    return await new Promise((ok, mal) => {
      const filas = [];
      let saltado = desde === 0;
      const c = st.openCursor();
      c.onerror = () => mal(c.error);
      c.onsuccess = () => {
        const cur = c.result;
        if (!cur) { ok(filas); return; }
        if (!saltado) { saltado = true; cur.advance(desde); return; }
        filas.push({ clave: vista(cur.primaryKey, 0), claveCodificada: codificar(cur.primaryKey), valor: vista(cur.value, 0).slice(0, 4000) });
        if (filas.length >= cuantos) { ok(filas); return; }
        cur.continue();
      };
    });
  } finally {
    bd.close();
  }
}

async function pModificarIndexedDB(accion, bdNombre, tienda, claveCodificada) {
  function decodificar(c) {
    if (c.t === 'fecha') return new Date(c.v);
    if (c.t === 'lista') return c.v.map(decodificar);
    if (c.t === 'bin') return new Uint8Array(c.v).buffer;
    return c.v;
  }
  if (accion === 'borrar-bd') {
    return new Promise((ok, mal) => {
      const q = indexedDB.deleteDatabase(bdNombre);
      q.onsuccess = () => ok('borrada');
      q.onerror = () => mal(q.error);
      q.onblocked = () => ok('bloqueada');
    });
  }
  const bd = await new Promise((ok, mal) => { const q = indexedDB.open(bdNombre); q.onsuccess = () => ok(q.result); q.onerror = () => mal(q.error); });
  try {
    const tx = bd.transaction(tienda, 'readwrite');
    const st = tx.objectStore(tienda);
    if (accion === 'borrar-registro') st.delete(decodificar(claveCodificada)); else st.clear();
    await new Promise((ok, mal) => { tx.oncomplete = ok; tx.onerror = () => mal(tx.error); tx.onabort = () => mal(tx.error); });
    return 'ok';
  } finally {
    bd.close();
  }
}

async function pLeerServiceWorkers() {
  if (!navigator.serviceWorker) return [];
  const w = (x) => x && { script: x.scriptURL, estado: x.state };
  return (await navigator.serviceWorker.getRegistrations()).map((r) => ({
    scope: r.scope, activo: w(r.active), esperando: w(r.waiting), instalando: w(r.installing),
  }));
}
async function pAccionServiceWorker(scope, accion) {
  const r = (await navigator.serviceWorker.getRegistrations()).find((x) => x.scope === scope);
  if (!r) throw new Error('Ese service worker ya no existe.');
  if (accion === 'desregistrar') return r.unregister();
  await r.update();
  return true;
}

// ---------- Panel ----------

export function crearPanelAplicacion({ tabId, contenedor, avisar, marcosExternos = () => [] }) {
  let actual = 'cookies';
  let todoElSitio = false;
  let saltarSW = false;
  let pruebaAtras = null;
  const pasar = crearPasarSesion({ tabId, avisar });
  const chips = el('div', { clase: 'chips menu-app', role: 'tablist', 'aria-label': 'Secciones de Aplicación' });
  const cuerpo = el('div', { clase: 'app-cuerpo' });
  contenedor.replaceChildren(chips, cuerpo);

  function pintarChips() {
    ponerPestanas(chips, ...GRUPOS.flatMap(([grupo, secciones]) => [el('span', { clase: 'grupo-app', 'aria-hidden': 'true', texto: grupo }),
      ...secciones.map(([id, nombre]) => el('button', { clase: 'chip', role: 'tab', 'aria-selected': String(id === actual), 'data-seccion': id, texto: nombre, onclick: () => ir(id) }))]));
  }
  function ir(id) {
    actual = id;
    pintarChips();
    return cargar();
  }
  async function copiar(texto, exito) {
    try { await copiarTexto(texto); avisar(exito); } catch (e) { avisar('No se pudo copiar: ' + e.message, true); }
  }
  // Cuadro para buscar por nombre o valor dentro de una lista ya pintada.
  function buscador(lista, etiqueta) {
    if (lista.children.length < 5) return null;
    const campo = el('input', { type: 'search', clase: 'campo buscar-lista', placeholder: etiqueta, 'aria-label': etiqueta, oninput: () => {
      const q = campo.value.trim().toLowerCase();
      let hay = 0;
      for (const li of lista.children) { li.hidden = !!q && !li.textContent.toLowerCase().includes(q); if (!li.hidden) hay++; }
      lista.classList.toggle('sin-nada', !hay);
    } });
    return campo;
  }

  async function intentar(accion, exito) {
    try {
      await accion();
      if (exito) avisar(exito);
      await cargar();
    } catch (e) {
      avisar('No se pudo: ' + e.message, true);
    }
  }

  function encabezado(titulo, ...botones) {
    return el('div', { clase: 'encabezado' }, el('h3', { texto: titulo }),
      el('div', { clase: 'botones' }, botonIcono('recargar', 'Actualizar', { onclick: () => cargar() }), ...botones));
  }

  // Una fila por dato: se ve el nombre y el principio del valor. Al tocarla se abre con todo lo
  // demas, y sigue abierta despues de guardar o actualizar.
  const abiertas = new Set();
  function filaDato(clave, nombre, valor, marca, ...contenido) {
    const id = actual + ' ' + clave;
    const d = el('details', { open: abiertas.has(id), ontoggle: () => { if (d.open) abiertas.add(id); else abiertas.delete(id); } },
      el('summary', {}, el('strong', { clase: 'nombre', texto: nombre }), el('span', { clase: 'vista', texto: valor.slice(0, 160) || '(vacío)' }), marca),
      el('div', { clase: 'dato-cuerpo' }, ...contenido));
    return el('li', { clase: 'dato', 'data-nombre': nombre }, d);
  }
  // Copiar, Editar y Borrar, iguales para las cookies y los dos almacenes.
  function accionesDato(valor, filasEditor, guardar, borrar) {
    const botones = el('div', { clase: 'botones' },
      el('button', { clase: 'boton', texto: 'Editar', 'data-accion': 'editar', onclick: () => {
        const area = el('textarea', { clase: 'campo', rows: filasEditor, 'aria-label': 'Nuevo valor' });
        area.value = valor;
        botones.replaceWith(el('div', { clase: 'editor' }, area, el('div', { clase: 'botones' },
          el('button', { clase: 'boton primario-chico', texto: 'Guardar', 'data-accion': 'guardar', onclick: () => guardar(area.value) }),
          el('button', { clase: 'boton', texto: 'Cancelar', onclick: () => cargar() }))));
        area.focus();
      } }),
      el('button', { clase: 'boton', texto: 'Copiar valor', 'data-accion': 'copiar-valor', onclick: () => copiar(valor, 'Valor copiado.') }),
      el('button', { clase: 'boton peligro', texto: 'Borrar', 'data-accion': 'borrar', onclick: () => borrar() }));
    return botones;
  }

  // --- Cookies ---
  function filaCookie(c) {
    const marcas = [
      c.httpOnly && 'HttpOnly', c.secure && 'Secure', c.sameSite && 'SameSite=' + c.sameSite,
      c.partitionKey && 'Particionada', c.session ? 'Sesión' : 'Expira ' + new Date(c.expires * 1000).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' }),
    ].filter(Boolean);
    return filaDato([c.name, c.domain, c.path, JSON.stringify(c.partitionKey || '')].join(' '), c.name, c.value,
      c.httpOnly ? el('span', { clase: 'marca-dato', title: 'HttpOnly: la página no la ve' }, icono('candado')) : null,
      valorLargo(c.value),
      el('div', { clase: 'etiquetas' }, ...marcas.map((m) => el('span', { clase: 'etiqueta', texto: m }))),
      el('div', { clase: 'meta', texto: `${c.domain} · ${c.path} · ${bytes(c.size)}` }),
      accionesDato(c.value, '3', (v) => intentar(() => guardarCookie(tabId, c, v), 'Cookie guardada.'), () => intentar(() => borrarCookie(tabId, c), 'Cookie borrada.')));
  }
  function formularioCookie(origen) {
    const nombre = el('input', { clase: 'campo', placeholder: 'Nombre', 'aria-label': 'Nombre' });
    const valor = el('input', { clase: 'campo', placeholder: 'Valor', 'aria-label': 'Valor' });
    const ruta = el('input', { clase: 'campo', value: '/', 'aria-label': 'Ruta' });
    const dias = el('input', { clase: 'campo', type: 'number', min: '0', placeholder: 'Días (vacío = sesión)', 'aria-label': 'Días' });
    const segura = el('input', { type: 'checkbox' });
    const soloHttp = el('input', { type: 'checkbox' });
    const sameSite = el('select', { clase: 'campo', 'aria-label': 'SameSite' },
      ...['Lax', 'Strict', 'None'].map((s) => el('option', { value: s, texto: 'SameSite ' + s })));
    return el('form', { clase: 'formulario', onsubmit: (ev) => {
      ev.preventDefault();
      if (!nombre.value.trim()) { avisar('Falta el nombre.', true); return; }
      const p = { name: nombre.value.trim(), value: valor.value, url: origen + (ruta.value || '/'), path: ruta.value || '/',
        secure: segura.checked, httpOnly: soloHttp.checked, sameSite: sameSite.value };
      if (dias.value) p.expires = Math.floor(Date.now() / 1000) + Number(dias.value) * 86400;
      intentar(async () => {
        const r = await enviar(tabId, 'Network.setCookie', p);
        if (r && r.success === false) throw new Error('Chromium no aceptó la cookie (¿SameSite None sin Secure?).');
      }, 'Cookie creada.');
    } }, el('h4', { texto: 'Nueva cookie' }), nombre, valor, ruta, dias, sameSite,
    el('label', { clase: 'opcion' }, segura, ' Secure (solo HTTPS)'),
    el('label', { clase: 'opcion' }, soloHttp, ' HttpOnly (JavaScript no la ve)'),
    el('button', { clase: 'boton primario-chico', type: 'submit', texto: 'Crear', 'data-accion': 'crear' }));
  }
  async function seccionCookies() {
    const { origen, sitio } = await sitioDe(tabId);
    const dePagina = await cookiesDePagina(tabId);
    const deSitio = await cookiesDeSitio(tabId, sitio);
    const cookies = todoElSitio ? deSitio : dePagina;
    const ocultas = cookies.filter((c) => c.httpOnly).length;
    const lista = el('ul', { clase: 'lista datos', 'aria-label': 'Cookies' }, ...cookies.map(filaCookie));
    if (!cookies.length) lista.append(el('li', { clase: 'vacio', texto: 'Esta página no tiene cookies.' }));
    const zonaFormulario = el('div');
    const casilla = el('input', { type: 'checkbox', id: 'todo-el-sitio', onchange: () => { todoElSitio = casilla.checked; cargar(); } });
    casilla.checked = todoElSitio;
    return [encabezado(`Cookies (${cookies.length})`,
      botonIcono('agregar', 'Agregar', { 'data-accion': 'agregar', onclick: () => zonaFormulario.replaceChildren(formularioCookie(origen)) }),
      cookies.length ? botonIcono('copiar', 'Copiar todas', { 'data-accion': 'copiar-todas', onclick: () => copiar(aJSON(cookies),
        `${cookies.length} cookies copiadas en JSON${ocultas ? `, ${ocultas} HttpOnly` : ''}. Abren tu cuenta: no las compartas.`) }) : null,
      cookies.length ? botonConfirmar('Borrar todas', () => intentar(async () => {
        for (const c of cookies) await borrarCookie(tabId, c);
      }, 'Cookies borradas.'), 'peligro', 'borrar') : null),
    sitio ? el('div', { clase: 'fila-opciones' }, el('label', { clase: 'opcion' }, casilla, `Todo ${sitio} (${deSitio.length})`),
      deSitio.length ? el('button', { clase: 'boton', texto: 'Pasar a otro teléfono', 'data-accion': 'pasar', onclick: () => ir('pasar') }) : null) : null,
    buscador(lista, 'Buscar cookie por nombre, valor o dominio'), zonaFormulario, lista];
  }

  // --- localStorage / sessionStorage ---
  async function seccionAlmacen(tipo) {
    const enPagina = await fijarPagina(tabId);
    const filas = await enPagina(pLeerAlmacen, tipo);
    const nombre = tipo === 'local' ? 'Local Storage' : 'Session Storage';
    const lista = el('ul', { clase: 'lista datos', 'aria-label': nombre }, ...filas.map(([k, v]) => filaDato(k, k, v, null,
      valorLargo(v), el('div', { clase: 'meta', texto: bytes((k.length + v.length) * 2) }),
      accionesDato(v, '4', (nuevo) => intentar(() => enPagina(pEscribirAlmacen, tipo, k, nuevo), 'Guardado.'),
        () => intentar(() => enPagina(pBorrarAlmacen, tipo, k), 'Borrado.')))));
    if (!filas.length) lista.append(el('li', { clase: 'vacio', texto: `${nombre} está vacío.` }));
    const zona = el('div');
    const formulario = () => {
      const clave = el('input', { clase: 'campo', placeholder: 'Clave', 'aria-label': 'Clave' });
      const valor = el('textarea', { clase: 'campo', rows: '3', placeholder: 'Valor', 'aria-label': 'Valor' });
      return el('form', { clase: 'formulario', onsubmit: (ev) => {
        ev.preventDefault();
        if (!clave.value) { avisar('Falta la clave.', true); return; }
        intentar(() => enPagina(pEscribirAlmacen, tipo, clave.value, valor.value), 'Agregado.');
      } }, el('h4', { texto: 'Nueva entrada' }), clave, valor,
      el('button', { clase: 'boton primario-chico', type: 'submit', texto: 'Agregar', 'data-accion': 'crear' }));
    };
    return [encabezado(`${nombre} (${filas.length})`,
      botonIcono('agregar', 'Agregar', { 'data-accion': 'agregar', onclick: () => zona.replaceChildren(formulario()) }),
      filas.length ? botonIcono('copiar', 'Copiar todo', { 'data-accion': 'copiar-todas', onclick: () => copiar(JSON.stringify(Object.fromEntries(filas), null, 2), `${filas.length} entradas copiadas.`) }) : null,
      filas.length ? botonConfirmar('Borrar todo', () => intentar(() => enPagina(pBorrarAlmacen, tipo, null), 'Vaciado.'), 'peligro', 'borrar') : null),
    buscador(lista, 'Buscar por clave o valor'), zona, lista];
  }

  // --- IndexedDB ---
  async function seccionIndexedDB() {
    const enPagina = await fijarPagina(tabId);
    const bds = await enPagina(pLeerIndexedDB);
    const lista = el('ul', { clase: 'lista', 'aria-label': 'Bases de datos' });
    for (const bd of bds) {
      const tiendas = el('ul', { clase: 'sublista' });
      for (const t of bd.tiendas) {
        const registros = el('div', { clase: 'registros' });
        const cargarRegistros = async (desde) => {
          const filas = await enPagina(pLeerRegistros, bd.nombre, t.nombre, desde, 50);
          const items = filas.map((f) => el('li', { clase: 'registro', 'data-clave': f.clave },
            el('code', { clase: 'clave', texto: f.clave }), valorLargo(f.valor),
            el('button', { clase: 'boton peligro chico', texto: 'Borrar', 'data-accion': 'borrar-registro',
              onclick: () => intentar(() => enPagina(pModificarIndexedDB, 'borrar-registro', bd.nombre, t.nombre, f.claveCodificada), 'Registro borrado.') })));
          const ol = el('ol', { clase: 'filas' }, ...items);
          if (!filas.length) ol.append(el('li', { clase: 'vacio', texto: 'Sin registros.' }));
          const navegar = el('div', { clase: 'botones' },
            desde > 0 ? el('button', { clase: 'boton', texto: '← Anteriores', onclick: () => cargarRegistros(Math.max(0, desde - 50)) }) : null,
            filas.length === 50 ? el('button', { clase: 'boton', texto: 'Siguientes →', onclick: () => cargarRegistros(desde + 50) }) : null);
          registros.replaceChildren(el('p', { clase: 'meta', texto: `Registros ${desde + 1} a ${desde + filas.length} de ${t.cuenta}` }), ol, navegar);
        };
        tiendas.append(el('li', { clase: 'tienda', 'data-nombre': t.nombre },
          el('div', { clase: 'titulo' }, el('strong', { texto: t.nombre }), el('span', { clase: 'etiqueta', texto: `${t.cuenta} ${t.cuenta === 1 ? 'registro' : 'registros'}` })),
          el('div', { clase: 'meta', texto: `keyPath: ${t.keyPath === null ? '(claves aparte)' : t.keyPath}${t.autoIncrement ? ' · autoIncrement' : ''}${t.indices.length ? ' · índices: ' + t.indices.join(', ') : ''}` }),
          el('div', { clase: 'botones' },
            el('button', { clase: 'boton', texto: 'Ver registros', 'data-accion': 'ver', onclick: () => cargarRegistros(0).catch((e) => avisar('No se pudo leer: ' + e.message, true)) }),
            botonConfirmar('Vaciar', () => intentar(() => enPagina(pModificarIndexedDB, 'vaciar', bd.nombre, t.nombre, null), 'Tienda vaciada.'))),
          registros));
      }
      lista.append(el('li', { clase: 'tarjeta', 'data-nombre': bd.nombre },
        el('div', { clase: 'titulo' }, el('strong', { texto: bd.nombre }), el('span', { clase: 'etiqueta', texto: 'versión ' + bd.version })),
        tiendas,
        el('div', { clase: 'botones' }, botonConfirmar('Borrar base de datos', () => intentar(async () => {
          const r = await enPagina(pModificarIndexedDB, 'borrar-bd', bd.nombre, null, null);
          if (r === 'bloqueada') avisar('La página tiene la base abierta: se borrará cuando la cierre o recargues.');
        }, 'Base de datos borrada.')))));
    }
    if (!bds.length) lista.append(el('li', { clase: 'vacio', texto: 'Esta página no tiene bases IndexedDB.' }));
    return [encabezado(`IndexedDB (${bds.length})`), lista];
  }

  // --- Cache Storage ---
  async function verContenido(cacheId, e, boton) {
    try {
      const { response } = await enviar(tabId, 'CacheStorage.requestCachedResponse', { cacheId, requestURL: e.requestURL, requestHeaders: e.requestHeaders || [] });
      const tipo = ((e.responseHeaders || []).find((h) => h.name.toLowerCase() === 'content-type') || { value: '' }).value.split(';')[0].trim();
      const datos = bytesDeBase64(response.body);
      let vista;
      if (tipo.startsWith('image/')) vista = el('div', { clase: 'marco-imagen' }, el('img', { clase: 'imagen', alt: '', src: `data:${tipo};base64,${response.body}` }));
      else if (/text|json|javascript|xml/.test(tipo) || !datos.subarray(0, 2000).includes(0)) vista = visorCodigo(new TextDecoder().decode(datos), lenguajeDe(e.requestURL, '', tipo));
      else vista = el('p', { clase: 'vacio', texto: 'Contenido binario.' });
      boton.replaceWith(el('div', { clase: 'contenido-cache' }, el('p', { clase: 'meta', texto: `${tipo || 'sin tipo'} · ${bytes(datos.length)}` }), vista));
    } catch (err) {
      avisar('No se pudo leer: ' + err.message, true);
    }
  }
  async function seccionCache() {
    const { origen } = await origenDe(tabId);
    const { caches } = await enviar(tabId, 'CacheStorage.requestCacheNames', { securityOrigin: origen });
    const lista = el('ul', { clase: 'lista', 'aria-label': 'Cachés' });
    for (const c of caches) {
      const entradas = el('div', { clase: 'registros' });
      const ver = async () => {
        const { cacheDataEntries, returnCount } = await enviar(tabId, 'CacheStorage.requestEntries', { cacheId: c.cacheId, skipCount: 0, pageSize: 100 });
        const ol = el('ol', { clase: 'filas' }, ...cacheDataEntries.map((e) => el('li', { clase: 'registro', 'data-clave': e.requestURL },
          el('code', { clase: 'clave', texto: e.requestURL }),
          el('div', { clase: 'meta', texto: `${e.responseStatus} ${e.responseStatusText || ''} · ${e.responseType}` }),
          el('button', { clase: 'boton chico', texto: 'Ver contenido', 'data-accion': 'ver-contenido', onclick: (ev) => verContenido(c.cacheId, e, ev.currentTarget) }), ' ',
          el('button', { clase: 'boton peligro chico', texto: 'Borrar', 'data-accion': 'borrar-registro',
            onclick: () => intentar(() => enviar(tabId, 'CacheStorage.deleteEntry', { cacheId: c.cacheId, request: e.requestURL }), 'Entrada borrada.') }))));
        if (!cacheDataEntries.length) ol.append(el('li', { clase: 'vacio', texto: 'Caché vacía.' }));
        entradas.replaceChildren(el('p', { clase: 'meta', texto: `${returnCount} entradas` }), ol);
      };
      lista.append(el('li', { clase: 'tarjeta', 'data-nombre': c.cacheName },
        el('div', { clase: 'titulo' }, el('strong', { texto: c.cacheName })),
        el('div', { clase: 'botones' },
          el('button', { clase: 'boton', texto: 'Ver entradas', 'data-accion': 'ver', onclick: () => ver().catch((e) => avisar('No se pudo leer: ' + e.message, true)) }),
          botonConfirmar('Borrar caché', () => intentar(() => enviar(tabId, 'CacheStorage.deleteCache', { cacheId: c.cacheId }), 'Caché borrada.'))),
        entradas));
    }
    if (!caches.length) lista.append(el('li', { clase: 'vacio', texto: 'Esta página no usa Cache Storage.' }));
    return [encabezado(`Cache Storage (${caches.length})`), lista];
  }

  // --- Service workers ---
  async function seccionServiceWorkers() {
    const enPagina = await fijarPagina(tabId);
    const regs = await enPagina(pLeerServiceWorkers);
    const lista = el('ul', { clase: 'lista', 'aria-label': 'Service workers' }, ...regs.map((r) => {
      const estado = [r.activo && `activo (${r.activo.estado})`, r.esperando && 'uno esperando', r.instalando && 'uno instalándose'].filter(Boolean).join(' · ') || 'sin worker';
      const script = (r.activo || r.esperando || r.instalando || {}).script || '';
      return el('li', { clase: 'tarjeta', 'data-nombre': r.scope },
        el('div', { clase: 'titulo' }, el('strong', { texto: r.scope })),
        el('div', { clase: 'meta', texto: estado }), el('code', { clase: 'clave', texto: script }),
        el('div', { clase: 'botones' },
          el('button', { clase: 'boton', texto: 'Buscar actualización', onclick: () => intentar(() => enPagina(pAccionServiceWorker, r.scope, 'actualizar'), 'Actualización pedida.') }),
          botonConfirmar('Desregistrar', () => intentar(() => enPagina(pAccionServiceWorker, r.scope, 'desregistrar'), 'Service worker desregistrado.'))));
    }));
    if (!regs.length) lista.append(el('li', { clase: 'vacio', texto: 'Esta página no tiene service workers.' }));
    const saltar = el('input', { type: 'checkbox', id: 'saltar-sw', onchange: async () => {
      saltarSW = saltar.checked;
      try {
        await enviar(tabId, 'Network.setBypassServiceWorker', { bypass: saltarSW });
        avisar(saltarSW ? 'La página pide todo a la red, sin pasar por su service worker.' : 'Service worker normal.');
      } catch (e) { avisar('No se pudo: ' + e.message, true); }
    } });
    saltar.checked = saltarSW;
    return [encabezado(`Service workers (${regs.length})`), regs.length || saltarSW ? el('label', { clase: 'opcion' }, saltar, ' Saltarlos: pedir todo a la red') : null, lista];
  }

  // --- Manifiesto ---
  const pares = (filas) => el('dl', { clase: 'pares' }, ...filas.filter((f) => f && f[1]).map(([k, v]) => el('div', { 'data-clave': k }, el('dt', { texto: k }), el('dd', {}, v))));
  async function seccionManifiesto() {
    const m = await enviar(tabId, 'Page.getAppManifest');
    if (!m.data && !m.url) return [encabezado('Manifiesto'), el('p', { clase: 'vacio', texto: 'Esta página no tiene manifiesto: no se puede instalar como app.' })];
    let datos = {};
    try { datos = JSON.parse(m.data); } catch (e) { /* los errores salen abajo */ }
    const leido = m.manifest || {};
    let faltas = [];
    try { faltas = (await enviar(tabId, 'Page.getInstallabilityErrors')).installabilityErrors || []; } catch (e) { /* no disponible */ }
    const color = (c) => (typeof c === 'string' && CSS.supports('color', c) ? el('span', { clase: 'color' }, el('i', { style: 'background:' + c }), c) : null);
    const absoluta = (u) => { try { return new URL(u, m.url).href; } catch (e) { return ''; } };
    const iconos = (Array.isArray(datos.icons) ? datos.icons : []).map((i) => ({ src: absoluta(i.src), detalle: [i.sizes, i.type, i.purpose].filter(Boolean).join(' · ') })).filter((i) => /^(https?|data):/.test(i.src));
    return [encabezado('Manifiesto', botonIcono('copiar', 'Copiar', { onclick: () => copiar(m.data, 'Manifiesto copiado.') })),
      pares([['Archivo', m.url], ['Nombre', leido.name || datos.name], ['Nombre corto', leido.shortName || datos.short_name], ['Descripción', leido.description || datos.description], ['Abre en', leido.startUrl], ['Alcance', leido.scope],
        ['Se ve como', PANTALLA[leido.display] ?? datos.display], ['Orientación', datos.orientation], ['Identidad', leido.id], ['Color del tema', color(datos.theme_color)], ['Color de fondo', color(datos.background_color)]]),
      el('h3', { texto: '¿Se puede instalar?' }),
      faltas.length ? el('ul', { clase: 'ayuda' }, ...faltas.map((f) => el('li', { texto: INSTALACION[f.errorId] || f.errorId }))) : el('p', { clase: 'listo', texto: 'Sí, cumple lo que pide Chromium.' }),
      m.errors && m.errors.length ? el('div', {}, el('h3', { texto: 'Errores del archivo' }), el('ul', { clase: 'ayuda' }, ...m.errors.map((e) => el('li', { texto: `Línea ${e.line}: ${e.message}` })))) : null,
      iconos.length ? el('h3', { texto: `Iconos (${iconos.length})` }) : null,
      iconos.length ? el('div', { clase: 'iconos-app' }, ...iconos.map((i) => el('figure', {}, el('img', { src: i.src, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }), el('figcaption', { clase: 'meta', texto: i.detalle || 'sin tamaño' })))) : null,
      visorCodigo((() => { try { return JSON.stringify(JSON.parse(m.data), null, 2); } catch (e) { return m.data || ''; } })(), 'json')];
  }

  // --- Marcos ---
  async function seccionMarcos() {
    const { arbol } = await origenDe(tabId);
    const { status = {} } = await enviar(tabId, 'Network.getSecurityIsolationStatus').catch(() => ({}));
    const filas = [];
    (function recorrer(n, nivel) { filas.push([n.frame, nivel]); (n.childFrames || []).forEach((h) => recorrer(h, nivel + 1)); })(arbol, 0);
    for (const f of marcosExternos()) filas.push([{ url: f.url, externo: true }, 1]);
    const lista = el('ul', { clase: 'lista', 'aria-label': 'Marcos' }, ...filas.map(([f, nivel]) => el('li', { clase: 'tarjeta', style: `margin-left:${Math.min(nivel, 4) * 14}px`, 'data-nombre': f.url },
      el('div', { clase: 'titulo' }, el('strong', { texto: nivel ? (f.name || 'iframe') : 'Página principal' }), f.externo ? el('span', { clase: 'etiqueta', texto: 'De otro sitio' }) : null,
        f.adFrameStatus && f.adFrameStatus.adFrameType !== 'none' ? el('span', { clase: 'etiqueta', texto: 'Anuncio' }) : null),
      el('code', { clase: 'clave', texto: f.url }),
      f.externo ? null : pares([['Origen', f.securityOrigin], ['Contexto seguro', f.secureContextType && (f.secureContextType.startsWith('Secure') ? 'Sí' : 'No: sin HTTPS faltan varias funciones')],
        ['Aislado (cross-origin)', f.crossOriginIsolatedContextType && (f.crossOriginIsolatedContextType === 'Isolated' ? 'Sí' : 'No')], nivel ? null : ['COOP', status.coop && status.coop.value], nivel ? null : ['COEP', status.coep && status.coep.value]]))));
    return [encabezado(`Marcos (${filas.length})`), el('p', { clase: 'meta', texto: 'La página y los iframes que tiene dentro.' }), lista];
  }

  // --- Cache de atras/adelante ---
  function probarAtras() {
    return new Promise((ok, mal) => {
      let salio = false;
      const fin = (f, v) => { clearTimeout(reloj); chrome.debugger.onEvent.removeListener(oir); f(v); };
      const reloj = setTimeout(() => fin(mal, new Error('la página no volvió a tiempo')), 15000);
      let vuelta = null;
      const oir = async (fuente, metodo, p) => {
        if (fuente.tabId !== tabId || fuente.sessionId) return;
        if (metodo === 'Page.backForwardCacheNotUsed') { fin(ok, { usada: false, motivos: p.notRestoredExplanations || [] }); return; }
        if (metodo !== 'Page.frameNavigated' || p.frame.parentId) return;
        if (salio && p.type === 'BackForwardCacheRestore') { fin(ok, { usada: true, motivos: [] }); return; }
        if (salio) return;
        salio = true;
        try { await enviar(tabId, 'Page.navigateToHistoryEntry', { entryId: vuelta }); } catch (e) { fin(mal, e); }
      };
      chrome.debugger.onEvent.addListener(oir);
      (async () => {
        const { currentIndex, entries } = await enviar(tabId, 'Page.getNavigationHistory');
        vuelta = entries[currentIndex].id;
        await enviar(tabId, 'Page.navigate', { url: 'about:blank' });
      })().catch((e) => fin(mal, e));
    });
  }
  async function seccionAtras() {
    const boton = el('button', { clase: 'primario', id: 'probar-atras', texto: 'Probar', onclick: async () => {
      boton.disabled = true;
      boton.textContent = 'Probando...';
      try { pruebaAtras = await probarAtras(); } catch (e) { avisar('No se pudo probar: ' + e.message, true); }
      cargar();
    } });
    const p = pruebaAtras;
    return [encabezado('Atrás/adelante'),
      el('p', { clase: 'meta', texto: 'Al tocar Atrás, Chromium puede traer la página ya lista en vez de cargarla otra vez. La prueba sale de la página y regresa: perderás lo que hayas escrito en ella.' }), boton,
      p ? el('p', { clase: p.usada ? 'listo' : 'motivo', id: 'resultado-atras', texto: p.usada ? 'Funciona: regresó al instante.' : 'No se guardó: la página se cargó otra vez.' }) : null,
      p && p.motivos.length ? el('ul', { clase: 'ayuda' }, ...[...new Set(p.motivos.map((m) => ATRAS[m.reason] || m.reason))].map((t) => el('li', { texto: t }))) : null];
  }

  // --- Uso y borrar datos ---
  async function seccionUso() {
    const { origen } = await origenDe(tabId);
    const enPagina = await fijarPagina(tabId, origen);
    const u = await enviar(tabId, 'Storage.getUsageAndQuota', { origin: origen });
    const pct = u.quota ? Math.min(100, (u.usage / u.quota) * 100) : 0;
    const desglose = (u.usageBreakdown || []).filter((x) => x.usage > 0).sort((a, b) => b.usage - a.usage);
    const recargar = el('input', { type: 'checkbox', checked: true });
    return [encabezado('Almacenamiento'),
      el('p', { clase: 'meta', texto: origen }),
      el('div', { clase: 'uso' }, el('strong', { texto: `${bytes(u.usage)} usados` }), el('span', { texto: ` de ${bytes(u.quota)} disponibles` })),
      el('div', { clase: 'barra', role: 'progressbar', 'aria-valuenow': String(Math.round(pct)), 'aria-valuemin': '0', 'aria-valuemax': '100' },
        el('div', { style: `width:${Math.max(pct, 0.5)}%` })),
      el('ul', { clase: 'desglose' }, ...desglose.map((x) => el('li', {}, el('span', { texto: x.storageType }), el('span', { texto: bytes(x.usage) })))),
      el('h3', { texto: 'Borrar datos del sitio' }),
      el('p', { clase: 'meta', texto: 'Borra cookies, almacenamiento local y de sesión, IndexedDB, Cache Storage y service workers de este sitio.' }),
      el('label', { clase: 'opcion' }, recargar, ' Recargar la página después'),
      botonConfirmar('Borrar datos del sitio', () => intentar(async () => {
        // Las cookies se leen antes de revisar el sitio: si la pestaña cambió, enPagina falla y no se borra nada.
        const cookies = await cookiesDePagina(tabId);
        await enPagina(pBorrarAlmacen, 'sesion', null);
        for (const c of cookies) await borrarCookie(tabId, c);
        await enviar(tabId, 'Storage.clearDataForOrigin', { origin: origen, storageTypes: 'all' });
        if (recargar.checked) await chrome.tabs.reload(tabId);
      }, 'Datos del sitio borrados.'), 'peligro grande')];
  }

  const RENDER = { cookies: seccionCookies, local: () => seccionAlmacen('local'), sesion: () => seccionAlmacen('sesion'),
    indexeddb: seccionIndexedDB, cache: seccionCache, sw: seccionServiceWorkers, uso: seccionUso, pasar: () => pasar.pintar(cargar),
    manifiesto: seccionManifiesto, marcos: seccionMarcos, atras: seccionAtras };

  let turno = 0;
  async function cargar() {
    const mio = ++turno;
    cuerpo.setAttribute('aria-busy', 'true');
    try {
      const partes = await RENDER[actual]();
      if (mio === turno) cuerpo.replaceChildren(...partes.filter(Boolean));
    } catch (e) {
      if (mio === turno) cuerpo.replaceChildren(el('p', { clase: 'vacio', texto: 'No se pudo leer esta sección: ' + e.message }));
    } finally {
      if (mio === turno) cuerpo.removeAttribute('aria-busy');
    }
  }

  pintarChips();
  return { cargar, ir, seccion: () => actual,
    // En "Pasar sesion" no se repinta: se perderia lo que la persona pego.
    alCargarPagina: () => { if (actual !== 'pasar') cargar(); } };
}
