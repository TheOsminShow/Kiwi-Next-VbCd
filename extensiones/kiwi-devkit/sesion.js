// "Pasar sesion": lee las cookies del sitio (tambien las HttpOnly) para exportarlas
// en un formato estandar y las vuelve a poner al importarlas. Nada sale del telefono
// por su cuenta: lo mueve la persona. Los formatos los arma formato-cookies.js.
import { enviar } from './cdp.js';
import { ejecutarEnPagina } from './pagina.js';
import { cookiesDeSitio, esDelSitio, guardarCookie, borrarCookie } from './cookies.js';

// Corre dentro de la pagina: recarga (o navega) como el propio sitio, para que
// viajen tambien las cookies SameSite=Strict (una recarga de la extension no las manda).
function pRecargar(url) { if (url) location.replace(url); else location.reload(); }

export async function leerCookies(tabId, sitio) {
  return (await cookiesDeSitio(tabId, sitio)).map(({ size, ...c }) => c); // eslint-disable-line no-unused-vars
}

function esperarCarga(tabId, ms = 20000) {
  return new Promise((listo, mal) => {
    const fin = (f, v) => { clearTimeout(reloj); chrome.debugger.onEvent.removeListener(oir); f(v); };
    const oir = (fuente, metodo) => { if (fuente.tabId === tabId && !fuente.sessionId && metodo === 'Page.domContentEventFired') fin(listo); };
    const reloj = setTimeout(() => fin(mal, new Error('la página tardó demasiado en abrir')), ms);
    chrome.debugger.onEvent.addListener(oir);
  });
}

export async function cargarCookies(tabId, cookies, dominios, { limpiar, sitio }) {
  const ahora = Date.now() / 1000;
  const vigentes = cookies.filter((c) => c.session || c.expires > ahora);
  if (limpiar && vigentes.length) {
    // Solo las de los mismos dominios: mezclar una sesion vieja con la nueva suele dejarte fuera.
    const objetivo = sitio && dominios.every((d) => esDelSitio(d, sitio)) ? [sitio] : dominios;
    for (const c of (await enviar(tabId, 'Network.getAllCookies')).cookies) {
      if (objetivo.some((d) => esDelSitio(c.domain, d))) await borrarCookie(tabId, c);
    }
  }
  const malas = [];
  for (const c of vigentes) {
    try { await guardarCookie(tabId, c); } catch (e) { malas.push(c.name); }
  }
  const asentar = esperarCarga(tabId).catch(() => {});
  try { await ejecutarEnPagina(tabId, pRecargar, null); } catch (e) { /* la recarga corta el evaluate */ }
  await asentar;
  return { puestas: vigentes.length - malas.length, malas, vencidas: cookies.length - vigentes.length };
}
