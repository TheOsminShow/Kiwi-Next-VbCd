// Leer, guardar y borrar cookies de la pagina revisada, tambien las HttpOnly.
import { enviar } from './cdp.js';
import { origenDe } from './pagina.js';

const sinPunto = (d) => d.replace(/^\./, '').toLowerCase();
// ¿La cookie es de este sitio? "mail.ejemplo.com" y ".ejemplo.com" son de "ejemplo.com".
export const esDelSitio = (dominio, sitio) => sinPunto(dominio) === sitio || sinPunto(dominio).endsWith('.' + sitio);

// ¿Se puede cargar o quitar con esta pagina abierta? Nunca lo de otro sitio, ni un dominio general como "com".
export const cabeEn = (dominio, { sitio, soloHost }) => !!sitio && (soloHost ? sinPunto(dominio) === sitio : esDelSitio(dominio, sitio));

export function urlDeCookie(c) {
  return (c.secure ? 'https://' : 'http://') + sinPunto(c.domain) + (c.path || '/');
}

// La pagina, sus iframes y el sitio: "ejemplo.com" aunque estes en "www.ejemplo.com".
export async function sitioDe(tabId) {
  const { origen, url, arbol } = await origenDe(tabId);
  const urls = [];
  (function recorrer(n) { if (/^https?:/.test(n.frame.url)) urls.push(n.frame.url); (n.childFrames || []).forEach(recorrer); })(arbol);
  if (!/^https?:/.test(url)) return { origen, url, urls: [...new Set(urls)], sitio: '', soloHost: true };
  const registrado = arbol.frame.domainAndRegistry;
  // soloHost: una IP, localhost o un dominio compartido ("github.io"). Lo que cuelga de ahi es de otros.
  return { origen, url, urls: [...new Set(urls)], sitio: (registrado || new URL(url).hostname).toLowerCase(), soloHost: !registrado };
}

const porNombre = (a, b) => a.name.localeCompare(b.name) || a.domain.localeCompare(b.domain);

// Cookies que ve la direccion actual (y sus iframes).
export async function cookiesDePagina(tabId) {
  const { urls } = await sitioDe(tabId);
  if (!urls.length) return [];
  return (await enviar(tabId, 'Network.getCookies', { urls })).cookies.sort(porNombre);
}
// Todas las del sitio: cualquier ruta y subdominio (cuentas.ejemplo.com, api.ejemplo.com...).
export async function cookiesDeSitio(tabId, sitio) {
  if (!sitio) return [];
  return (await enviar(tabId, 'Network.getAllCookies')).cookies.filter((c) => esDelSitio(c.domain, sitio)).sort(porNombre);
}

export function parametrosDeCookie(c, valor = c.value) {
  // Con url y sin domain queda "solo para este host", como la original.
  const p = { name: c.name, value: valor, url: urlDeCookie(c), path: c.path || '/', secure: !!c.secure, httpOnly: !!c.httpOnly };
  if (c.domain.startsWith('.')) p.domain = c.domain;
  if (c.sameSite) p.sameSite = c.sameSite;
  if (!c.session && c.expires > 0) p.expires = c.expires;
  if (c.priority) p.priority = c.priority;
  if (c.partitionKey) p.partitionKey = c.partitionKey;
  // Con url http, esto conserva que venia de https (schemeful same-site).
  if (c.sourceScheme && c.sourceScheme !== 'Unset') p.sourceScheme = c.sourceScheme;
  if (Number.isInteger(c.sourcePort)) p.sourcePort = c.sourcePort;
  return p;
}
export async function guardarCookie(tabId, c, valor = c.value) {
  const r = await enviar(tabId, 'Network.setCookie', parametrosDeCookie(c, valor));
  if (r && r.success === false) throw new Error('Chromium no aceptó la cookie.');
}
export async function borrarCookie(tabId, c) {
  const p = { name: c.name, domain: c.domain, path: c.path };
  if (c.partitionKey) p.partitionKey = c.partitionKey;
  await enviar(tabId, 'Network.deleteCookies', p);
}
