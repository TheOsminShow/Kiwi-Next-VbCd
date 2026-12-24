// "Buscar actualizaciones": compara lo instalado con su tienda. Solo al tocar el botón.
const TIENDAS = { chrome: 'Chrome Web Store', edge: 'Edge Add-ons', opera: 'Opera Addons' };
const ORDEN = ['nueva', 'error', 'sin-version', 'no-esta', 'al-dia', 'a-mano', 'incluida'];
const QUE_PASA = {
  nueva: (e) => `Tienes la ${e.tiene}. En ${TIENDAS[e.tienda]} está la ${e.hay}.`,
  error: (e) => `Tienes la ${e.tiene}. ${TIENDAS[e.tienda]} no contestó.`,
  'no-esta': (e) => `Tienes la ${e.tiene}. ${TIENDAS[e.tienda]} no la entrega a este navegador.`,
  'sin-version': (e) => `Tienes la ${e.tiene}. ${TIENDAS[e.tienda]} no dice qué versión tiene.`,
  'al-dia': (e) => `Al día: ${e.tiene}, de ${TIENDAS[e.tienda]}.`,
  'a-mano': (e) => `Tienes la ${e.tiene}. No vino de una tienda: revísala donde la bajaste.`,
  incluida: (e) => `Tienes la ${e.tiene}. Viene con Kiwi NXT y se actualiza con el navegador.`,
};
const boton = document.getElementById('actualizaciones');
const resumen = document.getElementById('resumen');
const lista = document.getElementById('lista');

const crear = (tipo, campos = {}, ...hijos) => {
  const nodo = Object.assign(document.createElement(tipo), campos);
  nodo.append(...hijos);
  return nodo;
};

function resumir(extensiones) {
  const cuantas = (estado) => extensiones.filter((e) => e.estado === estado).length;
  const [nuevas, errores] = [cuantas('nueva'), cuantas('error')];
  const partes = [];
  if (nuevas) partes.push(nuevas === 1 ? 'Hay 1 actualización.' : `Hay ${nuevas} actualizaciones.`, 'Toca Actualizar y, en la ficha, Añadir a Kiwi NXT.');
  if (errores) partes.push('Faltó revisar alguna: mira tu conexión y vuelve a tocar el botón.');
  return partes.join(' ') || 'No hay actualizaciones.';
}

boton.onclick = async () => {
  boton.disabled = true;
  lista.replaceChildren();
  resumen.textContent = 'Preguntando a las tiendas…';
  try {
    const extensiones = await chrome.runtime.sendMessage({ tipo: 'actualizaciones' });
    extensiones.sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado) || a.nombre.localeCompare(b.nombre));
    lista.append(...extensiones.map((e) => crear('li', {},
      crear('div', {}, crear('b', { textContent: e.nombre }), crear('small', { textContent: QUE_PASA[e.estado](e) })),
      ...(e.estado === 'nueva' ? [crear('a', { href: e.ficha, target: '_blank', textContent: 'Actualizar', ariaLabel: `Actualizar ${e.nombre}` })] : []))));
    resumen.textContent = resumir(extensiones);
  } catch (error) {
    console.warn('Kiwi NXT Tienda:', error);
    resumen.textContent = 'No se pudo revisar. Vuelve a tocar el botón.';
  }
  boton.disabled = false;
};
