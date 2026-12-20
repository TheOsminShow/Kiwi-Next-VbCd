// Panel Fuentes (como "Sources" de DevTools): archivos de la pagina, scripts en
// linea y eval, y un visor con colores, numeros de linea, busqueda y Formatear.
import { enviar } from './cdp.js';
import { el, bytes } from './ui.js';
import { lenguajeDe } from './lexico.js';
import { formatear } from './formatear.js';
import { resaltar, LIMITE_COLORES } from './resaltar.js';

const FILTROS = [['todo', 'Todo'], ['doc', 'Documentos'], ['js', 'Scripts'], ['css', 'Estilos'],
  ['img', 'Imágenes'], ['tipo', 'Tipografías'], ['otro', 'Otros']];
const GRUPO = { Document: 'doc', Script: 'js', Stylesheet: 'css', Image: 'img', Font: 'tipo' };
const ETIQUETA = { Document: 'HTML', Script: 'JS', Stylesheet: 'CSS', Image: 'Imagen', Font: 'Tipografía',
  Media: 'Media', Manifest: 'Manifiesto', TextTrack: 'Subtítulos', Other: 'Otro' };
const ETIQUETA_LENGUAJE = { js: 'JS', json: 'JSON', css: 'CSS', html: 'HTML', texto: 'Texto' };
const MAX_SCRIPTS = 2000;     // scripts en linea/eval que se guardan
const MAX_RESALTADOS = 3000;  // coincidencias pintadas a la vez
const MAX_COINCIDENCIAS = 10000;
const hayResaltado = typeof Highlight === 'function' && typeof CSS !== 'undefined' && !!CSS.highlights;

function partesDe(url) {
  try {
    const u = new URL(url);
    const segmentos = u.pathname.split('/');
    const ultimo = segmentos.pop();
    return {
      host: u.host || u.protocol,
      nombre: (ultimo || (u.protocol.startsWith('http') ? '(índice)' : url.slice(0, 60))) + (u.search.length > 1 ? u.search.slice(0, 50) : ''),
      ruta: segmentos.join('/') + '/',
    };
  } catch (e) {
    return { host: 'otros', nombre: String(url).slice(0, 80) || '(sin nombre)', ruta: '' };
  }
}

function nombreDescarga(a, lenguaje) {
  if (a.scriptId) return (a.enLinea ? 'script-en-linea-' + (a.linea + 1) : 'eval-' + a.scriptId) + '.js';
  try {
    const u = new URL(a.url);
    const ultimo = decodeURIComponent(u.pathname.split('/').pop() || '');
    if (ultimo) return ultimo.replace(/[\\/:*?"<>|]/g, '_');
  } catch (e) {
    // url rara: se usa un nombre generico.
  }
  return 'archivo.' + ({ html: 'html', css: 'css', js: 'js', json: 'json' }[lenguaje] || 'txt');
}

function bytesDeBase64(b64) {
  const bin = atob(b64);
  const datos = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) datos[i] = bin.charCodeAt(i);
  return datos;
}
function base64DeBytes(datos) {
  let bin = '';
  for (let i = 0; i < datos.length; i += 0x8000) bin += String.fromCharCode(...datos.subarray(i, i + 0x8000));
  return btoa(bin);
}
const MAX_DESCARGA = 50 * 1024 * 1024;
const AVISO_COPIA = 'Chromium no guardó este archivo (el sitio lo pide así), así que se descargó otra vez: puede no ser idéntico al que cargó la página.';

// idDeRed(url): requestId que vio la pestana Red para esa url (si lo hay).
export function crearPanelFuentes({ tabId, contenedor, avisar, idDeRed = () => null }) {
  let filtro = 'todo';
  let archivos = [];
  const scripts = new Map(); // scriptId -> script en linea / eval
  const idsDeRed = new Map(); // url -> requestId (respuestas que vio la pestana Red)
  let depurador = false;
  let vista = 'lista';
  let scrollLista = 0;
  let pintadoPendiente = false;

  // Visor
  let abierto = null;      // { ...archivo, texto, base64, lenguaje, formateadoTexto }
  let formateado = false;
  let mostrado = '';       // texto que se ve (con saltos \n)
  let nodos = [];
  let inicios = [];
  let coincidencias = [];
  let actual = -1;

  // ---------- Estructura ----------
  const chips = el('div', { clase: 'chips', role: 'tablist', 'aria-label': 'Tipos de archivo' });
  const buscarArchivo = el('input', { type: 'search', clase: 'campo', id: 'buscar-archivo', placeholder: 'Buscar archivo', 'aria-label': 'Buscar archivo' });
  const resumen = el('p', { clase: 'meta', id: 'fuentes-resumen' });
  const lista = el('div', { id: 'archivos', 'aria-live': 'polite' });
  const panelLista = el('div', { id: 'fuentes-lista' },
    el('div', { clase: 'encabezado' }, el('h3', { texto: 'Archivos de la página' }),
      el('div', { clase: 'botones' }, el('button', { clase: 'boton', texto: 'Actualizar', 'data-accion': 'actualizar', onclick: () => cargar() }))),
    chips, buscarArchivo, resumen, lista);

  const tituloVisor = el('h3', { id: 'visor-nombre' });
  const metaVisor = el('p', { clase: 'meta', id: 'visor-meta' });
  const pista = el('p', { clase: 'pista', id: 'visor-pista' });
  const botonFormatear = el('button', { clase: 'boton', id: 'formatear', 'aria-pressed': 'false', texto: '{ } Formatear', onclick: () => alternarFormato() });
  const botonCopiar = el('button', { clase: 'boton', id: 'copiar', texto: 'Copiar', onclick: () => copiar() });
  const botonDescargar = el('button', { clase: 'boton', id: 'descargar', texto: 'Descargar', onclick: () => descargar() });
  const vistaPrevia = el('div', { id: 'vista-previa' });
  const numeros = el('pre', { clase: 'numeros', 'aria-hidden': 'true' });
  const codigo = el('code', { id: 'codigo-texto' });
  const marcoCodigo = el('div', { clase: 'codigo', id: 'codigo', tabindex: '0', 'aria-label': 'Contenido del archivo' },
    numeros, el('pre', { clase: 'texto' }, codigo));
  const buscarTexto = el('input', { type: 'search', clase: 'campo', id: 'buscar-texto', placeholder: 'Buscar en el archivo', 'aria-label': 'Buscar en el archivo' });
  const contador = el('span', { clase: 'contador', id: 'contador', texto: '' });
  const barraBuscar = el('div', { clase: 'visor-buscar' }, buscarTexto, contador,
    el('button', { clase: 'boton chico', id: 'anterior', texto: '↑', 'aria-label': 'Coincidencia anterior', onclick: () => mover(-1) }),
    el('button', { clase: 'boton chico', id: 'siguiente', texto: '↓', 'aria-label': 'Coincidencia siguiente', onclick: () => mover(1) }));
  const panelVisor = el('div', { id: 'fuentes-visor', hidden: true },
    el('button', { clase: 'boton', id: 'volver', texto: '← Archivos', onclick: () => cerrarVisor() }),
    el('div', { clase: 'visor-titulo' }, tituloVisor, metaVisor),
    el('div', { clase: 'botones' }, botonFormatear, botonCopiar, botonDescargar),
    pista, vistaPrevia, marcoCodigo, barraBuscar);
  contenedor.replaceChildren(panelLista, panelVisor);

  // ---------- Lista ----------
  async function activarDepurador() {
    if (depurador) return;
    await enviar(tabId, 'Debugger.enable', {});
    depurador = true;
    // Un "debugger;" en la pagina no debe dejarla detenida.
    await enviar(tabId, 'Debugger.setSkipAllPauses', { skip: true });
  }

  async function leerArbol() {
    const { frameTree } = await enviar(tabId, 'Page.getResourceTree');
    const vistos = new Set();
    const salida = [];
    const agregar = (a) => {
      const clave = a.frameId + ' ' + a.url;
      if (vistos.has(clave) || !a.url || a.url === 'about:blank') return;
      vistos.add(clave);
      salida.push({ ...a, ...partesDe(a.url) });
    };
    (function recorrer(n, nivel) {
      agregar({ url: n.frame.url, tipo: 'Document', mime: n.frame.mimeType, frameId: n.frame.id, marco: nivel > 0 });
      for (const r of n.resources || []) {
        if (!r.failed && !r.canceled) agregar({ url: r.url, tipo: r.type, mime: r.mimeType, frameId: n.frame.id, tamano: r.contentSize });
      }
      for (const h of n.childFrames || []) recorrer(h, nivel + 1);
    })(frameTree, 0);
    return salida;
  }

  function scriptsExtra() {
    const conUrl = new Set(archivos.filter((a) => a.tipo === 'Script').map((a) => a.url));
    const documentos = new Set(archivos.filter((a) => a.tipo === 'Document').map((a) => a.url));
    const salida = [];
    for (const s of scripts.values()) {
      if (s.url && conUrl.has(s.url)) continue;
      const enLinea = !!s.url && documentos.has(s.url);
      const base = s.url ? partesDe(s.url).nombre : '';
      salida.push({
        ...s, enLinea, tipo: 'Script', host: 'Scripts en línea y eval', ruta: s.url,
        nombre: enLinea ? `${base} · en línea, línea ${s.linea + 1}` : (s.url ? base + ' (sourceURL)' : 'eval · VM' + s.scriptId),
      });
    }
    return salida;
  }

  function coincide(a, texto) {
    if (filtro !== 'todo' && (GRUPO[a.tipo] || 'otro') !== filtro) return false;
    return !texto || (a.url + ' ' + a.nombre).toLowerCase().includes(texto);
  }

  function itemArchivo(a) {
    const datos = [a.enLinea ? 'JS en línea' : (a.scriptId ? 'eval' : ETIQUETA[a.tipo] || a.tipo), a.marco ? 'iframe' : null,
      a.tamano ? bytes(a.tamano) : null, a.scriptId || a.ruta === '/' ? null : a.ruta].filter(Boolean);
    return el('li', {},
      el('button', { clase: 'archivo', 'data-url': a.url, 'data-script': a.scriptId, title: a.url || a.nombre, onclick: () => abrir(a) },
        el('span', { clase: 'nombre', texto: a.nombre }),
        el('span', { clase: 'datos' }, ...datos.map((d) => el('span', { texto: d })))));
  }

  function pintarLista() {
    pintadoPendiente = false;
    const todos = [...archivos, ...scriptsExtra()];
    const cuenta = { todo: todos.length };
    for (const a of todos) { const g = GRUPO[a.tipo] || 'otro'; cuenta[g] = (cuenta[g] || 0) + 1; }
    chips.replaceChildren(...FILTROS.map(([id, nombre]) => el('button', {
      clase: 'chip', role: 'tab', 'aria-selected': String(id === filtro), 'data-filtro': id,
      texto: `${nombre} ${cuenta[id] || 0}`, onclick: () => { filtro = id; pintarLista(); },
    })));
    const texto = buscarArchivo.value.trim().toLowerCase();
    const visibles = todos.filter((a) => coincide(a, texto));
    const extra = visibles.filter((a) => a.scriptId);
    const normales = visibles.filter((a) => !a.scriptId);
    resumen.textContent = `${visibles.length} de ${todos.length} archivos`;
    if (!visibles.length) {
      lista.replaceChildren(el('p', { clase: 'vacio', texto: todos.length ? 'Ningún archivo coincide.' : 'La página aún no tiene archivos. Toca Actualizar.' }));
      return;
    }
    // Agrupados por servidor: primero el de la pagina.
    const principal = archivos.length ? archivos[0].host : '';
    const grupos = new Map();
    for (const a of normales) {
      if (!grupos.has(a.host)) grupos.set(a.host, []);
      grupos.get(a.host).push(a);
    }
    const orden = [...grupos.keys()].sort((x, y) => (x === principal ? -1 : y === principal ? 1 : x.localeCompare(y)));
    const orden2 = ['Document', 'Script', 'Stylesheet', 'Image', 'Font'];
    const peso = (a) => { const i = orden2.indexOf(a.tipo); return i < 0 ? orden2.length : i; };
    const bloques = [];
    for (const host of orden) {
      const items = grupos.get(host).sort((x, y) => peso(x) - peso(y) || x.nombre.localeCompare(y.nombre));
      bloques.push(el('h4', { clase: 'grupo', texto: `${host} (${items.length})` }), el('ul', { clase: 'archivos' }, ...items.map(itemArchivo)));
    }
    if (extra.length) {
      const mostrados = extra.slice(0, 300);
      bloques.push(el('h4', { clase: 'grupo', texto: `Scripts en línea y eval (${extra.length})` }),
        el('ul', { clase: 'archivos', id: 'scripts-extra' }, ...mostrados.map(itemArchivo)));
      if (extra.length > mostrados.length) bloques.push(el('p', { clase: 'meta', texto: `Se muestran 300. Usa el buscador para encontrar el resto.` }));
    }
    lista.replaceChildren(...bloques);
  }
  const programarLista = () => {
    if (pintadoPendiente || vista !== 'lista' || contenedor.hidden) return;
    pintadoPendiente = true;
    setTimeout(pintarLista, 250);
  };

  async function cargar() {
    try {
      try {
        await activarDepurador();
      } catch (e) {
        // Sin el dominio Debugger solo faltan los scripts en linea y eval.
      }
      archivos = await leerArbol();
      pintarLista();
    } catch (e) {
      avisar('No se pudo leer los archivos: ' + e.message + '. Toca "Recargar la página" en Red para volver a conectar.', true);
    }
  }

  // ---------- Visor ----------
  // Pide el archivo otra vez al servidor, como Chromium (con las cookies del marco, sin CORS).
  async function descargarDeNuevo(a) {
    const { resource } = await enviar(tabId, 'Network.loadNetworkResource', {
      frameId: a.frameId, url: a.url, options: { disableCache: false, includeCredentials: true },
    });
    if (!resource.success || !resource.stream) throw new Error(resource.netErrorName || 'HTTP ' + resource.httpStatusCode);
    const partes = [];
    let total = 0;
    try {
      for (;;) {
        const c = await enviar(tabId, 'IO.read', { handle: resource.stream, size: 1 << 20 });
        const b = c.base64Encoded ? bytesDeBase64(c.data) : new TextEncoder().encode(c.data);
        partes.push(b);
        total += b.length;
        if (c.eof) break;
        if (total > MAX_DESCARGA) throw new Error('el archivo pasa de 50 MB');
      }
    } finally {
      enviar(tabId, 'IO.close', { handle: resource.stream }).catch(() => {});
    }
    const datos = new Uint8Array(total);
    let pos = 0;
    for (const b of partes) { datos.set(b, pos); pos += b.length; }
    const cabeceras = resource.headers || {};
    const clave = Object.keys(cabeceras).find((k) => k.toLowerCase() === 'content-type');
    const tipo = ((clave && cabeceras[clave]) || a.mime || '').toLowerCase();
    const esTexto = ['Document', 'Script', 'Stylesheet'].includes(a.tipo) || /^text\/|json|javascript|ecmascript|xml|svg|css|html/.test(tipo);
    if (!esTexto) return { texto: base64DeBytes(datos), base64: true, copia: true };
    const charset = (/charset=([^;]+)/.exec(tipo) || [])[1];
    let decodificador;
    try { decodificador = new TextDecoder((charset || 'utf-8').trim()); } catch (e) { decodificador = new TextDecoder(); }
    return { texto: decodificador.decode(datos), base64: false, copia: true };
  }

  async function leerContenido(a) {
    if (a.scriptId) {
      const r = await enviar(tabId, 'Debugger.getScriptSource', { scriptId: a.scriptId });
      return { texto: r.scriptSource || '', base64: false };
    }
    try {
      const r = await enviar(tabId, 'Page.getResourceContent', { frameId: a.frameId, url: a.url });
      return { texto: r.content || '', base64: !!r.base64Encoded };
    } catch (e) {
      // Chromium no lo guardo (por ejemplo "Cache-Control: no-store").
    }
    const requestId = idsDeRed.get(a.url) || idDeRed(a.url);
    if (requestId) {
      try {
        const r = await enviar(tabId, 'Network.getResponseBody', { requestId });
        return { texto: r.body || '', base64: !!r.base64Encoded };
      } catch (e) {
        // La respuesta ya salio del bufer de Red.
      }
    }
    return descargarDeNuevo(a);
  }

  async function abrir(a) {
    scrollLista = window.scrollY;
    vista = 'visor';
    panelLista.hidden = true;
    panelVisor.hidden = false;
    abierto = { ...a };
    formateado = false;
    tituloVisor.textContent = a.nombre;
    metaVisor.textContent = 'Cargando...';
    pista.textContent = '';
    vistaPrevia.replaceChildren();
    mostrarTexto('', 'texto');
    window.scrollTo(0, 0);
    try {
      let { texto, base64, copia } = await leerContenido(a);
      if (abierto.url !== a.url || abierto.scriptId !== a.scriptId) return; // se abrio otro mientras tanto
      // SVG, JSON y otros textos pueden llegar en base64: se muestran como texto.
      if (base64 && /svg|xml|json|javascript|ecmascript|css|^text\//.test(a.mime || '')) {
        try { texto = new TextDecoder('utf-8', { fatal: true }).decode(bytesDeBase64(texto)); base64 = false; } catch (e) { /* era binario */ }
      }
      Object.assign(abierto, { texto, base64, copia: !!copia, lenguaje: a.scriptId ? 'js' : lenguajeDe(a.url, a.tipo, a.mime), formateadoTexto: null });
      await pintarVisor();
    } catch (e) {
      metaVisor.textContent = 'No se pudo leer: ' + e.message;
    }
  }

  async function pintarVisor() {
    const a = abierto;
    const tamano = a.base64 ? Math.floor(a.texto.length * 3 / 4) - (a.texto.match(/=*$/)[0].length) : new Blob([a.texto]).size;
    const esImagen = a.tipo === 'Image' || /^image\//.test(a.mime || '');
    const esFuente = a.tipo === 'Font' || /font/.test(a.mime || '');
    vistaPrevia.replaceChildren();
    if (esImagen) {
      const src = a.base64 ? `data:${a.mime || 'image/png'};base64,${a.texto}` : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(a.texto);
      const dimensiones = el('p', { clase: 'meta', id: 'imagen-medidas' });
      const img = el('img', { clase: 'imagen', id: 'imagen', alt: a.nombre, src });
      img.addEventListener('load', () => { dimensiones.textContent = `${img.naturalWidth} × ${img.naturalHeight} px`; });
      vistaPrevia.append(el('div', { clase: 'marco-imagen' }, img), dimensiones);
    } else if (esFuente && a.base64) {
      try {
        const familia = 'kiwi-vista-' + Math.random().toString(36).slice(2);
        const cara = new FontFace(familia, bytesDeBase64(a.texto));
        await cara.load();
        document.fonts.add(cara);
        const muestra = el('p', { clase: 'muestra-fuente', id: 'muestra-fuente', texto: 'El veloz murciélago hindú comía feliz cardillo y kiwi. 0123456789' });
        muestra.style.fontFamily = `"${familia}"`;
        vistaPrevia.append(muestra);
      } catch (e) {
        vistaPrevia.append(el('p', { clase: 'meta', texto: 'No se pudo mostrar la tipografía.' }));
      }
    }
    botonFormatear.disabled = a.base64 || a.lenguaje === 'texto';
    botonFormatear.setAttribute('aria-pressed', String(formateado));
    if (a.base64) {
      marcoCodigo.hidden = true;
      barraBuscar.hidden = true;
      metaVisor.textContent = `${ETIQUETA[a.tipo] || a.mime || 'Archivo'} · ${bytes(tamano)}`;
      if (!esImagen && !esFuente) pista.textContent = 'Archivo binario. Toca Descargar para guardarlo.';
      if (a.copia) pista.textContent = AVISO_COPIA + ' ' + pista.textContent;
      return;
    }
    marcoCodigo.hidden = false;
    barraBuscar.hidden = false;
    const texto = formateado ? a.formateadoTexto : a.texto;
    const lineas = mostrarTexto(texto, a.lenguaje);
    metaVisor.textContent = `${ETIQUETA_LENGUAJE[a.lenguaje]} · ${bytes(tamano)} · ${lineas} líneas` + (formateado ? ' · formateado' : '');
    const largas = a.texto.length > 2000 && a.texto.length / Math.max(1, a.texto.split('\n').length) > 300;
    pista.textContent = !formateado && largas && a.lenguaje !== 'texto' ? 'Parece minificado: toca "{ } Formatear" para leerlo mejor.' : '';
    if (texto.length > LIMITE_COLORES) pista.textContent += ' Archivo grande: se muestra sin colores.';
    if (a.copia) pista.textContent = AVISO_COPIA + ' ' + pista.textContent;
  }

  function mostrarTexto(texto, lenguaje) {
    mostrado = texto.replace(/\r\n?/g, '\n').replace(/\0/g, '\uFFFD');
    let lineas = 1;
    for (let i = mostrado.indexOf('\n'); i >= 0; i = mostrado.indexOf('\n', i + 1)) lineas++;
    if (mostrado.endsWith('\n') && lineas > 1) lineas--;
    const n = [];
    for (let i = 1; i <= lineas; i++) n.push(i);
    numeros.textContent = n.join('\n');
    if (mostrado.length > LIMITE_COLORES || lenguaje === 'texto') codigo.textContent = mostrado;
    else codigo.innerHTML = resaltar(mostrado, lenguaje); // todo el texto va escapado (resaltar.js)
    indexar();
    buscar();
    return lineas;
  }

  function alternarFormato() {
    if (!abierto || abierto.base64) return;
    if (!formateado && abierto.formateadoTexto === null) {
      const t0 = performance.now();
      try {
        abierto.formateadoTexto = formatear(abierto.texto, abierto.lenguaje);
      } catch (e) {
        avisar('No se pudo formatear: ' + e.message, true);
        return;
      }
      abierto.msFormato = Math.round(performance.now() - t0);
    }
    formateado = !formateado;
    pintarVisor();
  }

  function textoParaGuardar() {
    return formateado ? abierto.formateadoTexto : abierto.texto;
  }

  async function copiar() {
    if (!abierto || abierto.texto === undefined) return;
    const texto = abierto.base64 ? abierto.texto : textoParaGuardar();
    try {
      await navigator.clipboard.writeText(texto);
    } catch (e) {
      const area = el('textarea', { clase: 'oculto' });
      area.value = texto;
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    avisar(abierto.base64 ? 'Copiado en base64.' : 'Copiado al portapapeles.');
  }

  function descargar() {
    if (!abierto || abierto.texto === undefined) return;
    const tipo = (abierto.mime || 'text/plain') + (abierto.base64 ? '' : ';charset=utf-8');
    const blob = new Blob([abierto.base64 ? bytesDeBase64(abierto.texto) : textoParaGuardar()], { type: tipo });
    const url = URL.createObjectURL(blob);
    const enlace = el('a', { href: url, download: nombreDescarga(abierto, abierto.lenguaje), clase: 'oculto' });
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    avisar('Descarga iniciada: ' + enlace.download);
  }

  function cerrarVisor() {
    vista = 'lista';
    abierto = null;
    panelVisor.hidden = true;
    panelLista.hidden = false;
    if (hayResaltado) { CSS.highlights.delete('kiwi-coincidencias'); CSS.highlights.delete('kiwi-actual'); }
    pintarLista();
    window.scrollTo(0, scrollLista);
  }

  // ---------- Busqueda dentro del archivo ----------
  function indexar() {
    nodos = [];
    inicios = [];
    let pos = 0;
    const w = document.createTreeWalker(codigo, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { nodos.push(n); inicios.push(pos); pos += n.length; }
  }
  function punto(offset) {
    let bajo = 0;
    let alto = inicios.length - 1;
    while (bajo < alto) {
      const medio = (bajo + alto + 1) >> 1;
      if (inicios[medio] <= offset) bajo = medio; else alto = medio - 1;
    }
    return [nodos[bajo], offset - inicios[bajo]];
  }
  function rango(inicio, fin) {
    const r = new Range();
    const [a, ao] = punto(inicio);
    const [b, bo] = punto(fin);
    r.setStart(a, ao);
    r.setEnd(b, bo);
    return r;
  }
  function buscar() {
    const consulta = buscarTexto.value;
    coincidencias = [];
    actual = -1;
    if (consulta && nodos.length) {
      const base = mostrado.toLowerCase();
      const q = consulta.toLowerCase();
      for (let i = base.indexOf(q); i >= 0 && coincidencias.length < MAX_COINCIDENCIAS; i = base.indexOf(q, i + q.length)) coincidencias.push(i);
      if (coincidencias.length) actual = 0;
    }
    if (hayResaltado) {
      const largo = consulta.length;
      CSS.highlights.set('kiwi-coincidencias', new Highlight(...coincidencias.slice(0, MAX_RESALTADOS).map((i) => rango(i, i + largo))));
    }
    enfocar(false);
  }
  function enfocar(desplazar = true) {
    contador.textContent = buscarTexto.value ? (coincidencias.length ? `${actual + 1}/${coincidencias.length}${coincidencias.length >= MAX_COINCIDENCIAS ? '+' : ''}` : '0/0') : '';
    if (actual < 0) { if (hayResaltado) CSS.highlights.delete('kiwi-actual'); return; }
    const r = rango(coincidencias[actual], coincidencias[actual] + buscarTexto.value.length);
    if (hayResaltado) CSS.highlights.set('kiwi-actual', new Highlight(r));
    if (!desplazar) return;
    const caja = r.getBoundingClientRect();
    const marco = marcoCodigo.getBoundingClientRect();
    marcoCodigo.scrollLeft += caja.left - marco.left - marcoCodigo.clientWidth / 3;
    window.scrollBy({ top: caja.top - window.innerHeight / 3 });
  }
  function mover(paso) {
    if (!coincidencias.length) return;
    actual = (actual + paso + coincidencias.length) % coincidencias.length;
    enfocar(true);
  }
  let relojBusqueda;
  buscarTexto.addEventListener('input', () => {
    clearTimeout(relojBusqueda);
    relojBusqueda = setTimeout(() => { buscar(); enfocar(true); }, 150);
  });
  buscarTexto.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); clearTimeout(relojBusqueda); if (actual < 0) buscar(); mover(ev.shiftKey ? -1 : 1); }
  });
  buscarArchivo.addEventListener('input', () => pintarLista());

  // ---------- Eventos de la pagina ----------
  chrome.debugger.onEvent.addListener((fuente, metodo, p) => {
    if (fuente.tabId !== tabId) return;
    if (metodo === 'Debugger.scriptParsed') {
      const aux = p.executionContextAuxData || {};
      // Solo el mundo de la pagina: los scripts de extensiones viven en mundos aislados.
      if (aux.isDefault === false || p.scriptLanguage === 'WebAssembly' || scripts.size >= MAX_SCRIPTS) return;
      if (/^(chrome|chrome-extension|devtools|extensions):/.test(p.url || '')) return;
      scripts.set(p.scriptId, { scriptId: p.scriptId, url: p.url || '', linea: p.startLine || 0, frameId: aux.frameId, tamano: p.length });
      programarLista();
    } else if (metodo === 'Network.responseReceived') {
      idsDeRed.delete(p.response.url);
      idsDeRed.set(p.response.url, p.requestId);
      if (idsDeRed.size > 1000) idsDeRed.delete(idsDeRed.keys().next().value);
    } else if (metodo === 'Debugger.paused') {
      enviar(tabId, 'Debugger.resume').catch(() => {});
    } else if (metodo === 'Page.frameNavigated') {
      for (const [id, s] of scripts) if (!p.frame.parentId || s.frameId === p.frame.id) scripts.delete(id);
    } else if (metodo === 'Page.loadEventFired') {
      if (!contenedor.hidden && vista === 'lista') cargar();
    }
  });
  chrome.debugger.onDetach.addListener((fuente) => { if (fuente.tabId === tabId) depurador = false; });

  return {
    cargar,
    abrir,
    estado: () => ({ archivos, scripts: scriptsExtra(), vista, mostrado, formateado, coincidencias: coincidencias.length, actual, abierto }),
  };
}
