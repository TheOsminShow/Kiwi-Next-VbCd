// En Más: opciones contra bloqueos y ruido en la conexión.
import { el } from './ui.js';
import { MODOS } from './datos.js';
import { NIVELES, RUIDO, SITIOS_RUIDO, limpiarRuido, usadoHoy } from './ruido.js';

const $ = (id) => document.getElementById(id);
const megas = (bytes) => (bytes / 1024 / 1024).toLocaleString('es', { maximumFractionDigits: 1 });

export async function iniciarOpciones(lugar) {
  const guardado = await chrome.storage.local.get(['caminos', 'ruido', 'ruidoUso']);

  // ---- Qué caminos usar ----
  $('o-caminos').append(...Object.entries(MODOS).map(([id, m]) => el('option', { value: id, texto: m.nombre })));
  const pintarModo = (modo) => { $('o-caminos').value = MODOS[modo] ? modo : 'rapido'; $('o-caminos-nota').textContent = MODOS[$('o-caminos').value].nota; };
  pintarModo(guardado.caminos || 'rapido');
  $('o-caminos').addEventListener('change', () => { pintarModo($('o-caminos').value); chrome.storage.local.set({ caminos: $('o-caminos').value }); });

  // ---- Ruido ----
  let ruido = { ...RUIDO, ...guardado.ruido }; let uso = guardado.ruidoUso;
  $('n-nivel').append(...Object.entries(NIVELES).map(([id, n]) => el('button', { type: 'button', role: 'radio', value: id, texto: n.nombre, onclick: () => cambiar({ nivel: id }) })));
  function pintarRuido() {
    $('n-activo').checked = ruido.activo; $('n-opciones').hidden = !ruido.activo;
    for (const b of $('n-nivel').children) b.setAttribute('aria-checked', String(b.value === ruido.nivel));
    $('n-nota').textContent = NIVELES[ruido.nivel].nota;
    if (document.activeElement !== $('n-tope')) $('n-tope').value = ruido.tope;
    if (document.activeElement !== $('n-sitios')) $('n-sitios').value = ruido.sitios.join('\n');
    $('n-uso').textContent = `Hoy van cerca de ${megas(usadoHoy(uso))} MB de ${ruido.tope}.`;
  }
  async function cambiar(parte) {
    try { ruido = limpiarRuido({ ...ruido, ...parte }); await chrome.storage.local.set({ ruido }); } catch (e) { lugar.avisar(e.message, true); }
    pintarRuido();
  }
  pintarRuido();
  $('n-activo').addEventListener('change', () => cambiar({ activo: $('n-activo').checked }));
  $('n-tope').addEventListener('change', () => cambiar({ tope: $('n-tope').value.trim() }));
  $('n-sitios').addEventListener('change', () => cambiar({ sitios: $('n-sitios').value.trim() || SITIOS_RUIDO }));
  chrome.storage.onChanged.addListener((c, area) => {
    if (area !== 'local') return;
    if (c.caminos) pintarModo(c.caminos.newValue || 'rapido');
    if (c.ruidoUso) uso = c.ruidoUso.newValue;
    if (c.ruido) ruido = { ...RUIDO, ...c.ruido.newValue };
    if (c.ruido || c.ruidoUso) pintarRuido();
  });
}
