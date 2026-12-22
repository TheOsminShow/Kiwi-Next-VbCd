// Acceso al Chrome DevTools Protocol de una pestana con chrome.debugger.
// La conexion es de la extension, no de cada pagina: el service worker y la
// pestana del DevKit comparten la misma.
export const VERSION_CDP = '1.3';

export const enviar = (tabId, metodo, params = {}) =>
  chrome.debugger.sendCommand({ tabId }, metodo, params);

// Igual, pero para un iframe de otro sitio (tiene su propia sesion dentro de la pestana).
export const enviarA = (tabId, sesion, metodo, params = {}) =>
  chrome.debugger.sendCommand(sesion ? { tabId, sessionId: sesion } : { tabId }, metodo, params);

export async function conectar(tabId) {
  try {
    await chrome.debugger.attach({ tabId }, VERSION_CDP);
  } catch (e) {
    if (!String(e && e.message).includes('lready attached')) throw e;
  }
}

export async function desconectar(tabId) {
  try {
    await chrome.debugger.detach({ tabId });
  } catch (e) {
    // No estaba conectada.
  }
}

export async function estaConectada(tabId) {
  const objetivos = await chrome.debugger.getTargets();
  return objetivos.some((t) => t.tabId === tabId && t.attached);
}
