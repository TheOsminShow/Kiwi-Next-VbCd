// Botones de perfiles, compartidos por el menu rapido y la pestana del DevKit.
import { PERFILES, ORDEN } from './perfiles.js';

export function pintarPerfiles(contenedor, actual, alElegir) {
  contenedor.replaceChildren(...ORDEN.map((id) => {
    const p = PERFILES[id];
    const b = document.createElement('button');
    b.className = 'perfil';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(id === actual));
    b.dataset.id = id;
    const nombre = document.createElement('span');
    nombre.textContent = p.nombre;
    const detalle = document.createElement('small');
    detalle.textContent = p.detalle;
    b.append(nombre, detalle);
    b.addEventListener('click', () => alElegir(id));
    return b;
  }));
}

export async function pedir(mensaje) {
  const r = await chrome.runtime.sendMessage(mensaje);
  if (!r || !r.ok) throw new Error((r && r.error) || 'sin respuesta');
  return r;
}
