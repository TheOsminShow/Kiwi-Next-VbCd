// Pregunta a cada tienda si entrega la extensión y de dónde se baja. No guarda ni manda nada más.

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

chrome.runtime.onMessage.addListener((mensaje, _quien, responder) => {
  if (mensaje?.tipo !== 'buscar') return false;
  buscar(mensaje).then(responder);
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
