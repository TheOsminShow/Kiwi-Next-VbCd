// Analizadores lexicos pequenos (sin librerias) para JavaScript/JSON, CSS y HTML.
// Devuelven una lista de piezas { t: tipo, v: texto } que, unidas, dan el texto
// original EXACTO. Los usan el resaltado de colores y el boton Formatear.

const PALABRAS_JS = new Set(('break case catch class const continue debugger default delete do else export extends ' +
  'finally for function if import in instanceof let new return super switch this throw try typeof var void while ' +
  'with yield async await of static get set null true false undefined').split(' '));
// Despues de estas palabras, una "/" empieza una expresion regular y no una division.
const ANTES_DE_REGEX = new Set('return typeof case do else in instanceof new delete void throw yield await of'.split(' '));
const ES_ID = /[\p{L}\p{N}_$\u200c\u200d#]/u;

// JavaScript y JSON.
// Tipos: es (espacio), co (comentario), ca (cadena), pl (plantilla), re (regex),
//        nu (numero), pc (palabra clave), id (identificador), pu (puntuacion).
export function lexicoJS(s) {
  const out = [];
  const n = s.length;
  let i = 0;
  let previo = null; // ultima pieza que no es espacio ni comentario

  function regexPermitida() {
    if (!previo) return true;
    if (previo.t === 'pu') return !/^[)\]]$/.test(previo.v);
    if (previo.t === 'pc') return ANTES_DE_REGEX.has(previo.v);
    return false;
  }
  // Salta una cadena '...' o "..." desde j (en la comilla). Devuelve el indice final.
  function finCadena(j) {
    const q = s[j];
    j++;
    while (j < n) {
      if (s[j] === '\\') { j += 2; continue; }
      if (s[j] === q || s[j] === '\n') return j + 1;
      j++;
    }
    return n;
  }
  // Salta una expresion ${ ... } dentro de una plantilla, desde j (despues de "${").
  function finExpresion(j) {
    let prof = 1;
    while (j < n) {
      const c = s[j];
      if (c === '\'' || c === '"') { j = finCadena(j); continue; }
      if (c === '`') { j = finPlantilla(j); continue; }
      if (c === '/' && s[j + 1] === '/') { while (j < n && s[j] !== '\n') j++; continue; }
      if (c === '/' && s[j + 1] === '*') { const k = s.indexOf('*/', j + 2); j = k < 0 ? n : k + 2; continue; }
      if (c === '{') prof++;
      else if (c === '}') { prof--; if (prof === 0) return j + 1; }
      j++;
    }
    return n;
  }
  function finPlantilla(j) {
    j++;
    while (j < n) {
      if (s[j] === '\\') { j += 2; continue; }
      if (s[j] === '`') return j + 1;
      if (s[j] === '$' && s[j + 1] === '{') { j = finExpresion(j + 2); continue; }
      j++;
    }
    return n;
  }
  function finRegex(j) {
    j++;
    let enClase = false;
    while (j < n) {
      const c = s[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '\n') return -1; // no era regex
      if (enClase) { if (c === ']') enClase = false; } else if (c === '[') enClase = true;
      else if (c === '/') { j++; while (j < n && /[a-z]/i.test(s[j])) j++; return j; }
      j++;
    }
    return -1;
  }
  const empujar = (t, v) => { out.push({ t, v }); if (t !== 'es' && t !== 'co') previo = out[out.length - 1]; };

  if (s.startsWith('#!')) { const k = s.indexOf('\n'); i = k < 0 ? n : k; empujar('co', s.slice(0, i)); }
  while (i < n) {
    const c = s[i];
    let j;
    if (/\s/.test(c)) { j = i + 1; while (j < n && /\s/.test(s[j])) j++; empujar('es', s.slice(i, j)); i = j; continue; }
    if (c === '/' && s[i + 1] === '/') { j = s.indexOf('\n', i); if (j < 0) j = n; empujar('co', s.slice(i, j)); i = j; continue; }
    if (c === '/' && s[i + 1] === '*') { j = s.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; empujar('co', s.slice(i, j)); i = j; continue; }
    if (c === '\'' || c === '"') { j = finCadena(i); empujar('ca', s.slice(i, j)); i = j; continue; }
    if (c === '`') { j = finPlantilla(i); empujar('pl', s.slice(i, j)); i = j; continue; }
    if (c === '/' && regexPermitida()) {
      j = finRegex(i);
      if (j > 0) { empujar('re', s.slice(i, j)); i = j; continue; }
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) {
      j = i + 1;
      while (j < n && (/[0-9a-zA-Z_.]/.test(s[j]) || ((s[j] === '+' || s[j] === '-') && /[eE]/.test(s[j - 1]) && !/^0[xX]/.test(s.slice(i, j))))) j++;
      empujar('nu', s.slice(i, j)); i = j; continue;
    }
    if (ES_ID.test(c) || c === '\\') {
      j = i + 1;
      while (j < n && (ES_ID.test(s[j]) || s[j] === '\\')) j++;
      const palabra = s.slice(i, j);
      // Una palabra clave usada como propiedad (a.default) es un identificador.
      const esPropiedad = previo && previo.t === 'pu' && previo.v === '.';
      empujar(PALABRAS_JS.has(palabra) && !esPropiedad ? 'pc' : 'id', palabra); i = j; continue;
    }
    empujar('pu', c); i++;
  }
  return out;
}

// CSS. Tipos: es, co, ca, ar (@regla), pu, tx (resto: selectores, propiedades, valores).
export function lexicoCSS(s) {
  const out = [];
  const n = s.length;
  let i = 0;
  while (i < n) {
    const c = s[i];
    let j;
    if (/\s/.test(c)) { j = i + 1; while (j < n && /\s/.test(s[j])) j++; out.push({ t: 'es', v: s.slice(i, j) }); i = j; continue; }
    if (c === '/' && s[i + 1] === '*') { j = s.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; out.push({ t: 'co', v: s.slice(i, j) }); i = j; continue; }
    if (c === '\'' || c === '"') {
      j = i + 1;
      while (j < n && s[j] !== c && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1;
      j = Math.min(n, j + 1); out.push({ t: 'ca', v: s.slice(i, j) }); i = j; continue;
    }
    if (c === '@') { j = i + 1; while (j < n && /[\w-]/.test(s[j])) j++; out.push({ t: 'ar', v: s.slice(i, j) }); i = j; continue; }
    if ('{};:,()'.includes(c)) { out.push({ t: 'pu', v: c }); i++; continue; }
    j = i + 1;
    while (j < n && !/\s/.test(s[j]) && !'{};:,()\'"@'.includes(s[j]) && !(s[j] === '/' && s[j + 1] === '*')) j++;
    out.push({ t: 'tx', v: s.slice(i, j) }); i = j;
  }
  return out;
}

// HTML. Tipos: tx (texto), co (comentario), dt (doctype), et (etiqueta completa
// "<...>"), y el contenido de <script>/<style> como 'script'/'style' crudo.
export function lexicoHTML(s) {
  const out = [];
  const n = s.length;
  let i = 0;
  while (i < n) {
    if (s.startsWith('<!--', i)) { let j = s.indexOf('-->', i + 4); j = j < 0 ? n : j + 3; out.push({ t: 'co', v: s.slice(i, j) }); i = j; continue; }
    if (s[i] === '<' && /[!/a-zA-Z?]/.test(s[i + 1] || '')) {
      let j = i + 1;
      let q = null;
      while (j < n) {
        const c = s[j];
        if (q) { if (c === q) q = null; } else if (c === '"' || c === '\'') q = c; else if (c === '>') break;
        j++;
      }
      j = Math.min(n, j + 1);
      const etiqueta = s.slice(i, j);
      out.push({ t: /^<!/.test(etiqueta) ? 'dt' : 'et', v: etiqueta });
      i = j;
      // Contenido sin etiquetas dentro: <script>, <style> y texto de <textarea>/<title>.
      const m = /^<(script|style|textarea|title)\b/i.exec(etiqueta);
      if (m && !/\/>$/.test(etiqueta)) {
        const cierre = new RegExp('</' + m[1] + '\\s*>', 'i');
        const resto = s.slice(i);
        const k = resto.search(cierre);
        const fin = k < 0 ? n : i + k;
        const tipo = m[1].toLowerCase();
        if (fin > i) out.push({ t: tipo === 'script' || tipo === 'style' ? tipo : 'tx', v: s.slice(i, fin) });
        i = fin;
      }
      continue;
    }
    let j = s.indexOf('<', i + 1);
    if (j < 0) j = n;
    out.push({ t: 'tx', v: s.slice(i, j) });
    i = j;
  }
  return out;
}

// Lenguaje de un <script> segun su atributo type.
export function lenguajeDeScript(etiqueta) {
  const m = /\stype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(etiqueta || '');
  const tipo = m ? (m[1] ?? m[2] ?? m[3] ?? '').trim().toLowerCase() : '';
  if (!tipo || tipo === 'module' || /^(text|application)\/(x-)?(java|ecma)script$|jscript|livescript/.test(tipo)) return 'js';
  if (/json|importmap|speculationrules/.test(tipo)) return 'json';
  return 'texto';
}

export function lenguajeDe(url, tipo, mime) {
  const ruta = (() => { try { return new URL(url).pathname.toLowerCase(); } catch (e) { return String(url).toLowerCase(); } })();
  mime = (mime || '').toLowerCase();
  if (tipo === 'Document' || /\.(html?|svg|xml)$/.test(ruta) || /html|svg|xml/.test(mime)) return 'html';
  if (tipo === 'Stylesheet' || /\.css$/.test(ruta) || mime.includes('css')) return 'css';
  if (/\.json$|\.map$/.test(ruta) || mime.includes('json')) return 'json';
  if (tipo === 'Script' || /\.m?js$|\.cjs$/.test(ruta) || mime.includes('javascript') || mime.includes('ecmascript')) return 'js';
  return 'texto';
}
