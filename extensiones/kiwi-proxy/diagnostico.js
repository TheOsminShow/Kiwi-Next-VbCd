// Revisa qué bloquea la red en la que está el teléfono, sin proxy y sin necesitar un servidor.
// Aquí solo se mira: las conclusiones las saca leer-red.js.
import { conCorchetes } from './datos.js';

// Sitios que contestan siempre lo mismo. Todos se piden sin proxy, así que ven la IP real.
const CONTROL = 'www.cloudflare.com'; // dice la hora y si se llegó
const INTERNET = [['detectportal.firefox.com', '/success.txt', /^success/], ['nmcheck.gnome.org', '/check_network_status.txt', /NetworkManager is online/]];
const DNS = ['cloudflare-dns.com', '1.1.1.1'];
export const PUERTOS = 'portquiz.net'; // contesta en casi todos los puertos
// Para saber si la red reconoce un proxy: se le habla como a un proxy a un sitio que no lo es. Si
// contesta "no", el saludo pasó. Si se corta en los dos, lo cortó la red.
const SALUDOS = [['one.one.one.one', `${PUERTOS}:80`], ['cloudflare.com', 'detectportal.firefox.com:80']];
// Si portquiz.net no está, estos sitios de Cloudflare también contestan en otros puertos.
const OTROS_PUERTOS = { 853: 'https://1.1.1.1:853/', 8080: `http://${CONTROL}:8080/`, 8443: `https://${CONTROL}:8443/`, 2053: `https://${CONTROL}:2053/` };

export const SITIOS = ['mullvad.net', 'telegram.org', 'discord.com'];
export const PUERTOS_USUALES = [80, 443, 8080, 8443, 3128, 1080, 1000, 7777, 9000, 12321, 32325];
// Archivos de prueba que cada empresa publica para medir la conexión. Se baja solo el principio.
export const EMPRESAS = [
  { nombre: 'Vultr (Miami)', url: 'https://fl-us-ping.vultr.com/vultr.com.100MB.bin' },
  { nombre: 'Vultr (Dallas)', url: 'https://tx-us-ping.vultr.com/vultr.com.100MB.bin' },
  { nombre: 'Hetzner (Virginia)', url: 'https://ash-speed.hetzner.com/100MB.bin' },
  { nombre: 'OVH (Canadá)', url: 'https://proof.ovh.ca/files/10Mb.dat' },
  { nombre: 'Linode (Atlanta)', url: 'https://speedtest.atlanta.linode.com/100MB-atlanta.bin' },
];
const TOPE = 96 * 1024;
const MARCA = 'KIWI';

const hostDe = (url) => new URL(url).hostname;
export const hostsQueVisita = (sitios) => [...new Set([CONTROL, ...INTERNET.map(([h]) => h), ...DNS, PUERTOS, ...EMPRESAS.map((e) => hostDe(e.url)), ...sitios])];

// h: { pedir(url, opciones, limite), poner(pruebas, nombres), avisar(texto), azar() }
// Devuelve los hechos que lee leerRed().
export async function diagnosticar(h, { sitios = SITIOS, puertos = [], udp = null } = {}) {
  const directos = Object.fromEntries(hostsQueVisita(sitios).map((x) => [x, 'DIRECT']));
  for (const [host, destino] of SALUDOS) directos[host] = `PROXY ${destino}`;
  const hechos = { udp, sitios: [], puertos: null, empresas: [] };

  h.avisar('Viendo si hay internet...');
  // El navegador busca los nombres desde el PAC, que los devuelve en un aviso de error: así se sabe
  // qué dirección da el DNS sin visitar el sitio.
  const claves = Object.fromEntries(sitios.map((s, i) => [`n${i}${h.azar()}.invalid`, s]));
  const dados = {};
  const oir = (d) => { const m = new RegExp(`${MARCA} (\\S+) (\\S+)`).exec(d.details || ''); if (m && claves[m[1]]) dados[claves[m[1]]] = m[2] === 'null' ? '' : m[2]; };
  await h.poner(directos, claves);

  const [control, ...paginas] = await Promise.all([
    h.pedir(`https://${CONTROL}/cdn-cgi/trace?${h.azar()}`, { redirect: 'manual' }, 9000).then((r) => ({ ...r, cuando: Date.now() / 1000 })),
    ...INTERNET.map(([host, ruta]) => h.pedir(`http://${host}${ruta}?${h.azar()}`, { redirect: 'manual' }, 9000)),
  ]);
  const hora = Number((/^ts=([\d.]+)/m.exec(control.texto || '') || [])[1]);
  hechos.control = { llego: !!control.llego, error: control.error || '' };
  hechos.atraso = hora ? Math.round(control.cuando - hora) : null;
  hechos.http = paginas.some((p, i) => p.ok && INTERNET[i][2].test(p.texto)) ? 'bien' : paginas.some((p) => p.llego) ? 'cambiado' : 'nada';
  if (!control.llego && hechos.http !== 'bien') return hechos; // sin internet o con portal: lo demás no diría nada

  h.avisar('Buscando los nombres y abriendo los sitios...');
  chrome.proxy.onProxyError.addListener(oir);
  let respuestas; let saludos; let abiertos;
  try {
    const deAfuera = async (nombre) => {
      for (const quien of DNS) {
        const r = await h.pedir(`https://${quien}/dns-query?type=A&name=${encodeURIComponent(nombre)}`, { headers: { accept: 'application/dns-json' } }, 7000);
        if (r.ok) try { return (JSON.parse(r.texto).Answer || []).filter((a) => a.type === 1).map((a) => a.data); } catch (e) { /* otra respuesta: se prueba con el siguiente */ }
      }
      return null;
    };
    const abrir = (url) => h.pedir(url, { redirect: 'manual' }, 9000).then((r) => ({ llego: !!r.llego, error: r.error || '' }));
    [respuestas, saludos, abiertos] = await Promise.all([
      Promise.all(sitios.map(async (nombre) => ({ nombre, afuera: await deAfuera(nombre), directo: await abrir(`https://${nombre}/`) }))),
      Promise.all(SALUDOS.map(([host]) => abrir(`https://${host}/cdn-cgi/trace?${h.azar()}`))),
      mirarPuertos(h, puertos),
      ...Object.keys(claves).map((c) => h.pedir(`http://${c}/`, {}, 7000)),
    ]);
  } finally { chrome.proxy.onProxyError.removeListener(oir); }
  hechos.saludos = saludos; hechos.puertos = abiertos;
  hechos.sitios = respuestas.map((s) => ({ ...s, local: Object.hasOwn(dados, s.nombre) ? dados[s.nombre] : null }));

  h.avisar('Viendo a qué servidores se llega...');
  // Los que no abren se piden también por su dirección, sin decir el nombre: si así contestan, la red
  // los bloquea por el nombre. Vale cualquier respuesta, también "este certificado no es para esa IP".
  const cerrados = hechos.sitios.filter((s) => !s.directo.llego && s.afuera && s.afuera.length);
  await h.poner({ ...directos, ...Object.fromEntries(cerrados.map((s) => [s.afuera[0], 'DIRECT'])) });
  await Promise.all([
    ...cerrados.map(async (s) => { const r = await h.pedir(`https://${conCorchetes(s.afuera[0])}/`, { redirect: 'manual' }, 9000); s.porIp = { llego: !!r.llego, error: r.error || '' }; }),
    ...EMPRESAS.map(async (e, i) => {
      const r = await h.pedir(e.url, { tope: TOPE }, 15000);
      hechos.empresas[i] = { nombre: e.nombre, llego: !!r.llego, error: r.error || '', ms: r.ms || 0, bytes: r.ok ? r.bytes : 0, parado: !!(r.ok && r.parado), completo: !!(r.ok && !r.parado && !r.lento && r.bytes >= TOPE) };
    }),
  ]);
  return hechos;
}

// { puerto: true | false | null }. null: el navegador no deja probarlo, o no hay con qué.
export async function mirarPuertos(h, puertos) {
  const uno = async (p, url = `http://${PUERTOS}:${p}/?${h.azar()}`, esperado = /port/i) => {
    const r = await h.pedir(url, { redirect: 'manual' }, 8000);
    if (/UNSAFE_PORT/.test(r.error || '')) return null;
    if (esperado) return !!(r.ok && esperado.test(r.texto));
    return !!r.llego || /SSL|CERT_|EMPTY_RESPONSE|HTTP2|INVALID_HTTP/.test(r.error || '');
  };
  const r = Object.fromEntries(await Promise.all(puertos.map(async (p) => [p, await uno(p)])));
  if (Object.values(r).includes(true)) return r;
  // Ninguno pasó: o la red los cierra todos, o portquiz.net no está. Se pregunta en otro sitio.
  const otros = await Promise.all(Object.entries(OTROS_PUERTOS).map(async ([p, url]) => [p, await uno(p, url, null)]));
  return { ...Object.fromEntries(puertos.map((p) => [p, null])), ...Object.fromEntries(otros), sinPortquiz: true };
}

// En la página, no en el fondo: el trabajador no tiene WebRTC. true, false, o null si no se puede saber.
const STUN = ['stun:stun.cloudflare.com:3478', 'stun:stun.nextcloud.com:443']; // dicen con qué dirección sales por UDP
export async function probarUdp(limite = 6000) {
  const { value } = await chrome.privacy.network.webRTCIPHandlingPolicy.get({});
  if (value === 'disable_non_proxied_udp' || typeof RTCPeerConnection === 'undefined') return null;
  // Con otro proxy en el navegador, Kiwi NXT no deja salir las llamadas por UDP: no es cosa de la red.
  if (!['direct', 'system'].includes((await chrome.proxy.settings.get({})).value.mode)) return null;
  let pc;
  try {
    pc = new RTCPeerConnection({ iceServers: [{ urls: STUN }] });
    const sinNombre = new Set(); // no se encontró el servidor: eso habla del DNS, no del UDP
    const nada = () => (sinNombre.size >= STUN.length ? null : false);
    return await new Promise((r) => {
      pc.onicecandidateerror = (e) => { if (/lookup/i.test(e.errorText)) sinNombre.add(e.url); };
      pc.onicecandidate = (e) => { if (!e.candidate) r(nada()); else if (/ typ srflx /.test(e.candidate.candidate)) r(true); };
      pc.createDataChannel('kiwi');
      pc.createOffer().then((o) => pc.setLocalDescription(o)).catch(() => r(null));
      setTimeout(() => r(nada()), limite);
    });
  } catch (e) { return null; } finally { if (pc) pc.close(); }
}
