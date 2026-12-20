// Colores de sintaxis para el visor de Fuentes. Devuelve HTML con todo el texto
// escapado: el codigo de la pagina nunca se interpreta como HTML del DevKit.
import { lexicoJS, lexicoCSS, lexicoHTML, lenguajeDeScript } from './lexico.js';

// Por encima de esto se muestra sin colores (el telefono tardaria demasiado).
export const LIMITE_COLORES = 1.5 * 1024 * 1024;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
export const escapar = (v) => v.replace(/[&<>]/g, (c) => ESCAPES[c]);
const pieza = (clase, v) => (clase ? `<span class="s-${clase}">${escapar(v)}</span>` : escapar(v));

const CLASES_JS = { co: 'co', ca: 'ca', pl: 'ca', re: 're', nu: 'nu', pc: 'pc' };

function js(texto, esJSON) {
  const piezas = lexicoJS(texto);
  const siguiente = (i) => {
    for (let k = i + 1; k < piezas.length; k++) if (piezas[k].t !== 'es' && piezas[k].t !== 'co') return piezas[k];
    return null;
  };
  let html = '';
  for (let i = 0; i < piezas.length; i++) {
    const { t, v } = piezas[i];
    let clase = CLASES_JS[t];
    if (esJSON && t === 'ca') { const s = siguiente(i); if (s && s.v === ':') clase = 'cl'; }
    else if (t === 'id') { const s = siguiente(i); if (s && s.v === '(') clase = 'fn'; }
    html += pieza(clase, v);
  }
  return html;
}

// CSS: cada tramo termina en "{" (selector o @regla) o en ";" / "}" (declaracion).
function css(texto) {
  const piezas = lexicoCSS(texto);
  let html = '';
  let inicio = 0;
  const pintarTramo = (fin, terminador) => {
    const esSelector = terminador === '{';
    const esArroba = piezas.slice(inicio, fin).some((p) => p.t === 'ar');
    let antesDeDosPuntos = true;
    for (let k = inicio; k < fin; k++) {
      const { t, v } = piezas[k];
      if (t === 'co' || t === 'ca') html += pieza(t, v);
      else if (t === 'ar') html += pieza('pc', v);
      else if (t === 'tx') {
        if (esArroba) html += pieza('va', v);
        else if (esSelector) html += pieza('se', v);
        else if (antesDeDosPuntos) html += pieza('pr', v);
        else if (/^[-+]?(\d|\.\d)|^#[0-9a-f]+$/i.test(v)) html += pieza('nu', v);
        else if (/^!/.test(v)) html += pieza('pc', v);
        else html += pieza('va', v);
      } else {
        if (t === 'pu' && v === ':') antesDeDosPuntos = false;
        html += escapar(v);
      }
    }
  };
  for (let k = 0; k < piezas.length; k++) {
    const { t, v } = piezas[k];
    if (t === 'pu' && (v === '{' || v === ';' || v === '}')) {
      pintarTramo(k, v);
      html += v;
      inicio = k + 1;
    }
  }
  pintarTramo(piezas.length, ';');
  return html;
}

// "<a href='x'>" -> nombre de etiqueta, atributos y valores con su color.
function etiqueta(v) {
  const m = /^(<\/?)([^\s/>]*)/.exec(v);
  let html = escapar(m[1]) + pieza('et', m[2]);
  let despuesDeIgual = false;
  for (const p of v.slice(m[0].length).matchAll(/(\s+)|("[^"]*"?|'[^']*'?)|(=)|(\/?>)|([^\s="'>/]+|\/)/g)) {
    if (p[1]) html += p[1];
    else if (p[2]) { html += pieza('va', p[2]); despuesDeIgual = false; }
    else if (p[3]) { html += '='; despuesDeIgual = true; }
    else if (p[4]) html += pieza('et', p[4]);
    else { html += pieza(despuesDeIgual ? 'va' : 'at', p[5]); despuesDeIgual = false; }
  }
  return html;
}

function html(texto) {
  let out = '';
  let ultima = '';
  for (const { t, v } of lexicoHTML(texto)) {
    if (t === 'co') out += pieza('co', v);
    else if (t === 'dt') out += pieza('pc', v);
    else if (t === 'et') { out += etiqueta(v); ultima = v; }
    else if (t === 'style') out += css(v);
    else if (t === 'script') {
      const lenguaje = lenguajeDeScript(ultima);
      out += lenguaje === 'texto' ? escapar(v) : js(v, lenguaje === 'json');
    } else out += escapar(v);
  }
  return out;
}

export function resaltar(texto, lenguaje) {
  if (texto.length <= LIMITE_COLORES) {
    try {
      if (lenguaje === 'js') return js(texto, false);
      if (lenguaje === 'json') return js(texto, true);
      if (lenguaje === 'css') return css(texto);
      if (lenguaje === 'html') return html(texto);
    } catch (e) {
      // Si algo falla, se muestra sin colores.
    }
  }
  return escapar(texto);
}
