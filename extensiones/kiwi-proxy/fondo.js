// Kiwi NXT Proxy, trabajador de fondo: pone y quita el proxy, da el usuario y la contraseña,
// prueba los caminos y elige uno. Duerme casi siempre: no revisa nada cada tanto, solo despierta
// si tocas algo o si el navegador avisa de que el proxy falló.
import { perfilDe, caminosDePerfil, caminosDe, segunModo, vaCifrado, muestraClave, direccion, conCorchetes, limpiarHost, leerPuertos, leerSitios } from './datos.js';
import { valorDe, valorPac, listaDe, palabraDe, REGLAS_APAGADO } from './pac.js';
import { puertoAbierto, veredicto } from './explicar.js';
import { tieneSesion, conSesion } from './importar.js';
import { puertosPosibles } from './proveedores.js';
import { RUIDO, planDeRuido, usadoHoy, diaDe } from './ruido.js';
import { diagnosticar, mirarPuertos, hostsQueVisita, PUERTOS_USUALES } from './diagnostico.js';
import { leerHasta } from './bajar.js';

const LIMITE = 12000; // lo que se espera a cada camino
// Páginas chicas de Cloudflare que contestan con la IP y el país de quien pregunta. Cada camino usa
// un host distinto: así se miden varios a la vez con un solo PAC.
const PRUEBA = ['www.cloudflare.com', 'cloudflare.com', 'one.one.one.one', '1.1.1.1'];
const APAGADO = { perfil: '', fase: 'apagado' };

const leer = async () => {
  const d = await chrome.storage.local.get(['servidores', 'perfiles', 'estado', 'local', 'caminos']);
  return { servidores: d.servidores || [], perfiles: d.perfiles || [], estado: d.estado || APAGADO, local: d.local !== false, modo: d.caminos || 'rapido' };
};
// Los caminos de un perfil en el orden que se usan, según "Qué caminos usar".
const caminosPuestos = (perfil, { servidores, modo }) => segunModo(caminosDePerfil(perfil, servidores), modo);
const dormir = (ms) => new Promise((r) => { setTimeout(r, ms); });

// Todo lo que cambia el proxy va en fila: nunca dos a la vez.
let cola = Promise.resolve();
let ocupado = 0;
let hasta = 0; // los avisos de error que llegan justo después de una prueba son de la prueba
const enFila = (hacer) => {
  const r = cola.then(async () => { ocupado++; try { return await hacer(); } finally { ocupado--; hasta = Date.now() + 3000; } });
  cola = r.catch(() => {});
  return r;
};

async function anotar(estado) {
  await chrome.storage.local.set({ estado });
  await insignia(estado.fase);
}
async function insignia(fase) {
  const [texto, color] = { conectado: ['ON', '#2e7d32'], conectando: ['...', '#5d666f'], 'sin-conexion': ['!', '#c62828'] }[fase] || ['', '#5d666f'];
  await chrome.action.setBadgeText({ text: texto });
  await chrome.action.setBadgeBackgroundColor({ color });
  if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: '#ffffff' });
}

async function poner(valor) {
  if (valor) await chrome.proxy.settings.set({ value: valor, scope: 'regular' });
  else await chrome.proxy.settings.clear({ scope: 'regular' });
  await dormir(150); // lo que tarda en llegar a la parte de red del navegador
}
// Mientras se revisa algo sin proxy, esas direcciones salen directo para todo el navegador: las reglas del
// proxy no saben quién pide. Para que otra página no las use y vea tu IP, solo esta extensión puede pedirlas.
// "hosts" es la lista, o null para cualquier sitio.
const NO_TUYAS = { excludedInitiatorDomains: [chrome.runtime.id], resourceTypes: Object.values(chrome.declarativeNetRequest.ResourceType) }; // también abrirlo en una pestaña
async function reservar(hosts) {
  const condiciones = hosts ? hosts.map((h) => ({ ...NO_TUYAS, regexFilter: `^[a-z]+://([^/]*@)?${conCorchetes(h).replace(/[.[\]]/g, '\\$&')}\\.?[:/]` })) : [NO_TUYAS];
  await cambiarReservas(condiciones.map((condition, i) => ({ id: i + 1, priority: 1, action: { type: 'block' }, condition })));
}
const soltar = () => cambiarReservas([]);
async function cambiarReservas(addRules) {
  const puestas = await chrome.declarativeNetRequest.getSessionRules();
  await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: puestas.map((r) => r.id), addRules });
}
// Con un proxy puesto, WebRTC podría enseñar tu IP de verdad por UDP: se le pide que use el proxy o nada.
const cuidarWebRtc = (si) => {
  const politica = chrome.privacy.network.webRTCIPHandlingPolicy;
  return si ? politica.set({ value: 'disable_non_proxied_udp' }) : politica.clear({});
};

// ---- Usuario y contraseña ----
const temporales = new Map(); // host:puerto -> { usuario, clave }: el servidor que se está probando ahora
const intentos = new Map(); // pedidos a los que ya se les dio la clave una vez
const llaveDe = (host, puerto) => `${host.replace(/^\[|\]$/g, '').toLowerCase()}:${puerto}`;
const puntasDe = (camino, servidores) => [camino, camino.entrada].filter(Boolean)
  .map((p) => ({ host: p.host, puerto: p.puerto, tipo: p.tipo || 'https', servidor: servidores.find((s) => s.id === p.servidor) })).filter((p) => p.servidor);

async function claveDe(llave) {
  if (temporales.has(llave)) return temporales.get(llave);
  const { servidores, perfiles, estado } = await leer();
  const activo = estado.perfil && perfilDe(estado.perfil, { servidores, perfiles });
  const primero = activo ? caminosDePerfil(activo, servidores).flatMap((c) => puntasDe(c, servidores)).find((p) => llaveDe(p.host, p.puerto) === llave) : null;
  const s = primero ? primero.servidor : servidores.find((x) => [x.puerto, ...x.puertosExtra].some((p) => llaveDe(x.host, p) === llave));
  return s && { usuario: s.usuario, clave: s.clave };
}
chrome.webRequest.onAuthRequired.addListener((d, responder) => {
  if (!d.isProxy) { responder({}); return; }
  const llave = llaveDe(d.challenger.host, d.challenger.port);
  const intento = `${d.requestId} ${llave}`;
  claveDe(llave).then((c) => {
    if (!c || !c.usuario) return responder({}); // sin nada guardado: el navegador pregunta
    if (intentos.has(intento)) return responder({ cancel: true }); // ya se le dio y no la aceptó
    if (intentos.size > 500) intentos.clear();
    intentos.set(intento, true);
    return responder({ authCredentials: { username: c.usuario, password: c.clave } });
  }).catch(() => responder({}));
}, { urls: ['<all_urls>'] }, ['asyncBlocking']);

// El navegador recuerda la clave de cada proxy por su dirección, y las conexiones abiertas siguen
// con la de antes. Muchos proveedores dan una sola dirección y cambian el país o la sesión en el
// usuario: al cambiar de usuario hay que olvidar la clave vieja, y con eso se cierran sus conexiones.
async function olvidar(punta, desde) {
  const origen = `${punta.tipo === 'https' ? 'https' : 'http'}://${conCorchetes(punta.host)}:${punta.puerto}`;
  await chrome.browsingData.remove({ origins: [origen], since: desde }, { cookies: true });
}
async function prepararClaves(caminos, servidores, aunqueSeaIgual = false) {
  const { usadas = {} } = await chrome.storage.session.get('usadas');
  for (const p of caminos.flatMap((c) => puntasDe(c, servidores))) {
    const llave = llaveDe(p.host, p.puerto); const { usuario, clave } = p.servidor;
    const antes = usadas[llave];
    if (antes && (antes.usuario !== usuario || antes.clave !== clave || aunqueSeaIgual)) await olvidar(p, antes.desde);
    if (!antes || antes.usuario !== usuario || antes.clave !== clave) usadas[llave] = { usuario, clave, desde: Date.now() - 1000 };
    temporales.set(llave, { usuario, clave });
  }
  await chrome.storage.session.set({ usadas });
}

// ---- Pruebas ----
const errores = new Map();
const anotarError = (d) => { if ((d.initiator || '').startsWith(location.origin)) errores.set(d.url, d.error); };
// Con "tope" baja solo esa cantidad de bytes y dice si la descarga se quedó parada.
async function pedir(url, { tope, ...opciones } = {}, limite = LIMITE) {
  const senal = AbortSignal.timeout(limite); const inicio = performance.now();
  try {
    const r = await fetch(url, { cache: 'no-store', credentials: 'omit', signal: senal, ...opciones });
    if (tope) return { llego: true, ok: r.ok, codigo: r.status, ms: Math.round(performance.now() - inicio), ...await leerHasta(r, tope, { senal }) };
    const texto = await r.text().catch(() => '');
    return { llego: true, ok: r.ok, codigo: r.status, texto, ms: Math.round(performance.now() - inicio) };
  } catch (e) {
    if (senal.aborted) return { error: 'TIEMPO' };
    for (let i = 0; i < 10 && !errores.has(url); i++) await dormir(20);
    return { error: errores.get(url) || '' };
  } finally { errores.delete(url); }
}
// Mientras corre, los errores de los pedidos de la extensión se guardan con su nombre exacto.
async function conErrores(hacer) {
  chrome.webRequest.onErrorOccurred.addListener(anotarError, { urls: ['<all_urls>'], types: ['xmlhttprequest'] });
  try { return await hacer(); } finally { chrome.webRequest.onErrorOccurred.removeListener(anotarError); errores.clear(); }
}
const azar = () => Math.random().toString(36).slice(2, 10);
async function medir(host) {
  const r = await pedir(`https://${host}/cdn-cgi/trace?${azar()}`, { redirect: 'error' });
  // Con la clave rechazada, el navegador entrega la respuesta 407 del proxy en lugar de un error.
  if (!r.ok) return { ok: false, error: r.codigo === 407 ? 'net::ERR_PROXY_AUTH_REQUESTED' : r.error || `HTTP ${r.codigo || '?'}` };
  const dato = (n) => (new RegExp(`^${n}=(.*)$`, 'm').exec(r.texto) || [])[1] || '';
  return { ok: true, ms: r.ms, ip: dato('ip'), pais: dato('loc') };
}

// Lo que rige para el resto del navegador mientras se prueba: lo que ya estaba puesto.
const baseDe = (caminos, reglas) => (pruebas, nombres) => valorPac(listaDe(caminos), reglas, pruebas, nombres);
// Pone reglas que dejan salir directo a unos hosts. Si hay un perfil, antes se los reserva la extensión.
async function ponerDirecto(base, pruebas, nombres) {
  if (base !== baseApagada && base !== baseCerrada) await reservar(Object.keys(pruebas));
  await poner(base(pruebas, nombres));
}
const baseApagada = (pruebas, nombres) => valorPac('DIRECT', REGLAS_APAGADO, pruebas, nombres);
// Apagada, pero con otro proxy en el navegador: lo que no se revisa se queda sin salida, también si el navegador
// se cierra a medias y estas reglas siguen puestas al reabrirlo.
const baseCerrada = (pruebas, nombres) => valorPac(listaDe([]), REGLAS_APAGADO, pruebas, nombres);
async function baseActual(hayOtro) {
  const datos = await leer(); const { estado, local } = datos;
  const perfil = estado.perfil && perfilDe(estado.perfil, datos);
  if (!perfil) return hayOtro ? baseCerrada : baseApagada;
  return baseDe(estado.camino ? [estado.camino] : caminosPuestos(perfil, datos), { alcance: perfil.alcance, sitios: perfil.sitios, local });
}

// Un servidor con "dominio secreto" (Caddy con probe_resistance) finge ser una web normal y solo pide
// la clave cuando se visita ese dominio. Una visita al empezar basta: el navegador ya la recuerda.
async function despertarSecretos(caminos, servidores, base) {
  const secretos = {};
  for (const c of caminos) for (const p of puntasDe(c, servidores)) if (p.servidor.dominioSecreto) secretos[p.servidor.dominioSecreto] = palabraDe(p.servidor.id === c.servidor ? c : { tipo: 'https', host: p.host, puerto: p.puerto });
  const dominios = Object.keys(secretos);
  if (!dominios.length) return;
  await poner(base(secretos));
  await Promise.all(dominios.map((d) => pedir(`https://${d}/`, { redirect: 'manual' })));
}

// Prueba los caminos de cuatro en cuatro. Con "parar" se queda con el primer grupo donde alguno conecte.
async function probar(caminos, servidores, base, parar) {
  const resultados = []; const faltan = [...caminos];
  while (faltan.length) {
    const lote = [];
    for (let i = 0; i < faltan.length && lote.length < PRUEBA.length;) {
      // Misma dirección con otro usuario: en otro grupo, porque el navegador solo recuerda una clave.
      const mias = puntasDe(faltan[i], servidores);
      const choca = lote.some((c) => puntasDe(c, servidores).some((a) => mias.some((b) => a.servidor.id !== b.servidor.id && llaveDe(a.host, a.puerto) === llaveDe(b.host, b.puerto))));
      if (choca) i++; else lote.push(...faltan.splice(i, 1));
    }
    await prepararClaves(lote, servidores);
    await despertarSecretos(lote, servidores, base);
    await poner(base(Object.fromEntries(lote.map((c, i) => [PRUEBA[i], listaDe([c])]))));
    const grupo = await Promise.all(lote.map(async (c, i) => ({ camino: c, ...await medir(PRUEBA[i]) })));
    resultados.push(...grupo);
    if (parar && grupo.some((r) => r.ok)) break;
  }
  return resultados;
}

async function hayOtroProxy() {
  const { value, levelOfControl } = await chrome.proxy.settings.get({});
  return levelOfControl === 'controllable_by_this_extension' && !['direct', 'system'].includes(value.mode);
}

// Hace algo con el proxy cambiado por un momento y siempre lo deja como estaba.
async function sinTocarLoDemas(hacer) {
  const { estado } = await leer();
  const antes = estado.perfil ? (await chrome.proxy.settings.get({})).value : null;
  await chrome.storage.session.set({ probando: true });
  try {
    // Las reglas de prueba tapan un momento el otro proxy: mientras, ninguna página puede pedir nada.
    const hayOtro = !estado.perfil && await hayOtroProxy();
    if (hayOtro) await reservar(null);
    return await conErrores(async () => hacer(await baseActual(hayOtro)));
  } finally {
    temporales.clear();
    await poner(antes);
    await soltar();
    // La clave que manda es otra vez la del perfil activo.
    if (estado.perfil) { const d = await leer(); const p = perfilDe(estado.perfil, d); if (p) await prepararClaves(estado.camino ? [estado.camino] : caminosPuestos(p, d), d.servidores); temporales.clear(); }
    await chrome.storage.session.set({ probando: false });
  }
}

// ---- Conectar ----
async function firmaDe(caminos, reglas, servidores) {
  const claves = caminos.flatMap((c) => puntasDe(c, servidores)).map((p) => [p.servidor.usuario, p.servidor.clave, p.servidor.dominioSecreto]);
  const suma = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([caminos, reglas, claves])));
  return Array.from(new Uint8Array(suma).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}
async function plan(id) {
  const datos = await leer();
  const perfil = perfilDe(id, datos);
  if (!perfil) throw new Error('Ese perfil ya no existe.');
  if (!caminosDePerfil(perfil, datos.servidores).length) throw new Error('Este perfil se quedó sin servidores.');
  const caminos = caminosPuestos(perfil, datos); // vacío si ninguno va cifrado y se eligió usar solo esos
  const reglas = { alcance: perfil.alcance, sitios: perfil.sitios, local: datos.local };
  return { ...datos, perfil, caminos, reglas, firma: await firmaDe([...caminos, perfil.inteligente], reglas, datos.servidores) };
}

async function conectar(id) {
  const { servidores, perfil, caminos, reglas, firma, modo } = await plan(id);
  const comun = { perfil: perfil.id, nombre: perfil.nombre, firma, cuando: Date.now() };
  await chrome.storage.session.set({ probando: true });
  await anotar({ ...comun, fase: 'conectando' });
  // Primero se cierra la salida directa. Desde aquí nada del perfil sale con tu IP, conecte o no.
  await prepararClaves(caminos.slice(0, 1), servidores);
  await poner(valorDe(caminos, reglas));
  await cuidarWebRtc(true);
  const base = baseDe(caminos, reglas);
  try {
    if (!caminos.length) { const estado = { ...comun, fase: 'sin-conexion', error: 'SOLO_CIFRADOS' }; await anotar(estado); return estado; }
    return await conErrores(async () => {
      let elegido; let resultado;
      if (perfil.inteligente) {
        const grupos = modo === 'primero' ? [caminos.filter(vaCifrado), caminos.filter((c) => !vaCifrado(c))] : [caminos];
        const resultados = [];
        for (const g of grupos) if (!resultados.some((r) => r.ok)) resultados.push(...await probar(g, servidores, base, true));
        [resultado] = resultados.filter((r) => r.ok).sort((a, b) => a.ms - b.ms);
        elegido = resultado && resultado.camino;
        resultado = resultado || resultados[0];
        await poner(valorDe(elegido ? [elegido] : caminos, reglas));
        if (elegido) await prepararClaves([elegido], servidores);
      } else {
        // En orden: el navegador ya pasa solo al siguiente cuando uno falla. Aquí solo se mira si sale.
        await despertarSecretos(caminos, servidores, base);
        await poner(base({ [PRUEBA[0]]: listaDe(caminos) }));
        resultado = await medir(PRUEBA[0]);
        await poner(valorDe(caminos, reglas));
      }
      const { ok, ms, ip, pais, error } = resultado;
      const estado = ok ? { ...comun, fase: 'conectado', ms, ip, pais, ...(elegido && { camino: elegido }) } : { ...comun, fase: 'sin-conexion', error };
      await anotar(estado);
      return estado;
    });
  } finally { temporales.clear(); await chrome.storage.session.set({ probando: false }); }
}

async function desconectar() {
  temporales.clear();
  await poner(null);
  await cuidarWebRtc(false);
  await chrome.storage.session.set({ espera: 0, siguiente: 0 });
  await anotar(APAGADO);
  return APAGADO;
}
const aMano = (id) => chrome.storage.session.set({ espera: 0, siguiente: 0 }).then(() => conectar(id));

// ---- Revisar qué bloquea la red ----
const herramientas = (base) => ({ pedir, azar, poner: (pruebas, nombres) => ponerDirecto(base, pruebas, nombres), avisar: (texto) => { chrome.runtime.sendMessage({ tipo: 'avance', texto }).catch(() => {}); } });
async function puertosAbiertos(lista, base) {
  await ponerDirecto(base, Object.fromEntries(hostsQueVisita([]).map((h) => [h, 'DIRECT'])));
  return mirarPuertos(herramientas(base), lista);
}
// Los puertos que de verdad usaría la persona: los de sus servidores, contando el de entrada.
const puertosPropios = (servidores) => servidores.flatMap((s) => caminosDe(s, servidores)).map((c) => c.entrada || c).filter((p) => p.host !== '127.0.0.1').map((p) => p.puerto);

// Busca en qué puerto y con qué tipo se llega a un servidor desde esta red. No cambia nada.
async function buscarCamino(id) {
  const { servidores, modo } = await leer(); const s = servidores.find((x) => x.id === id);
  if (!s) throw new Error('Ese servidor ya no existe.');
  return sinTocarLoDemas(async (base) => {
    // Primero qué puertos contestan, para no esperar por cada tipo en un puerto que no pasa. Los que
    // escribió la persona se prueban siempre: algunos proxies no contestan a un saludo que no conocen.
    await ponerDirecto(base, { [s.host]: 'DIRECT' });
    const suyos = [s.puerto, ...s.puertosExtra];
    const contesta = await Promise.all(puertosPosibles(s).map(async (puerto) => {
      const r = await pedir(`http://${direccion({ host: s.host, puerto })}/`, { redirect: 'manual' }, 7000);
      return [puerto, r.llego ? true : puertoAbierto(r.error === 'TIEMPO' ? 'TIMED_OUT' : r.error || 'DESCONOCIDO')];
    }));
    const puertos = contesta.filter(([p, v]) => v === true || suyos.includes(p)).map(([p]) => p);
    const tipos = [...new Set([s.tipo, 'https', 'http', 'socks5'])];
    const todos = puertos.flatMap((puerto) => tipos.map((tipo) => ({ servidor: s.id, tipo, host: s.host, puerto })));
    // Si con lo que eligió la persona este servidor solo va cifrado, aquí tampoco se manda su clave sin cifrar.
    const yaVaSinCifrar = segunModo(caminosDe(s, servidores), modo).some((c) => !vaCifrado(c));
    const caminos = todos.filter((c) => yaVaSinCifrar || !muestraClave(s, c));
    return { puertos: Object.fromEntries(contesta), soloCifrados: caminos.length < todos.length, resultados: await probar(caminos.slice(0, 24), servidores, base) };
  });
}

// Con "Solo los cifrados", probar o revisar un servidor tampoco manda su clave sin cifrar: ese camino no se prueba, y se dice.
const sinProbar = (camino) => ({ camino, ok: false, error: 'CLAVE_SIN_CIFRAR' });
const sePrueba = (servidor, camino, modo) => modo !== 'solo' || !muestraClave(servidor, camino);

async function revisarServidor(id) {
  const { servidores, modo } = await leer();
  const s = servidores.find((x) => x.id === id);
  if (!s) throw new Error('Ese servidor ya no existe.');
  return sinTocarLoDemas(async (base) => {
    // Con servidor de entrada, lo que tiene que pasar tu red es la entrada.
    const caminos = caminosDe(s, servidores); const puede = caminos.find((c) => sePrueba(s, c, modo)); const camino = puede || caminos[0];
    const punta = camino.entrada ? { ...camino.entrada, tipo: 'https' } : camino;
    const [proxy] = puede ? await probar([camino], servidores, base) : [sinProbar(camino)];
    const hecho = { proxy, tipo: punta.tipo, puertoNum: punta.puerto, conEntrada: !!camino.entrada, nombre: true, puerto: true, enGeneral: null };
    if (!proxy.ok) {
      const directo = { [punta.host]: 'DIRECT', 'cloudflare-dns.com': 'DIRECT' };
      await ponerDirecto(base, directo);
      const r = await pedir(`${punta.tipo === 'https' ? 'https' : 'http'}://${direccion(punta)}/`, { redirect: 'manual' }, 8000);
      hecho.puerto = r.llego ? true : puertoAbierto(r.error === 'TIEMPO' ? 'TIMED_OUT' : r.error || 'DESCONOCIDO');
      if (/NAME_NOT_RESOLVED|NAME_RESOLUTION/.test(r.error || '')) {
        hecho.nombre = false; hecho.puerto = null;
        const dns = await pedir(`https://cloudflare-dns.com/dns-query?type=A&name=${encodeURIComponent(punta.host)}`, { headers: { accept: 'application/dns-json' } });
        try { hecho.nombreAfuera = JSON.parse(dns.texto).Answer.filter((a) => a.type === 1).map((a) => a.data); } catch (e) { hecho.nombreAfuera = []; }
      } else if (hecho.puerto !== true) {
        const abiertos = await puertosAbiertos([...new Set([80, punta.puerto])], base);
        if (abiertos[80]) hecho.enGeneral = abiertos[punta.puerto];
      }
    }
    return { ...hecho, ...veredicto(hecho) };
  });
}

const ACCIONES = {
  estado: async () => {
    const { estado, local } = await leer();
    const { levelOfControl } = await chrome.proxy.settings.get({});
    return { estado, local, ocupado: ocupado > 0, otra: levelOfControl === 'controlled_by_other_extensions' };
  },
  conectar: ({ id }) => enFila(() => aMano(id)),
  desconectar: () => enFila(desconectar),
  probar: ({ ids }) => enFila(async () => {
    const { servidores, modo } = await leer(); const caminos = []; const quedan = [];
    for (const s of ids.map((id) => servidores.find((x) => x.id === id)).filter(Boolean)) for (const c of caminosDe(s, servidores)) (sePrueba(s, c, modo) ? caminos : quedan).push(c);
    return [...await sinTocarLoDemas((base) => probar(caminos, servidores, base)), ...quedan.map(sinProbar)];
  }),
  // El servidor puede no estar guardado todavía: se prueba con los datos del formulario. Los tipos que dejarían
  // leer su clave van aparte, con "sinCifrar": la página lo pide solo si la persona vio el aviso y aceptó.
  detectar: ({ servidor, sinCifrar }) => enFila(() => {
    const caminos = ['https', 'http', 'socks5', 'socks4'].map((tipo) => ({ servidor: servidor.id, tipo, host: servidor.host, puerto: servidor.puerto }))
      .filter((c) => muestraClave(servidor, c) === !!sinCifrar);
    return sinTocarLoDemas((base) => probar(caminos, [{ ...servidor, dominioSecreto: '' }], base));
  }),
  revisar: ({ id }) => enFila(() => revisarServidor(id)),
  camino: ({ id }) => enFila(() => buscarCamino(id)),
  // ¿Ya contesta el VPS? Se visita sin proxy, como lo vería la red.
  'mirar-vps': ({ host }) => enFila(() => sinTocarLoDemas(async (base) => {
    const limpio = limpiarHost(host); if (!limpio) throw new Error('Esa dirección no es válida.');
    await ponerDirecto(base, { [limpio]: 'DIRECT' });
    const { llego, ok, codigo, error } = await pedir(`https://${conCorchetes(limpio)}/?${azar()}`, { redirect: 'manual' }, 10000);
    return { llego, ok, codigo, error };
  })),
  puertos: ({ puertos }) => enFila(() => sinTocarLoDemas((base) => puertosAbiertos(leerPuertos(puertos).slice(0, 24), base))),
  // Qué bloquea la red, sin necesitar un servidor. El UDP lo prueba la página: aquí no hay WebRTC.
  diagnostico: ({ sitios, udp }) => enFila(async () => {
    const { servidores } = await leer();
    const puertos = [...new Set([...PUERTOS_USUALES, ...puertosPropios(servidores)])].slice(0, 20);
    return sinTocarLoDemas((base) => diagnosticar(herramientas(base), { sitios: leerSitios(sitios).slice(0, 5), puertos, udp }));
  }),
  // Otra IP: con sesión en el usuario o en la contraseña se cambia la sesión. Sin ella se cierran las conexiones, y los
  // proxies que rotan dan otra IP en la siguiente.
  'otra-ip': () => enFila(async () => {
    const datos = await leer(); const { servidores, estado } = datos;
    const perfil = estado.perfil && perfilDe(estado.perfil, datos);
    if (!perfil) throw new Error('Primero conéctate.');
    const usados = estado.camino ? [estado.camino] : caminosPuestos(perfil, datos);
    if (!usados.some((c) => { const s = servidores.find((x) => x.id === c.servidor); return s && s.usuario; })) throw new Error('Este servidor no usa usuario: su IP no se puede cambiar desde aquí.');
    const ids = new Set(usados.map((c) => c.servidor));
    if (servidores.some((s) => ids.has(s.id) && tieneSesion(s))) {
      await chrome.storage.local.set({ servidores: servidores.map((s) => (ids.has(s.id) ? conSesion(s) : s)) });
    } else await prepararClaves(usados, servidores, true);
    return aMano(estado.perfil);
  }),
};
chrome.runtime.onMessage.addListener((m, quien, responder) => {
  if (quien.id !== chrome.runtime.id || !Object.hasOwn(ACCIONES, m && m.tipo)) return false;
  ACCIONES[m.tipo](m).then((valor) => responder({ valor }), (e) => responder({ error: e.message }));
  return true;
});

// Si cambias un servidor o el perfil que está puesto, se aplica solo.
chrome.storage.onChanged.addListener((cambios, area) => {
  if (area !== 'local' || !(cambios.servidores || cambios.perfiles || cambios.local || cambios.caminos)) return;
  enFila(async () => {
    const { estado } = await leer();
    if (!estado.perfil) return;
    let nuevo; try { nuevo = await plan(estado.perfil); } catch (e) { await desconectar(); return; }
    if (nuevo.firma !== estado.firma) await conectar(estado.perfil);
  });
});

// El navegador avisa de que no pudo usar el proxy. Con Conexión inteligente se busca otro camino,
// cada vez con más espera (de 30 segundos a 10 minutos) para no gastar datos ni batería.
chrome.proxy.onProxyError.addListener(() => {
  if (ocupado || Date.now() < hasta) return;
  enFila(async () => {
    const { estado, servidores, perfiles } = await leer();
    if (!estado.perfil || !navigator.onLine) return;
    const { espera = 0, siguiente = 0 } = await chrome.storage.session.get(['espera', 'siguiente']);
    const ahora = Date.now();
    if (ahora < siguiente) return;
    const tranquilo = estado.fase === 'conectado' && ahora - estado.cuando > 600000;
    const nueva = tranquilo || !espera ? 30000 : Math.min(espera * 2, 600000);
    await chrome.storage.session.set({ espera: nueva, siguiente: ahora + nueva });
    const perfil = perfilDe(estado.perfil, { servidores, perfiles });
    if (perfil && perfil.inteligente) await conectar(estado.perfil);
  });
});

// ---- Ruido ----
// Al abrir una página por el proxy se hacen, un rato después, unas visitas de relleno. El aviso tiene que
// quedar puesto desde el principio para despertar al trabajador; si el ruido está apagado se quita, y así
// las visitas de quien no lo usa no lo despiertan.
let rellenando = 0;
async function alVisitar() {
  const { ruido = RUIDO, ruidoUso } = await chrome.storage.local.get(['ruido', 'ruidoUso']);
  if (!ruido.activo || rellenando || ocupado || (navigator.connection && navigator.connection.saveData)) return;
  const datos = await leer(); const perfil = datos.estado.fase === 'conectado' && perfilDe(datos.estado.perfil, datos);
  if (!perfil) return;
  rellenando++;
  try { await Promise.all(planDeRuido(ruido, perfil, usadoHoy(ruidoUso)).map(rellenar)); } finally { rellenando--; }
}
async function rellenar({ url, bytes, espera }) {
  await dormir(espera);
  // Entre tanto pudo apagarse el proxy o empezar una prueba: el relleno nunca sale con tu IP.
  const { estado } = await leer(); if (estado.fase !== 'conectado' || ocupado) return;
  const r = await pedir(url, { tope: bytes, referrerPolicy: 'no-referrer' }, 20000);
  if (r.bytes) await sumar(r.bytes);
}
let sumas = Promise.resolve();
const sumar = (bytes) => { sumas = sumas.then(async () => { const { ruidoUso } = await chrome.storage.local.get('ruidoUso'); await chrome.storage.local.set({ ruidoUso: { dia: diaDe(), bytes: usadoHoy(ruidoUso) + bytes } }); }).catch(() => {}); return sumas; };
const ponerRuido = (si) => {
  const hay = chrome.webRequest.onCompleted.hasListener(alVisitar);
  if (si && !hay) chrome.webRequest.onCompleted.addListener(alVisitar, { urls: ['http://*/*', 'https://*/*'], types: ['main_frame'] });
  if (!si && hay) chrome.webRequest.onCompleted.removeListener(alVisitar);
};
ponerRuido(true);
chrome.storage.local.get('ruido').then(({ ruido = RUIDO }) => ponerRuido(ruido.activo));
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.ruido) ponerRuido(!!(c.ruido.newValue && c.ruido.newValue.activo)); });

async function alAbrir() {
  const { estado } = await leer();
  await insignia(estado.fase);
  await soltar();
  // El navegador recuerda el proxy que estaba puesto al cerrarse, que puede ser el de una prueba a medias.
  // Por eso se pone siempre el que toca, sin fiarse del que haya.
  if (!estado.perfil) { await poner(null); return; }
  // Se cerró mientras conectaba, o hay que visitar el dominio secreto otra vez: se conecta de nuevo.
  let nuevo; try { nuevo = await plan(estado.perfil); } catch (e) { await desconectar(); return; }
  await poner(valorDe(estado.camino ? [estado.camino] : nuevo.caminos, nuevo.reglas));
  await cuidarWebRtc(true);
  const secreto = nuevo.caminos.some((c) => puntasDe(c, nuevo.servidores).some((p) => p.servidor.dominioSecreto));
  if (estado.fase === 'conectando' || secreto) await conectar(estado.perfil);
}
chrome.runtime.onStartup.addListener(() => { enFila(alAbrir); });
chrome.runtime.onInstalled.addListener(() => { enFila(alAbrir); });
// Android puede cerrar a este trabajador en medio de una prueba: al volver se deja todo en su sitio. Va primero
// en la fila: si lo despertó otra prueba, esa tomaría por bueno lo que quedó a medias. No usa enFila() porque
// haría que se ignore el aviso de error del proxy que acaba de despertarlo.
cola = chrome.storage.session.get('probando').then(async ({ probando }) => {
  if (!probando) return;
  ocupado++;
  try {
    await chrome.storage.session.set({ probando: false });
    const { estado } = await leer();
    if (estado.perfil) await conectar(estado.perfil); else await poner(null);
    await soltar();
  } finally { ocupado--; hasta = Date.now() + 3000; }
}).catch(() => {});
