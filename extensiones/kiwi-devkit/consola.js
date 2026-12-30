// Panel Consola (como la pestana Console de DevTools): registros de la pagina,
// errores, excepciones y un REPL para ejecutar JavaScript en la pagina.
import { enviar, enviarA } from './cdp.js';
import { el, botonIcono, enfocarPestana } from './ui.js';

const MAX = 1000;          // registros guardados
const MAX_TEXTO = 4000;    // lo que se pinta de un texto larguisimo
const TROZO = 100;         // propiedades que se pintan de una vez al abrir un objeto
const ESPERA = 1000;       // ms antes de avisar que lo ejecutado sigue en espera
// Lo que Chromium guarda por dentro de cada objeto y aqui solo estorba.
const INTERNAS_SIN_USO = ['[[Prototype]]', '[[Scopes]]', '[[FunctionLocation]]'];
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

// Un valor dentro del resumen. Las propiedades traen "value"; las entradas de Map y Set, "description".
function valorPrevio(x) {
  if (!x) return '';
  const v = x.value !== undefined ? x.value : x.description;
  if (x.type === 'string') return "'" + v + "'";
  if (x.type === 'function') return 'ƒ';
  if (x.type === 'accessor') return '(...)';
  if (x.subtype === 'null') return 'null';
  if (x.type === 'object') return (Array.isArray(x.properties) && cuerpoPrevio(x)) || v || 'Object';
  return v !== undefined ? String(v) : x.type;
}

// Lo de adentro del resumen, ya con sus llaves: "{a: 1}", "[1, 2]", "{'clave' => 5}". Nada si no hay que mostrar.
function cuerpoPrevio(p) {
  const lista = p.subtype === 'array' || p.subtype === 'typedarray';
  const partes = [];
  if (Array.isArray(p.entries)) {
    for (const x of p.entries) partes.push(x.key ? valorPrevio(x.key) + ' => ' + valorPrevio(x.value) : valorPrevio(x.value));
  } else {
    let sigue = 0;
    for (const x of p.properties || []) {
      const indice = lista && /^\d+$/.test(x.name);
      if (indice) {
        const huecos = Number(x.name) - sigue;
        if (huecos > 0) partes.push(huecos === 1 ? 'vacío' : 'vacío × ' + huecos);
        sigue = Number(x.name) + 1;
      } else if (p.subtype === 'typedarray' || p.subtype === 'map' || p.subtype === 'set'
        || (p.subtype === 'error' && (x.name === 'stack' || x.name === 'message'))) {
        continue; // ya lo dice su nombre: "Map(2)", "Uint8Array(3)", "Error: ..."
      }
      partes.push((indice ? '' : x.name + ': ') + valorPrevio(x));
    }
  }
  if (!partes.length) return null;
  const dentro = partes.join(', ') + (p.overflow && partes[partes.length - 1] !== '…' ? ', …' : '');
  return lista ? '[' + dentro + ']' : '{' + dentro + '}';
}

// Resumen corto de un objeto usando su preview (lo que DevTools pinta antes de desplegarlo).
function previaTexto(a) {
  if (!a.preview) return null;
  if (a.subtype === 'internal#entry') return a.description; // la entrada de un Map: {"clave" => 5}
  const cuerpo = cuerpoPrevio(a.preview);
  if (!cuerpo) return a.description || null;
  return recortar((a.description ? a.description + ' ' : '') + cuerpo);
}

// El mensaje de un error, con todas sus lineas y sin la pila que Chromium le pega debajo.
function mensajeDeError(descripcion) {
  const lineas = String(descripcion || '').split('\n');
  const pila = lineas.findIndex((l) => /^\s+at /.test(l));
  return (pila < 0 ? lineas : lineas.slice(0, pila)).join('\n').trim();
}

// chrome.debugger manda sus errores como JSON: {"code":-32000,"message":"..."}.
function motivoDe(e) {
  const m = e && e.message ? e.message : String(e);
  try { return JSON.parse(m).message || m; } catch (x) { return m; }
}

// marcos(): sesiones de los iframes de otros sitios. Cada uno guarda sus propios objetos y avisa por su lado.
export function crearPanelConsola({ tabId, contenedor, avisar, marcos = () => [] }) {
  let entradas = [];
  let secuencia = 0;
  let filtro = 'todo';
  let buscado = '';
  let conservar = false;
  const cuentas = { log: 0, aviso: 0, error: 0, sistema: 0 };
  const grupos = new Map(); // sesion -> console.group abiertos. La pagina y cada iframe llevan los suyos.
  let pintadas = 0;      // id de la ultima entrada que ya se miro para pintar
  let turno = 0;         // pintada pendiente
  let pegado = true;     // la lista sigue a lo mas nuevo
  let activa = false;    // se enciende la primera vez que se abre la pestana
  const conocidas = new Map(); // sesion que se esta encendiendo -> lo que ya esta en la lista, para no repetirlo

  // ---------- Estructura ----------
  const chips = el('div', { clase: 'chips', id: 'consola-filtros', role: 'tablist', 'aria-label': 'Nivel de los registros' });
  const buscar = el('input', { type: 'search', clase: 'campo', id: 'consola-buscar', placeholder: 'Filtrar registros', 'aria-label': 'Filtrar registros' });
  const checkConservar = el('input', { type: 'checkbox', id: 'consola-conservar' });
  const botonLimpiar = botonIcono('borrar', 'Limpiar', { id: 'consola-limpiar', onclick: () => borrar() });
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
  const grupoDe = (e) => (e.nivel === 'resultado' ? 'log' : e.nivel);

  // Los botones se hacen una sola vez: si cambiaran con cada registro, en una pagina que no para de escribir
  // el dedo bajaria en uno y subiria en otro, y el toque se perderia.
  const botonesFiltro = FILTROS.map(([id]) => el('button', { type: 'button', clase: 'chip', role: 'tab', 'data-filtro-consola': id,
    onclick: () => { filtro = id; repintar(); enfocarPestana(chips, chips.scrollLeft); } }));
  chips.append(...botonesFiltro);
  function pintarChips() {
    FILTROS.forEach(([id, nombre], i) => {
      botonesFiltro[i].textContent = `${nombre} ${id === 'todo' ? entradas.length : cuentas[id]}`;
      botonesFiltro[i].setAttribute('aria-selected', String(id === filtro));
    });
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
      if (!abierto && !hijos.dataset.cargado) {
        hijos.dataset.cargado = '1';
        try {
          await ponerPropiedades(hijos, a, sesion);
        } catch (e) {
          hijos.append(el('span', { clase: 'consola-vacio', texto: '(no se pudo leer: el objeto ya no está disponible)' }));
        }
      }
      medir(); // al abrirlo creció la lista: que un registro nuevo no la mueva mientras se lee
    });
    return el('span', { clase: 'consola-valor' }, boton, hijos);
  }

  function filaPropiedad(p, sesion) {
    const valor = p.value || (p.get && p.get.type === 'function' ? { type: 'accessor', description: '(...)' } : null);
    return el('span', { clase: 'consola-prop' }, el('span', { clase: 'consola-clave', texto: p.name + ': ' }), nodoDeValor(valor, sesion));
  }

  const propiedadesDe = (objectId, sesion) =>
    enviarA(tabId, sesion, 'Runtime.getProperties', { objectId, ownProperties: true, generatePreview: true });

  // Una lista larga se pide por trozos, y un objeto con muchas propiedades se pinta por trozos: abrir una
  // lista de 50 000 elementos de una vez deja trabado un telefono.
  async function ponerPropiedades(hijos, a, sesion) {
    const largo = a.subtype === 'array' || a.subtype === 'typedarray' ? Number((/\((\d+)\)$/.exec(a.description || '') || [])[1] || 0) : 0;
    let leer, total;
    if (largo > TROZO) {
      total = largo;
      leer = async (desde) => {
        const r = await enviarA(tabId, sesion, 'Runtime.callFunctionOn', { objectId: a.objectId, objectGroup: 'consola',
          arguments: [{ value: desde }, { value: desde + TROZO }],
          functionDeclaration: 'function (a, b) { const r = {}; for (let i = a; i < b && i < this.length; i++) if (i in this) r[i] = this[i]; return r; }' });
        return (await propiedadesDe(r.result.objectId, sesion)).result;
      };
    } else {
      const r = await propiedadesDe(a.objectId, sesion);
      const todas = [...r.result, ...(r.internalProperties || []).filter((p) => p.value && !INTERNAS_SIN_USO.includes(p.name))];
      total = todas.length;
      leer = async (desde) => todas.slice(desde, desde + TROZO);
    }
    if (!total) { hijos.append(el('span', { clase: 'consola-vacio', texto: '(sin propiedades)' })); return; }
    let vistas = 0;
    const seguir = async () => {
      const nuevas = await leer(vistas);
      vistas += TROZO;
      hijos.append(...nuevas.map((p) => filaPropiedad(p, sesion)));
      if (vistas >= total) return;
      const mas = el('button', { type: 'button', clase: 'consola-obj consola-mas', texto: `Ver más (faltan ${total - vistas})` });
      mas.addEventListener('click', async () => {
        mas.disabled = true;
        try { await seguir(); mas.remove(); } catch (e) { mas.textContent = '(no se pudo leer: el objeto ya no está disponible)'; }
        medir();
      });
      hijos.append(mas);
    };
    await seguir();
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

  function actualizarVacio() {
    vacio.hidden = registros.children.length > 0;
    vacio.textContent = entradas.length ? 'Ningún registro coincide.' : 'Todavía no hay registros.';
  }

  function alFinal() { registros.scrollTop = registros.scrollHeight; pegado = true; }

  // Si la lista esta en lo mas nuevo, lo sigue. Con el panel escondido no hay nada que medir.
  function medir() {
    if (registros.clientHeight) pegado = registros.scrollHeight - registros.scrollTop - registros.clientHeight < 64;
  }
  registros.addEventListener('scroll', medir);
  registros.addEventListener('toggle', medir, true); // la pila de un error, al abrirla
  // El teclado del telefono achica la lista: sin esto tapa lo mas nuevo.
  new ResizeObserver(() => { if (pegado) alFinal(); }).observe(registros);

  function repintar() {
    const trozo = document.createDocumentFragment();
    for (const e of entradas) if (coincide(e)) trozo.append(filaEntrada(e));
    registros.replaceChildren(trozo);
    pintadas = secuencia;
    pintarChips();
    actualizarVacio();
    alFinal();
  }

  // Se pinta una vez por cuadro, no una por registro: medir y pintar en cada uno deja trabado el DevKit con
  // una pagina que escribe miles.
  function pintar() {
    cancelAnimationFrame(turno);
    turno = 0;
    const primera = entradas.length ? entradas[0].id : Infinity;
    while (registros.firstElementChild && Number(registros.firstElementChild.dataset.id) < primera) registros.firstElementChild.remove();
    const trozo = document.createDocumentFragment();
    let i = entradas.length;
    while (i > 0 && entradas[i - 1].id > pintadas) i--;
    for (; i < entradas.length; i++) if (coincide(entradas[i])) trozo.append(filaEntrada(entradas[i]));
    pintadas = secuencia;
    registros.append(trozo);
    pintarChips();
    actualizarVacio();
    if (pegado) alFinal();
  }
  function pedirPintada() { if (!turno) turno = requestAnimationFrame(pintar); }

  const filaDe = (e) => registros.querySelector(`[data-id="${e.id}"]`);

  function agregar(datos) {
    const e = { id: ++secuencia, nivel: 'log', profundidad: grupos.get(datos.sesion) || 0, ...datos };
    e.buscar = textoDeEntrada(e).toLowerCase();
    entradas.push(e);
    cuentas[grupoDe(e)]++;
    while (entradas.length > MAX) cuentas[grupoDe(entradas.shift())]--;
    pedirPintada();
    return e;
  }

  function quitar(e) {
    const i = entradas.indexOf(e);
    if (i < 0) return;
    entradas.splice(i, 1);
    cuentas[grupoDe(e)]--;
    const fila = filaDe(e);
    if (fila) fila.remove();
    pedirPintada();
  }

  function limpiar() {
    entradas = [];
    for (const n of Object.keys(cuentas)) cuentas[n] = 0;
    grupos.clear();
    registros.replaceChildren();
    pegado = true;
    pintar();
    enviar(tabId, 'Runtime.releaseObjectGroup', { objectGroup: 'consola' }).catch(() => {});
  }

  // Boton Limpiar. Chromium guarda los registros por su lado: si no se borran ahi, vuelven a salir al abrir
  // otra vez el DevKit.
  async function borrar() {
    limpiar();
    if (!activa) return;
    await Promise.all([undefined, ...marcos()].map(async (s) => {
      try {
        await enviarA(tabId, s, 'Runtime.discardConsoleEntries');
        await enviarA(tabId, s, 'Log.clear');
      } catch (e) { /* la pagina o el iframe ya no esta */ }
    }));
  }

  // Una excepción del protocolo: "Uncaught Error: x" o "Uncaught (in promise) Error: x". Se puede lanzar
  // cualquier cosa, no solo un Error: un texto sale tal cual y un objeto se puede desplegar.
  function deExcepcion(d, sesion) {
    const ex = d.exception;
    let titulo = String(d.text || '').trim();
    if (!/^Uncaught/.test(titulo)) titulo = ('Uncaught ' + titulo).trim();
    const datos = { nivel: 'error', args: [], pila: d.stackTrace, url: d.url, linea: d.lineNumber, sesion };
    if (ex && ex.objectId && ex.subtype !== 'error') return { ...datos, args: [{ type: 'string', value: titulo }, ex] };
    const que = !ex ? '' : ex.subtype === 'error' ? mensajeDeError(ex.description) : textoDeArg(ex);
    return { ...datos, texto: !que || titulo.includes(que) ? titulo : titulo + ' ' + que };
  }

  // ---------- Eventos del protocolo ----------
  // sesion: la del iframe de otro sitio que avisa, o nada si es la pagina. Un iframe agrega sus registros,
  // pero no vacia la lista: un anuncio que se recarga o llama a console.clear() borraria lo de la pagina.
  function evento(metodo, p, sesion) {
    if (metodo === 'Runtime.consoleAPICalled') {
      const tipo = p.type || 'log';
      if (tipo === 'clear') {
        if (sesion) return;
        if (conservar) agregar({ nivel: 'sistema', tipo: 'clear', args: [], texto: 'La página pidió limpiar la consola. No se hizo porque Conservar está activo.' });
        else limpiar();
        return;
      }
      const abiertos = grupos.get(sesion) || 0;
      if (tipo === 'endGroup') { grupos.set(sesion, Math.max(0, abiertos - 1)); return; }
      const nivel = tipo === 'warning' ? 'aviso' : tipo === 'error' || tipo === 'assert' ? 'error' : 'log';
      const args = p.args || [];
      recibir({ nivel, tipo, args, pila: p.stackTrace, sesion, texto: tipo === 'assert' && !args.length ? 'console.assert falló' : '' }, p.timestamp);
      if (tipo === 'startGroup' || tipo === 'startGroupCollapsed') grupos.set(sesion, abiertos + 1);
      return;
    }
    if (metodo === 'Runtime.exceptionThrown') {
      const d = p.exceptionDetails || {};
      recibir({ ...deExcepcion(d, sesion), tipo: 'excepcion', excepcion: d.exceptionId }, p.timestamp);
      return;
    }
    if (metodo === 'Runtime.exceptionRevoked') { // la pagina atendio la promesa un poco despues: no era un error
      const e = entradas.find((x) => x.excepcion === p.exceptionId && x.sesion === sesion);
      if (e) quitar(e);
      return;
    }
    if (metodo === 'Log.entryAdded') {
      const en = p.entry || {};
      const nivel = en.level === 'error' ? 'error' : en.level === 'warning' ? 'aviso' : 'log';
      recibir({ nivel, tipo: 'log-' + (en.source || 'otro'), args: [], texto: en.text || '', url: en.url, linea: en.lineNumber, pila: en.stackTrace, sesion }, en.timestamp);
      return;
    }
    if (metodo === 'Runtime.executionContextsCleared') {
      grupos.delete(sesion); // los grupos que dejo abiertos la pagina anterior
      if (!conservar && !sesion) limpiar();
      return;
    }
    if (metodo === 'Page.frameNavigated') {
      const f = p && p.frame;
      if (!f || f.parentId) return;
      if (conservar) agregar({ nivel: 'sistema', tipo: 'navegacion', args: [], texto: 'Navegó a ' + (f.url || '(sin url)') });
    }
  }

  // Al volver a conectar, Chromium manda otra vez lo que guardaba. Lo que ya esta en la lista no se repite:
  // se queda en su lugar, con los objetos nuevos, porque los de la conexion anterior ya no se pueden abrir.
  // Se reconoce por su hora, no por su texto: los objetos llegan esta vez sin resumen.
  const claveDe = (e) => e.momento + '|' + e.tipo;
  function recibir(datos, momento) {
    const vieja = conocidas.has(datos.sesion) && (conocidas.get(datos.sesion).get(claveDe({ ...datos, momento })) || []).shift();
    if (!vieja) { agregar({ ...datos, momento }); return; }
    const args = datos.args.map((a, i) => ({ ...a, preview: a.preview || (vieja.args[i] || {}).preview }));
    Object.assign(vieja, { args, sesion: datos.sesion, excepcion: datos.excepcion });
    const fila = filaDe(vieja);
    if (fila) fila.replaceWith(filaEntrada(vieja));
  }

  // ---------- REPL ----------
  const historial = [];
  let histPos = 0;
  let borrador = '';

  // No se espera a que termine para dejar ejecutar lo siguiente: un await que nunca acaba trabaria la Consola.
  async function evaluar(texto) {
    const expr = String(texto === undefined || texto === null ? '' : texto).trim();
    if (!expr) return null;
    const corto = expr.length > 80 ? expr.slice(0, 80) + '…' : expr;
    let promesa = null;
    let espera = null;
    const reloj = setTimeout(() => {
      espera = promesa ? agregar({ nivel: 'resultado', tipo: 'promesa', args: [promesa] })
        : agregar({ nivel: 'sistema', tipo: 'espera', args: [], texto: 'Esperando el resultado de: ' + corto });
    }, ESPERA);
    const mostrar = (datos) => {
      clearTimeout(reloj);
      if (espera) { // tardo: entre medio pudo salir otra cosa, asi que se dice de quien es
        if (espera.tipo === 'espera') quitar(espera);
        agregar({ nivel: 'sistema', tipo: 'termino', args: [], texto: 'Terminó: ' + corto });
      }
      agregar(datos);
    };
    let r;
    try {
      r = await enviar(tabId, 'Runtime.evaluate', {
        expression: expr, replMode: true, includeCommandLineAPI: true, awaitPromise: true,
        generatePreview: true, objectGroup: 'consola', userGesture: true,
      });
      // Con replMode, Chromium devuelve la promesa sin esperarla: se espera aparte.
      if (!r.exceptionDetails && r.result.subtype === 'promise') {
        promesa = r.result;
        r = await enviar(tabId, 'Runtime.awaitPromise', { promiseObjectId: promesa.objectId, generatePreview: true });
      }
    } catch (e) {
      clearTimeout(reloj);
      if (espera && espera.tipo === 'espera') quitar(espera);
      const motivo = motivoDe(e);
      if (/navigated or closed|context was destroyed|Cannot find context/i.test(motivo)) {
        agregar({ nivel: 'sistema', tipo: 'cancelado', args: [], texto: 'Sin resultado, porque la página se recargó o se cerró: ' + corto });
      } else if (promesa) { // la pagina ya no usa esa promesa, asi que nunca va a terminar
        if (!espera) agregar({ nivel: 'resultado', tipo: 'promesa', args: [promesa] });
      } else {
        agregar({ nivel: 'error', tipo: 'error', args: [], texto: 'No se pudo ejecutar: ' + motivo });
        avisar('No se pudo ejecutar: ' + motivo, true);
      }
      return null;
    }
    mostrar(r.exceptionDetails ? { ...deExcepcion(r.exceptionDetails), tipo: 'eval-error' } : { nivel: 'resultado', tipo: 'resultado', args: [r.result] });
    return r;
  }

  function enviarFormulario() {
    const texto = entrada.value;
    if (!texto.trim()) return;
    historial.push(texto);
    histPos = historial.length;
    borrador = '';
    entrada.value = '';
    ajustarAlto();
    alFinal(); // quien ejecuta algo quiere ver que respondio
    evaluar(texto);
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
      const cursorAlFinal = () => setTimeout(() => { const n = entrada.value.length; entrada.setSelectionRange(n, n); }, 0);
      if (ev.key === 'ArrowUp') {
        if (multilinea && inicio !== 0) return;
        if (histPos === historial.length) borrador = entrada.value;
        if (histPos > 0) {
          histPos--;
          entrada.value = historial[histPos];
          ajustarAlto();
          ev.preventDefault();
          cursorAlFinal();
        }
      } else if (histPos < historial.length) {
        if (multilinea && fin !== entrada.value.length) return;
        histPos++;
        entrada.value = histPos === historial.length ? borrador : historial[histPos];
        ajustarAlto();
        ev.preventDefault();
        cursorAlFinal();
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
    conocidas.set(sesion, Map.groupBy(entradas.filter((e) => e.momento), claveDe));
    try {
      await enviarA(tabId, sesion, 'Runtime.enable');
      try { await enviarA(tabId, sesion, 'Log.enable'); } catch (e) { /* sin Log.enable igual hay registros de consola */ }
    } finally { conocidas.delete(sesion); }
  }

  // Se perdio la conexion: al volver, Chromium cuenta los grupos desde el principio.
  function desconectar() { grupos.clear(); }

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
    if (pegado) alFinal();
    if (activa) return;
    activa = true;
    try {
      await encender();
    } catch (e) {
      avisar('No se pudo leer la consola: ' + e.message, true);
    }
  }

  function estado() {
    if (turno) pintar(); // para las pruebas: lo que esta en la lista ya esta a la vista
    return {
      total: entradas.length, filtro, texto: buscado, conservar, activa,
      visibles: registros.children.length,
      entradas: entradas.map((e) => ({ nivel: e.nivel, tipo: e.tipo, texto: textoDeEntrada(e), profundidad: e.profundidad })),
    };
  }

  pintarChips();

  return { evento, encender, encenderMarco, desconectar, mostrar, estado };
}
