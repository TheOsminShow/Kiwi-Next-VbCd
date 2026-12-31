// Servidores y perfiles: qué se guarda, qué es válido y en qué orden se prueba cada camino.
// Todo lo de aquí son funciones puras: las usan el fondo, el menú, la página y las pruebas.

export const TIPOS = {
  https: { nombre: 'HTTPS', puerto: 443, nota: 'Va cifrado hasta el servidor. En el puerto 443 se parece a una visita normal: es el que mejor pasa en redes que bloquean.' },
  http: { nombre: 'HTTP', puerto: 8080, nota: 'El más común. Tu red puede ver qué sitios pides, aunque no lo que haces en ellos si usan https.' },
  socks5: { nombre: 'SOCKS5', puerto: 1080, nota: 'Los nombres de los sitios los busca el servidor, no tu red. No va cifrado hasta el servidor.' },
  socks4: { nombre: 'SOCKS4', puerto: 1080, nota: 'Antiguo. No acepta usuario ni contraseña, y tu red ve los nombres de los sitios. Úsalo solo si no hay otro.' },
};

// Apps del teléfono que dejan un proxy abierto en 127.0.0.1. Los puertos son los que traen de fábrica.
export const APPS = [
  { nombre: 'v2rayNG', tipo: 'socks5', puerto: 10808, para: 'VLESS + Reality, VMess, Trojan, Shadowsocks' },
  { nombre: 'FlClash', tipo: 'http', puerto: 7890, para: 'perfiles de Clash y mihomo, Hysteria2, TUIC' },
  { nombre: 'NekoBox', tipo: 'socks5', puerto: 2080, para: 'perfiles de sing-box, Hysteria2, TUIC' },
  { nombre: 'ByeDPI', tipo: 'socks5', puerto: 1080, para: 'pasar filtros por nombre de sitio, sin servidor' },
  { nombre: 'Orbot', tipo: 'socks5', puerto: 9050, para: 'la red Tor' },
];

export const nuevoId = () => crypto.randomUUID().slice(0, 8);

const puertoValido = (n) => Number.isInteger(n) && n >= 1 && n <= 65535;
const bytesDe = (t) => new TextEncoder().encode(t).length;

// Deja el host como lo entiende Chromium: minúsculas, sin espacios y con las eñes en punycode.
// Devuelve '' si no sirve. Las IPv6 quedan sin corchetes.
export function limpiarHost(texto) {
  let t = String(texto || '').trim();
  if (/^[0-9a-f:.]*:[0-9a-f:.]*:[0-9a-f:.]*$/i.test(t)) t = `[${t}]`;
  if (!t || /[\s/?#@\\,;"'%]/.test(t) || (/:/.test(t) && !/^\[[^\]]+\]$/.test(t))) return '';
  try { return new URL(`http://${t}/`).hostname.replace(/^\[|\]$/g, '').replace(/\.$/, ''); } catch (e) { return ''; }
}
export const conCorchetes = (host) => (host.includes(':') ? `[${host}]` : host);
export const direccion = (s) => `${conCorchetes(s.host)}:${s.puerto}`;

export function leerPuertos(texto) {
  const trozos = Array.isArray(texto) ? texto : String(texto || '').split(/[\s,;]+/).filter(Boolean);
  const puertos = trozos.map(Number);
  const malo = trozos.find((t, i) => !puertoValido(puertos[i]));
  if (malo !== undefined) throw new Error(`"${malo}" no es un puerto. Va de 1 a 65535.`);
  return [...new Set(puertos)];
}

// Sitios de un perfil: se aceptan direcciones completas y se guarda solo el dominio.
export function leerSitios(texto) {
  const trozos = Array.isArray(texto) ? texto : String(texto || '').split(/[\s,;]+/).filter(Boolean);
  const sitios = trozos.map((t) => {
    const host = limpiarHost(t.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/[/?#].*$/, '').replace(/^\*?\./, '').replace(/:\d+$/, ''));
    if (!host) throw new Error(`"${t}" no parece un sitio. Escribe por ejemplo tienda.com.`);
    return host;
  });
  return [...new Set(sitios)];
}

// Revisa un servidor y lo devuelve listo para guardar. Los errores se le enseñan a la persona.
export function limpiarServidor(s, todos = []) {
  const tipo = TIPOS[s.tipo] ? s.tipo : 'http';
  const host = limpiarHost(s.host);
  if (!host) throw new Error('Falta la dirección del servidor, por ejemplo proxy.ejemplo.com o 203.0.113.5.');
  const puerto = Number(s.puerto);
  if (!puertoValido(puerto)) throw new Error('El puerto va de 1 a 65535.');
  const usuario = tipo === 'socks4' ? '' : String(s.usuario || '');
  const clave = usuario ? String(s.clave || '') : '';
  if (tipo === 'socks5' && (bytesDe(usuario) > 255 || bytesDe(clave) > 255)) throw new Error('SOCKS5 acepta hasta 255 caracteres en el usuario y en la contraseña.');
  const limpio = {
    id: s.id || nuevoId(), nombre: String(s.nombre || '').trim().slice(0, 60) || `${host}:${puerto}`,
    tipo, host, puerto, puertosExtra: leerPuertos(s.puertosExtra).filter((p) => p !== puerto).slice(0, 8), usuario, clave,
    dominioSecreto: '', entrada: '', entradaCuando: s.entradaCuando === 'bloqueo' ? 'bloqueo' : 'siempre',
  };
  if (s.dominioSecreto && usuario && (tipo === 'https' || tipo === 'http')) {
    limpio.dominioSecreto = limpiarHost(s.dominioSecreto);
    if (!limpio.dominioSecreto) throw new Error('El dominio secreto no es válido.');
    // El navegador nunca manda los nombres .localhost por un proxy: el servidor no se enteraría.
    if (/(^|\.)localhost$/.test(limpio.dominioSecreto)) throw new Error('El dominio secreto no puede terminar en .localhost: el navegador nunca lo manda al proxy. Cámbialo en tu Caddy, por ejemplo por uno que termine en .test.');
  }
  if (s.entrada) {
    const entrada = todos.find((x) => x.id === s.entrada && x.id !== limpio.id);
    if (entrada && entrada.tipo !== 'https') throw new Error('El servidor de entrada tiene que ser HTTPS.');
    if (entrada && tipo === 'socks4') throw new Error('SOCKS4 no puede ir detrás de un servidor de entrada. Usa SOCKS5 o HTTP.');
    if (entrada && entrada.entrada) throw new Error('El servidor de entrada no puede tener otra entrada.');
    if (entrada) limpio.entrada = entrada.id;
  }
  return limpio;
}

export function limpiarPerfil(p, servidores) {
  const ids = [...new Set(p.servidores || [])].filter((id) => servidores.some((s) => s.id === id));
  if (!ids.length) throw new Error('Elige al menos un servidor.');
  const alcance = ['todo', 'solo', 'menos'].includes(p.alcance) ? p.alcance : 'todo';
  const sitios = alcance === 'todo' ? [] : leerSitios(p.sitios);
  if (alcance !== 'todo' && !sitios.length) throw new Error('Escribe al menos un sitio.');
  const nombre = String(p.nombre || '').trim().slice(0, 60);
  if (!nombre) throw new Error('Ponle un nombre al perfil.');
  return { id: p.id || nuevoId(), nombre, servidores: ids, inteligente: p.inteligente !== false, alcance, sitios };
}

// Un servidor suelto también se puede conectar: es un perfil de uno solo, para todo.
export const perfilDe = (id, { servidores, perfiles }) => {
  if (!String(id).startsWith('s:')) return perfiles.find((p) => p.id === id);
  const s = servidores.find((x) => x.id === id.slice(2));
  return s && { id, nombre: s.nombre, servidores: [s.id], inteligente: true, alcance: 'todo', sitios: [] };
};

// Los caminos que tiene un servidor: sus puertos y, si tiene servidor de entrada, por dentro de él.
export function caminosDe(servidor, todos) {
  const camino = (puerto, entrada) => ({ servidor: servidor.id, tipo: servidor.tipo, host: servidor.host, puerto, ...(entrada && { entrada }) });
  const entrada = servidor.entrada && todos.find((s) => s.id === servidor.entrada && s.tipo === 'https');
  const porDentro = entrada ? [entrada.puerto, ...entrada.puertosExtra].map((puerto) => camino(servidor.puerto, { servidor: entrada.id, host: entrada.host, puerto })) : [];
  if (porDentro.length && servidor.entradaCuando !== 'bloqueo') return porDentro;
  return [...[servidor.puerto, ...servidor.puertosExtra].map((p) => camino(p)), ...porDentro];
}
export const caminosDePerfil = (perfil, servidores) => perfil.servidores
  .map((id) => servidores.find((s) => s.id === id)).filter(Boolean).flatMap((s) => caminosDe(s, servidores));

// Con solo este tramo cifrado, tu red no ve qué sitios pides. Lo que va a una app del teléfono no sale a
// la red: la lleva la app, a su manera.
export const vaCifrado = (c) => !!c.entrada || c.tipo === 'https' || c.host === '127.0.0.1';
// Probar un servidor por un camino sin cifrar deja que tu red lea su usuario y su contraseña.
export const muestraClave = (servidor, c) => !!servidor.usuario && !vaCifrado(c);
export const MODOS = {
  rapido: { nombre: 'El más rápido que conecte', nota: 'Usa cualquier camino, cifrado o no.' },
  primero: { nombre: 'Primero los cifrados', nota: 'Los que van sin cifrar quedan para cuando no conecta ningún otro.' },
  solo: { nombre: 'Solo los cifrados', nota: 'Si ninguno conecta, las páginas no cargan. Sirven los de tipo HTTPS, los que tienen servidor de entrada y las apps del teléfono.' },
};
export const segunModo = (caminos, modo) => (modo === 'solo' ? caminos.filter(vaCifrado) : modo === 'primero' ? [...caminos].sort((a, b) => vaCifrado(b) - vaCifrado(a)) : caminos);

export const textoDeCamino = (c) => `${TIPOS[c.tipo].nombre} ${direccion(c)}${c.entrada ? ` por ${direccion(c.entrada)}` : ''}`;
