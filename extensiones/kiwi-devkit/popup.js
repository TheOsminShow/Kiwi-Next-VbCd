import { PERFILES } from './perfiles.js';
import { pintarPerfiles, pedir } from './perfiles-ui.js';

const lista = document.getElementById('perfiles');
const aviso = document.getElementById('aviso');
const recargar = document.getElementById('recargar');

// ?tabId= solo lo usan las pruebas automaticas; normalmente es la pestana activa.
const forzada = Number(new URLSearchParams(location.search).get('tabId')) || null;
const pestana = forzada ? await chrome.tabs.get(forzada)
  : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
const tabId = pestana && pestana.id;
try {
  document.getElementById('sitio').textContent = new URL(pestana.url).host || pestana.url;
} catch (e) { /* pagina sin URL normal */ }

const { recargar: guardado } = await chrome.storage.local.get('recargar');
if (guardado === false) recargar.checked = false;
recargar.addEventListener('change', () => chrome.storage.local.set({ recargar: recargar.checked }));

async function elegir(id) {
  aviso.className = 'aviso';
  aviso.textContent = 'Aplicando...';
  try {
    await pedir({ tipo: 'aplicar', tabId, id, recargar: recargar.checked });
    pintarPerfiles(lista, id, elegir);
    aviso.textContent = PERFILES[id].insignia ? 'Listo: ' + PERFILES[id].nombre + ' en esta pestaña.' : 'Velocidad real.';
  } catch (e) {
    aviso.className = 'aviso error';
    aviso.textContent = 'No se pudo: ' + e.message;
  }
}

document.getElementById('abrir').addEventListener('click', async () => {
  try {
    await pedir({ tipo: 'abrir-devkit', tabId });
    window.close();
  } catch (e) {
    aviso.className = 'aviso error';
    aviso.textContent = 'No se pudo abrir: ' + e.message;
  }
});

if (tabId === undefined) {
  aviso.className = 'aviso error';
  aviso.textContent = 'No encuentro la pestaña actual.';
} else {
  const { id } = await pedir({ tipo: 'estado', tabId });
  pintarPerfiles(lista, id, elegir);
}
