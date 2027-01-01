// Ejecuta una funcion dentro de la pagina revisada, en un "mundo aislado": ve el
// mismo almacenamiento que la pagina (localStorage, IndexedDB...) pero no sus
// variables, y la pagina no ve las nuestras. Se usa para lo que el protocolo
// no deja hacer a las extensiones (DOMStorage, IndexedDB, ServiceWorker).
import { enviar } from './cdp.js';

export const MUNDO = 'Kiwi NXT DevKit';

export const ejecutarEnPagina = (tabId, funcion, ...args) => ejecutar(tabId, '', funcion, args);

async function ejecutar(tabId, antes, funcion, args) {
  const { frameTree } = await enviar(tabId, 'Page.getFrameTree');
  const { executionContextId } = await enviar(tabId, 'Page.createIsolatedWorld', {
    frameId: frameTree.frame.id, worldName: MUNDO,
  });
  const r = await enviar(tabId, 'Runtime.evaluate', {
    expression: `${antes}(${funcion.toString()})(...${JSON.stringify(args)})`,
    contextId: executionContextId,
    awaitPromise: true,
    returnByValue: true,
  });
  if (r.exceptionDetails) {
    const e = r.exceptionDetails;
    throw new Error((e.exception && (e.exception.description || e.exception.value)) || e.text || 'error en la página');
  }
  return r.result.value;
}

// Como ejecutarEnPagina, pero atada a un sitio (el que se ve ahora, si no se dice cual). La lista que
// muestra el DevKit puede ser de la pagina anterior: si la pestaña ya esta en otro sitio, no lee ni
// cambia nada. Se revisa dentro de la pagina, en el mismo paso: no queda un hueco entre mirar y hacer.
export async function fijarPagina(tabId, origen) {
  const sitio = origen || await ejecutarEnPagina(tabId, () => location.origin);
  const antes = `if (location.origin !== ${JSON.stringify(sitio)}) throw 'la pestaña ya está en otro sitio. Toca Actualizar y revisa antes de cambiar algo.';\n`;
  return (funcion, ...args) => ejecutar(tabId, antes, funcion, args);
}

export async function origenDe(tabId) {
  const { frameTree } = await enviar(tabId, 'Page.getFrameTree');
  const f = frameTree.frame;
  return { origen: f.securityOrigin || new URL(f.url).origin, url: f.url, arbol: frameTree };
}
