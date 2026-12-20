// Panel "Aplicacion" del DevKit, como la pestana Application de DevTools:
// cookies, localStorage, sessionStorage, IndexedDB, Cache Storage, service
// workers, uso del almacenamiento y "Borrar datos del sitio".
import { enviar } from './cdp.js';
import { ejecutarEnPagina, origenDe } from './pagina.js';
import { el, botonConfirmar, bytes, valorLargo } from './ui.js';

const SECCIONES = [
  ['cookies', 'Cookies'], ['local', 'Local Storage'], ['sesion', 'Session Storage'],
  ['indexeddb', 'IndexedDB'], ['cache', 'Cache Storage'], ['sw', 'Service workers'], ['uso', 'Almacenamiento'],
];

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

export function crearPanelAplicacion({ tabId, contenedor, avisar }) {
  let actual = 'cookies';
  const chips = el('div', { clase: 'chips', role: 'tablist', 'aria-label': 'Secciones de Aplicación' });
  const cuerpo = el('div', { clase: 'app-cuerpo' });
  contenedor.replaceChildren(chips, cuerpo);

  function pintarChips() {
    chips.replaceChildren(...SECCIONES.map(([id, nombre]) => el('button', {
      clase: 'chip', role: 'tab', 'aria-selected': String(id === actual), 'data-seccion': id, texto: nombre,
      onclick: () => { actual = id; pintarChips(); cargar(); },
    })));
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
      el('div', { clase: 'botones' }, el('button', { clase: 'boton', texto: 'Actualizar', onclick: () => cargar() }), ...botones));
  }

  // --- Cookies ---
  async function urlsDeLaPagina() {
    const { arbol } = await origenDe(tabId);
    const urls = [];
    (function recorrer(n) { if (/^https?:/.test(n.frame.url)) urls.push(n.frame.url); (n.childFrames || []).forEach(recorrer); })(arbol);
    return [...new Set(urls)];
  }
  function urlDeCookie(c) {
    return (c.secure ? 'https://' : 'http://') + c.domain.replace(/^\./, '') + (c.path || '/');
  }
  async function guardarCookie(c, valor) {
    const p = { name: c.name, value: valor, path: c.path, secure: c.secure, httpOnly: c.httpOnly };
    if (c.domain.startsWith('.')) p.domain = c.domain; else p.url = urlDeCookie(c);
    if (c.sameSite) p.sameSite = c.sameSite;
    if (!c.session && c.expires > 0) p.expires = c.expires;
    if (c.priority) p.priority = c.priority;
    if (c.partitionKey) p.partitionKey = c.partitionKey;
    const r = await enviar(tabId, 'Network.setCookie', p);
    if (r && r.success === false) throw new Error('Chromium no aceptó la cookie.');
  }
  async function borrarCookie(c) {
    const p = { name: c.name, domain: c.domain, path: c.path };
    if (c.partitionKey) p.partitionKey = c.partitionKey;
    await enviar(tabId, 'Network.deleteCookies', p);
  }
  function tarjetaCookie(c) {
    const valor = valorLargo(c.value);
    const marcas = [
      c.httpOnly && 'HttpOnly', c.secure && 'Secure', c.sameSite && 'SameSite=' + c.sameSite,
      c.partitionKey && 'Particionada', c.session ? 'Sesión' : 'Expira ' + new Date(c.expires * 1000).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' }),
    ].filter(Boolean);
    const tarjeta = el('li', { clase: 'tarjeta', 'data-nombre': c.name },
      el('div', { clase: 'titulo' }, el('strong', { texto: c.name }), ...marcas.map((m) => el('span', { clase: 'etiqueta', texto: m }))),
      valor,
      el('div', { clase: 'meta', texto: `${c.domain} · ${c.path} · ${bytes(c.size)}` }));
    const botones = el('div', { clase: 'botones' },
      el('button', { clase: 'boton', texto: 'Editar', 'data-accion': 'editar', onclick: () => {
        const area = el('textarea', { clase: 'campo', rows: '3', 'aria-label': 'Nuevo valor' });
        area.value = c.value;
        botones.replaceWith(el('div', { clase: 'editor' }, area, el('div', { clase: 'botones' },
          el('button', { clase: 'boton primario-chico', texto: 'Guardar', 'data-accion': 'guardar',
            onclick: () => intentar(() => guardarCookie(c, area.value), 'Cookie guardada.') }),
          el('button', { clase: 'boton', texto: 'Cancelar', onclick: () => cargar() }))));
        area.focus();
      } }),
      el('button', { clase: 'boton peligro', texto: 'Borrar', 'data-accion': 'borrar',
        onclick: () => intentar(() => borrarCookie(c), 'Cookie borrada.') }));
    tarjeta.append(botones);
    return tarjeta;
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
    const urls = await urlsDeLaPagina();
    const { origen } = await origenDe(tabId);
    const { cookies } = urls.length ? await enviar(tabId, 'Network.getCookies', { urls }) : { cookies: [] };
    cookies.sort((a, b) => a.name.localeCompare(b.name));
    const lista = el('ul', { clase: 'lista', 'aria-label': 'Cookies' }, ...cookies.map(tarjetaCookie));
    if (!cookies.length) lista.append(el('li', { clase: 'vacio', texto: 'Esta página no tiene cookies.' }));
    const zonaFormulario = el('div');
    return [encabezado(`Cookies (${cookies.length})`,
      el('button', { clase: 'boton', texto: '+ Agregar', 'data-accion': 'agregar',
        onclick: () => zonaFormulario.replaceChildren(formularioCookie(origen)) }),
      cookies.length ? botonConfirmar('Borrar todas', () => intentar(async () => {
        for (const c of cookies) await borrarCookie(c);
      }, 'Cookies borradas.')) : null),
    zonaFormulario, lista];
  }

  // --- localStorage / sessionStorage ---
  async function seccionAlmacen(tipo) {
    const filas = await ejecutarEnPagina(tabId, pLeerAlmacen, tipo);
    const nombre = tipo === 'local' ? 'Local Storage' : 'Session Storage';
    const lista = el('ul', { clase: 'lista', 'aria-label': nombre }, ...filas.map(([k, v]) => {
      const t = el('li', { clase: 'tarjeta', 'data-nombre': k }, el('div', { clase: 'titulo' }, el('strong', { texto: k })),
        valorLargo(v), el('div', { clase: 'meta', texto: bytes((k.length + v.length) * 2) }));
      const botones = el('div', { clase: 'botones' },
        el('button', { clase: 'boton', texto: 'Editar', 'data-accion': 'editar', onclick: () => {
          const area = el('textarea', { clase: 'campo', rows: '4', 'aria-label': 'Nuevo valor' });
          area.value = v;
          botones.replaceWith(el('div', { clase: 'editor' }, area, el('div', { clase: 'botones' },
            el('button', { clase: 'boton primario-chico', texto: 'Guardar', 'data-accion': 'guardar',
              onclick: () => intentar(() => ejecutarEnPagina(tabId, pEscribirAlmacen, tipo, k, area.value), 'Guardado.') }),
            el('button', { clase: 'boton', texto: 'Cancelar', onclick: () => cargar() }))));
          area.focus();
        } }),
        el('button', { clase: 'boton peligro', texto: 'Borrar', 'data-accion': 'borrar',
          onclick: () => intentar(() => ejecutarEnPagina(tabId, pBorrarAlmacen, tipo, k), 'Borrado.') }));
      t.append(botones);
      return t;
    }));
    if (!filas.length) lista.append(el('li', { clase: 'vacio', texto: `${nombre} está vacío.` }));
    const zona = el('div');
    const formulario = () => {
      const clave = el('input', { clase: 'campo', placeholder: 'Clave', 'aria-label': 'Clave' });
      const valor = el('textarea', { clase: 'campo', rows: '3', placeholder: 'Valor', 'aria-label': 'Valor' });
      return el('form', { clase: 'formulario', onsubmit: (ev) => {
        ev.preventDefault();
        if (!clave.value) { avisar('Falta la clave.', true); return; }
        intentar(() => ejecutarEnPagina(tabId, pEscribirAlmacen, tipo, clave.value, valor.value), 'Agregado.');
      } }, el('h4', { texto: 'Nueva entrada' }), clave, valor,
      el('button', { clase: 'boton primario-chico', type: 'submit', texto: 'Agregar', 'data-accion': 'crear' }));
    };
    return [encabezado(`${nombre} (${filas.length})`,
      el('button', { clase: 'boton', texto: '+ Agregar', 'data-accion': 'agregar', onclick: () => zona.replaceChildren(formulario()) }),
      filas.length ? botonConfirmar('Borrar todo', () => intentar(() => ejecutarEnPagina(tabId, pBorrarAlmacen, tipo, null), 'Vaciado.')) : null),
    zona, lista];
  }

  // --- IndexedDB ---
  async function seccionIndexedDB() {
    const bds = await ejecutarEnPagina(tabId, pLeerIndexedDB);
    const lista = el('ul', { clase: 'lista', 'aria-label': 'Bases de datos' });
    for (const bd of bds) {
      const tiendas = el('ul', { clase: 'sublista' });
      for (const t of bd.tiendas) {
        const registros = el('div', { clase: 'registros' });
        const cargarRegistros = async (desde) => {
          const filas = await ejecutarEnPagina(tabId, pLeerRegistros, bd.nombre, t.nombre, desde, 50);
          const items = filas.map((f) => el('li', { clase: 'registro', 'data-clave': f.clave },
            el('code', { clase: 'clave', texto: f.clave }), valorLargo(f.valor),
            el('button', { clase: 'boton peligro chico', texto: 'Borrar', 'data-accion': 'borrar-registro',
              onclick: () => intentar(() => ejecutarEnPagina(tabId, pModificarIndexedDB, 'borrar-registro', bd.nombre, t.nombre, f.claveCodificada), 'Registro borrado.') })));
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
            botonConfirmar('Vaciar', () => intentar(() => ejecutarEnPagina(tabId, pModificarIndexedDB, 'vaciar', bd.nombre, t.nombre, null), 'Tienda vaciada.'))),
          registros));
      }
      lista.append(el('li', { clase: 'tarjeta', 'data-nombre': bd.nombre },
        el('div', { clase: 'titulo' }, el('strong', { texto: bd.nombre }), el('span', { clase: 'etiqueta', texto: 'versión ' + bd.version })),
        tiendas,
        el('div', { clase: 'botones' }, botonConfirmar('Borrar base de datos', () => intentar(async () => {
          const r = await ejecutarEnPagina(tabId, pModificarIndexedDB, 'borrar-bd', bd.nombre, null, null);
          if (r === 'bloqueada') avisar('La página tiene la base abierta: se borrará cuando la cierre o recargues.');
        }, 'Base de datos borrada.')))));
    }
    if (!bds.length) lista.append(el('li', { clase: 'vacio', texto: 'Esta página no tiene bases IndexedDB.' }));
    return [encabezado(`IndexedDB (${bds.length})`), lista];
  }

  // --- Cache Storage ---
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
    const regs = await ejecutarEnPagina(tabId, pLeerServiceWorkers);
    const lista = el('ul', { clase: 'lista', 'aria-label': 'Service workers' }, ...regs.map((r) => {
      const estado = [r.activo && `activo (${r.activo.estado})`, r.esperando && 'uno esperando', r.instalando && 'uno instalándose'].filter(Boolean).join(' · ') || 'sin worker';
      const script = (r.activo || r.esperando || r.instalando || {}).script || '';
      return el('li', { clase: 'tarjeta', 'data-nombre': r.scope },
        el('div', { clase: 'titulo' }, el('strong', { texto: r.scope })),
        el('div', { clase: 'meta', texto: estado }), el('code', { clase: 'clave', texto: script }),
        el('div', { clase: 'botones' },
          el('button', { clase: 'boton', texto: 'Buscar actualización', onclick: () => intentar(() => ejecutarEnPagina(tabId, pAccionServiceWorker, r.scope, 'actualizar'), 'Actualización pedida.') }),
          botonConfirmar('Desregistrar', () => intentar(() => ejecutarEnPagina(tabId, pAccionServiceWorker, r.scope, 'desregistrar'), 'Service worker desregistrado.'))));
    }));
    if (!regs.length) lista.append(el('li', { clase: 'vacio', texto: 'Esta página no tiene service workers.' }));
    return [encabezado(`Service workers (${regs.length})`), lista];
  }

  // --- Uso y borrar datos ---
  async function seccionUso() {
    const { origen } = await origenDe(tabId);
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
        const urls = await urlsDeLaPagina();
        const { cookies } = urls.length ? await enviar(tabId, 'Network.getCookies', { urls }) : { cookies: [] };
        for (const c of cookies) await borrarCookie(c);
        await ejecutarEnPagina(tabId, pBorrarAlmacen, 'sesion', null);
        await enviar(tabId, 'Storage.clearDataForOrigin', { origin: origen, storageTypes: 'all' });
        if (recargar.checked) await chrome.tabs.reload(tabId);
      }, 'Datos del sitio borrados.'), 'peligro grande')];
  }

  const RENDER = { cookies: seccionCookies, local: () => seccionAlmacen('local'), sesion: () => seccionAlmacen('sesion'),
    indexeddb: seccionIndexedDB, cache: seccionCache, sw: seccionServiceWorkers, uso: seccionUso };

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
  return { cargar, seccion: () => actual };
}
