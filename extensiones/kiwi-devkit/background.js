// Service worker del DevKit: aplica los perfiles de red y decide cuando soltar
// la pestana. Mientras hay un perfil activo o una pestana del DevKit abierta
// para esa pagina, la extension sigue conectada; si no, se desconecta para
// que desaparezca el aviso de depuracion.
import { PERFILES, SIN_MODIFICACION } from './perfiles.js';
import { conectar, desconectar, enviar } from './cdp.js';

const inspectores = new Map(); // tabId -> cantidad de pestanas del DevKit abiertas

async function leerEstado() {
  return (await chrome.storage.session.get('estado')).estado || {};
}
async function guardarEstado(tabId, id) {
  const estado = await leerEstado();
  if (id && id !== SIN_MODIFICACION) estado[tabId] = id; else delete estado[tabId];
  await chrome.storage.session.set({ estado });
}
export async function perfilDe(tabId) {
  return (await leerEstado())[tabId] || SIN_MODIFICACION;
}
async function mostrarInsignia(tabId, id) {
  const texto = (PERFILES[id] && PERFILES[id].insignia) || '';
  try {
    await chrome.action.setBadgeText({ tabId, text: texto });
    if (texto) await chrome.action.setBadgeBackgroundColor({ tabId, color: '#C62828' });
  } catch (e) {
    // La pestana ya no existe.
  }
}

async function soltarSiNadieLaUsa(tabId) {
  if ((inspectores.get(tabId) || 0) > 0) return;
  if ((await perfilDe(tabId)) === SIN_MODIFICACION) {
    await desconectar(tabId);
    return;
  }
  // Sigue conectada por el perfil de red: se apaga lo que solo usaba la pestana del DevKit.
  const colectores = (await chrome.storage.session.get('colectores')).colectores || {};
  const pasos = [['Runtime.disable'], ['Log.disable'], ['Debugger.disable'], ['Performance.disable'], ['Tracing.end'],
    ['Network.setCacheDisabled', { cacheDisabled: false }], ['Network.setBypassServiceWorker', { bypass: false }],
    ['Target.setAutoAttach', { autoAttach: false, waitForDebuggerOnStart: false, flatten: true }]];
  if (colectores[tabId]) pasos.push(['Page.removeScriptToEvaluateOnNewDocument', { identifier: colectores[tabId] }]);
  for (const [metodo, params] of pasos) {
    try {
      await enviar(tabId, metodo, params);
    } catch (e) {
      // No estaba activo.
    }
  }
  await olvidarColector(tabId);
}

async function olvidarColector(tabId) {
  const colectores = (await chrome.storage.session.get('colectores')).colectores || {};
  if (colectores[tabId] === undefined) return;
  delete colectores[tabId];
  await chrome.storage.session.set({ colectores });
}

export async function aplicar(tabId, id) {
  const p = PERFILES[id];
  if (!p) throw new Error('Perfil desconocido: ' + id);
  if (id === SIN_MODIFICACION) {
    // Igual que DevTools con "Sin throttling": sin reglas y sin limites.
    try {
      await enviar(tabId, 'Network.emulateNetworkConditionsByRule', {
        offline: false, emulateOfflineServiceWorker: false, matchedNetworkConditions: [],
      });
      await enviar(tabId, 'Network.overrideNetworkState', {
        offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1, connectionType: 'none',
      });
    } catch (e) {
      // No estaba conectada o es un Chromium viejo: soltarla basta.
    }
    await guardarEstado(tabId, null);
    await mostrarInsignia(tabId, null);
    await soltarSiNadieLaUsa(tabId);
    return;
  }
  await conectar(tabId);
  await enviar(tabId, 'Network.enable');
  const sinRed = !!p.sinRed;
  const condiciones = {
    latency: sinRed ? 0 : p.latencia,
    downloadThroughput: sinRed ? 0 : p.bajada,
    uploadThroughput: sinRed ? 0 : p.subida,
    connectionType: p.tipo,
  };
  try {
    await enviar(tabId, 'Network.emulateNetworkConditionsByRule', {
      offline: sinRed,
      emulateOfflineServiceWorker: sinRed,
      matchedNetworkConditions: [{ urlPattern: '', ...condiciones, offline: sinRed }],
    });
    await enviar(tabId, 'Network.overrideNetworkState', { offline: sinRed, ...condiciones });
  } catch (e) {
    // Chromium mas viejo: metodo clasico.
    await enviar(tabId, 'Network.emulateNetworkConditions', { offline: sinRed, ...condiciones });
  }
  await guardarEstado(tabId, id);
  await mostrarInsignia(tabId, id);
}

// Pestanas del DevKit: se conectan con un puerto para saber cuando se cierran.
chrome.runtime.onConnect.addListener((puerto) => {
  const m = /^devkit:(\d+)$/.exec(puerto.name);
  if (!m) return;
  const tabId = Number(m[1]);
  inspectores.set(tabId, (inspectores.get(tabId) || 0) + 1);
  puerto.onDisconnect.addListener(async () => {
    inspectores.set(tabId, Math.max(0, (inspectores.get(tabId) || 1) - 1));
    await soltarSiNadieLaUsa(tabId);
  });
});

chrome.debugger.onDetach.addListener(async (fuente) => {
  if (fuente.tabId !== undefined) {
    await olvidarColector(fuente.tabId);
    await guardarEstado(fuente.tabId, null);
    await mostrarInsignia(fuente.tabId, null);
  }
});
// Chrome borra la insignia de una pestana cada vez que navega: se vuelve a poner.
chrome.tabs.onUpdated.addListener(async (tabId, cambio) => {
  if (cambio.status === 'loading') {
    const id = await perfilDe(tabId);
    if (id !== SIN_MODIFICACION) await mostrarInsignia(tabId, id);
  }
});
chrome.tabs.onRemoved.addListener((tabId) => {
  inspectores.delete(tabId);
  guardarEstado(tabId, null);
});

chrome.runtime.onMessage.addListener((msg, _sender, responder) => {
  (async () => {
    if (msg.tipo === 'estado') {
      responder({ ok: true, id: await perfilDe(msg.tabId) });
    } else if (msg.tipo === 'aplicar') {
      await aplicar(msg.tabId, msg.id);
      if (msg.recargar) await chrome.tabs.reload(msg.tabId, { bypassCache: true });
      responder({ ok: true });
    } else if (msg.tipo === 'abrir-devkit') {
      await chrome.tabs.create({ url: chrome.runtime.getURL('devkit.html?tabId=' + msg.tabId), openerTabId: msg.tabId });
      responder({ ok: true });
    }
  })().catch((e) => responder({ ok: false, error: String((e && e.message) || e) }));
  return true;
});

// Para las pruebas automaticas.
globalThis.kiwiDevKit = { aplicar, perfilDe };
