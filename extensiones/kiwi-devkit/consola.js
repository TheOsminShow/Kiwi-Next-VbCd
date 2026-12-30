// Panel Consola (como la pestana Console de DevTools): registros de la pagina,
// errores, excepciones y un REPL para ejecutar JavaScript en la pagina.
import { enviar, enviarA } from './cdp.js';
import { el, botonIcono, ponerPestanas } from './ui.js';

const MAX = 1000;          // registros guardados
const MAX_TEXTO = 4000;    // lo que se pinta de un texto larguisimo
const FILTROS = [['todo', 'Todo'], ['log', 'Registro'], ['aviso', 'Avisos'], ['error', 'Errores']];
const TIPOS_TECLAS = ['(', ')', '[', ']', '{', '}', "'", '"', '`', '.', ';', '=>', '?.'];

function textoDeArg(a) {
  if (!a) return '';
  if (a.type === 'string') return a.value;
  if (a.type === 'undefined') return 'undefined';
  if (a.type === 'object' && a.subtype === 'null') return 'null';
  if ('value' in a && a.value !== undefined) return String(a.value);
  if (a.unserializableValue !== undefined) return String(a.unserializableValue);
  return a.description !== undefined ? String(a.description) : (a.className || a.type || '');
}

function claseDeArg(a) {
  if (!a) return '';
  if (a.type === 'string') return 's-ca';
  if (a.type === 'number' || a.type === 'bigint') return 's-nu';
  if (a.type === 'boolean') return 's-pc';
  if (a.type === 'undefined' || (a.type === 'object' && a.subtype === 'null')) return 's-pr';
  if (a.type === 'function') return 's-fn';
  if (a.type === 'symbol') return 's-at';
  return '';
}

function recortar(s) {
  return s.length > MAX_TEXTO ? s.slice(0, MAX_TEXTO) + `… (${s.length - MAX_TEXTO} más)` : s;
}

// Resumen corto de un objeto usando su preview (lo que DevTools pinta antes de desplegarlo).
function previaTexto(a) {
  const p = a.preview;
  if (!p) return null;
  const valor = (x) => {
    if (!x) return '';
    if (x.type === 'string') return "'" + x.value + "'";
    if (x.type === 'object') return x.subtype === 'null' ? 'null' : (x.description || x.value || 'Object');
    if (x.type === 'undefined') return 'undefined';
    if (x.type === 'function') return 'ƒ';
    if ('value' in x && x.value !== undefined) return String(x.value);
    return x.unserializableValue !== undefined ? String(x.unserializableValue) : x.type;
  };
  let dentro = '';
  if (Array.isArray(p.properties)) {
    dentro = p.properties
      .filter((x) => !(p.subtype === 'array' && x.name === 'length'))
      .map((x) => (p.subtype === 'array' || /^\d+$/.test(x.name) ? '' : x.name + ': ') + valor(x))
      .join(', ');
  } else if (Array.isArray(p.entries)) {
    dentro = p.entries
      .map((x) => (p.subtype === 'map' ? valor(x.key) + ' => ' + valor(x.value) : valor(x.value)))
      .join(', ');
  }
  if (!dentro && !p.overflow) return a.description || null;
  const abre = { array: '[', map: 'Map {', set: 'Set {', weakmap: 'WeakMap {', weakset: 'WeakSet {' }[p.subtype] || '{';
  const cierra = { array: ']', map: '}', set: '}', weakmap: '}', weakset: '}' }[p.subtype] || '}';
  const prefijo = p.subtype === 'array' ? (a.description || 'Array') + ' ' : (a.description ? a.description + ' ' : '');
  return recortar(prefijo + abre + dentro + (p.overflow ? ', …' : '') + cierra);
}

// marcos(): sesiones de los iframes de otros sitios. Cada uno guarda sus propios objetos y avisa por su lado.
export function crearPanelConsola({ tabId, contenedor, avisar, marcos = () => [] }) {
  let entradas = [];
  let secuencia = 0;
  let filtro = 'todo';
  let buscado = '';
  let conservar = false;
  let profundidad = 0;
  let activa = false; // se enciende la primera vez que se abre la pestana

  // ---------- Estructura ----------
  const chips = el('div', { clase: 'chips', id: 'consola-filtros', role: 'tablist', 'aria-label': 'Nivel de los registros' });
  const buscar = el('input', { type: 'search', clase: 'campo', id: 'consola-buscar', placeholder: 'Filtrar registros', 'aria-label': 'Filtrar registros' });
  const checkConservar = el('input', { type: 'checkbox', id: 'consola-conservar' });
  const botonLimpiar = botonIcono('borrar', 'Limpiar', { id: 'consola-limpiar', onclick: () => limpiar() });
  const barra = el('div', { clase: 'consola-buscar-fila' }, buscar,
    el('label', { clase: 'opcion consola-conservar', title: 'Conservar los registros al cambiar de página' }, checkConservar, el('span', { texto: 'Conservar' })),
    botonLimpiar);
  const herramientas = el('div', { clase: 'consola-herramientas' }, chips, barra);

  const registros = el('div', { clase: 'consola-registros', id: 'consola-registros', role: 'log', 'aria-label': 'Registros de la consola' });
  const vacio = el('p', { clase: 'vacio', id: 'consola-vacio', texto: 'Todavía no hay registros.' });

  const teclas = el('div', { clase: 'consola-teclas', 'aria-label': 'Teclas de JavaScript' },
    ...TIPOS_TECLAS.map((t) => el('button', { type: 'button', texto: t, 'aria-label': 'Insertar ' + t, onclick: () => insertar(t) })));
  const entrada = el('textarea', { clase: 'campo', id: 'consola-entrada', rows: '1', spellcheck: 'false',
    autocomplete: 'off', autocapitalize: 'off', placeholder: 'JavaScript para la página. Enter ejecuta.', 'aria-label': 'JavaScript para la página' });
  const ejecutarBtn = el('button', { type: 'submit', clase: 'boton primario-chico', id: 'consola-ejecutar', texto: 'Ejecutar' });
  const formulario = el('form', { clase: 'consola-repl', id: 'consola-form' }, teclas, el('div', { clase: 'consola-linea' }, entrada, ejecutarBtn));

  contenedor.replaceChildren(el('div', { clase: 'consola-panel' }, herramientas, registros, vacio, formulario));

  // ---------- Filtros y pintado ----------
  function cuenta() {
    const c = { todo: entradas.length, log: 0, aviso: 0, error: 0 };
    for (const e of entradas) {
      if (e.nivel === 'log' || e.nivel === 'resultado') c.log++;
      else if (c[e.nivel] !== undefined) c[e.nivel]++;
    }
    return c;
  }

  function pintarChips() {
    const c = cuenta();
    ponerPestanas(chips, ...FILTROS.map(([id, nombre]) => el('button', {
      type: 'button', clase: 'chip', role: 'tab', 'aria-selected': String(id === filtro), 'data-filtro-consola': id,
      texto: `${nombre} ${c[id] || 0}`, onclick: () => { filtro = id; repintar(); },
    })));
  }

  function coincide(e) {
    if (filtro === 'log') { if (e.nivel !== 'log' && e.nivel !== 'resultado') return false; }
    else if (filtro !== 'todo' && e.nivel !== filtro) return false;
    return !buscado || (e.buscar || '').includes(buscado);
  }

  function nodoPrimitivo(a) {
    return el('span', { clase: 'consola-prim ' + claseDeArg(a), texto: recortar(textoDeArg(a)) });
  }

  function nodoObjeto(a, sesion) {
    const boton = el('button', { type: 'button', clase: 'consola-obj', 'aria-expanded': 'false', title: 'Toca para ver su contenido' });
    const resumen = previaTexto(a);
    boton.textContent = resumen !== null ? resumen : recortar(textoDeArg(a) || 'Objeto');
    const hijos = el('span', { clase: 'consola-hijos', hidden: true });
    boton.addEventListener('click', async () => {
      const abierto = boton.getAttribute('aria-expanded') === 'true';
      boton.setAttribute('aria-expanded', String(!abierto));
      hijos.hidden = abierto;
      if (abierto || hijos.dataset.cargado) return;
      hijos.dataset.cargado = '1';
      try {
        const r = await enviarA(tabId, sesion, 'Runtime.getProperties', { objectId: a.objectId, ownProperties: true, generatePreview: true });
        const propiedades = r && (r.result || r.properties) ? (r.result || r.properties) : [];
        if (!propiedades.length) {
          hijos.append(el('span', { clase: 'consola-vacio', texto: '(sin propiedades)' }));
          return;
        }
        for (const p of propiedades) {
          const clave = el('span', { clase: 'consola-clave', texto: p.name + ': ' });
          hijos.append(el('span', { clase: 'consola-prop' }, clave, nodoDeValor(p.value || (p.get ? { type: 'string', value: '(...)' } : null), sesion)));
        }
      } catch (e) {
        hijos.append(el('span', { clase: 'consola-vacio', texto: '(no se pudo leer: el objeto ya no está disponible)' }));
      }
    });
    return el('span', { clase: 'consola-valor' }, boton, hijos);
  }

  function nodoDeValor(a, sesion) {
    if (!a) return el('span', { clase: 'consola-vacio', texto: 'undefined' });
    if (a.objectId && (a.type === 'object' || a.type === 'function')) return nodoObjeto(a, sesion);
    return nodoPrimitivo(a);
  }

  // console.log('%s %d', 'hola', 3): aplica los comodines como DevTools.
  function nodosDeArgs(args, sesion) {
    const nodos = [];
    let resto = args || [];
    const primero = resto[0];
    if (primero && primero.type === 'string' && resto.length > 1 && /%[sdifoOc%]/.test(primero.value)) {
      const fmt = primero.value;
      const re = /%([sdifoOc%])/g;
      let m, ultimo = 0, i = 1, buf = '';
      const vaciar = () => { if (buf) { nodos.push(nodoPrimitivo({ type: 'string', value: buf })); buf = ''; } };
      while ((m = re.exec(fmt))) {
        buf += fmt.slice(ultimo, m.index);
        ultimo = re.lastIndex;
        const t = m[1];
        if (t === '%') { buf += '%'; continue; }
        if (i >= resto.length) { buf += m[0]; continue; }
        const a = resto[i++];
        if (t === 'c') continue; // estilos: no se aplican en el DevKit
        vaciar();
        if (t === 'd' || t === 'i') {
          const n = Number(a.value);
          nodos.push(nodoPrimitivo({ type: 'string', value: String(Number.isFinite(n) ? Math.trunc(n) : textoDeArg(a)) }));
        } else if (t === 'f') {
          nodos.push(nodoPrimitivo({ type: 'string', value: String(Number(a.value)) }));
        } else if (t === 's') {
          nodos.push(nodoPrimitivo({ type: 'string', value: textoDeArg(a) }));
        } else {
          nodos.push(nodoDeValor(a, sesion));
        }
      }
      buf += fmt.slice(ultimo);
      vaciar();
      resto = resto.slice(i);
      if (resto.length) nodos.push(nodoPrimitivo({ type: 'string', value: ' ' }));
    }
    resto.forEach((a, idx) => {
      if (idx > 0) nodos.push(nodoPrimitivo({ type: 'string', value: ' ' }));
      nodos.push(nodoDeValor(a, sesion));
    });
    return nodos;
  }

  function nodoPila(pila) {
    const marcos = (pila && pila.callFrames) || [];
    if (!marcos.length) return null;
    const lista = el('ol');
    for (const f of marcos) {
      const donde = (f.url || '<anónimo>') + ':' + (f.lineNumber + 1) + ':' + (f.columnNumber + 1);
      lista.append(el('li', {}, el('span', { texto: (f.functionName || '(anónima)') + ' ' }), el('span', { clase: 'consola-fuente', texto: donde })));
    }
    return el('details', { clase: 'consola-pila' }, el('summary', { texto: `Pila (${marcos.length})` }), lista);
  }

  function filaEntrada(e) {
    const fila = el('div', { clase: 'consola-fila', 'data-id': e.id, 'data-nivel': e.nivel, 'data-tipo': e.tipo || e.nivel });
    if (e.profundidad) fila.style.paddingLeft = Math.min(e.profundidad, 8) * 12 + 'px';
    const simbolo = { log: '›', aviso: '⚠', error: '✖', resultado: '←', sistema: '—' }[e.nivel] || '›';
    const marca = el('span', { clase: 'consola-marca', 'aria-hidden': 'true', texto: simbolo });
    const cuerpo = el('div', { clase: 'consola-cuerpo' });
    if (e.nivel === 'sistema') {
      cuerpo.append(el('span', { clase: 'consola-sistema', texto: e.texto || '' }));
    } else if (!e.args || !e.args.length) {
      cuerpo.append(el('span', { clase: 'consola-prim', texto: recortar(e.texto || '') }));
    } else {
      cuerpo.append(...nodosDeArgs(e.args, e.sesion));
    }
    if (e.url && e.nivel !== 'sistema') {
      cuerpo.append(el('span', { clase: 'consola-fuente', texto: e.url + (e.linea !== undefined && e.linea !== null ? ':' + (e.linea + 1) : '') }));
    }
    const conPila = e.nivel === 'error' || e.nivel === 'aviso' || e.tipo === 'trace';
    const pila = conPila ? nodoPila(e.pila) : null;
    if (pila) cuerpo.append(pila);
    fila.append(marca, cuerpo);
    return fila;
  }

  // Texto plano de los argumentos, ya con los comodines de console.log aplicados.
  function textoPlanoArgs(args) {
    let resto = args || [];
    const partes = [];
    const primero = resto[0];
    if (primero && primero.type === 'string' && resto.length > 1 && /%[sdifoOc%]/.test(primero.value)) {
      const re = /%([sdifoOc%])/g;
      let m, ultimo = 0, i = 1, buf = '';
      while ((m = re.exec(primero.value))) {
        buf += primero.value.slice(ultimo, m.index);
        ultimo = re.lastIndex;
        const t = m[1];
        if (t === '%') { buf += '%'; continue; }
        if (i >= resto.length) { buf += m[0]; continue; }
        const a = resto[i++];
        if (t === 'c') continue;
        if (t === 'd' || t === 'i') {
          const n = Number(a.value);
          buf += String(Number.isFinite(n) ? Math.trunc(n) : textoDeArg(a));
        } else if (t === 'f') {
          buf += String(Number(a.value));
        } else if (t === 's') {
          buf += textoDeArg(a);
        } else {
          buf += (a && a.type === 'object' && previaTexto(a)) || textoDeArg(a);
        }
      }
      buf += primero.value.slice(ultimo);
      partes.push(buf);
      resto = resto.slice(i);
    }
    for (const a of resto) {
      const previa = a && a.type === 'object' ? previaTexto(a) : null;
      partes.push(previa !== null && previa !== undefined ? previa : textoDeArg(a));
    }
    return partes.join(' ');
  }

  function textoDeEntrada(e) {
    if (e.texto) return e.texto;
    return textoPlanoArgs(e.args || []);
  }

  function repintar() {
    pintarChips();
    const trozo = document.createDocumentFragment();
    let n = 0;
    for (const e of entradas) {
      if (!coincide(e)) continue;
      trozo.append(filaEntrada(e));
      n++;
    }
    registros.replaceChildren(trozo);
    vacio.hidden = n > 0;
    vacio.textContent = entradas.length ? 'Ningún registro coincide.' : 'Todavía no hay registros.';
    registros.scrollTop = 0;
  }

  function actualizarVacio() {
    vacio.hidden = registros.children.length > 0;
    vacio.textContent = entradas.length ? 'Ningún registro coincide.' : 'Todavía no hay registros.';
  }

  function quitarFila(id) {
    const fila = registros.querySelector(`[data-id="${id}"]`);
    if (fila) fila.remove();
  }

  function agregar(datos) {
    const e = { id: ++secuencia, profundidad, ...datos };
    e.nivel = e.nivel || 'log';
    e.buscar = textoDeEntrada(e).toLowerCase();
    entradas.push(e);
    if (entradas.length > MAX) {
      for (let i = 0; i < 100 && entradas.length > MAX; i++) quitarFila(entradas.shift().id);
    }
    pintarChips();
    if (coincide(e)) {
      const abajo = registros.scrollHeight - registros.scrollTop - registros.clientHeight < 64;
      registros.append(filaEntrada(e));
      if (abajo) registros.scrollTop = registros.scrollHeight;
      actualizarVacio();
    } else if (!vacio.hidden) {
      vacio.hidden = registros.children.length > 0;
    }
  }

  function limpiar(avisarCambio = true) {
    entradas = [];
    profundidad = 0;
    registros.replaceChildren();
    pintarChips();
    vacio.hidden = false;
    vacio.textContent = 'Todavía no hay registros.';
    enviar(tabId, 'Runtime.releaseObjectGroup', { objectGroup: 'consola' }).catch(() => {});
    if (avisarCambio) registros.scrollTop = 0;
  }

  // Texto de una excepción del protocolo: "Uncaught Error: x" o "Uncaught (in promise) Error: x".
  function textoDeExcepcion(d) {
    const ex = d && d.exception;
    const desc = ex && ex.description ? String(ex.description) : '';
    const primera = (desc.split('\n')[0] || '').trim();
    const t = d && d.text ? String(d.text).trim() : '';
    if (/^Uncaught/.test(t)) {
      if (!primera || t.includes(primera)) return t;
      return t + ' ' + primera;
    }
    return 'Uncaught ' + (primera || t || 'Error');
  }

  // ---------- Eventos del protocolo ----------
  // sesion: la del iframe de otro sitio que avisa, o nada si es la pagina. Un iframe agrega sus registros,
  // pero no vacia la lista: un anuncio que se recarga o llama a console.clear() borraria lo de la pagina.
  function evento(metodo, p, sesion) {
    if (metodo === 'Runtime.consoleAPICalled') {
      const tipo = p.type || 'log';
      if (tipo === 'clear') { if (!sesion) limpiar(); return; }
      if (tipo === 'endGroup') { profundidad = Math.max(0, profundidad - 1); return; }
      const nivel = tipo === 'warning' ? 'aviso' : (tipo === 'error' || tipo === 'assert') ? 'error'
        : (tipo === 'info' || tipo === 'debug') ? 'log' : 'log';
      if (tipo === 'startGroup' || tipo === 'startGroupCollapsed') {
        agregar({ nivel, tipo, args: p.args || [], pila: p.stackTrace, sesion });
        profundidad++;
        return;
      }
      if (tipo === 'assert') {
        agregar({ nivel: 'error', tipo, args: p.args || [], pila: p.stackTrace, sesion, texto: (p.args && p.args.length) ? '' : 'console.assert falló' });
        return;
      }
      agregar({ nivel, tipo, args: p.args || [], pila: p.stackTrace, sesion });
      return;
    }
    if (metodo === 'Runtime.exceptionThrown') {
      const d = p.exceptionDetails || {};
      agregar({ nivel: 'error', tipo: 'excepcion', args: [], texto: textoDeExcepcion(d), pila: d.stackTrace, url: d.url, linea: d.lineNumber });
      return;
    }
    if (metodo === 'Log.entryAdded') {
      const en = p.entry || {};
      const nivel = en.level === 'error' ? 'error' : en.level === 'warning' ? 'aviso' : 'log';
      agregar({ nivel, tipo: 'log-' + (en.source || 'otro'), args: [], texto: en.text || '', url: en.url, linea: en.lineNumber, pila: en.stackTrace });
      return;
    }
    if (metodo === 'Runtime.executionContextsCleared') {
      if (!conservar && !sesion) limpiar();
      return;
    }
    if (metodo === 'Page.frameNavigated') {
      const f = p && p.frame;
      if (!f || f.parentId) return;
      if (conservar) agregar({ nivel: 'sistema', tipo: 'navegacion', args: [], texto: 'Navegó a ' + (f.url || '(sin url)') });
      return;
    }
  }

  // ---------- REPL ----------
  const historial = [];
  let histPos = 0;
  let borrador = '';
  let ejecutando = false;

  async function evaluar(texto) {
    return evaluarCodigo(texto, true);
  }

  async function evaluarCodigo(texto, mostrarErrorAviso = false) {
    const expr = String(texto === undefined || texto === null ? '' : texto).trim();
    if (!expr) return null;
    let r;
    try {
      r = await enviar(tabId, 'Runtime.evaluate', {
        expression: expr, replMode: true, includeCommandLineAPI: true, awaitPromise: true,
        generatePreview: true, objectGroup: 'consola', userGesture: true,
      });
    } catch (e) {
      const msg = e && e.message ? e.message : String(e);
      agregar({ nivel: 'error', tipo: 'error', args: [], texto: 'No se pudo ejecutar: ' + msg });
      if (mostrarErrorAviso && avisar) avisar('No se pudo ejecutar: ' + msg, true);
      return null;
    }
    // Con replMode, Chromium devuelve la promesa sin esperarla: se espera aparte, como DevTools.
    if (r && !r.exceptionDetails && r.result && r.result.subtype === 'promise' && r.result.objectId) {
      try {
        const esperada = await Promise.race([
          enviar(tabId, 'Runtime.awaitPromise', { promiseObjectId: r.result.objectId, generatePreview: true }),
          new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('tiempo de espera')), 10000)),
        ]);
        if (esperada) r = esperada;
      } catch (e) {
        // Sigue pendiente: se muestra la promesa tal cual.
      }
    }
    if (r && r.exceptionDetails) {
      const d = r.exceptionDetails;
      agregar({ nivel: 'error', tipo: 'eval-error', args: [], texto: textoDeExcepcion(d), pila: d.stackTrace, url: d.url, linea: d.lineNumber });
      return r;
    }
    agregar({ nivel: 'resultado', tipo: 'resultado', args: [r && r.result ? r.result : { type: 'undefined' }] });
    return r;
  }

  async function enviarFormulario() {
    if (ejecutando) return;
    const texto = entrada.value;
    if (!texto.trim()) return;
    historial.push(texto);
    histPos = historial.length;
    borrador = '';
    entrada.value = '';
    ajustarAlto();
    ejecutando = true;
    ejecutarBtn.disabled = true;
    try {
      await evaluarCodigo(texto, true);
    } finally {
      ejecutando = false;
      ejecutarBtn.disabled = false;
    }
  }

  function ajustarAlto() {
    entrada.style.height = 'auto';
    entrada.style.height = Math.min(entrada.scrollHeight, 140) + 'px';
  }

  function insertar(texto) {
    const ini = entrada.selectionStart === null || entrada.selectionStart === undefined ? entrada.value.length : entrada.selectionStart;
    const fin = entrada.selectionEnd === null || entrada.selectionEnd === undefined ? ini : entrada.selectionEnd;
    entrada.setRangeText(texto, ini, fin, 'end');
    entrada.dispatchEvent(new Event('input', { bubbles: true }));
    entrada.focus();
  }

  entrada.addEventListener('input', ajustarAlto);
  formulario.addEventListener('submit', (ev) => { ev.preventDefault(); enviarFormulario(); });
  entrada.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault();
      enviarFormulario();
      return;
    }
    if ((ev.key === 'ArrowUp' || ev.key === 'ArrowDown') && !ev.shiftKey) {
      const inicio = entrada.selectionStart, fin = entrada.selectionEnd;
      if (inicio !== fin) return;
      const multilinea = entrada.value.includes('\n');
      const alFinal = () => setTimeout(() => { const n = entrada.value.length; entrada.setSelectionRange(n, n); }, 0);
      if (ev.key === 'ArrowUp') {
        if (multilinea && inicio !== 0) return;
        if (histPos === historial.length) borrador = entrada.value;
        if (histPos > 0) {
          histPos--;
          entrada.value = historial[histPos];
          ajustarAlto();
          ev.preventDefault();
          alFinal();
        }
      } else if (histPos < historial.length) {
        if (multilinea && fin !== entrada.value.length) return;
        histPos++;
        entrada.value = histPos === historial.length ? borrador : historial[histPos];
        ajustarAlto();
        ev.preventDefault();
        alFinal();
      }
    }
  });
  buscar.addEventListener('input', () => { buscado = buscar.value.trim().toLowerCase(); repintar(); });
  checkConservar.addEventListener('change', () => { conservar = checkConservar.checked; });

  // ---------- API ----------
  // Encenderla cuesta: Chromium prepara cada registro para mandarlo, y una pagina que escribe mucho tarda
  // de 3 a 4 veces mas en hacerlo. Por eso no se enciende con el DevKit, sino al abrir su pestana. No se
  // pierde nada: Chromium guarda los ultimos registros de la pagina y los manda al encenderla.
  async function encenderEn(sesion) {
    await enviarA(tabId, sesion, 'Runtime.enable');
    try { await enviarA(tabId, sesion, 'Log.enable'); } catch (e) { /* sin Log.enable igual hay registros de consola */ }
  }

  // Tambien se llama al volver a conectar. Si la pestana no se ha abierto, no hace nada.
  async function encender() {
    if (!activa) return;
    await encenderEn();
    await Promise.all(marcos().map((s) => encenderMarco(s)));
  }

  async function encenderMarco(sesion) {
    if (!activa) return;
    try { await encenderEn(sesion); } catch (e) { /* el iframe se cerro antes de tiempo */ }
  }

  async function mostrar() {
    registros.scrollTop = registros.scrollHeight;
    if (activa) return;
    activa = true;
    try {
      await encender();
    } catch (e) {
      avisar('No se pudo leer la consola: ' + e.message, true);
    }
  }

  function estado() {
    return {
      total: entradas.length, filtro, texto: buscado, conservar, activa,
      visibles: registros.children.length,
      entradas: entradas.map((e) => ({ nivel: e.nivel, tipo: e.tipo, texto: textoDeEntrada(e), profundidad: e.profundidad })),
    };
  }

  pintarChips();
  vacio.hidden = false;

  return { evento, encender, encenderMarco, mostrar, limpiar, evaluar, estado, contenedor: registros, entrada };
}
