import { PERFILES, ORDEN } from './perfiles.js';

const lista = document.getElementById('perfiles');
const aviso = document.getElementById('aviso');
const recargar = document.getElementById('recargar');

const [pestana] = await chrome.tabs.query({ active: true, currentWindow: true });
const tabId = pestana && pestana.id;
try {
  document.getElementById('sitio').textContent = new URL(pestana.url).host || pestana.url;
} catch (e) { /* pagina sin URL normal */ }

const { recargar: guardado } = await chrome.storage.local.get('recargar');
if (guardado === false) recargar.checked = false;
recargar.addEventListener('change', () => chrome.storage.local.set({ recargar: recargar.checked }));

function pintar(actual) {
  lista.replaceChildren(...ORDEN.map((id) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(id === actual));
    const p = PERFILES[id];
    b.innerHTML = '<span></span><small></small>';
    b.firstChild.textContent = p ? p.nombre : 'Sin límite';
    b.lastChild.textContent = p ? p.detalle : 'velocidad normal';
    b.addEventListener('click', () => elegir(id));
    return b;
  }));
}

async function elegir(id) {
  aviso.className = '';
  aviso.textContent = 'Aplicando...';
  const r = await chrome.runtime.sendMessage({ tipo: 'aplicar', tabId, id, recargar: recargar.checked });
  if (r && r.ok) {
    pintar(id);
    aviso.textContent = id === 'sin-limite' ? 'Velocidad normal.' : 'Listo: ' + PERFILES[id].nombre + ' en esta pestaña.';
  } else {
    aviso.className = 'error';
    aviso.textContent = 'No se pudo: ' + ((r && r.error) || 'error desconocido');
  }
}

if (tabId === undefined) {
  aviso.className = 'error';
  aviso.textContent = 'No encuentro la pestaña actual.';
} else {
  const r = await chrome.runtime.sendMessage({ tipo: 'estado', tabId });
  pintar((r && r.id) || 'sin-limite');
}
