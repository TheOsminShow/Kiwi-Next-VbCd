// Pregunta a cada tienda si entrega la extensión y de dónde se baja. No guarda ni manda nada más,
// y nunca pregunta por su cuenta: solo al abrir una ficha o al tocar "Buscar actualizaciones".

const CHROME = 'https://clients2.google.com/service/update2/crx';
const EDGE = 'https://edge.microsoft.com/extensionwebstorebase/v1/crx';
const FICHA_DE_EDGE = 'https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/';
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

// Dos formas de numerar: 1.78.0 o por fecha, 2026.1220.78.0. Entre una y otra no se puede comparar:
// la de fecha siempre parece mayor.
const porFecha = (v) => Number(v.split('.')[0]) >= 1000;
const mismaLinea = (a, b) => porFecha(a) === porFecha(b);
const soloNumeros = (v) => (/^\d+(\.\d+)*$/.test(v || '') ? v : '');

// Una versión por fecha puede traer aparte la de siempre: uBlock Origin 2026.1220.78.0 es la 1.78.0.
// La ficha de Edge la dice en unos 6 KB, sin bajar la extensión. Si no contesta, se sigue sin ella.
async function nombreEnEdge(id) {
  try {
    const respuesta = await pedir(FICHA_DE_EDGE + id);
    return respuesta.ok ? soloNumeros(JSON.parse((await respuesta.json()).manifest).version_name) : '';
  } catch {
    return '';
  }
}

// Edge da una dirección http://, y en el camino cualquiera podría cambiar el archivo. Microsoft publica
// el mismo servidor con https:// (la "f" cambia por "sf"). Si no contesta, "url" va vacía: nunca se usa la que dio.
async function deEdge(id) {
  const hay = await actualizacion(EDGE, id);
  if (!hay) return null;
  const segura = new URL(hay.url);
  segura.protocol = 'https:';
  segura.hostname = segura.hostname.replace(/^msedgeextensions\.[a-z]\./, 'msedgeextensions.sf.');
  const [sirve, nombre] = await Promise.all([
    pedir(segura.href, { method: 'HEAD' }).then((r) => r.ok, () => false),
    porFecha(hay.version) ? nombreEnEdge(id) : '',
  ]);
  return { ...hay, url: sirve ? segura.href : '', ...(nombre && { nombre }) };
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

// Lo que dice la tienda. Puede traer la versión y no traer de dónde bajarla: "url" vacía.
async function preguntar({ tienda, id }) {
  if (tienda === 'opera' ? !NOMBRE_OPERA.test(id) : !ID.test(id)) return { estado: 'no-esta' };
  try {
    const hay = await { chrome: deChrome, edge: deEdge, opera: deOpera }[tienda](id);
    return hay ? { estado: 'lista', ...hay } : { estado: 'no-esta' };
  } catch (error) {
    return { estado: 'error', detalle: String(error) };
  }
}

// Para la barra, que sí baja la extensión: sin una dirección segura no hay nada que ofrecer.
async function buscar(ficha) {
  const hay = await preguntar(ficha);
  if (hay.estado === 'lista' && !hay.url) return { estado: 'error', detalle: 'El servidor de descargas no contestó por https://' };
  return hay;
}

// Las que vienen con Kiwi NXT (incluidas.json): se actualizan con el navegador.
const INCLUIDAS = [
  'daeaildgcdpanmpafgjopdcddbljnclm', // Kiwi NXT DevKit
  'hcjdabmnhcdmbbbhgpengebklglfamnc', // Kiwi NXT Tienda
  'imdgcdkopomfgcdgjmdgfpdcigglmicp', // Kiwi NXT Proxy
  'daaabidocimgmoahfgmiekilfmenicke', // Tamper Dev
  'bncimfmgabhhplnbdohifclfceoimpjo', // uBlock Origin
];
const UBLOCK = 'bncimfmgabhhplnbdohifclfceoimpjo';

// Las versiones de uBlock Origin en el GitHub de su autor. Las preliminares llevan letras: la 1.78.3b5
// es la 1.78.3.5 en su manifest, y la 1.77.5rc4, la 1.77.5.104. También cuenta la que el autor marca como tal.
const GITHUB_UBLOCK = 'https://api.github.com/repos/gorhill/uBlock/releases?per_page=30';
async function ublockEnGitHub() {
  const respuesta = await pedir(GITHUB_UBLOCK);
  if (!respuesta.ok) throw new Error(`GitHub contestó ${respuesta.status}`);
  const hay = { estable: null, preliminar: null };
  for (const { tag_name: nombre, prerelease, draft, assets } of await respuesta.json()) {
    const [, base, letras, numero] = /^(\d+\.\d+\.\d+)(?:(b|rc)(\d+))?$/.exec(nombre) || [];
    const archivo = (assets || []).find((a) => a.name === `uBlock0_${nombre}.chromium.zip`);
    if (!base || draft || !archivo?.digest) continue; // sin huella no se podría revisar
    const version = letras ? `${base}.${(letras === 'rc' ? 100 : 0) + Number(numero)}` : base;
    const cual = letras || prerelease ? 'preliminar' : 'estable';
    if (!hay[cual] || esMayor(version, hay[cual].version)) hay[cual] = { nombre, version, huella: archivo.digest };
  }
  if (!hay.estable) throw new Error('GitHub no trae una versión estable');
  return hay;
}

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

// Edge completa a 4 números: la 5.5.1 sale como 5.5.1.0. Se quitan los ceros que la tuya no trae.
function sinCeros(version, laTuya) {
  const partes = version.split('.');
  while (partes.length > laTuya.split('.').length && partes.at(-1) === '0') partes.pop();
  return partes.join('.');
}

// Decide con lo instalado y lo que hay en la tienda. "nombre" es la versión de siempre, si la dan aparte.
function decidir(instalada, hay) {
  const mia = { version: instalada.version, nombre: soloNumeros(instalada.versionName) || instalada.version };
  const suya = { version: hay.version, nombre: hay.nombre || hay.version };
  // Las dos se muestran en la misma línea: las de siempre si se puede y, si no, las del número real.
  const campo = mismaLinea(mia.nombre, suya.nombre) ? 'nombre' : 'version';
  const datos = { tiene: mia[campo], hay: suya[campo], ...(suya[campo] !== suya.version && { enlista: suya.version }) };
  if (!mismaLinea(datos.tiene, datos.hay)) return { ...datos, estado: 'otra-linea' };
  datos.hay = sinCeros(datos.hay, datos.tiene);
  if (mismaLinea(mia.version, suya.version)) return { ...datos, estado: esMayor(suya.version, mia.version) ? 'nueva' : 'al-dia' };
  if (!esMayor(datos.hay, datos.tiene)) return { ...datos, estado: 'al-dia' };
  // El navegador solo mira el número real, y no deja instalar encima uno menor.
  return { ...datos, estado: esMayor(suya.version, mia.version) ? 'nueva' : 'otra-linea' };
}

// "deKiwi" son las incluidas que están encendidas: nombre y versión.
async function comparar(instalada, deKiwi) {
  const { id, name, updateUrl } = instalada;
  const datos = { nombre: name, tiene: soloNumeros(instalada.versionName) || instalada.version };
  if (id === UBLOCK) {
    const mia = { ...datos, tiene: instalada.version, estado: 'ublock' };
    return ublockEnGitHub().then((hay) => ({ ...mia, hay }), (error) => ({ ...mia, detalle: String(error) }));
  }
  if (INCLUIDAS.includes(id)) return { ...datos, estado: 'incluida' };
  const tienda = ORIGEN[URL.parse(updateUrl || '')?.hostname];
  if (!tienda) return { ...datos, estado: 'a-mano' };
  try {
    const enTienda = tienda === 'opera' ? await nombreEnOpera(id) : id;
    // Aquí solo se compara la versión y no se baja nada: no importa si falta la dirección.
    const hay = enTienda ? await preguntar({ tienda, id: enTienda }) : { estado: 'no-esta' };
    if (hay.estado !== 'lista') return { ...datos, tienda, estado: hay.estado };
    if (!hay.version) return { ...datos, tienda, estado: 'sin-version' };
    const ficha = tienda === 'opera' ? `${FICHA_OPERA}${enTienda}/` : `${FICHA[tienda]}${id}`;
    const resultado = { ...datos, tienda, ficha, ...decidir(instalada, hay) };
    const incluida = deKiwi.get(name);
    const basta = incluida && [resultado.tiene, resultado.hay].every((v) => mismaLinea(v, incluida) && !esMayor(v, incluida));
    return basta ? { ...resultado, estado: 'repetida', incluida } : resultado;
  } catch (error) {
    return { ...datos, tienda, estado: 'error', detalle: String(error) };
  }
}

async function buscarActualizaciones() {
  const instaladas = (await chrome.management.getAll()).filter((e) => ['extension', 'theme'].includes(e.type));
  const deKiwi = new Map(instaladas.filter((e) => e.enabled && INCLUIDAS.includes(e.id)).map((e) => [e.name.replace(/ development build$/, ''), e.version]));
  return Promise.all(instaladas.map((e) => comparar(e, deKiwi)));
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
