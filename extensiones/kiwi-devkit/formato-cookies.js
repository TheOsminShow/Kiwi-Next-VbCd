// Cookies en los formatos estandar que entienden otros editores (Cookie-Editor,
// EditThisCookie, curl/wget...): JSON, cadena de encabezado y Netscape (cookies.txt).
// Sirve para "Copiar todas" y para "Pasar sesion": exportar e importar.

export const FORMATOS = [['json', 'JSON'], ['header', 'Cadena de encabezado'], ['netscape', 'Netscape']];
const SALIDA_SAMESITE = { None: 'no_restriction', Lax: 'lax', Strict: 'strict' };
const ENTRADA_SAMESITE = { no_restriction: 'None', none: 'None', lax: 'Lax', strict: 'Strict', unspecified: undefined, '': undefined };
const texto = (v, max = 1e6) => typeof v === 'string' && v.length <= max;
const UNO_DE = (v, lista) => (lista.includes(v) ? v : undefined);
const sinPunto = (d) => d.replace(/^\./, '');

// Cookie de Chromium -> objeto estandar (el que exporta Cookie-Editor).
export function cookieAObjeto(c) {
  const o = { domain: c.domain, name: c.name, value: c.value, path: c.path || '/',
    hostOnly: !c.domain.startsWith('.'), httpOnly: !!c.httpOnly, secure: !!c.secure,
    sameSite: SALIDA_SAMESITE[c.sameSite] || 'unspecified', session: !!c.session };
  if (!c.session && c.expires > 0) o.expirationDate = c.expires;
  // Extras de Chromium: otros editores los ignoran; a nosotros nos sirven para que vuelva igual.
  if (c.priority) o.priority = c.priority;
  if (c.sourceScheme && c.sourceScheme !== 'Unset') o.sourceScheme = c.sourceScheme;
  if (Number.isInteger(c.sourcePort)) o.sourcePort = c.sourcePort;
  if (c.partitionKey) o.partitionKey = c.partitionKey;
  return o;
}

export const aJSON = (cookies) => JSON.stringify(cookies.map(cookieAObjeto), null, 2);
// La cadena del encabezado "Cookie:" (lo que la pagina manda). Sin atributos.
export const aHeader = (cookies) => cookies.map((c) => `${c.name}=${c.value}`).join('; ');
// Formato Netscape (cookies.txt). #HttpOnly_ marca las HttpOnly, como curl y wget.
export function aNetscape(cookies) {
  const lineas = ['# Netscape HTTP Cookie File', '# Generado por Kiwi NXT DevKit. Cada línea es una cookie.', ''];
  for (const c of cookies) {
    const expira = c.session || !(c.expires > 0) ? 0 : Math.floor(c.expires);
    lineas.push((c.httpOnly ? '#HttpOnly_' : '') + [c.domain, c.domain.startsWith('.') ? 'TRUE' : 'FALSE',
      c.path || '/', c.secure ? 'TRUE' : 'FALSE', expira, c.name, c.value].join('\t'));
  }
  return lineas.join('\n') + '\n';
}

export function exportar(cookies, formato) {
  if (formato === 'header') return aHeader(cookies);
  if (formato === 'netscape') return aNetscape(cookies);
  return aJSON(cookies);
}

// ---------- Leer ----------
function limpiarObjeto(c) {
  if (!c || !texto(c.name, 4096) || !texto(String(c.value), 65536) || !texto(c.domain, 255)) return null;
  if (!/^\.?([a-z0-9_-]+\.)*[a-z0-9_-]+$/i.test(c.domain) && !/^\[[0-9a-f:]+\]$/i.test(c.domain)) return null;
  const expira = Number(c.expirationDate ?? c.expires);
  const same = ENTRADA_SAMESITE[String(c.sameSite || '').toLowerCase()];
  const soloHost = c.hostOnly === true;
  const deDominio = c.hostOnly === false && !c.domain.startsWith('.');
  const o = { name: c.name, value: String(c.value), domain: soloHost ? sinPunto(c.domain) : deDominio ? '.' + c.domain : c.domain,
    path: texto(c.path, 4096) && String(c.path).startsWith('/') ? c.path : '/', secure: c.secure === true, httpOnly: c.httpOnly === true,
    sameSite: same, session: !(expira > 0), expires: expira > 0 ? expira : -1, priority: UNO_DE(c.priority, ['Low', 'Medium', 'High']),
    sourceScheme: UNO_DE(c.sourceScheme, ['Secure', 'NonSecure']), sourcePort: Number.isInteger(c.sourcePort) ? c.sourcePort : undefined };
  const k = c.partitionKey;
  if (k && typeof k === 'object' && texto(k.topLevelSite, 500)) o.partitionKey = { topLevelSite: k.topLevelSite, hasCrossSiteAncestor: !!k.hasCrossSiteAncestor };
  return o;
}

function deJSON(crudo) {
  let datos;
  try { datos = JSON.parse(crudo); } catch (e) { throw new Error('El JSON está incompleto o tiene cambios.'); }
  const lista = Array.isArray(datos) ? datos : Array.isArray(datos.cookies) ? datos.cookies : null;
  if (!lista) throw new Error('El JSON no trae una lista de cookies.');
  return lista;
}
function deNetscape(crudo) {
  const out = [];
  for (const linea of crudo.split(/\r?\n/)) {
    if (!linea.trim()) continue;
    const httpOnly = linea.startsWith('#HttpOnly_');
    const cuerpo = httpOnly ? linea.slice('#HttpOnly_'.length) : linea;
    if (cuerpo.startsWith('#')) continue; // comentario
    const p = cuerpo.split('\t');
    if (p.length < 7) continue;
    const [domain, , path, secure, expira, name, ...resto] = p;
    out.push({ domain, hostOnly: !domain.startsWith('.'), path, secure: secure.toUpperCase() === 'TRUE', httpOnly,
      expirationDate: Number(expira) > 0 ? Number(expira) : undefined, name, value: resto.join('\t') });
  }
  if (!out.length) throw new Error('El texto Netscape no trae cookies (necesita columnas separadas por tabulador).');
  return out;
}
function deHeader(crudo, origen) {
  if (!origen) throw new Error('Para una cadena de encabezado, abre primero la página y vuelve a cargar.');
  const u = new URL(origen);
  const base = { domain: u.hostname, hostOnly: true, path: '/', secure: u.protocol === 'https:' };
  const out = [];
  for (const par of crudo.replace(/^cookie:/i, '').split(';')) {
    const i = par.indexOf('=');
    if (i < 1) continue;
    out.push({ ...base, name: par.slice(0, i).trim(), value: par.slice(i + 1).trim() });
  }
  if (!out.length) throw new Error('No se encontraron cookies en la cadena.');
  return out;
}

// parsear(texto, origen) -> { cookies, formato, dominios, vencidas }.
// Detecta JSON, Netscape o cadena de encabezado. origen: la página actual (para la cadena).
export function parsear(entrada, origen = '') {
  const t = String(entrada || '').trim();
  if (!t) throw new Error('No hay nada que cargar.');
  if (t.length > 40 * 1024 * 1024) throw new Error('El texto es demasiado grande.');
  let crudo;
  let formato;
  if (t[0] === '[' || t[0] === '{') { crudo = deJSON(t); formato = 'json'; }
  else if (t.includes('\t') || /^#\s*Netscape/i.test(t) || t.startsWith('#HttpOnly_')) { crudo = deNetscape(t); formato = 'netscape'; }
  else if (t.includes('=')) { crudo = deHeader(t, origen); formato = 'header'; }
  else throw new Error('No reconocí el formato. Usa JSON, Netscape o una cadena de encabezado.');
  const cookies = crudo.map(limpiarObjeto).filter(Boolean);
  if (!cookies.length) throw new Error('No trae ninguna cookie válida.');
  const ahora = Date.now() / 1000;
  return { cookies, formato, dominios: [...new Set(cookies.map((c) => sinPunto(c.domain)))].sort(),
    vencidas: cookies.filter((c) => !c.session && c.expires <= ahora).length };
}
