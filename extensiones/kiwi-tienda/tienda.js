// Pone "Añadir a Kiwi NXT" en la ficha de cada extensión. Va en una barra propia, sin tocar la
// página de la tienda: si la tienda cambia su diseño, sigue funcionando.

const CHROME_O_EDGE = /\/detail\/(?:([^/]+)\/)?([a-p]{32})(?:\/|$)/;
const TIENDAS = {
  'chromewebstore.google.com': { tienda: 'chrome', ficha: CHROME_O_EDGE },
  'microsoftedge.microsoft.com': { tienda: 'edge', ficha: CHROME_O_EDGE, crx4chrome: true },
  'addons.opera.com': { tienda: 'opera', ficha: /\/extensions\/details\/()([\w.-]+)(?:\/|$)/, crx4chrome: true },
};
const LUGAR = TIENDAS[location.hostname];

const ESTILO = `
:host { all: initial; position: fixed; z-index: 2147483647; top: 0; left: 0; pointer-events: none; color-scheme: light dark; }
section { pointer-events: auto; box-sizing: border-box; margin: 0 auto 12px; width: calc(100% - 24px); max-width: 460px; padding: 12px 14px;
  border: 1px solid light-dark(#0002, #fff3); border-radius: 16px; box-shadow: 0 4px 18px #0005;
  background: light-dark(#fff, #1f2329); color: light-dark(#1b1f24, #eef1f4); font: 15px/1.35 system-ui, sans-serif; }
header { display: flex; align-items: center; gap: 10px; }
svg { width: 32px; height: 32px; flex: none; }
div { flex: 1; min-width: 0; }
b { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
p { margin: 2px 0 0; font-size: 13px; opacity: .8; }
button, a { box-sizing: border-box; font: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.cerrar { flex: none; width: 48px; height: 48px; margin: -8px -10px -8px 0; border: 0; background: none; color: inherit; font-size: 20px; opacity: .7; }
.boton { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; margin-top: 10px; padding: 8px 12px;
  border: 1px solid transparent; border-radius: 12px; font-weight: 600; text-align: center; text-decoration: none; }
.principal { background: #1f6fc4; color: #fff; }
.principal:disabled { opacity: .55; cursor: default; }
.otra { border-color: light-dark(#0004, #fff5); background: none; color: inherit; flex-direction: column; }
.otra small { font-weight: 400; font-size: 12px; opacity: .8; }
:focus-visible { outline: 3px solid #38bdb8; outline-offset: 2px; }
[hidden] { display: none; }
`;

const crear = (tipo, campos = {}, ...hijos) => {
  const nodo = Object.assign(document.createElement(tipo), campos);
  nodo.append(...hijos);
  return nodo;
};

// Qué extensión muestra la página, o null si no es una ficha.
function fichaActual() {
  const partes = LUGAR.ficha.exec(location.pathname);
  return partes && { tienda: LUGAR.tienda, id: partes[2], enlace: partes[1] || '' };
}

// El nombre para mostrar y para buscar en crx4chrome. El título de la página tarda un momento al
// cambiar de ficha: solo se usa si es el de esta. Si no, sirve el que trae la dirección.
function nombreDe(ficha) {
  const comparar = (texto) => texto.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  let enlace = ficha.enlace || (LUGAR.tienda === 'opera' ? ficha.id : '');
  try { enlace = decodeURIComponent(enlace); } catch { /* se queda como está */ }
  const titulos = [document.querySelector('h1')?.textContent || '', document.title.split(' - ').slice(0, -1).join(' - ')]
    .map((t) => t.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const buscado = comparar(enlace);
  const suyo = titulos.find((t) => comparar(t) === buscado) || (buscado && titulos.find((t) => comparar(t).startsWith(buscado)));
  return suyo || enlace.replace(/-+/g, ' ').trim() || titulos[0] || 'Extensión';
}

function dibujarIcono() {
  const crearSvg = (tipo, campos) => {
    const nodo = document.createElementNS('http://www.w3.org/2000/svg', tipo);
    for (const [campo, valor] of Object.entries(campos)) nodo.setAttribute(campo, valor);
    return nodo;
  };
  const icono = crearSvg('svg', { viewBox: '0 0 128 128', 'aria-hidden': 'true' });
  icono.append(
    crearSvg('rect', { width: 128, height: 128, rx: 30, fill: '#2f7fd6' }),
    crearSvg('path', { d: 'M46 46v-6a18 18 0 0 1 36 0v6', fill: 'none', stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round' }),
    crearSvg('path', { d: 'M31 46h66l5 50a11 11 0 0 1-11 12H37a11 11 0 0 1-11-12z', fill: '#fff' }),
    crearSvg('path', { d: 'M64 58v30M50 76l14 14 14-14', fill: 'none', stroke: '#2f7fd6', 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  );
  return icono;
}

let barra = null;

// El tema que se eligió en el menú de la extensión. Sin elección, la barra sigue al navegador.
let tema = '';
function ponerTema(valor) {
  tema = { claro: 'light', oscuro: 'dark' }[valor] || '';
  if (barra) barra.style.colorScheme = tema;
}
chrome.storage.local.get('tema').then((guardado) => ponerTema(guardado.tema));
chrome.storage.onChanged.addListener((cambios, area) => { if (area === 'local' && cambios.tema) ponerTema(cambios.tema.newValue); });

// La página de Edge es más ancha que un teléfono: "abajo" quedaría fuera de la pantalla. La barra
// va pegada a lo que de verdad se ve, también con zoom o con el teclado abierto.
function acomodar() {
  if (!barra) return;
  const { offsetLeft, offsetTop, width, height } = visualViewport;
  barra.style.width = `${width}px`;
  barra.style.transform = `translate(${offsetLeft}px, calc(${offsetTop + height}px - 100%))`;
}
visualViewport.addEventListener('resize', acomodar);
visualViewport.addEventListener('scroll', acomodar);

function quitarBarra() {
  barra?.remove();
  barra = null;
}

function ponerBarra(ficha) {
  const nombre = crear('b');
  const estado = crear('p', { role: 'status' });
  const principal = crear('button', { className: 'boton principal', type: 'button', textContent: 'Añadir a Kiwi NXT', disabled: true });
  const otra = crear('a', { className: 'boton otra', hidden: true, target: '_blank', rel: 'noopener noreferrer' },
    'Descargar desde crx4chrome', crear('small', { textContent: 'Sitio externo, revisa la versión' }));
  const cerrar = crear('button', { className: 'cerrar', type: 'button', ariaLabel: 'Cerrar', textContent: '✕', onclick: quitarBarra });
  const caja = crear('section', { ariaLabel: 'Kiwi NXT Tienda' },
    crear('header', {}, dibujarIcono(), crear('div', {}, nombre, estado), cerrar),
    principal, otra);

  const ponerNombre = () => {
    nombre.textContent = nombreDe(ficha);
    otra.href = `https://www.crx4chrome.com/s.php?s=${encodeURIComponent(nombre.textContent)}`;
  };
  ponerNombre();

  const nueva = crear('kiwi-nxt-tienda');
  const raiz = nueva.attachShadow({ mode: 'closed' });
  const hoja = new CSSStyleSheet();
  hoja.replaceSync(ESTILO);
  raiz.adoptedStyleSheets = [hoja];
  raiz.append(caja);
  quitarBarra();
  barra = nueva;
  barra.style.colorScheme = tema;
  document.documentElement.append(nueva);
  acomodar();

  let descarga = '';
  const buscar = async () => {
    principal.disabled = true;
    otra.hidden = true;
    estado.textContent = 'Preguntando a la tienda…';
    const r = await chrome.runtime.sendMessage({ tipo: 'buscar', tienda: ficha.tienda, id: ficha.id })
      .catch((error) => ({ estado: 'error', detalle: String(error) }));
    ponerNombre();
    if (r.estado === 'lista') {
      descarga = r.url;
      estado.textContent = r.nombre ? `Versión ${r.nombre}, enlistada como ${r.version}` : r.version ? `Versión ${r.version}` : 'Lista para bajar';
      principal.textContent = 'Añadir a Kiwi NXT';
      principal.disabled = false;
      return;
    }
    otra.hidden = !LUGAR.crx4chrome;
    if (r.estado === 'no-esta') {
      estado.textContent = 'La tienda no entrega esta extensión a este navegador.';
      principal.hidden = true;
    } else {
      console.warn('Kiwi NXT Tienda:', r.detalle);
      estado.textContent = 'La tienda no contestó. Revisa tu conexión.';
      principal.textContent = 'Reintentar';
      principal.disabled = false;
    }
  };

  principal.onclick = () => {
    if (!descarga) { buscar(); return; }
    crear('a', { href: descarga }).click();
    estado.textContent = 'Bajando. Al terminar, confirma en el aviso para instalarla.';
    principal.textContent = 'Bajar otra vez';
    otra.hidden = !LUGAR.crx4chrome;
  };
  buscar();
}

// Las tiendas de Chrome y Edge cambian de ficha sin recargar la página.
let anterior = '';
function revisar() {
  const ficha = fichaActual();
  const actual = ficha ? ficha.id : '';
  if (actual === anterior) return;
  anterior = actual;
  if (ficha) ponerBarra(ficha);
  else quitarBarra();
}
navigation.addEventListener('currententrychange', revisar);
revisar();
