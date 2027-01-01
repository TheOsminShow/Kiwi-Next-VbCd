// Los errores del navegador en palabras sencillas, y qué conviene hacer según dónde falló.

const TEXTOS = [
  [/SOLO_CIFRADOS/, 'Ninguno de sus caminos va cifrado, y en Más elegiste usar solo esos.'],
  [/CLAVE_SIN_CIFRAR/, 'No se probó: tu usuario y tu contraseña irían sin cifrar, y en Más elegiste usar solo los caminos cifrados.'],
  [/NAME_NOT_RESOLVED|NAME_RESOLUTION|DNS_/, 'No se encontró la dirección (DNS).'],
  [/PROXY_CONNECTION_FAILED/, 'No se pudo llegar al servidor: el puerto está bloqueado, o el servidor está apagado.'],
  [/CONNECTION_REFUSED/, 'El puerto rechazó la conexión.'],
  [/TIMED_OUT|TIEMPO/, 'No contestó a tiempo. Es lo usual cuando la red bloquea sin avisar.'],
  [/PROXY_AUTH|INVALID_AUTH/, 'El servidor no aceptó el usuario o la contraseña.'],
  [/PROXY_CERTIFICATE|CERT_/, 'El certificado del servidor no es válido.'],
  [/TUNNEL_CONNECTION_FAILED/, 'El servidor contestó, pero no quiso abrir la conexión.'],
  [/SOCKS_CONNECTION/, 'El servidor contestó, pero no aceptó la conexión SOCKS.'],
  [/CONNECTION_RESET|CONNECTION_CLOSED|EMPTY_RESPONSE|CONNECTION_ABORTED/, 'La conexión se cortó a la mitad.'],
  [/SSL|TLS/, 'No se pudo hacer la conexión segura.'],
  [/INTERNET_DISCONNECTED|NETWORK_CHANGED|ADDRESS_UNREACHABLE/, 'El teléfono no tiene conexión.'],
  [/UNSAFE_PORT/, 'El navegador no deja abrir ese puerto como página.'],
  [/MANDATORY_PROXY/, 'El navegador no pudo leer la configuración del proxy.'],
];
export const explicar = (error) => { const t = TEXTOS.find(([patron]) => patron.test(error || '')); return t ? t[1] : `Falló${error ? ` (${error.replace('net::', '')})` : ''}.`; };

// Qué dice sobre el puerto el error de pedirle una página al servidor sin pasar por el proxy.
// true: el puerto está abierto. false: no se llega. null: no se sabe.
export function puertoAbierto(error) {
  if (!error || /EMPTY_RESPONSE|CONNECTION_RESET|CONNECTION_CLOSED|INVALID_HTTP|SSL|CERT_|RESPONSE_HEADERS|TOO_MANY_REDIRECTS|HTTP2|UNEXPECTED_PROXY_AUTH/.test(error)) return true;
  return /REFUSED|TIMED_OUT|UNREACHABLE|CONNECTION_FAILED/.test(error) ? false : null;
}

const OTRA_RED = 'Haz la misma prueba con datos móviles: si ahí conecta, el bloqueo es de esta red y no del servidor.';
const VPN = 'Si tienes una VPN que sí funciona en esta red, enciéndela en el teléfono y deja puesto este servidor: el navegador llegará a él por dentro de la VPN.';
const APPS = 'También puedes usar una app con VLESS + Reality, Trojan o Hysteria2, si tienes un servidor de esos.';
const ENTRADA = 'Con un servidor HTTPS propio en el puerto 443, ponlo como servidor de entrada de este: tu red solo verá ese. En Guías está cómo hacerlo.';
const PARTIR = 'Activa Partir el inicio de las conexiones seguras en Protección contra el rastreo y vuelve a abrir el navegador: ayuda con filtros sencillos.';

// hecho: { nombre: true|false|null, nombreAfuera: [ips], puerto: true|false|null (el del servidor),
//   enGeneral: true|false|null (ese número de puerto en esta red), proxy: { ok, error }, tipo, puertoNum, conEntrada }
// Devuelve { causa, titulo, consejos }.
export function veredicto(hecho) {
  const { nombre, nombreAfuera = [], puerto, enGeneral, proxy, tipo, puertoNum, conEntrada } = hecho;
  const error = proxy.error || '';
  const salidas = [VPN, ...(conEntrada ? [] : [ENTRADA]), APPS];
  if (proxy.ok) return { causa: 'bien', titulo: 'Este servidor funciona en esta red.', consejos: [] };
  if (nombre === false) {
    if (nombreAfuera.length) return { causa: 'dns', titulo: 'Tu red bloquea el nombre del servidor (DNS).', consejos: [
      'Activa el DNS seguro del navegador: Configuración, Privacidad y seguridad, Usar DNS seguro.',
      ...(tipo === 'https' ? [] : [`O escribe la IP en lugar del nombre: ${nombreAfuera[0]}.`])] };
    return { causa: 'nombre', titulo: 'La dirección del servidor no existe, o la red no deja comprobarlo.', consejos: ['Revisa que esté bien escrita.', OTRA_RED] };
  }
  if (/PROXY_AUTH|INVALID_AUTH/.test(error)) return { causa: 'clave', titulo: 'El servidor no aceptó el usuario o la contraseña.', consejos: ['Cópialos otra vez desde tu proveedor.', 'Si tu proveedor te pide autorizar tu IP, hazlo de nuevo: cambia cada vez que cambias de red.'] };
  if (/CERT/.test(error)) return { causa: 'certificado', titulo: 'El servidor HTTPS no tiene un certificado válido.', consejos: ['Un proxy HTTPS necesita un dominio con certificado, no una IP.', 'Si tu proveedor dice "HTTP/HTTPS", casi siempre es de tipo HTTP: usa Detectar el tipo.'] };
  if (enGeneral === false) return { causa: 'puerto', titulo: `Tu red no deja pasar el puerto ${puertoNum}.`, consejos: [
    'Toca Buscar un camino: prueba este servidor en otros puertos y con otros tipos.', ...salidas] };
  if (puerto === false && enGeneral === true) return { causa: 'servidor', titulo: `Tu red deja pasar el puerto ${puertoNum}, pero este servidor no contesta.`, consejos: [
    OTRA_RED, 'Si tampoco conecta con datos móviles, está apagado o tu plan venció: pregunta a tu proveedor.',
    'Si con datos móviles sí conecta, tu red bloquea la dirección de tu proveedor: pídele otra dirección de entrada.', ...salidas] };
  if (puerto === false) return { causa: 'puerto', titulo: `Desde esta red no se llega al puerto ${puertoNum} de este servidor.`, consejos: [OTRA_RED, ...salidas] };
  if (/CLAVE_SIN_CIFRAR/.test(error)) return { causa: 'sin-cifrar', titulo: puerto ? 'El puerto está abierto, pero la conexión no se probó.' : 'La conexión no se probó.', consejos: [
    ENTRADA, 'Si tu proveedor ofrece este servidor como HTTPS, usa ese tipo.', 'Para usarlo sin cifrar, cambia Qué caminos usar en Más. Tu red podrá leer tu usuario y tu contraseña.'] };
  return { causa: 'contenido', titulo: puerto ? 'El puerto está abierto, pero la conexión con el proxy se corta.' : 'La conexión con el proxy no se completa.', consejos: [
    ...(tipo === 'https' ? [] : ['Toca Detectar el tipo en el servidor: con el tipo equivocado pasa lo mismo.']),
    `Si los datos están bien, tu red puede estar reconociendo el proxy. ${PARTIR}`, OTRA_RED, ...salidas] };
}
