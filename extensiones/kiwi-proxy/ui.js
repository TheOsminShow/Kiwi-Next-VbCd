// Ayudas de interfaz del menú y de la página.
import { icono } from './iconos.js';
import { explicar } from './explicar.js';

// el('div', { clase: 'x', texto: 'hola', onclick: fn }, ...hijos)
export function el(etiqueta, atributos = {}, ...hijos) {
  const e = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'clase') e.className = v;
    else if (k === 'texto') e.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  e.append(...hijos.flat().filter((h) => h !== undefined && h !== null && h !== false));
  return e;
}
export const boton = (nombre, texto, onclick, clase = '') => el('button', { type: 'button', clase: `boton ${clase}`, onclick }, nombre && icono(nombre), el('span', { clase: 'rotulo', texto }));

// Para lo que no se puede deshacer: hay que tocarlo dos veces.
export function botonConfirmar(nombre, texto, accion, clase = 'peligro') {
  let reloj = 0;
  const b = boton(nombre, texto, async () => {
    const rotulo = b.querySelector('.rotulo');
    if (!reloj) {
      rotulo.textContent = '¿Seguro? Toca otra vez'; b.classList.add('armado');
      reloj = setTimeout(() => { reloj = 0; rotulo.textContent = texto; b.classList.remove('armado'); }, 4000);
      return;
    }
    clearTimeout(reloj); reloj = 0; b.classList.remove('armado'); rotulo.textContent = texto;
    await accion();
  }, clase);
  return b;
}

export async function pedir(tipo, datos = {}) {
  const r = await chrome.runtime.sendMessage({ tipo, ...datos });
  if (!r) throw new Error('la extensión no contestó. Inténtalo otra vez.');
  if (r.error !== undefined) throw new Error(r.error);
  return r.valor;
}
// Deshabilita el botón y enseña que está trabajando mientras dura la acción.
export async function trabajando(b, hacer) {
  b.disabled = true; b.setAttribute('aria-busy', 'true');
  try { return await hacer(); } finally { b.disabled = false; b.removeAttribute('aria-busy'); }
}

const paises = new Intl.DisplayNames(['es'], { type: 'region', fallback: 'code' });
export const nombrePais = (codigo) => { try { return /^[A-Z]{2}$/.test(codigo) ? paises.of(codigo) : codigo === 'T1' ? 'red Tor' : codigo || ''; } catch (e) { return codigo; } };
export const textoResultado = (r) => (r.ok ? [r.ip && `IP ${r.ip}`, nombrePais(r.pais), `${r.ms} ms`].filter(Boolean).join(' · ') : explicar(r.error));

export function descargar(texto, nombre, tipo = 'application/json') {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const enlace = el('a', { href: url, download: nombre, hidden: true });
  document.body.append(enlace); enlace.click(); enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); } catch (e) {
    const area = el('textarea', {}); area.value = texto; (document.querySelector('dialog[open]') || document.body).append(area); area.select();
    const bien = document.execCommand('copy'); area.remove(); if (!bien) throw new Error('el navegador no dejó copiar');
  }
}
