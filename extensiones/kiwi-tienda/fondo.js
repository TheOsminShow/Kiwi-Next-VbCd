// Pregunta a cada tienda si entrega la extensión y de dónde se baja. No guarda ni manda nada más,
// y nunca pregunta por su cuenta: solo al abrir una ficha o al tocar "Buscar actualizaciones".

const CHROME = 'https://clients2.google.com/service/update2/crx';
const EDGE = 'https://edge.microsoft.com/extensionwebstorebase/v1/crx';
const OPERA = 'https://addons.opera.com/extensions/download/';
const ID = /^[a-p]{32}$/;
const NOMBRE_OPERA = /^[\w.-]+$/;
const ESPERA = 15000;

const version = () => /Chrome\/([\d.]+)/.exec(navigator.userAgent)[1];
const pedir = (url, opciones) => fetch(url, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(ESPERA), ...opciones });

const consulta = (id) => `prodversion=${version()}&acceptformat=crx2,crx3&x=${encodeURIComponent(`id=${id}&v=0.0.0.0&installsource=ondemand&uc`)}`;

// Chrome y Edge contestan igual: <updatecheck status="ok" codebase="..." version="..."/>.
async function actualizacion(tienda, id) {
  const respuesta = await pedir(`${tienda}?response=updatecheck&${consulta(id)}`);
  if (!respuesta.ok) throw new Error(`La tienda contestó ${respuesta.status}`);
  const etiqueta = (/<updatecheck\b[^>]*>/.exec(await respuesta.text()) || [''])[0];
  const campo = (nombre) => ((new RegExp(`\\s${nombre}="([^"]*)"`).exec(etiqueta) || [])[1] || '').replaceAll('&amp;', '&');
  if (campo('status') !== 'ok' || !campo('codebase')) return null;
  return { url: campo('codebase'), version: campo('version') };
}

async function deChrome(id) {
  const hay = await actualizacion(CHROME, id);
  return hay && { url: `${CHROME}?response=redirect&${consulta(id)}`, version: hay.version };
}

// Edge da una dirección http://, que el navegador trata como descarga insegura. Microsoft publica
// el mismo servidor con https:// (la "f" cambia por "sf"). Si no contesta, se usa la que dio.
async function deEdge(id) {
  const hay = await actualizacion(EDGE, id);
  if (!hay) return null;
  const segura = new URL(hay.url);
  segura.protocol = 'https:';
  segura.hostname = segura.hostname.replace(/^msedgeextensions\.[a-z]\./, 'msedgeextensions.sf.');
  const sirve = await pedir(segura.href, { method: 'HEAD' }).then((r) => r.ok, () => false);
  return sirve ? { ...hay, url: segura.href } : hay;
}

async function deOpera(nombre) {
  const url = `${OPERA}${nombre}/`;
  const respuesta = await pedir(url, { method: 'HEAD' });
  if (respuesta.status === 404 || respuesta.status === 410) return null;
  if (!respuesta.ok) throw new Error(`La tienda contestó ${respuesta.status}`);
  if ((respuesta.headers.get('content-type') || '').startsWith('text/')) return null;
  const archivo = /-(\d+(?:\.\d+)*)(?:-\d+)?\.(?:crx|nex)/.exec(respuesta.headers.get('content-disposition') || '');
  return { url, version: archivo ? archivo[1] : '' };
}

async function buscar({ tienda, id }) {
  if (tienda === 'opera' ? !NOMBRE_OPERA.test(id) : !ID.test(id)) return { estado: 'no-esta' };
  try {
    const hay = await { chrome: deChrome, edge: deEdge, opera: deOpera }[tienda](id);
    return hay ? { estado: 'lista', ...hay } : { estado: 'no-esta' };
  } catch (error) {
    return { estado: 'error', detalle: String(error) };
  }
}

// Las que vienen con Kiwi NXT (incluidas.json): se actualizan con el navegador.
const INCLUIDAS = [
  'daeaildgcdpanmpafgjopdcddbljnclm', // Kiwi NXT DevKit
  'hcjdabmnhcdmbbbhgpengebklglfamnc', // Kiwi NXT Tienda
  'daaabidocimgmoahfgmiekilfmenicke', // Tamper Dev
  'bncimfmgabhhplnbdohifclfceoimpjo', // uBlock Origin
];
// De qué tienda vino, según la dirección de actualización que trae cada extensión.
const ORIGEN = { 'clients2.google.com': 'chrome', 'edge.microsoft.com': 'edge', 'extension-updates.opera.com': 'opera' };
const FICHA = { chrome: 'https://chromewebstore.google.com/detail/', edge: 'https://microsoftedge.microsoft.com/addons/detail/' };
const FICHA_OPERA = 'https://addons.opera.com/extensions/details/';

const esMayor = (nueva, actual) => {
  const [a, b] = [nueva, actual].map((v) => v.split('.').map(Number));
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  return false;
};

// Opera nombra sus fichas con palabras. Con el ID, su tienda manda a la ficha que toca.
async function nombreEnOpera(id) {
  const respuesta = await pedir(`${FICHA_OPERA}app_id/${id}/`, { method: 'HEAD' });
  if (respuesta.status === 404) return '';
  if (!respuesta.ok) throw new Error(`La tienda contestó ${respuesta.status}`);
  const nombre = (/\/extensions\/details\/([\w.-]+)\/?$/.exec(new URL(respuesta.url).pathname) || [])[1] || '';
  return nombre === id ? '' : nombre;
}

async function comparar({ id, name, version: tiene, updateUrl }) {
  const datos = { nombre: name, tiene };
  if (INCLUIDAS.includes(id)) return { ...datos, estado: 'incluida' };
  const tienda = ORIGEN[URL.parse(updateUrl || '')?.hostname];
  if (!tienda) return { ...datos, estado: 'a-mano' };
  try {
    const enTienda = tienda === 'opera' ? await nombreEnOpera(id) : id;
    const hay = enTienda ? await buscar({ tienda, id: enTienda }) : { estado: 'no-esta' };
    if (hay.estado !== 'lista') return { ...datos, tienda, estado: hay.estado };
    if (!hay.version) return { ...datos, tienda, estado: 'sin-version' };
    const ficha = tienda === 'opera' ? `${FICHA_OPERA}${enTienda}/` : `${FICHA[tienda]}${id}`;
    return { ...datos, tienda, estado: esMayor(hay.version, tiene) ? 'nueva' : 'al-dia', hay: hay.version, ficha };
  } catch (error) {
    return { ...datos, tienda, estado: 'error', detalle: String(error) };
  }
}

async function buscarActualizaciones() {
  const instaladas = (await chrome.management.getAll()).filter((e) => ['extension', 'theme'].includes(e.type));
  return Promise.all(instaladas.map(comparar));
}

chrome.runtime.onMessage.addListener((mensaje, quien, responder) => {
  if (mensaje?.tipo === 'buscar') buscar(mensaje).then(responder);
  // La lista de lo que tienes instalado solo sale para el menú de esta extensión.
  else if (mensaje?.tipo === 'actualizaciones' && quien.origin === self.origin) buscarActualizaciones().then(responder);
  else return false;
  return true;
});

// La tienda de Edge manda a los teléfonos a bajar la app de Edge y no deja ver las extensiones.
// Solo ahí, se pide la página como en una computadora. En los demás sitios no se toca nada.
function verTiendaDeEdge() {
  const escritorio = navigator.userAgent.replace(/\([^)]*\)/, '(X11; Linux x86_64)').replace(' Mobile', '');
  return chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [1],
    addRules: [{
      id: 1,
      action: { type: 'modifyHeaders', requestHeaders: [{ header: 'user-agent', operation: 'set', value: escritorio }] },
      condition: { requestDomains: ['microsoftedge.microsoft.com'], resourceTypes: ['main_frame', 'xmlhttprequest'] },
    }],
  });
}
chrome.runtime.onInstalled.addListener(verTiendaDeEdge);
chrome.runtime.onStartup.addListener(verTiendaDeEdge);
