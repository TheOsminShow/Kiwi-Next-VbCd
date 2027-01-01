// "Buscar actualizaciones": compara lo instalado con su tienda. Solo al tocar el botón.
import { bajarUblock, preparar, guardar } from './ublock.js';
const TIENDAS = { chrome: 'Chrome Web Store', edge: 'Edge Add-ons', opera: 'Opera Addons' };
const ORDEN = ['ublock', 'nueva', 'otra-linea', 'repetida', 'error', 'sin-version', 'no-esta', 'al-dia', 'a-mano', 'incluida'];
const QUE_PASA = {
  nueva: (e) => `Tienes la ${e.tiene}. En ${TIENDAS[e.tienda]} está la ${e.hay}${e.enlista ? `, enlistada como ${e.enlista}` : ''}.`,
  'otra-linea': (e) => `Tienes la ${e.tiene} y en ${TIENDAS[e.tienda]} está la ${e.hay}. Esta tienda parece numerar las versiones de otra forma: revisa la ficha para saber cuál es más nueva.`,
  repetida: (e) => `Tienes la ${e.tiene}. Kiwi NXT ya trae la ${e.incluida} y en ${TIENDAS[e.tienda]} está la ${e.hay}. Te basta con la que ya viene.`,
  error: (e) => `Tienes la ${e.tiene}. ${TIENDAS[e.tienda]} no contestó.`,
  'no-esta': (e) => `Tienes la ${e.tiene}. ${TIENDAS[e.tienda]} no la entrega a este navegador.`,
  'sin-version': (e) => `Tienes la ${e.tiene}. ${TIENDAS[e.tienda]} no dice qué versión tiene.`,
  'al-dia': (e) => `Al día: ${e.tiene}, de ${TIENDAS[e.tienda]}.`,
  'a-mano': (e) => `Tienes la ${e.tiene}. No vino de una tienda: revísala donde la bajaste.`,
  incluida: (e) => `Tienes la ${e.tiene}. Viene con Kiwi NXT y se actualiza con el navegador.`,
};
const BOTON = { nueva: 'Actualizar', 'otra-linea': 'Ver ficha' };
const boton = document.getElementById('actualizaciones');
const resumen = document.getElementById('resumen');
const lista = document.getElementById('lista');

const crear = (tipo, campos = {}, ...hijos) => {
  const nodo = Object.assign(document.createElement(tipo), campos);
  nodo.append(...hijos);
  return nodo;
};

// La 1.78.3.5 del manifest es la 1.78.3b5 de GitHub, y la 1.77.5.104, la 1.77.5rc4.
const comoEnGitHub = (v) => v.replace(/^(\d+\.\d+\.\d+)\.(\d+)$/, (_, base, n) => base + (n >= 100 ? `rc${n - 100}` : `b${n}`));
const comparar = (a, b) => a.localeCompare(b, 'en', { numeric: true });

const CAMBIOS = {
  'ublock-rastreadores-disfrazados.patch': 'descubrir rastreadores disfrazados',
  'ublock-mas-ligero.patch': 'esconder anuncios con menos trabajo',
};

// Baja, prepara y guarda el archivo. El navegador pide permiso al instalarlo: aquí no se instala nada.
async function actualizarUblock(version, aviso, botones) {
  for (const b of botones) b.disabled = true;
  try {
    aviso.textContent = `Bajando uBlock Origin ${version.nombre} de GitHub…`;
    const { zip, faltan } = await preparar(await bajarUblock(version), version);
    const terminar = () => {
      const nombre = `uBlock-para-Kiwi-NXT-${version.nombre}.zip`;
      guardar(zip, nombre);
      aviso.replaceChildren(`Listo: ${nombre}. Ahora abre Extensiones, toca + .crx / .zip y elige ese archivo. Saldrá una advertencia de que reemplaza a uBlock Origin: con este archivo es normal. Tus filtros y ajustes se conservan.`,
        crear('button', { type: 'button', className: 'secundario', textContent: 'Abrir Extensiones', onclick: () => chrome.tabs.create({ url: 'chrome://extensions/' }) }));
    };
    if (faltan.length) {
      aviso.replaceChildren(`uBlock Origin ${version.nombre} no acepta estas mejoras de Kiwi NXT: ${faltan.map((f) => CAMBIOS[f] || f).join(' y ')}. Funcionará sin ellas.`,
        crear('button', { type: 'button', className: 'secundario', textContent: 'Bajar sin esas mejoras', onclick: terminar }));
    } else terminar();
  } catch (error) {
    console.warn('Kiwi NXT Tienda:', error);
    aviso.textContent = `No se pudo preparar uBlock Origin ${version.nombre}. No se guardó nada. ${error.paraTi || 'Mira tu conexión y vuelve a tocar el botón.'}`;
  }
  for (const b of botones) b.disabled = false;
}

// uBlock Origin viene con Kiwi NXT, pero también se puede poner la versión de GitHub.
function filaDeUblock(e, preliminares) {
  const { tiene, hay } = e;
  const aviso = crear('p', { role: 'status', className: 'aviso' });
  const textos = crear('small');
  const botones = crear('div', { className: 'botones' });
  const poner = (version, texto, clase) => botones.append(crear('button', { type: 'button', className: clase, textContent: texto, onclick: () => actualizarUblock(version, aviso, botones.children) }));
  const pintar = () => {
    botones.replaceChildren(); aviso.replaceChildren();
    const mia = comoEnGitHub(tiene);
    if (!hay) { textos.textContent = `Tienes la ${mia}. GitHub no contestó.`; return; }
    const { estable, preliminar } = hay;
    const nueva = comparar(estable.version, tiene) > 0;
    const esPrueba = mia !== tiene;
    textos.textContent = nueva ? `Tienes la ${mia}. En GitHub está la ${estable.nombre}.`
      : esPrueba ? `Tienes la ${mia}, que es preliminar. La estable en GitHub es la ${estable.nombre}.` : `Al día: ${mia}. También se actualiza con Kiwi NXT.`;
    if (nueva) poner(estable, `Actualizar a la ${estable.nombre}`, 'primario');
    else if (esPrueba && !casilla.checked) poner(estable, `Volver a la ${estable.nombre}`, 'secundario');
    if (!casilla.checked) return;
    const sirve = preliminar && [tiene, estable.version].every((v) => comparar(preliminar.version, v) > 0);
    if (sirve) poner(preliminar, `Probar la ${preliminar.nombre}, preliminar`, 'secundario');
    else textos.append(' No hay una preliminar más nueva.');
  };
  const casilla = crear('input', { type: 'checkbox', checked: preliminares, onchange: () => { chrome.storage.local.set({ preliminares: casilla.checked }); pintar(); } });
  pintar();
  return crear('li', { className: 'ublock' }, crear('div', {}, crear('b', { textContent: 'uBlock Origin' }), textos, botones, aviso,
    ...(hay ? [crear('label', {}, casilla, crear('span', {}, 'Ver versiones preliminares', crear('small', { textContent: 'Cuidado: son de prueba. Pueden fallar o dejar pasar anuncios.' })))] : [])));
}

function resumir(extensiones) {
  const cuantas = (estado) => extensiones.filter((e) => e.estado === estado).length;
  const [nuevas, otras, errores] = [cuantas('nueva'), cuantas('otra-linea'), cuantas('error') + extensiones.filter((e) => e.estado === 'ublock' && !e.hay).length];
  const partes = [];
  const ublock = extensiones.find((e) => e.estado === 'ublock' && e.hay && comparar(e.hay.estable.version, e.tiene) > 0);
  if (ublock) partes.push('uBlock Origin tiene una versión nueva en GitHub.');
  if (nuevas) partes.push(nuevas === 1 ? 'Hay 1 actualización.' : `Hay ${nuevas} actualizaciones.`, 'Toca Actualizar y, en la ficha, Añadir a Kiwi NXT.');
  if (otras) partes.push(otras === 1 ? '1 numera sus versiones de otra forma: revisa su ficha.' : `${otras} numeran sus versiones de otra forma: revisa sus fichas.`);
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
    const { preliminares = false } = await chrome.storage.local.get('preliminares');
    lista.append(...extensiones.map((e) => e.estado === 'ublock' ? filaDeUblock(e, preliminares) : crear('li', {},
      crear('div', {}, crear('b', { textContent: e.nombre }), crear('small', { textContent: QUE_PASA[e.estado](e) })),
      ...(BOTON[e.estado] ? [crear('a', { href: e.ficha, target: '_blank', className: e.estado, textContent: BOTON[e.estado], ariaLabel: `${BOTON[e.estado]}: ${e.nombre}` })] : []))));
    resumen.textContent = resumir(extensiones);
  } catch (error) {
    console.warn('Kiwi NXT Tienda:', error);
    resumen.textContent = 'No se pudo revisar. Vuelve a tocar el botón.';
  }
  boton.disabled = false;
};
