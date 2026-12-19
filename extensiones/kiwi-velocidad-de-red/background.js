// Aplica la velocidad elegida a una pestana con chrome.debugger (Chrome DevTools
// Protocol), igual que el throttling de DevTools. La simulacion dura mientras la
// extension siga conectada a la pestana: "Sin limite" o cerrar el aviso de
// depuracion la quita.
import { PERFILES } from './perfiles.js';

const VERSION_CDP = '1.3';
const objetivo = (tabId) => ({ tabId });
const enviar = (tabId, metodo, params = {}) =>
  chrome.debugger.sendCommand(objetivo(tabId), metodo, params);

async function leerEstado() {
  return (await chrome.storage.session.get('estado')).estado || {};
}
async function guardarEstado(tabId, id) {
  const estado = await leerEstado();
  if (id) estado[tabId] = id; else delete estado[tabId];
  await chrome.storage.session.set({ estado });
}
async function mostrarInsignia(tabId, id) {
  try {
    await chrome.action.setBadgeText({ tabId, text: id ? PERFILES[id].insignia : '' });
    if (id) await chrome.action.setBadgeBackgroundColor({ tabId, color: '#C62828' });
  } catch (e) {
    // La pestana ya no existe.
  }
}

async function conectar(tabId) {
  try {
    await chrome.debugger.attach(objetivo(tabId), VERSION_CDP);
  } catch (e) {
    if (!String(e && e.message).includes('lready attached')) throw e;
  }
}

export async function aplicar(tabId, id) {
  if (id === 'sin-limite') return quitar(tabId);
  const p = PERFILES[id];
  if (!p) throw new Error('Perfil desconocido: ' + id);
  await conectar(tabId);
  await enviar(tabId, 'Network.enable');
  const condiciones = {
    offline: !!p.sinRed,
    latency: p.latencia,
    downloadThroughput: p.sinRed ? 0 : p.bajada,
    uploadThroughput: p.sinRed ? 0 : p.subida,
    connectionType: p.tipo,
  };
  try {
    // Metodo actual (Chromium 136+): reglas por URL; '' = todas las peticiones.
    await enviar(tabId, 'Network.emulateNetworkConditionsByRule', {
      emulateOfflineServiceWorker: !!p.sinRed,
      matchedNetworkConditions: [{ urlPattern: '', ...condiciones }],
    });
    // Y lo que ve la pagina en navigator.onLine / navigator.connection.
    await enviar(tabId, 'Network.overrideNetworkState', condiciones);
  } catch (e) {
    // Chromium mas viejo: metodo clasico.
    await enviar(tabId, 'Network.emulateNetworkConditions', condiciones);
  }
  await guardarEstado(tabId, id);
  await mostrarInsignia(tabId, id);
}

export async function quitar(tabId) {
  try {
    await chrome.debugger.detach(objetivo(tabId));
  } catch (e) {
    // No estaba conectada.
  }
  await guardarEstado(tabId, null);
  await mostrarInsignia(tabId, null);
}

chrome.debugger.onDetach.addListener(async (fuente) => {
  if (fuente.tabId !== undefined) {
    await guardarEstado(fuente.tabId, null);
    await mostrarInsignia(fuente.tabId, null);
  }
});
chrome.tabs.onRemoved.addListener((tabId) => guardarEstado(tabId, null));

chrome.runtime.onMessage.addListener((msg, _sender, responder) => {
  (async () => {
    if (msg.tipo === 'estado') {
      responder({ ok: true, id: (await leerEstado())[msg.tabId] || 'sin-limite' });
      return;
    }
    if (msg.tipo === 'aplicar') {
      await aplicar(msg.tabId, msg.id);
      if (msg.recargar) await chrome.tabs.reload(msg.tabId, { bypassCache: true });
      responder({ ok: true });
    }
  })().catch((e) => responder({ ok: false, error: String((e && e.message) || e) }));
  return true;
});

// Para las pruebas automaticas.
globalThis.kiwiVelocidad = { aplicar, quitar };
