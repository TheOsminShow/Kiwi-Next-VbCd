// De los caminos y las reglas de un perfil a lo que entiende chrome.proxy.
// Con un solo servidor se usa "fixed_servers": no corre ningún script por cada pedido y nunca
// sale directo. El PAC queda para cuando hace falta: varios caminos, "solo estos sitios",
// servidor de entrada y las pruebas.
import { direccion } from './datos.js';

const PALABRA = { http: 'PROXY', https: 'HTTPS', socks4: 'SOCKS4', socks5: 'SOCKS5' };
// Un puerto donde no contesta nadie. Va al final de las cadenas: un navegador que no las entienda
// saldría directo, y así se queda sin conexión en vez de enseñar tu IP.
const PARED = 'PROXY 127.0.0.1:9';

const SUFIJOS_LOCALES = ['.local', '.lan', '.home.arpa'];
const REDES_LOCALES = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '169.254.0.0/16', 'fc00::/7', 'fe80::/10'];

export function palabraDe(c) {
  if (c.entrada) return `[https://${direccion(c.entrada)} ${c.tipo}://${direccion(c)}]`;
  return `${PALABRA[c.tipo]} ${direccion(c)}`;
}
// Sin ningún camino también va la pared: para el navegador, una lista vacía es "sal directo".
export const listaDe = (caminos) => [...caminos.map(palabraDe), ...(!caminos.length || caminos.some((c) => c.entrada) ? [PARED] : [])].join('; ');

// Corre dentro del PAC: no puede usar nada de afuera. DATOS lo pone pacDe().
// Solo ASCII adentro, también en los comentarios: chrome.proxy rechaza un PAC con acentos.
// "nombres" sirve para saber qué dirección da el DNS: un PAC solo puede contarlo en el texto de un error.
/* global DATOS, dnsResolve */
function buscar(url, host) {
  let h = host.toLowerCase();
  if (h.slice(-1) === '.') h = h.slice(0, -1);
  const sirven = !DATOS.caduca || Date.now() < DATOS.caduca;
  if (sirven && DATOS.nombres && Object.prototype.hasOwnProperty.call(DATOS.nombres, h)) throw new Error('KIWI ' + h + ' ' + dnsResolve(DATOS.nombres[h]) + ' ');
  if (sirven && Object.prototype.hasOwnProperty.call(DATOS.pruebas, h)) return DATOS.pruebas[h];
  if (DATOS.local) {
    const v4 = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(h);
    if (v4 && (v4[1] === '10' || (v4[1] === '192' && v4[2] === '168') || (v4[1] === '169' && v4[2] === '254') || (v4[1] === '172' && v4[2] >= 16 && v4[2] <= 31))) return 'DIRECT';
    if (h.indexOf(':') >= 0) { if (/^(f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):/.test(h)) return 'DIRECT'; } else if (h.indexOf('.') < 0) return 'DIRECT';
    for (let i = 0; i < DATOS.sufijos.length; i++) if (h.slice(-DATOS.sufijos[i].length) === DATOS.sufijos[i]) return 'DIRECT';
  }
  if (DATOS.alcance === 'todo') return DATOS.salida;
  let esta = false;
  for (let i = 0; i < DATOS.sitios.length && !esta; i++) { const s = DATOS.sitios[i]; esta = h === s || h.slice(-s.length - 1) === '.' + s; }
  return esta === (DATOS.alcance === 'solo') ? DATOS.salida : 'DIRECT';
}

// Lo que duran las reglas de prueba. Si el navegador se cierra a media revisión nadie las quita: así, al
// reabrirlo, manda el perfil aunque la extensión todavía no haya despertado. Ninguna revisión usa las mismas
// más de medio minuto.
const DURAN = 60000;

// reglas: { alcance, sitios, local }. pruebas: { host: salida } para medir un camino sin tocar lo demás.
// nombres: { host inventado: nombre que se quiere buscar }, solo mientras se revisa la red.
export function pacDe(salida, reglas, pruebas = {}, nombres = undefined) {
  const caduca = nombres || Object.keys(pruebas).length ? Date.now() + DURAN : undefined;
  const datos = { caduca, nombres, salida, pruebas, alcance: reglas.alcance, sitios: reglas.sitios, local: reglas.local, sufijos: SUFIJOS_LOCALES };
  return `const DATOS = ${JSON.stringify(datos)};\nfunction FindProxyForURL(url, host) { return buscar(url, host); }\n${buscar}\n`;
}
export const valorPac = (...args) => ({ mode: 'pac_script', pacScript: { data: pacDe(...args), mandatory: true } });

export const REGLAS_APAGADO = { alcance: 'todo', sitios: [], local: false };

export function valorDe(caminos, reglas) {
  if (caminos.length === 1 && !caminos[0].entrada && reglas.alcance !== 'solo') {
    const [c] = caminos;
    const sinProxy = [...(reglas.local ? ['<local>', ...SUFIJOS_LOCALES.map((s) => '*' + s), ...REDES_LOCALES] : []),
      ...(reglas.alcance === 'menos' ? reglas.sitios.flatMap((s) => (/^[\d.]+$|:/.test(s) ? [s.includes(':') ? `[${s}]` : s] : [s, `*.${s}`])) : [])];
    return { mode: 'fixed_servers', rules: { singleProxy: { scheme: c.tipo, host: c.host, port: c.puerto }, bypassList: sinProxy } };
  }
  return valorPac(listaDe(caminos), reglas);
}
