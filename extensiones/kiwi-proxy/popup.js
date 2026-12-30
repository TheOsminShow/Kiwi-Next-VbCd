// Menú rápido: qué está puesto, cambiar de perfil y apagar.
import { el, boton, pedir, trabajando, textoResultado } from './ui.js';
import { TIPOS, direccion } from './datos.js';
import { paisDelServidor } from './importar.js';

const $ = (id) => document.getElementById(id);
const aviso = (texto) => { $('aviso').textContent = texto; };

async function hacer(b, tipo, datos) {
  aviso('');
  try { await trabajando(b, () => pedir(tipo, datos)); } catch (e) { aviso(`No se pudo: ${e.message}`); }
  await pintar();
}

function pintarEstado({ estado, otra }) {
  const { fase, nombre } = estado;
  $('estado').dataset.fase = fase;
  $('fase').textContent = { apagado: 'Apagado', conectando: `Buscando un camino por ${nombre}...`, conectado: `Conectado por ${nombre}`, 'sin-conexion': `${nombre} no conecta` }[fase];
  $('detalle').textContent = { apagado: 'Navegas con tu conexión normal.', conectando: 'Mientras tanto, nada sale con tu IP.', conectado: textoResultado({ ok: true, ...estado }),
    'sin-conexion': `${textoResultado(estado)} Tu IP sigue protegida: esas páginas no cargan hasta que conecte o lo apagues.` }[fase];
  $('acciones').replaceChildren(...(fase === 'apagado' ? [] : [
    boton('', 'Apagar', (ev) => hacer(ev.currentTarget, 'desconectar'), 'primario-chico'),
    fase === 'conectado' && boton('recargar', 'Otra IP', (ev) => hacer(ev.currentTarget, 'otra-ip')),
    fase === 'sin-conexion' && boton('recargar', 'Probar de nuevo', (ev) => hacer(ev.currentTarget, 'conectar', { id: estado.perfil })),
    fase === 'sin-conexion' && boton('revisar', 'Qué pasa', () => abrir('red')),
  ].filter(Boolean)));
  if (otra) aviso('Otra extensión controla el proxy del navegador. Apágala para usar esta.');
}
function fila(id, nombre, detalle, actual) {
  return el('button', { type: 'button', clase: 'perfil', role: 'radio', 'aria-checked': String(id === actual), 'data-id': id, onclick: (ev) => hacer(ev.currentTarget, 'conectar', { id }) }, el('span', { texto: nombre }), el('small', { texto: detalle }));
}
const grupo = (titulo, filas) => filas.length > 0 && [el('h2', { texto: titulo }), el('div', { clase: 'perfiles', role: 'radiogroup', 'aria-label': titulo }, filas)];

async function pintar() {
  const [r, { perfiles = [], servidores = [] }] = await Promise.all([pedir('estado'), chrome.storage.local.get(['perfiles', 'servidores'])]);
  pintarEstado(r);
  const alcance = { todo: 'para todo', solo: 'solo sitios elegidos', menos: 'con excepciones' };
  const vacio = !servidores.length;
  $('listas').replaceChildren(...[
    grupo('Perfiles', perfiles.map((p) => fila(p.id, p.nombre, `${p.servidores.length === 1 ? '1 servidor' : `${p.servidores.length} servidores`}, ${alcance[p.alcance]}`, r.estado.perfil))),
    grupo('Servidores', servidores.map((s) => fila(`s:${s.id}`, s.nombre, [TIPOS[s.tipo].nombre, direccion(s), paisDelServidor(s)].filter(Boolean).join(' · '), r.estado.perfil))),
    vacio && el('p', { clase: 'meta', texto: 'Todavía no tienes servidores. Pega los de tu proveedor o usa una app de tu teléfono.' }),
  ].flat().filter(Boolean));
  $('abrir').textContent = vacio ? 'Agregar servidores' : 'Servidores y perfiles';
}
async function abrir(seccion = '') {
  await chrome.tabs.create({ url: chrome.runtime.getURL(`pagina.html${seccion && `#${seccion}`}`) });
  window.close();
}
$('abrir').addEventListener('click', () => abrir());
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && (c.estado || c.servidores || c.perfiles)) pintar(); });
await pintar();
