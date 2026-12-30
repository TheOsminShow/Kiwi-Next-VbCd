// Pegar listas de proxies: las de los proveedores (NaProxy, Novada y parecidos), direcciones
// tipo://..., archivos de Clash o mihomo y la copia de la propia extensión.
import { TIPOS, limpiarHost, limpiarServidor, limpiarPerfil, conCorchetes, nuevoId } from './datos.js';

const esPuerto = (t) => /^\d{1,5}$/.test(t) && Number(t) >= 1 && Number(t) <= 65535;
const pareceHost = (t) => (/^[^\s:@/]+\.[^\s:@/]+$/.test(t) || t === 'localhost' || /^\[[0-9a-f:.]+\]$/i.test(t)) && !!limpiarHost(t);
const decodificar = (t) => { try { return decodeURIComponent(t); } catch (e) { return t; } };

const TIPO_DE = { http: 'http', https: 'https', socks: 'socks5', socks5: 'socks5', socks5h: 'socks5', socks4: 'socks4', socks4a: 'socks4', 'naive+https': 'https' };
const AJENOS = { ss: 'Shadowsocks', ssr: 'ShadowsocksR', vmess: 'VMess', vless: 'VLESS', trojan: 'Trojan', hysteria: 'Hysteria', hysteria2: 'Hysteria2', hy2: 'Hysteria2', tuic: 'TUIC', wireguard: 'WireGuard', wg: 'WireGuard', anytls: 'AnyTLS', snell: 'Snell', mieru: 'Mieru', ssh: 'SSH' };

// Una línea a { tipo, host, puerto, usuario, clave, nombre }. Devuelve null si no se entiende.
export function leerLinea(linea, tipo = 'http') {
  let t = linea.trim(); let nombre = '';
  const esquema = /^([a-z][a-z0-9+]*):\/\//i.exec(t);
  if (esquema) {
    tipo = TIPO_DE[esquema[1].toLowerCase()];
    if (!tipo) return null;
    t = t.slice(esquema[0].length);
    const n = t.indexOf('#');
    if (n >= 0) { nombre = decodificar(t.slice(n + 1)); t = t.slice(0, n); }
    t = t.replace(/[/?][^@]*$/, '');
    if (t && !/:\d{1,5}$/.test(t.slice(t.lastIndexOf('@') + 1))) t += `:${TIPOS[tipo].puerto}`; // https://proxy.ejemplo.com
  }
  const listo = (host, puerto, usuario = '', clave = '') => ({ tipo, host: host.replace(/^\[|\]$/g, ''), puerto: Number(puerto), usuario, clave, nombre });
  const partir = (x) => { const i = x.indexOf(':'); return i < 0 ? [x, ''] : [x.slice(0, i), x.slice(i + 1)]; };

  // usuario:contraseña@ip:puerto. La arroba buena es la última: una contraseña puede llevar otra.
  const normal = /^(.*)@(\[[^\]]+\]|[^\s:@]+):(\d{1,5})$/.exec(t);
  if (normal && esPuerto(normal[3]) && pareceHost(normal[2])) {
    const [u, c] = partir(normal[1]);
    return esquema ? listo(normal[2], normal[3], decodificar(u), decodificar(c)) : listo(normal[2], normal[3], u, c);
  }
  // ip:puerto@usuario:contraseña
  const alReves = /^(\[[^\]]+\]|[^\s:@]+):(\d{1,5})@(.+)$/.exec(t);
  if (alReves && esPuerto(alReves[2]) && pareceHost(alReves[1])) return listo(alReves[1], alReves[2], ...partir(alReves[3]));

  if (!t.includes(':') || /[\s|;,]/.test(t)) {
    const c = t.split(/[\s|;,]+/).filter(Boolean);
    if (c.length === 2 || c.length === 4) t = c.join(':');
  }
  const ip6 = /^(\[[^\]]+\]):(\d{1,5})(?::([^:]*):(.*))?$/.exec(t);
  if (ip6) return pareceHost(ip6[1]) && esPuerto(ip6[2]) ? listo(ip6[1], ip6[2], ip6[3], ip6[4]) : null;
  const p = t.split(':');
  // ip:puerto y ip:puerto:usuario:contraseña
  if ((p.length === 2 || p.length >= 4) && pareceHost(p[0]) && esPuerto(p[1])) return listo(p[0], p[1], p[2], p.slice(3).join(':'));
  // usuario:contraseña:ip:puerto
  if (p.length >= 4 && pareceHost(p.at(-2)) && esPuerto(p.at(-1))) return listo(p.at(-2), p.at(-1), p[0], p.slice(1, -2).join(':'));
  return null;
}

// Lo justo de YAML para la lista "proxies:" de Clash: elementos en una línea { a: b } o en varias.
function valorYaml(t) {
  t = t.trim();
  if (/^"(?:[^"\\]|\\.)*"$/.test(t)) { try { return JSON.parse(t); } catch (e) { return t.slice(1, -1); } }
  if (/^'.*'$/.test(t)) return t.slice(1, -1).replace(/''/g, "'");
  return t.replace(/\s+#.*$/, '');
}
function separar(texto) {
  const trozos = []; let actual = ''; let comilla = ''; let nivel = 0;
  for (const c of texto) {
    if (comilla) { if (c === comilla) comilla = ''; } else if (c === '"' || c === "'") comilla = c;
    else if (c === '{' || c === '[') nivel++;
    else if (c === '}' || c === ']') nivel--;
    if (c === ',' && !comilla && !nivel) { trozos.push(actual); actual = ''; } else actual += c;
  }
  return [...trozos, actual];
}
const campo = (t) => /^\s*("[^"]*"|'[^']*'|[^\s:{}"'][^:]*?)\s*:(?:\s+(.*))?$/.exec(t);
export function leerClash(texto) {
  const lista = []; let dentro = false; let actual = null; let sangria = 0;
  for (const linea of texto.replace(/\r/g, '').split('\n')) {
    if (!linea.trim() || /^\s*#/.test(linea)) continue;
    if (/^\S/.test(linea) && !/^-/.test(linea)) { dentro = /^(proxies|Proxy)\s*:/.test(linea); actual = null; continue; }
    if (!dentro) continue;
    const guion = /^(\s*)-\s+(.*)$/.exec(linea);
    if (guion && (!actual || guion[1].length <= sangria)) {
      actual = {}; sangria = guion[1].length; lista.push(actual);
      const enLinea = /^\{(.*)\}\s*(?:#.*)?$/.exec(guion[2]);
      if (enLinea) { for (const x of separar(enLinea[1])) { const c = campo(x); if (c) actual[valorYaml(c[1])] = valorYaml(c[2] || ''); } continue; }
      actual.sangria = linea.length - guion[2].length;
      const c = campo(guion[2]); if (c) actual[valorYaml(c[1])] = valorYaml(c[2] || '');
      continue;
    }
    if (!actual || actual.sangria === undefined) continue;
    if (/^\s*/.exec(linea)[0].length !== actual.sangria) continue; // opciones de adentro: no hacen falta
    const c = campo(linea); if (c) actual[valorYaml(c[1])] = valorYaml(c[2] || '');
  }
  return lista;
}

// Devuelve { servidores, perfiles, ajenos: [{ nombre, tipo }], malas: [líneas] }. No guarda nada.
export function leerLista(texto, { tipo = 'http', servidores: existentes = [] } = {}) {
  const r = { servidores: [], perfiles: [], ajenos: [], malas: [] };
  const igual = (a, b) => a.host === b.host && a.puerto === b.puerto && a.usuario === b.usuario && a.tipo === b.tipo;
  const agregar = (s, origen) => {
    try {
      const limpio = limpiarServidor({ ...s, id: s.id || nuevoId() }, [...existentes, ...r.servidores]);
      if ([...existentes, ...r.servidores].some((x) => igual(x, limpio))) return;
      r.servidores.push(limpio);
    } catch (e) { r.malas.push(origen); }
  };
  texto = String(texto || '').replace(/^\uFEFF/, '').trim();

  if (texto.startsWith('{')) {
    let copia; try { copia = JSON.parse(texto); } catch (e) { r.malas.push('El archivo no es una copia válida.'); return r; }
    if (!copia || copia.app !== 'kiwi-nxt-proxy' || !Array.isArray(copia.servidores)) { r.malas.push('El archivo no es una copia de Kiwi NXT Proxy.'); return r; }
    // Los de entrada van primero: los demás los nombran. Los id se cambian para no pisar los que ya hay.
    const ids = new Map();
    const orden = [...copia.servidores].sort((a, b) => !!(a && a.entrada) - !!(b && b.entrada));
    for (const s of orden) {
      if (!s || typeof s !== 'object') continue;
      const antes = r.servidores.length; const id = nuevoId();
      agregar({ ...s, id, entrada: ids.get(s.entrada) || '' }, String(s.nombre || s.host));
      const ya = r.servidores.length > antes ? r.servidores.at(-1) : [...existentes, ...r.servidores].find((x) => igual(x, { ...s, puerto: Number(s.puerto), usuario: s.usuario || '' }));
      if (ya) ids.set(s.id, ya.id);
    }
    for (const p of copia.perfiles || []) {
      try { r.perfiles.push(limpiarPerfil({ ...p, id: nuevoId(), servidores: (p.servidores || []).map((id) => ids.get(id)) }, [...existentes, ...r.servidores])); } catch (e) { r.malas.push(String(p && p.nombre)); }
    }
    return r;
  }

  if (/^(proxies|Proxy)\s*:/m.test(texto)) {
    const lista = leerClash(texto); const porNombre = new Map();
    for (const p of [...lista].sort((a, b) => !!a['dialer-proxy'] - !!b['dialer-proxy'])) {
      const cifrado = p.tls === 'true';
      const t = p.type === 'http' ? (cifrado ? 'https' : 'http') : p.type === 'naive' ? 'https' : p.type === 'socks5' && !cifrado ? 'socks5' : null;
      if (!t) { r.ajenos.push({ nombre: p.name || p.server || '', tipo: AJENOS[p.type] || p.type || '?' }); continue; }
      const antes = r.servidores.length;
      const entrada = porNombre.get(p['dialer-proxy']);
      agregar({ nombre: p.name, tipo: t, host: p.server, puerto: p.port, usuario: p.username, clave: p.password, entrada: entrada && entrada.tipo === 'https' ? entrada.id : '' }, p.name || p.server);
      if (r.servidores.length > antes) porNombre.set(p.name, r.servidores.at(-1));
      if (p['dialer-proxy'] && !entrada) r.ajenos.push({ nombre: p.name, tipo: `entrada "${p['dialer-proxy']}"` });
    }
    return r;
  }

  for (const linea of texto.split(/\r?\n/)) {
    const t = linea.trim();
    if (!t || t.startsWith('#') || t.startsWith('//')) continue;
    const esquema = (/^([a-z0-9+]+):\/\//i.exec(t) || [])[1];
    if (esquema && AJENOS[esquema.toLowerCase()]) { r.ajenos.push({ nombre: decodificar(t.split('#')[1] || '').slice(0, 60), tipo: AJENOS[esquema.toLowerCase()] }); continue; }
    const s = leerLinea(t, tipo);
    if (s) agregar(s, t); else r.malas.push(t);
  }
  return r;
}

export function exportar({ servidores, perfiles }, conClaves) {
  const quitar = (s) => ({ ...s, clave: conClaves ? s.clave : '' });
  return JSON.stringify({ app: 'kiwi-nxt-proxy', version: 1, claves: !!conClaves, servidores: servidores.map(quitar), perfiles }, null, 2) + '\n';
}

// Los proveedores de proxies residenciales guardan el país y la sesión dentro del usuario:
//   proxy-A123_area-US_state-alabama        (NaProxy)
//   CUENTA-zone-res-region-us-session-ab12  (Novada)
// Solo se cambia lo que el usuario ya trae: no se inventan partes que el proveedor quizá no entienda.
const PAIS = /([_-](?:area|region|country|cc|geo)-)([a-z]{2})(?=$|[_-])/i;
const LUGAR = /[_-](?:state|city|st|asn|isp)-[^_-]+/gi;
const SESION = /([_-](?:session|sessid|sess|sid|sessionid)-)([a-z0-9]+)(?=$|[_-])/i;
export const paisDe = (usuario) => (PAIS.exec(usuario || '') || [])[2]?.toUpperCase() || '';
export const sesionDe = (usuario) => (SESION.exec(usuario || '') || [])[2] || '';
export function ponerPais(usuario, pais) {
  // El estado y la ciudad son del país de antes: se quitan.
  return usuario.replace(PAIS, (_, antes, viejo) => antes + (viejo === viejo.toUpperCase() ? pais.toUpperCase() : pais.toLowerCase())).replace(LUGAR, '');
}
export function ponerSesion(usuario, azar = Math.random) {
  return usuario.replace(SESION, (_, antes, viejo) => antes + Array.from({ length: Math.max(6, Math.min(16, viejo.length)) }, () => {
    const letras = /[a-z]/i.test(viejo) ? 'abcdefghijkmnpqrstuvwxyz23456789' : '0123456789';
    return letras[Math.floor(azar() * letras.length)];
  }).join(''));
}
// Casi todos los llevan en el usuario. IPRoyal los pone en la contraseña: CLAVE_country-us_session-ab12cd34.
export const paisDelServidor = (s) => paisDe(s.usuario) || paisDe(s.clave);
export const conPais = (s, pais) => (paisDe(s.usuario) ? { ...s, usuario: ponerPais(s.usuario, pais) } : { ...s, clave: ponerPais(s.clave || '', pais) });
export const tieneSesion = (s) => !!(sesionDe(s.usuario) || sesionDe(s.clave));
export const conSesion = (s) => (sesionDe(s.usuario) ? { ...s, usuario: ponerSesion(s.usuario) } : { ...s, clave: ponerSesion(s.clave || '') });
export const enTexto = (s) => `${s.tipo}://${s.usuario ? `${encodeURIComponent(s.usuario)}:${encodeURIComponent(s.clave)}@` : ''}${conCorchetes(s.host)}:${s.puerto}`;
