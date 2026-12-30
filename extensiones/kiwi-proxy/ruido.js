// Ruido en la conexión: visitas de relleno por el proxy, después de abrir una página. Quien mira la
// conexión desde fuera ve tamaños y horarios mezclados con los de lo que visitas de verdad.
// No pasa bloqueos: no cambia el puerto, la dirección ni el saludo del proxy. Viene apagado.
import { leerSitios } from './datos.js';

export const NIVELES = {
  poco: { nombre: 'Poco', visitas: [0, 1], nota: 'Una visita de relleno cada dos páginas, más o menos.' },
  normal: { nombre: 'Normal', visitas: [1, 2], nota: 'Una o dos visitas de relleno por cada página que abres.' },
  mucho: { nombre: 'Mucho', visitas: [2, 4], nota: 'De dos a cuatro por cada página. Gasta bastante más.' },
};
// Páginas grandes, conocidas y sin tema delicado. Se pueden cambiar.
export const SITIOS_RUIDO = ['www.wikipedia.org', 'www.mozilla.org', 'www.nasa.gov', 'www.bbc.com', 'archive.org', 'www.openstreetmap.org', 'www.w3.org', 'www.python.org', 'www.debian.org', 'www.un.org', 'www.who.int', 'www.gutenberg.org'];
export const RUIDO = { activo: false, nivel: 'normal', tope: 20, sitios: SITIOS_RUIDO };
const MB = 1024 * 1024; const MENOS = 8 * 1024; const MAS = 400 * 1024; const ESPERA = 15000;

export function limpiarRuido(r) {
  const sitios = leerSitios(r.sitios); if (!sitios.length) throw new Error('Escribe al menos un sitio para el relleno.');
  const tope = Number(r.tope); if (!Number.isInteger(tope) || tope < 1 || tope > 2000) throw new Error('El tope va de 1 a 2000 MB por día.');
  return { activo: !!r.activo, nivel: NIVELES[r.nivel] ? r.nivel : 'normal', tope, sitios };
}
export const diaDe = (cuando = new Date()) => `${cuando.getFullYear()}-${cuando.getMonth() + 1}-${cuando.getDate()}`;
export const usadoHoy = (uso, dia = diaDe()) => (uso && uso.dia === dia ? uso.bytes : 0);

// ¿Ese sitio sale por el proxy con estas reglas? Si no, el relleno saldría con tu IP: no se hace.
export const pasaPorProxy = (host, { alcance, sitios }) => alcance === 'todo' || (sitios.some((s) => host === s || host.endsWith(`.${s}`)) === (alcance === 'solo'));

// Qué visitas hacer ahora: [{ url, bytes, espera }]. Se detiene cuando se acaba el tope del día.
export function planDeRuido(ruido, reglas, usado, azar = Math.random) {
  const sitios = ruido.sitios.filter((s) => pasaPorProxy(s, reglas)); const [de, a] = NIVELES[ruido.nivel].visitas;
  let quedan = ruido.tope * MB - usado; const plan = [];
  for (let n = de + Math.floor(azar() * (a - de + 1)); n > 0 && sitios.length && quedan >= MENOS; n--) {
    // Muchas visitas chicas y pocas grandes, como al navegar.
    const bytes = Math.min(quedan, Math.round(MENOS * (MAS / MENOS) ** azar()));
    plan.push({ url: `https://${sitios[Math.floor(azar() * sitios.length)]}/`, bytes, espera: Math.round(azar() * ESPERA) });
    quedan -= bytes;
  }
  return plan;
}
