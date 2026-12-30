// De lo que vio diagnostico.js a palabras: qué tipo de bloqueo hay y qué sirve en ese caso.
// Son funciones puras: no tocan la red. Cuando algo no se pudo saber se dice, no se adivina.

const CERT = /CERT_/;
const CORTE = /RESET|CLOSED|EMPTY_RESPONSE|ABORTED|TIEMPO|TIMED_OUT/;
const SIN_NOMBRE = /NAME_NOT_RESOLVED|NAME_RESOLUTION/;
const contesto = (r) => !!r && (r.llego || /CERT_|SSL/.test(r.error || '')); // también si se quejó del certificado

// Direcciones que no son de un sitio de internet: el DNS que las da está mintiendo.
export const ipFalsa = (ip) => /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip || '');
// Las que inventan Clash y mihomo cuando están de VPN en el teléfono. No son un bloqueo.
const ipDeApp = (ip) => /^198\.1[89]\./.test(ip || '');
const red = (ip) => ip.split('.').slice(0, 2).join('.');

// Cómo está un sitio: abre, dns, sni, nombre (dns o sni, no se distingue), ip, intercepta, no-existe,
// sin-nombre o no-se-sabe.
export function comoEsta({ local, afuera, directo, porIp }) {
  if (directo.llego) return 'abre';
  if (SIN_NOMBRE.test(directo.error)) return afuera === null ? 'sin-nombre' : afuera.length ? 'dns' : 'no-existe';
  if (ipFalsa(local)) return 'dns';
  // Un sitio grande da varias direcciones, casi siempre de la misma red. De otra red, es sospechoso.
  const otraRed = !!local && !ipDeApp(local) && !!afuera && afuera.length > 0 && !afuera.some((ip) => red(ip) === red(local));
  if (CERT.test(directo.error)) return otraRed ? 'dns' : 'intercepta';
  if (!porIp) return 'no-se-sabe';
  if (contesto(porIp)) return otraRed ? 'nombre' : 'sni';
  return 'ip';
}

const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`);

// Lo que se puede afirmar con esos hechos. true, false, o null cuando no se sabe.
export function sacar(hechos) {
  const { control, http, atraso = null, udp = null, sitios = [], puertos, saludos = [], empresas = [] } = hechos;
  const estados = Object.fromEntries(sitios.map((s) => [s.nombre, comoEsta(s)]));
  const con = (e) => Object.keys(estados).filter((n) => estados[n] === e);
  const sinInternet = !control.llego && http === 'nada' && !CERT.test(control.error);
  const portal = !control.llego && http === 'cambiado';
  const { sinPortquiz = false, ...numeros } = puertos || {};
  const pasan = Object.keys(numeros).filter((p) => numeros[p] === true).map(Number);
  const cerrados = Object.keys(numeros).filter((p) => numeros[p] === false).map(Number);
  const llegan = empresas.filter(contesto); const conNombre = empresas.filter((e) => !SIN_NOMBRE.test(e.error)); // si no se halló su nombre no dice nada de su dirección
  const cortadas = empresas.filter((e) => e.parado && e.bytes < 65536); const completas = empresas.filter((e) => e.bytes >= 65536);
  const seguras = control.llego || sitios.some((s) => s.directo.llego) || llegan.length > 0; // se llegó a algo por el 443 cifrado
  const horaMala = /CERT_DATE_INVALID/.test(control.error) || (atraso !== null && Math.abs(atraso) > 120);
  const intercepta = !portal && !horaMala && (CERT.test(control.error) || con('intercepta').length > 0);
  const paso = saludos.some((s) => s.llego || /TUNNEL_CONNECTION_FAILED|PROXY_AUTH|INVALID_AUTH|SSL|CERT_/.test(s.error)); // alguien contestó al saludo de proxy
  const reconoce = paso ? false : saludos.length > 0 && saludos.every((s) => CORTE.test(s.error)) && http === 'bien' && numeros[80] === true ? true : null;
  const cortina = cortadas.length >= 2 && cortadas.length > completas.length ? true : completas.length ? false : null;
  const sinServidores = conNombre.length > 1 && !llegan.length;
  const listaBlanca = sinServidores && !intercepta && sitios.length > 0 && !con('abre').length && !pasan.some((p) => p !== 80 && p !== 443);
  return { estados, con, sinInternet, portal, horaMala, atraso, intercepta, pasan, cerrados, sinPortquiz, numeros, seguras, soloCifrado: numeros[443] === false && !sinPortquiz && seguras ? true : numeros[443] === true ? false : null,
    reconoce, cortina, llegan, completas, cortadas, sinServidores, listaBlanca, udp, app: sitios.some((s) => ipDeApp(s.local)), empresas };
}

const TIPOS = {
  'sin-internet': () => ['No hay conexión a internet.', 'Ninguna de las pruebas llegó a su destino. Revisa el wifi o los datos y vuelve a probar.'],
  portal: () => ['La red pide iniciar sesión, o todavía no te da internet.', 'Contestó otra página en lugar de la que se pidió. Abre cualquier sitio, entra con tu cuenta y vuelve a probar.'],
  intercepta: () => ['La red abre las conexiones seguras.', 'Cambia el certificado de los sitios por uno suyo, así que puede leer lo que visitas ahí. Es común en trabajos y escuelas. No escribas contraseñas en esta red.'],
  'lista-blanca': () => ['La red solo deja entrar a algunos sitios.', 'No se llegó a ningún servidor de fuera ni a los sitios que se probaron, aunque sí hay internet.'],
  cortina: (f) => ['La red corta las descargas de servidores extranjeros.', `Deja empezar y se detiene antes de 64 KB: pasó con ${juntar(f.cortadas.map((e) => e.nombre))}. Así bloquean los operadores en Rusia.`],
  dns: (f) => ['Bloquea sitios por su nombre en el DNS.', f.con('dns').length ? `El DNS no da la dirección verdadera de ${juntar(f.con('dns'))}.` : `No se encontró la dirección de ${juntar(f.con('sin-nombre'))}, y la red tampoco dejó preguntarla afuera.`],
  sni: (f) => ['Lee el nombre del sitio en cada conexión segura y corta los que no quiere (SNI).', `Pasa con ${juntar(f.con('sni'))}: su servidor contesta si no se dice el nombre.`],
  nombre: (f) => ['Bloquea sitios por su nombre.', `Pasa con ${juntar(f.con('nombre'))}. No se distingue si lo hace en el DNS o al leer la conexión: activa DNS seguro y repite. Si sigue igual, es la conexión (SNI).`],
  ip: (f) => ['Bloquea direcciones IP completas.', f.con('ip').length ? `No se llega a los servidores de ${juntar(f.con('ip'))}, tampoco por su dirección. También puede ser que ese sitio esté caído.` : 'No se llegó a ninguna de las empresas de servidores que se probaron.'],
  puertos: (f) => [f.pasan.length ? 'Solo deja salir algunos puertos.' : 'Cierra los puertos que se probaron.', `${f.pasan.length ? `Pasan ${juntar(f.pasan)}. ` : ''}No pasan ${juntar(f.cerrados.filter((p) => p !== 443 || !f.soloCifrado))}.${f.sinPortquiz ? ' portquiz.net no contestó, así que se probó con otros sitios y puede no ser exacto.' : ''}`],
  'solo-cifrado': () => ['En el puerto 443 solo deja pasar conexiones cifradas.', 'Un proxy HTTP o SOCKS5 en el 443 no pasaría. Uno de tipo HTTPS sí.'],
  protocolo: () => ['Reconoce el saludo de un proxy HTTP y lo corta.', 'En el mismo puerto, una página normal sí pasó. Un proxy sin cifrar no sirve aquí, tenga el puerto que tenga.'],
  reloj: (f) => ['La hora del teléfono está mal.', `${f.atraso ? `Está ${Math.abs(f.atraso) > 5400 ? `${Math.round(Math.abs(f.atraso) / 3600)} horas` : `${Math.round(Math.abs(f.atraso) / 60)} minutos`} ${f.atraso > 0 ? 'adelantada' : 'atrasada'}. ` : ''}Ponla en automático: con la hora mal fallan los certificados y varias apps.`],
  limpio: () => ['Esta red no bloquea nada de lo que se probó.', 'Tu proxy debería conectar tal como está. Si no conecta, revisa el servidor más abajo.'],
};

function tiposDe(f) {
  if (f.sinInternet) return ['sin-internet'];
  if (f.portal) return ['portal'];
  const cerradosDeVerdad = f.cerrados.filter((p) => p !== 443 || !f.soloCifrado);
  const l = [f.intercepta && 'intercepta', f.listaBlanca && 'lista-blanca', f.cortina && 'cortina',
    (f.con('dns').length > 0 || f.con('sin-nombre').length > 1) && 'dns', f.con('sni').length > 0 && 'sni', f.con('nombre').length > 0 && 'nombre', (f.con('ip').length > 0 || (f.sinServidores && !f.listaBlanca)) && 'ip',
    cerradosDeVerdad.length > (f.sinPortquiz ? 1 : 0) && 'puertos', f.soloCifrado && 'solo-cifrado', f.reconoce && 'protocolo', f.horaMala && 'reloj'].filter(Boolean);
  return l.length ? l : ['limpio'];
}

// Qué hacer. estado: si, quiza, no (aquí no serviría) o sobra (no hace falta).
// servidores: [{ nombre, tipo, puerto }], ya con la punta que ve la red.
function salidasDe(f, tipos, { servidores = [], conexion = '' }) {
  const l = []; const decir = (id, estado, titulo, porque, ir = '') => l.push({ id, estado, titulo, porque, ir });
  const hay = (t) => tipos.includes(t);
  if (hay('sin-internet')) { decir('red', 'si', 'Cambia de red', 'Prueba con datos móviles o con otro wifi.'); return l; }
  if (hay('portal')) { decir('red', 'si', 'Inicia sesión en la red', 'Hasta que no te dé internet no se puede saber qué bloquea.'); return l; }
  const limpio = hay('limpio') || tipos.join() === 'reloj';
  if (hay('reloj')) decir('reloj', 'si', 'Pon la hora en automático', 'Ajustes del teléfono, Fecha y hora.');

  // Los servidores que ya tiene la persona, con lo que se sabe de su puerto y de su tipo.
  for (const s of servidores.slice(0, 6)) {
    const cifrado = s.tipo === 'https'; const puerto = f.numeros[s.puerto]; const nombre = `${s.nombre} (${s.puerto})`;
    if (s.local) continue; // una app del teléfono: su puerto no sale a la red
    if (!cifrado && f.reconoce) decir(`servidor-${s.id}`, 'no', nombre, 'Va sin cifrar y la red reconoce el saludo de un proxy.');
    else if (!cifrado && s.puerto === 443 && f.soloCifrado) decir(`servidor-${s.id}`, 'no', nombre, 'En el 443 esta red solo deja pasar conexiones cifradas, y este proxy no lo es.');
    else if (puerto === false && !(cifrado && s.puerto === 443 && f.seguras)) decir(`servidor-${s.id}`, 'no', nombre, `El puerto ${s.puerto} no pasa en esta red.`);
    else if (cifrado && f.intercepta) decir(`servidor-${s.id}`, 'no', nombre, 'La red cambia los certificados, y el navegador no acepta un proxy con un certificado ajeno.');
    else if (puerto === true || (cifrado && s.puerto === 443 && f.seguras)) decir(`servidor-${s.id}`, f.sinServidores || f.cortina ? 'quiza' : 'si', nombre, `El puerto ${s.puerto} pasa. Falta ver que la red no bloquee su dirección: tócalo en Un servidor, más abajo.`);
  }

  if (hay('dns') || hay('nombre')) decir('dns', hay('dns') ? 'si' : 'quiza', 'DNS seguro', 'Busca los nombres por una conexión cifrada. Está en Ajustes > Privacidad y seguridad > Usar DNS seguro.');
  if (hay('sni') || hay('nombre') || hay('protocolo')) decir('partir', 'quiza', 'Partir el inicio de las conexiones seguras', 'Manda el nombre del sitio en trozos. Engaña a los filtros sencillos y no cuesta nada probarlo: Ajustes > Protección contra el rastreo.');
  if (hay('puertos')) {
    const utiles = f.pasan.filter((p) => p !== 443 || f.soloCifrado === false);
    if (hay('protocolo')) decir('puerto', 'no', 'Otro puerto de tu proveedor', 'La red reconoce el proxy en cualquier puerto. Solo serviría si acepta el tipo HTTPS.');
    else if (utiles.length) decir('puerto', 'quiza', 'Otro puerto de tu proveedor', `Solo si tu proveedor atiende en ${juntar(utiles)}. El puerto lo abre su servidor: no se puede cambiar desde el teléfono.`, 'camino');
    else decir('puerto', 'no', 'Otro puerto de tu proveedor', 'No pasó ningún puerto donde pueda atender un proxy sin cifrar.');
  }

  const empresa = f.completas[0] || f.llegan[0];
  const conCual = empresa ? ` Desde aquí se llega bien a ${juntar((f.completas.length ? f.completas : f.llegan).slice(0, 3).map((e) => e.nombre))}.` : '';
  if (f.intercepta) {
    decir('vps-https', 'no', 'Tu propio servidor HTTPS', 'La red cambiaría su certificado y el navegador no lo aceptaría.', 'guia-https');
    decir('vps-reality', 'no', 'Tu propio servidor con VLESS + REALITY', 'La app se da cuenta de que alguien abrió la conexión y no conecta. Así debe ser: evita que lean lo que haces.', 'guia-reality');
  } else if (f.listaBlanca) {
    decir('vps-reality', 'quiza', 'Tu propio servidor con VLESS + REALITY', 'Solo si la red revisa el nombre y no la dirección. Usa como disfraz un sitio que sí abra aquí.', 'guia-reality');
    decir('vps-https', 'no', 'Tu propio servidor HTTPS', 'Su nombre no está entre los sitios permitidos.', 'guia-https');
  } else if (f.cortina) {
    const pasaron = f.completas.length ? `Solo con una empresa que no corten: ${juntar(f.completas.map((e) => e.nombre))}.` : 'Las empresas que se probaron están cortadas. Haría falta una que no lo esté, por ejemplo una de tu propio país.';
    decir('vps-reality', 'quiza', 'Tu propio servidor con VLESS + REALITY', pasaron, 'guia-reality');
    decir('vps-https', 'quiza', 'Tu propio servidor HTTPS', pasaron, 'guia-https');
  } else if (limpio) {
    decir('vps-https', 'sobra', 'Un servidor propio (VPS)', 'Aquí no lo necesitas.', 'guia-https');
  } else if (f.sinServidores) {
    decir('vps-https', 'quiza', 'Tu propio servidor HTTPS', 'No se llegó a ninguna de las empresas que se probaron. Busca una que sí abra en esta red antes de pagar.', 'guia-https');
    decir('vps-reality', 'quiza', 'Tu propio servidor con VLESS + REALITY', 'Lo mismo: primero comprueba que se llega a esa empresa desde aquí.', 'guia-reality');
  } else {
    const mira = hay('sni') || hay('nombre') || hay('protocolo');
    decir('vps-https', f.seguras ? 'si' : 'quiza', 'Tu propio servidor HTTPS, sin instalar apps', `La red ve una página segura en el 443.${mira ? ' Si reconoce también este, usa el de REALITY.' : ''}${conCual}`, 'guia-https');
    decir('vps-reality', f.seguras ? 'si' : 'quiza', 'Tu propio servidor con VLESS + REALITY y una app', `Es el disfraz más fuerte: la red ve una visita a un sitio conocido.${conCual}`, 'guia-reality');
  }

  decir('vpn', limpio ? 'sobra' : 'quiza', 'Una VPN con disfraz, sin servidor propio', limpio ? 'Aquí no la necesitas.' : `${f.intercepta || f.listaBlanca ? 'Es lo que queda por probar aquí. ' : ''}Proton VPN con Stealth es gratis. También están Amnezia y Psiphon. Enciéndela en el teléfono y deja puesto tu proxy: el navegador llega a él por dentro.`, 'guia-vpn');
  if (f.udp === false) decir('udp', 'no', 'Hysteria2 y TUIC', 'Usan UDP, y en esta red no pasa.');
  else if (f.udp === true && !limpio && !f.intercepta && !f.listaBlanca) decir('udp', 'quiza', 'Hysteria2 o TUIC con una app', 'UDP pasa, así que pueden servir si tienes un servidor de esos. Si la red corta el UDP desconocido, usa REALITY.');
  if (!limpio) decir('datos', conexion === 'wifi' ? 'si' : 'quiza', conexion === 'wifi' ? 'Datos móviles' : 'Otra red', 'Repite la prueba ahí: si sale limpia, el bloqueo es solo de esta red.');
  const orden = ['si', 'quiza', 'no', 'sobra'];
  return l.sort((a, b) => orden.indexOf(a.estado) - orden.indexOf(b.estado));
}

function pasosDe(f, hechos) {
  const p = []; const paso = (nombre, estado, texto) => p.push({ nombre, estado, texto }); // estado: true, false o null
  if (f.sinInternet || f.portal) { paso('Internet', false, f.portal ? 'pide iniciar sesión' : 'no hay'); return p; }
  paso('Internet', true, 'sí hay');
  if (f.atraso !== null || f.horaMala) paso('Hora del teléfono', !f.horaMala, f.horaMala ? 'mal' : 'bien');
  paso('Conexiones seguras', f.intercepta || f.horaMala ? (f.intercepta ? false : null) : f.seguras ? true : false, f.intercepta ? 'la red las abre' : f.horaMala ? 'falla la hora' : f.seguras ? 'sin tocar' : 'no pasan');
  const como = { abre: [true, 'abre'], dns: [false, 'bloqueado por DNS'], sni: [false, 'bloqueado por el nombre'], nombre: [false, 'bloqueado por el nombre'], ip: [false, 'bloqueado por IP, o caído'], intercepta: [false, 'certificado ajeno'], 'no-existe': [null, 'ese nombre no existe'], 'sin-nombre': [false, 'sin DNS'], 'no-se-sabe': [null, 'no abre, no se sabe por qué'] };
  for (const [n, e] of Object.entries(f.estados)) paso(n, ...como[e]);
  if (hechos.puertos) {
    paso('Puertos que pasan', f.cerrados.length === 0 && f.pasan.length > 0 ? true : f.cerrados.length ? false : null, f.pasan.length ? f.pasan.join(', ') : f.cerrados.length ? 'ninguno' : 'no se sabe');
    if (f.cerrados.length) paso('Puertos cerrados', false, f.cerrados.map((x) => (x === 443 && f.soloCifrado ? '443 sin cifrar' : x)).join(', '));
  }
  paso('Saludo de un proxy HTTP', f.reconoce === null ? null : !f.reconoce, f.reconoce === null ? 'no se sabe' : f.reconoce ? 'lo corta' : 'pasa');
  paso('UDP (Hysteria2, TUIC)', f.udp, f.udp === null ? 'no se sabe' : f.udp ? 'pasa' : 'no pasa');
  for (const e of f.empresas) paso(e.nombre, contesto(e) ? !(e.parado && e.bytes < 65536) : SIN_NOMBRE.test(e.error) ? null : false, SIN_NOMBRE.test(e.error) ? 'no se halló' : !contesto(e) ? 'no se llega' : e.parado && e.bytes < 65536 ? `se corta a los ${Math.round(e.bytes / 1024)} KB` : e.ms ? `${e.ms} ms` : 'se llega');
  return p;
}

// Todo junto: { tipos: [{ id, titulo, detalle }], pasos, salidas, app }.
export function leerRed(hechos, contexto = {}) {
  const f = sacar(hechos); const tipos = tiposDe(f);
  return { tipos: tipos.map((id) => { const [titulo, detalle] = TIPOS[id](f); return { id, titulo, detalle }; }), pasos: pasosDe(f, hechos), salidas: salidasDe(f, tipos, contexto), app: f.app };
}
export const nombreDeTipo = (id) => ({ limpio: 'sin bloqueos', 'sin-internet': 'sin internet', portal: 'pide iniciar sesión', intercepta: 'abre las conexiones seguras', 'lista-blanca': 'solo algunos sitios', cortina: 'corta las descargas', dns: 'DNS', sni: 'nombre del sitio', nombre: 'nombre del sitio', ip: 'direcciones IP', puertos: 'puertos', 'solo-cifrado': 'solo cifrado en el 443', protocolo: 'reconoce el proxy', reloj: 'hora mala' }[id] || id);

// Para mandarlo a alguien que ayude: sin servidores, sin contraseñas y sin tu IP.
export function resumen(leido, conexion = '') {
  const signo = (e) => (e === true ? 'sí' : e === false ? 'no' : '?');
  return [`Kiwi NXT Proxy, qué bloquea la red${conexion ? ` (${conexion})` : ''}`, ...leido.tipos.map((t) => `- ${t.titulo} ${t.detalle}`), '', ...leido.pasos.map((p) => `${signo(p.estado)}  ${p.nombre}: ${p.texto}`)].join('\n');
}
