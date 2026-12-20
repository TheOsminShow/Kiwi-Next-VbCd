// Ejecuta una funcion dentro de la pagina revisada, en un "mundo aislado": ve el
// mismo almacenamiento que la pagina (localStorage, IndexedDB...) pero no sus
// variables, y la pagina no ve las nuestras. Se usa para lo que el protocolo
// no deja hacer a las extensiones (DOMStorage, IndexedDB, ServiceWorker).
import { enviar } from './cdp.js';

export const MUNDO = 'Kiwi NXT DevKit';

export async function ejecutarEnPagina(tabId, funcion, ...args) {
  const { frameTree } = await enviar(tabId, 'Page.getFrameTree');
  const { executionContextId } = await enviar(tabId, 'Page.createIsolatedWorld', {
    frameId: frameTree.frame.id, worldName: MUNDO,
  });
  const r = await enviar(tabId, 'Runtime.evaluate', {
    expression: `(${funcion.toString()})(...${JSON.stringify(args)})`,
    contextId: executionContextId,
    awaitPromise: true,
    returnByValue: true,
  });
  if (r.exceptionDetails) {
    const e = r.exceptionDetails;
    throw new Error((e.exception && e.exception.description) || e.text || 'error en la página');
  }
  return r.result.value;
}

export async function origenDe(tabId) {
  const { frameTree } = await enviar(tabId, 'Page.getFrameTree');
  const f = frameTree.frame;
  return { origen: f.securityOrigin || new URL(f.url).origin, url: f.url, arbol: frameTree };
}
