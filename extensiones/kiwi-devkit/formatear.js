// Boton "Formatear" (como el {} de DevTools): reparte el codigo minificado en
// lineas con sangria. Solo cambia espacios y saltos de linea fuera de cadenas,
// plantillas, expresiones regulares y comentarios. Los saltos de linea originales
// se conservan (el codigo sin punto y coma depende de ellos).
// Verificado con lodash, jQuery, Preact, Vue, Moment, D3 y Bootstrap: mismo
// arbol sintactico (acorn / postcss) antes y despues.
import { lexicoJS, lexicoCSS, lexicoHTML, lenguajeDeScript } from './lexico.js';

const SANGRIA = '  ';
// Despues de "}" estas piezas siguen en la misma linea.
const SIGUE_EN_LINEA = new Set([')', ',', ';', '.', ']', '?', ':', 'else', 'catch', 'finally', 'while', 'from']);

// Escritor por lineas: evita recorrer todo el texto en cada salto (archivos grandes).
function escritor() {
  const lineas = [];
  let linea = '';
  let nivel = 0;
  return {
    get nivel() { return nivel; },
    set nivel(v) { nivel = Math.max(0, v); },
    vacia: () => linea === '',
    terminaCon: (s) => linea.endsWith(s),
    escribir(v) { if (linea === '') linea = SANGRIA.repeat(nivel); linea += v; },
    espacio() { if (linea !== '' && !linea.endsWith(' ')) linea += ' '; },
    nueva(recortar = true) { if (linea !== '') { lineas.push(recortar ? linea.replace(/[ \t]+$/, '') : linea); linea = ''; } },
    // Corte exacto dentro de una cadena o plantilla: guarda la linea aunque este vacia.
    cortar() { lineas.push(linea); linea = ''; },
    quitarEspacioFinal() { linea = linea.replace(/ +$/, ''); },
    texto() { this.nueva(); return lineas.join('\n') + '\n'; },
  };
}

export function formatearJS(texto, nivelInicial = 0) {
  const piezas = lexicoJS(texto);
  const w = escritor();
  w.nivel = nivelInicial;
  let parentesis = 0; // parentesis abiertos dentro del bloque { } actual
  const pila = [];
  const siguienteReal = (k) => { for (let j = k + 1; j < piezas.length; j++) if (piezas[j].t !== 'es') return piezas[j]; return null; };

  for (let k = 0; k < piezas.length; k++) {
    const { t, v } = piezas[k];
    if (t === 'es') {
      if (v.includes('\n')) w.nueva(); else w.espacio();
      continue;
    }
    if (t === 'co') {
      // Un comentario de varias lineas se copia tal cual.
      const partes = v.split('\n');
      w.escribir(partes[0]);
      for (let p = 1; p < partes.length; p++) { w.nueva(); w.escribir(partes[p].replace(/^\s+/, ' ')); }
      if (v.startsWith('//') || v.startsWith('#!')) w.nueva();
      continue;
    }
    if (t === 'ca' || t === 'pl' || t === 're') {
      // Cadenas y plantillas pueden tener saltos de linea: se copian exactas.
      const partes = v.split('\n');
      w.escribir(partes[0]);
      for (let p = 1; p < partes.length; p++) { w.cortar(); lineaCruda(w, partes[p]); }
      continue;
    }
    if (t === 'pu') {
      if (v === '(' || v === '[') parentesis++;
      if (v === ')' || v === ']') parentesis = Math.max(0, parentesis - 1);
      if (v === '{') {
        w.escribir('{');
        w.nivel++;
        pila.push(parentesis);
        parentesis = 0;
        const sig = siguienteReal(k);
        if (!(sig && sig.v === '}')) w.nueva(); // {} vacio queda en la misma linea
        continue;
      }
      if (v === '}') {
        w.nivel--;
        parentesis = pila.length ? pila.pop() : 0;
        if (!w.terminaCon('{')) w.nueva();
        w.escribir('}');
        const sig = siguienteReal(k);
        if (sig && SIGUE_EN_LINEA.has(sig.v)) {
          if (/^(else|catch|finally|while|from)$/.test(sig.v)) w.espacio();
          continue;
        }
        w.nueva();
        continue;
      }
      if (v === ';') {
        w.escribir(';');
        if (parentesis === 0) w.nueva();
        continue;
      }
      if (v === ',') {
        w.escribir(',');
        const sig = siguienteReal(k);
        if (sig && sig.v !== '}' && sig.v !== ']') w.espacio();
        continue;
      }
    }
    w.escribir(v);
  }
  return w.texto();
}

// Para cadenas y plantillas de varias lineas: la continuacion va sin sangria.
function lineaCruda(w, v) {
  const nivel = w.nivel;
  w.nivel = 0;
  w.escribir(v);
  w.nivel = nivel;
}

export function formatearCSS(texto, nivelInicial = 0) {
  const piezas = lexicoCSS(texto);
  const w = escritor();
  w.nivel = nivelInicial;
  let parentesis = 0;
  // ":" de una declaracion (color: red) lleva espacio; el de un selector (a:hover) no.
  // Es declaracion si despues llega ";" o "}" antes que "{".
  const esDeclaracion = (k) => {
    let p = 0;
    for (let j = k + 1; j < piezas.length; j++) {
      const { t, v } = piezas[j];
      if (t !== 'pu') continue;
      if (v === '(') p++;
      else if (v === ')') p = Math.max(0, p - 1);
      else if (p === 0 && (v === ';' || v === '}')) return true;
      else if (p === 0 && v === '{') return false;
    }
    return true;
  };
  for (let k = 0; k < piezas.length; k++) {
    const { t, v } = piezas[k];
    if (t === 'es') { w.espacio(); continue; }
    if (t === 'pu' && v === '(') parentesis++;
    if (t === 'pu' && v === ')') parentesis = Math.max(0, parentesis - 1);
    if (t === 'pu' && v === '{') { w.quitarEspacioFinal(); w.escribir(w.vacia() ? '{' : ' {'); w.nivel++; w.nueva(); continue; }
    if (t === 'pu' && v === '}') { w.nivel--; w.nueva(); w.escribir('}'); w.nueva(); continue; }
    if (t === 'pu' && v === ';' && parentesis === 0) { w.escribir(';'); w.nueva(); continue; }
    if (t === 'pu' && v === ':' && parentesis === 0 && w.nivel > 0 && esDeclaracion(k)) {
      w.escribir(':');
      if (!(piezas[k + 1] && piezas[k + 1].t === 'es')) w.espacio();
      continue;
    }
    if (t === 'co') { w.escribir(v); w.nueva(); continue; }
    w.escribir(v);
  }
  return w.texto();
}

const VACIAS = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
// Contenido que se copia tal cual (los espacios importan o no hay etiquetas dentro).
const CRUDAS = new Set(['pre', 'textarea', 'title']);
// Etiquetas que cierran solas a otras (<li> sin </li>, <td> sin </td>...).
const CIERRA = {
  li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], option: ['option'], optgroup: ['option', 'optgroup'],
  tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'],
  thead: ['tbody', 'tfoot', 'tr', 'td', 'th'], tbody: ['thead', 'tbody', 'tr', 'td', 'th'], tfoot: ['thead', 'tbody', 'tr', 'td', 'th'],
};
// Al abrir uno de estos bloques se cierra un <p> abierto.
const BLOQUES = new Set(('address article aside blockquote details div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 ' +
  'header hr main menu nav ol p pre section table ul').split(' '));
const ESPACIOS_HTML = /[ \t\n\r\f]+/g;

export function formatearHTML(texto) {
  const piezas = lexicoHTML(texto);
  const lineas = [];
  const abiertas = [];
  const poner = (v) => lineas.push(SANGRIA.repeat(abiertas.length) + v);
  const ponerCrudo = (v) => { const partes = v.split('\n'); poner(partes[0]); for (let i = 1; i < partes.length; i++) lineas.push(partes[i]); };
  let crudo = null;
  let cierreCrudo = null;
  let ultimaEtiqueta = '';
  for (const { t, v } of piezas) {
    if (crudo !== null) {
      crudo += v;
      if (t === 'et' && cierreCrudo.test(v)) { ponerCrudo(crudo); crudo = null; }
      continue;
    }
    if (t === 'tx') { const limpio = v.replace(ESPACIOS_HTML, ' ').trim(); if (limpio) poner(limpio); continue; }
    if (t === 'co' || t === 'dt') { ponerCrudo(v.trim()); continue; }
    if (t === 'script' || t === 'style') {
      if (!v.trim()) continue;
      const lenguaje = t === 'style' ? 'css' : lenguajeDeScript(ultimaEtiqueta);
      let interior = null;
      if (lenguaje === 'js') interior = formatearJS(v, abiertas.length);
      else if (lenguaje === 'css') interior = formatearCSS(v, abiertas.length);
      else if (lenguaje === 'json') {
        try {
          const sangria = SANGRIA.repeat(abiertas.length);
          interior = JSON.stringify(JSON.parse(v), null, 2).split('\n').map((l) => sangria + l).join('\n') + '\n';
        } catch (e) { interior = null; }
      }
      // Otros tipos (plantillas, JSON roto): sin tocar.
      if (interior === null) interior = v.replace(/^[ \t]*\n/, '').replace(/\s+$/, '') + '\n';
      for (const l of interior.replace(/\n$/, '').split('\n')) lineas.push(l);
      continue;
    }
    const m = /^<(\/?)\s*([a-zA-Z][a-zA-Z0-9:-]*)/.exec(v);
    if (!m) { poner(v); continue; }
    const nombre = m[2].toLowerCase();
    ultimaEtiqueta = v;
    if (m[1]) {
      const k = abiertas.lastIndexOf(nombre);
      if (k >= 0) abiertas.length = k;
      poner(v);
      continue;
    }
    const cierra = CIERRA[nombre];
    if (cierra) while (abiertas.length && cierra.includes(abiertas[abiertas.length - 1])) abiertas.pop();
    if (BLOQUES.has(nombre) && abiertas[abiertas.length - 1] === 'p') abiertas.pop();
    const autoCerrada = v.endsWith('/>');
    if (CRUDAS.has(nombre) && !autoCerrada) { crudo = v; cierreCrudo = new RegExp('^</' + nombre + '\\s*>', 'i'); continue; }
    poner(v);
    if (!VACIAS.has(nombre) && !autoCerrada) abiertas.push(nombre);
  }
  if (crudo !== null) ponerCrudo(crudo);
  return lineas.join('\n') + '\n';
}

export function formatear(texto, lenguaje) {
  if (lenguaje === 'json') {
    try { return JSON.stringify(JSON.parse(texto), null, 2) + '\n'; } catch (e) { return formatearJS(texto); }
  }
  if (lenguaje === 'js') return formatearJS(texto);
  if (lenguaje === 'css') return formatearCSS(texto);
  if (lenguaje === 'html') return formatearHTML(texto);
  return texto;
}
