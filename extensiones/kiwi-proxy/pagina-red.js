// Mi red: qué bloquea esta red, revisar un servidor y ver qué puertos pasan.
import { el, boton, pedir, textoResultado, copiar } from './ui.js';
import { TIPOS, caminosDe, leerPuertos, leerSitios, limpiarServidor, nuevoId, vaCifrado } from './datos.js';
import { proveedorDe } from './proveedores.js';
import { SITIOS, hostsQueVisita, probarUdp } from './diagnostico.js';
import { leerRed, nombreDeTipo, resumen } from './leer-red.js';

const $ = (id) => document.getElementById(id);
const REDES = { wifi: 'wifi', cellular: 'datos móviles', ethernet: 'cable' };
const redActual = () => (navigator.connection && REDES[navigator.connection.type]) || '';
const marca = (v) => (v === true ? 'bien' : v === false ? 'mal' : '');
const ETIQUETAS = { si: 'Te sirve', quiza: 'Quizá', no: 'Aquí no', sobra: 'No hace falta' };

// Los servidores de la persona como los ve la red: con entrada, lo que se ve es la entrada.
export const puntasDe = (servidores) => servidores.map((s) => {
  const [c] = caminosDe(s, servidores); const p = c.entrada ? { ...c.entrada, tipo: 'https' } : c;
  return { id: s.id, nombre: s.nombre, tipo: p.tipo, puerto: p.puerto, local: p.host === '127.0.0.1' };
});

export function iniciarRed(lugar) {
  // ---- Qué bloquea esta red ----
  $('d-sitios').value = SITIOS.join(', ');
  const verVisitas = () => { let suyos; try { suyos = leerSitios($('d-sitios').value); } catch (e) { suyos = []; } $('d-visitas').textContent = hostsQueVisita(suyos).join(', '); };
  verVisitas(); $('d-sitios').addEventListener('input', verVisitas);
  chrome.runtime.onMessage.addListener((m) => { if (m && m.tipo === 'avance' && $('d-avance')) $('d-avance').textContent = m.texto; });

  const fila = ({ nombre, estado, texto }) => el('li', {}, el('span', { texto: nombre }), el('b', { clase: marca(estado), texto }));
  const abrirDe = { 'guia-https': ['Cómo hacerlo', () => lugar.guia('https')], 'guia-reality': ['Cómo hacerlo', () => lugar.guia('reality')], 'guia-vpn': ['Ver cuáles', () => lugar.guia('vpn')], camino: ['Buscar un camino', () => { $('r-servidor').scrollIntoView({ block: 'center' }); $('r-camino').focus({ preventScroll: true }); }] };
  const salida = (s) => el('li', { 'data-id': s.id, 'data-estado': s.estado }, el('div', { clase: 'nombre' }, el('span', { texto: s.titulo }), el('span', { clase: `etiqueta ${s.estado}`, texto: ETIQUETAS[s.estado] })),
    el('p', { clase: 'meta', texto: s.porque }), s.ir && s.estado !== 'no' && s.estado !== 'sobra' && el('div', { clase: 'botones' }, boton('', ...abrirDe[s.ir])));

  async function comparar(tipos, red) {
    // Solo el tipo de red y qué se encontró. Ni el nombre del wifi ni la IP.
    const { redes = {} } = await chrome.storage.local.get('redes');
    const otras = Object.entries(redes).filter(([r]) => r !== red);
    if (red) await chrome.storage.local.set({ redes: { ...redes, [red]: { cuando: Date.now(), tipos } } });
    return otras.map(([r, v]) => `Con ${r}, el ${new Date(v.cuando).toLocaleString('es', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}: ${v.tipos.map(nombreDeTipo).join(', ')}.`);
  }
  $('d-revisar').addEventListener('click', async (ev) => {
    let sitios; try { sitios = leerSitios($('d-sitios').value); } catch (e) { lugar.avisar(e.message, true); return; }
    $('d-salida').replaceChildren(el('p', { clase: 'meta', id: 'd-avance', texto: 'Empezando...' }));
    const red = redActual();
    const hechos = await lugar.intentar(ev.currentTarget, async () => pedir('diagnostico', { sitios, udp: await probarUdp() }));
    if (!hechos) { $('d-salida').replaceChildren(); return; }
    const leido = leerRed(hechos, { servidores: puntasDe(lugar.datos.servidores), conexion: red === 'wifi' ? 'wifi' : '' });
    const otras = await comparar(leido.tipos.map((t) => t.id), red);
    const sirve = leido.salidas.filter((s) => s.estado !== 'sobra'); const sobra = leido.salidas.filter((s) => s.estado === 'sobra');
    $('d-salida').replaceChildren(...[
      el('div', { clase: 'veredicto', 'data-tipos': leido.tipos.map((t) => t.id).join(' ') }, ...leido.tipos.flatMap((t) => [el('h3', { texto: t.titulo }), el('p', { texto: t.detalle })]),
        leido.app && el('p', { texto: 'Parece que tienes encendida una app de VPN. El resultado es el de esa conexión, no el de la red sola: apágala y repite.' }),
        ...otras.map((texto) => el('p', { clase: 'meta', texto }))),
      el('details', {}, el('summary', { texto: 'Lo que se probó' }), el('ul', { clase: 'pasos' }, leido.pasos.map(fila))),
      sirve.length > 0 && el('h3', { clase: 'titulo-salidas', texto: 'Qué hacer aquí' }), sirve.length > 0 && el('ul', { clase: 'lista salidas' }, sirve.map(salida)),
      sobra.length > 0 && el('p', { clase: 'meta', texto: `No hace falta: ${sobra.map((s) => s.titulo.toLowerCase()).join('; ')}.` }),
      el('div', { clase: 'botones' }, boton('copiar', 'Copiar el resultado', async () => { try { await copiar(resumen(leido, red)); lugar.avisar('Copiado. No lleva tu IP ni tus servidores.'); } catch (e) { lugar.avisar(e.message, true); } })),
    ].filter(Boolean));
  });

  // ---- Un servidor ----
  $('r-revisar').addEventListener('click', async (ev) => {
    const s = lugar.datos.servidores.find((x) => x.id === $('r-servidor').value); if (!s) return;
    $('r-salida').replaceChildren(el('p', { clase: 'meta', texto: `Revisando ${s.nombre}. Puede tardar medio minuto.` }));
    const r = await lugar.intentar(ev.currentTarget, () => pedir('revisar', { id: s.id }));
    if (!r) { $('r-salida').replaceChildren(); return; }
    const paso = (nombre, v, si = 'bien', no = 'bloqueado') => fila({ nombre, estado: v, texto: v === true ? si : v === false ? no : 'no se sabe' });
    $('r-salida').replaceChildren(el('div', { clase: 'veredicto', 'data-causa': r.causa }, el('h3', { texto: r.titulo }),
      el('ul', { clase: 'pasos' }, paso('Nombre del servidor (DNS)', r.nombre, 'bien', r.nombreAfuera && r.nombreAfuera.length ? 'bloqueado' : 'no existe'), paso(`Puerto ${r.puertoNum} del servidor`, r.puerto, 'abierto', 'no contesta'),
        typeof r.enGeneral === 'boolean' && paso(`Puerto ${r.puertoNum} en tu red`, r.enGeneral, 'pasa'), r.proxy.error === 'CLAVE_SIN_CIFRAR' ? fila({ nombre: 'Conexión con el proxy', estado: null, texto: 'no se probó' }) : paso(r.conEntrada ? 'Conexión por la entrada' : 'Conexión con el proxy', r.proxy.ok, 'bien', 'falla')),
      el('p', { clase: 'meta', texto: textoResultado(r.proxy) }), r.consejos.length > 0 && el('ul', {}, r.consejos.map((texto) => el('li', { texto })))));
  });

  // ---- Buscar un camino ----
  // El mismo tipo: se suma el puerto al servidor. Otro tipo: servidor aparte, para que el de antes siga igual.
  async function usar(s, { tipo, puerto }) {
    const todos = lugar.datos.servidores; const igual = (x) => x.host === s.host && x.tipo === tipo && x.usuario === s.usuario && [x.puerto, ...x.puertosExtra].includes(puerto);
    if (todos.some(igual)) { lugar.avisar('Ese camino ya lo tienes en Servidores.'); return; }
    if (tipo === s.tipo) { await lugar.guardar({ servidores: todos.map((x) => (x.id === s.id ? limpiarServidor({ ...x, puertosExtra: [puerto, ...x.puertosExtra] }, todos) : x)) }); lugar.avisar(`${s.nombre} ahora usa también el puerto ${puerto}.`); return; }
    const nuevo = limpiarServidor({ ...s, id: nuevoId(), nombre: `${s.nombre.slice(0, 40)} (${TIPOS[tipo].nombre} ${puerto})`, tipo, puerto, puertosExtra: [], entrada: '' }, todos);
    await lugar.guardar({ servidores: [...todos, nuevo] }); lugar.avisar(`Agregado en Servidores: ${nuevo.nombre}.`);
  }
  const suyo = (s, c) => c.tipo === s.tipo && [s.puerto, ...s.puertosExtra].includes(c.puerto);
  $('r-camino').addEventListener('click', async (ev) => {
    const s = lugar.datos.servidores.find((x) => x.id === $('r-servidor').value); if (!s) return;
    $('r-salida').replaceChildren(el('p', { clase: 'meta', texto: `Buscando por dónde se llega a ${s.nombre}. Puede tardar un minuto.` }));
    const r = await lugar.intentar(ev.currentTarget, () => pedir('camino', { id: s.id }));
    if (!r) { $('r-salida').replaceChildren(); return; }
    const pasan = r.resultados.filter((x) => x.ok).sort((a, b) => vaCifrado(b.camino) - vaCifrado(a.camino) || a.ms - b.ms);
    const sinClave = r.resultados.filter((x) => /PROXY_AUTH|INVALID_AUTH/.test(x.error || '')); const prov = proveedorDe(s.host);
    const rotulo = (c) => `${TIPOS[c.tipo].nombre} ${c.puerto}`;
    const titulo = pasan.length ? `Se llega por ${pasan.length === 1 ? 'un camino' : `${pasan.length} caminos`}.` : sinClave.length ? 'Se llega, pero no aceptó el usuario o la contraseña.' : Object.values(r.puertos).includes(true) ? 'El servidor contesta, pero la conexión con el proxy se corta.' : 'Ningún puerto de este servidor contesta desde aquí.';
    const consejo = pasan.length ? 'Primero salen los que van cifrados, y luego los más rápidos.' : sinClave.length ? `Fue por ${sinClave.map((x) => rotulo(x.camino)).join(', ')}. Copia la cuenta otra vez desde tu proveedor.` : 'Toca Revisar mi red, arriba, para ver qué te sirve en este lugar.';
    $('r-salida').replaceChildren(el('div', { clase: 'veredicto', 'data-caminos': pasan.map((x) => `${x.camino.tipo}:${x.camino.puerto}`).join(' ') }, el('h3', { texto: titulo }),
      pasan.length > 0 && el('ul', { clase: 'caminos' }, pasan.map((x) => el('li', {}, el('span', {}, rotulo(x.camino), el('small', { texto: textoResultado(x) })),
        suyo(s, x.camino) ? el('span', { clase: 'etiqueta', texto: 'ya lo usas' }) : boton('', 'Usar', async (e) => { const b = e.currentTarget; try { await usar(s, x.camino); b.disabled = true; } catch (err) { lugar.avisar(err.message, true); } })))),
      el('p', { clase: 'meta', texto: consejo }), r.soloCifrados && el('p', { clase: 'meta', texto: 'Solo se probó HTTPS, porque este servidor lo usas solo cifrado. Con otro tipo, tu red podría leer su usuario y su contraseña.' }), prov && prov.nota && el('p', { clase: 'meta', texto: `${prov.nombre}: ${prov.nota}` })));
  });

  // ---- Puertos ----
  $('p-lista').value = '80, 443, 8080, 8443, 1080, 3128, 1000, 7777, 8810, 9919';
  $('p-revisar').addEventListener('click', async (ev) => {
    const r = await lugar.intentar(ev.currentTarget, () => pedir('puertos', { puertos: leerPuertos($('p-lista').value) })); if (!r) return;
    const { sinPortquiz, ...puertos } = r; const valores = Object.values(puertos); const texto = (v) => (v === null ? 'no se puede probar' : v ? 'pasa' : 'bloqueado');
    $('p-salida').replaceChildren(el('ul', { clase: 'puertos' }, Object.entries(puertos).map(([p, v]) => el('li', { clase: v === null ? '' : v ? 'si' : 'no' }, p, el('small', { texto: texto(v) })))),
      !valores.includes(true) ? el('p', { clase: 'meta', texto: 'No pasó ninguno: puede que no tengas conexión, que tu red pida iniciar sesión o que portquiz.net no esté disponible.' })
        : sinPortquiz ? el('p', { clase: 'meta', texto: 'portquiz.net no contestó, así que se probaron otros puertos con Cloudflare.' }) : '');
  });
}
