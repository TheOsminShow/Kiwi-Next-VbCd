// Página de Kiwi NXT Proxy: servidores, perfiles, qué bloquea tu red, copias y apps del teléfono.
import { el, boton, botonConfirmar, pedir, trabajando, textoResultado, descargar, copiar, nombrePais } from './ui.js';
import { TIPOS, APPS, direccion, limpiarServidor, limpiarPerfil, leerPuertos, caminosDe, textoDeCamino, nuevoId } from './datos.js';
import { leerLinea, leerLista, exportar, paisDelServidor, conPais, enTexto } from './importar.js';
import { proveedorDe } from './proveedores.js';
import { iniciarRed } from './pagina-red.js';
import { iniciarOpciones } from './pagina-opciones.js';
import { iniciarGuias } from './pagina-guias.js';

const $ = (id) => document.getElementById(id);
const guardar = (datos) => chrome.storage.local.set(datos);
const leer = async () => { const d = await chrome.storage.local.get(['servidores', 'perfiles', 'estado', 'local']); return { servidores: d.servidores || [], perfiles: d.perfiles || [], estado: d.estado || { perfil: '', fase: 'apagado' }, local: d.local !== false }; };
let datos = await leer();
const resultados = new Map(); // id de servidor -> resultado de la última prueba, solo mientras la página está abierta

let reloj;
function avisar(texto, mal) {
  $('aviso').textContent = texto; $('aviso').hidden = false; $('aviso').classList.toggle('mal', !!mal);
  clearTimeout(reloj); reloj = setTimeout(() => { $('aviso').hidden = true; }, 5000);
}
const intentar = async (b, hacer) => { try { return await trabajando(b, hacer); } catch (e) { avisar(`No se pudo: ${e.message}`, true); return undefined; } };

// ---- Secciones ----
const pestanas = [...document.querySelectorAll('nav [role="tab"]')];
function mostrar(id) {
  if (!pestanas.some((t) => t.getAttribute('aria-controls') === id)) id = 'servidores';
  for (const t of pestanas) { const es = t.getAttribute('aria-controls') === id; t.setAttribute('aria-selected', String(es)); t.tabIndex = es ? 0 : -1; $(t.getAttribute('aria-controls')).hidden = !es; }
  history.replaceState(null, '', `#${id}`);
}
for (const [i, t] of pestanas.entries()) {
  t.addEventListener('click', () => mostrar(t.getAttribute('aria-controls')));
  t.addEventListener('keydown', (ev) => { const paso = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (paso) { const s = pestanas[(i + paso + pestanas.length) % pestanas.length]; s.click(); s.focus(); } });
}

// ---- Listas ----
async function conectar(b, id) {
  const estado = await intentar(b, () => pedir('conectar', { id }));
  if (estado) avisar(estado.fase === 'conectado' ? `Conectado. ${textoResultado({ ok: true, ...estado })}` : `No conecta. ${textoResultado(estado)}`, estado.fase !== 'conectado');
}
const botonConectar = (id) => (datos.estado.perfil === id
  ? boton('', 'Apagar', (ev) => intentar(ev.currentTarget, () => pedir('desconectar')))
  : boton('', 'Conectar', (ev) => conectar(ev.currentTarget, id), 'primario-chico'));
const guardarResultados = (lista) => { for (const [id, rs] of Map.groupBy(lista, (r) => r.camino.servidor)) resultados.set(id, rs.filter((r) => r.ok).sort((a, b) => a.ms - b.ms)[0] || rs[0]); pintar(); };

// Los que con "Solo los cifrados" no tienen ningún camino que no deje ver su clave.
function sinProbar(lista) {
  const n = [...Map.groupBy(lista, (r) => r.camino.servidor).values()].filter((rs) => rs.every((r) => r.error === 'CLAVE_SIN_CIFRAR')).length;
  return n ? ` ${n} no se ${n === 1 ? 'probó' : 'probaron'}, porque su contraseña iría sin cifrar.` : '';
}

function filaServidor(s) {
  const r = resultados.get(s.id); const id = `s:${s.id}`; const caminos = caminosDe(s, datos.servidores);
  return el('li', { 'data-id': s.id },
    el('div', { clase: 'nombre' }, el('span', { texto: s.nombre }), el('span', { clase: 'etiqueta', texto: TIPOS[s.tipo].nombre }), datos.estado.perfil === id && el('span', { clase: 'etiqueta puesto', texto: 'puesto' })),
    el('p', { clase: 'meta', texto: [direccion(s), nombrePais(paisDelServidor(s)), s.usuario && 'con usuario', caminos.length > 1 && `${caminos.length} caminos`, caminos.some((c) => c.entrada) && 'con entrada'].filter(Boolean).join(' · ') }),
    r && el('p', { clase: `resultado ${r.ok ? 'bien' : 'mal'}`, texto: `${textoResultado(r)}${r.ok && caminos.length > 1 ? ` · ${textoDeCamino(r.camino)}` : ''}` }),
    el('div', { clase: 'botones' }, botonConectar(id),
      boton('probar', 'Probar', async (ev) => { const x = await intentar(ev.currentTarget, () => pedir('probar', { ids: [s.id] })); if (x) guardarResultados(x); }),
      boton('editar', 'Editar', () => abrirServidor(s)),
      botonConfirmar('borrar', 'Borrar', async () => {
        const servidores = datos.servidores.filter((x) => x.id !== s.id).map((x) => (x.entrada === s.id ? { ...x, entrada: '' } : x));
        const perfiles = datos.perfiles.map((p) => ({ ...p, servidores: p.servidores.filter((x) => x !== s.id) })).filter((p) => p.servidores.length);
        await guardar({ servidores, perfiles });
      })));
}
function filaPerfil(p) {
  const nombres = p.servidores.map((id) => (datos.servidores.find((s) => s.id === id) || {}).nombre).filter(Boolean);
  const alcance = { todo: 'para todos los sitios', solo: `solo para ${p.sitios.join(', ')}`, menos: `para todo menos ${p.sitios.join(', ')}` }[p.alcance];
  return el('li', { 'data-id': p.id },
    el('div', { clase: 'nombre' }, el('span', { texto: p.nombre }), datos.estado.perfil === p.id && el('span', { clase: 'etiqueta puesto', texto: 'puesto' })),
    el('p', { clase: 'meta', texto: `${nombres.join(', ') || 'Sin servidores'} · ${p.inteligente ? 'conexión inteligente' : 'en orden'} · ${alcance}` }),
    el('div', { clase: 'botones' }, botonConectar(p.id), boton('editar', 'Editar', () => abrirPerfil(p)),
      botonConfirmar('borrar', 'Borrar', () => guardar({ perfiles: datos.perfiles.filter((x) => x.id !== p.id) }))));
}
function pintar() {
  const { servidores, perfiles, estado } = datos; const hay = servidores.length > 0;
  $('puesto').textContent = { conectado: `Conectado: ${estado.nombre}`, conectando: 'Buscando un camino...', 'sin-conexion': `${estado.nombre} no conecta` }[estado.fase] || 'Apagado';
  $('barra-servidores').replaceChildren(...(hay ? [boton('agregar', 'Agregar', () => abrirServidor()), boton('pegar', 'Pegar lista', abrirLista),
    boton('probar', 'Probar todos', async (ev) => { const x = await intentar(ev.currentTarget, () => pedir('probar', { ids: servidores.map((s) => s.id) })); if (x) { guardarResultados(x); avisar(`${new Set(x.filter((r) => r.ok).map((r) => r.camino.servidor)).size} de ${servidores.length} conectan desde esta red.${sinProbar(x)}`); } })] : []));
  $('lista-servidores').replaceChildren(...(hay ? servidores.map(filaServidor) : [el('li', { clase: 'vacio' },
    el('p', { texto: 'Pega los proxies de tu proveedor tal como te los da, o escribe uno.' }),
    el('div', { clase: 'botones' }, boton('pegar', 'Pegar lista', abrirLista, 'primario-chico'), boton('agregar', 'Escribir uno', () => abrirServidor())))]));
  $('barra-perfiles').replaceChildren(boton('agregar', 'Nuevo perfil', () => (hay ? abrirPerfil() : avisar('Primero agrega un servidor.', true)), perfiles.length ? '' : 'primario-chico'));
  $('lista-perfiles').replaceChildren(...perfiles.map(filaPerfil));
  const elegido = $('r-servidor').value;
  $('r-servidor').replaceChildren(...(hay ? servidores.map((s) => el('option', { value: s.id, texto: s.nombre })) : [el('option', { value: '', texto: 'Todavía no hay servidores' })]));
  const puesto = estado.perfil.startsWith('s:') ? estado.perfil.slice(2) : (perfiles.find((p) => p.id === estado.perfil) || { servidores: [] }).servidores[0];
  $('r-servidor').value = [elegido, puesto, servidores[0] && servidores[0].id].find((id) => id && servidores.some((s) => s.id === id)) || '';
  for (const id of ['r-revisar', 'r-camino']) $(id).disabled = !hay;
  $('local').checked = datos.local;
  if (lugar.alPintar) lugar.alPintar();
}

// ---- Servidor ----
const opciones = () => Object.entries(TIPOS).map(([id, t]) => el('option', { value: id, texto: t.nombre }));
$('s-tipo').append(...opciones()); $('l-tipo').append(...opciones()); $('l-tipo').value = 'http';
let editando = null; let puertoPuesto = true;
function ajustarServidor() {
  const tipo = $('s-tipo').value;
  $('s-nota').textContent = TIPOS[tipo].nota;
  $('s-cuenta').hidden = tipo === 'socks4';
  $('s-secreto-caja').hidden = !['http', 'https'].includes(tipo);
  $('s-entrada').disabled = tipo === 'socks4';
  $('s-cuando-caja').hidden = !$('s-entrada').value || tipo === 'socks4';
  if (!puertoPuesto) $('s-puerto').value = TIPOS[tipo].puerto;
  const pais = paisDelServidor({ usuario: $('s-usuario').value, clave: $('s-clave').value });
  const prov = proveedorDe($('s-host').value.trim()); $('s-proveedor').hidden = !(prov && prov.nota); $('s-proveedor').textContent = prov ? `${prov.nombre}: ${prov.nota}` : '';
  $('s-paises').hidden = !pais || tipo === 'socks4'; if (document.activeElement !== $('s-pais')) $('s-pais').value = pais;
}
function abrirServidor(s) {
  editando = s || null; puertoPuesto = !!s;
  const v = s || { tipo: 'http', host: '', puerto: TIPOS.http.puerto, usuario: '', clave: '', nombre: '', puertosExtra: [], entrada: '', entradaCuando: 'bloqueo', dominioSecreto: '' };
  $('ds-titulo').textContent = s ? 'Editar servidor' : 'Agregar servidor';
  const entradas = datos.servidores.filter((x) => x.tipo === 'https' && !x.entrada && x.id !== v.id);
  $('s-entrada').replaceChildren(el('option', { value: '', texto: entradas.length ? 'Ninguno' : 'Ninguno: agrega antes uno HTTPS' }), ...entradas.map((x) => el('option', { value: x.id, texto: x.nombre })));
  for (const [id, valor] of Object.entries({ linea: '', tipo: v.tipo, host: v.host, puerto: v.puerto, usuario: v.usuario, clave: v.clave, otros: '', nombre: v.nombre === `${v.host}:${v.puerto}` ? '' : v.nombre, extra: v.puertosExtra.join(', '), entrada: v.entrada, cuando: v.entradaCuando, secreto: v.dominioSecreto })) $(`s-${id}`).value = valor;
  $('s-aviso').textContent = ''; $('s-clave').type = 'password'; $('s-ver').setAttribute('aria-pressed', 'false');
  $('f-servidor').querySelector('details').open = !!(v.puertosExtra.length || v.entrada || v.dominioSecreto);
  ajustarServidor(); $('d-servidor').showModal();
}
const delFormulario = () => limpiarServidor({ id: editando ? editando.id : nuevoId(), nombre: $('s-nombre').value, tipo: $('s-tipo').value, host: $('s-host').value, puerto: $('s-puerto').value.trim(), usuario: $('s-usuario').value.trim(), clave: $('s-clave').value,
  puertosExtra: $('s-extra').value, entrada: $('s-entrada').value, entradaCuando: $('s-cuando').value, dominioSecreto: $('s-secreto').value.trim() }, datos.servidores);
$('s-linea').addEventListener('input', () => {
  const s = leerLinea($('s-linea').value, $('s-tipo').value); if (!s) return;
  puertoPuesto = true;
  for (const c of ['tipo', 'host', 'puerto', 'usuario', 'clave']) $(`s-${c}`).value = s[c];
  if (s.nombre) $('s-nombre').value = s.nombre;
  ajustarServidor();
});
$('s-puerto').addEventListener('input', () => { puertoPuesto = true; });
for (const id of ['s-tipo', 's-entrada']) $(id).addEventListener('change', ajustarServidor);
for (const id of ['s-usuario', 's-clave', 's-host']) $(id).addEventListener('input', ajustarServidor);
$('s-pais').addEventListener('input', () => {
  if (!/^[a-z]{2}$/i.test($('s-pais').value)) return;
  const nuevo = conPais({ usuario: $('s-usuario').value, clave: $('s-clave').value }, $('s-pais').value);
  $('s-usuario').value = nuevo.usuario; $('s-clave').value = nuevo.clave;
});
$('s-ver').addEventListener('click', () => { const ver = $('s-clave').type === 'password'; $('s-clave').type = ver ? 'text' : 'password'; $('s-ver').setAttribute('aria-pressed', String(ver)); });
// "aceptado" es el servidor del aviso, cuando la persona ya aceptó mandar su clave sin cifrar.
async function detectar(aceptado) {
  $('s-aviso').textContent = '';
  try {
    const servidor = aceptado || delFormulario();
    const r = await trabajando($('s-detectar'), () => pedir('detectar', { servidor, sinCifrar: !!aceptado }));
    const bien = r.find((x) => x.ok); // en orden: HTTPS, HTTP, SOCKS5 y SOCKS4
    if (!bien && !aceptado && r.length < Object.keys(TIPOS).length) { avisarSinCifrar(servidor, r[0]); return; }
    if (!bien) throw new Error('no conecta con ningún tipo. Guárdalo y usa Mi red para ver qué pasa.');
    $('s-tipo').value = bien.camino.tipo; ajustarServidor(); avisar(`Es ${TIPOS[bien.camino.tipo].nombre}. ${textoResultado(bien)}`);
  } catch (e) { $('s-aviso').textContent = `No se pudo: ${e.message}`; }
}
// Con usuario, los demás tipos se prueban solo si la persona acepta el riesgo. Si cambia algo del formulario, el aviso ya no vale.
function avisarSinCifrar(servidor, conHttps) {
  $('s-aviso').replaceChildren(`Por HTTPS no conecta: ${textoResultado(conHttps)} Para probar los otros tipos hay que mandar tu usuario y tu contraseña sin cifrar a ${direccion(servidor)}. Quien controle esta red (el wifi, la escuela o tu operador) puede leerlos y usar tu proxy. Si tu servidor es HTTPS, no sigas: puede que esta red lo esté bloqueando.`,
    el('span', { clase: 'botones bajo-campo' }, boton('', 'Probar sin cifrar', () => detectar(servidor), 'peligro')));
  $('f-servidor').addEventListener('input', () => { $('s-aviso').textContent = ''; }, { once: true });
}
$('s-detectar').addEventListener('click', () => detectar());
$('f-servidor').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  try {
    const s = delFormulario(); const nuevos = [s]; const suyo = paisDelServidor(s);
    if (suyo) for (const p of new Set($('s-otros').value.toUpperCase().split(/[\s,;]+/).filter(Boolean))) {
      if (!/^[A-Z]{2}$/.test(p)) throw new Error(`"${p}" no es un país. Usa dos letras, como MX.`);
      if (p !== suyo) nuevos.push({ ...conPais(s, p), id: nuevoId(), nombre: `${s.nombre} ${p}`.slice(0, 60) });
    }
    const i = datos.servidores.findIndex((x) => x.id === s.id);
    const servidores = i < 0 ? [...datos.servidores, ...nuevos] : datos.servidores.toSpliced(i, 1, ...nuevos);
    // Si dejó de ser HTTPS o ahora tiene entrada, ya no puede ser la entrada de otros.
    await guardar({ servidores: servidores.map((x) => (x.entrada === s.id && (s.tipo !== 'https' || s.entrada) ? { ...x, entrada: '' } : x)) });
    resultados.delete(s.id); $('d-servidor').close();
  } catch (e) { $('s-aviso').textContent = e.message; }
});

// ---- Pegar lista ----
let leido = null;
function abrirLista() { $('l-texto').value = ''; $('l-archivo').value = ''; resumir(); $('d-lista').showModal(); }
function resumir() {
  leido = leerLista($('l-texto').value, { tipo: $('l-tipo').value, servidores: datos.servidores });
  const { servidores, perfiles, ajenos, malas } = leido; const p = [];
  const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  if (servidores.length || perfiles.length) p.push(`${contar(servidores.length, 'servidor nuevo', 'servidores nuevos')}${perfiles.length ? ` y ${contar(perfiles.length, 'perfil', 'perfiles')}` : ''}.`);
  else if ($('l-texto').value.trim() && !ajenos.length && !malas.length) p.push('Todos esos servidores ya los tienes.');
  if (ajenos.length) p.push(`${contar(ajenos.length, 'es', 'son')} de otro tipo (${[...new Set(ajenos.map((x) => x.tipo))].slice(0, 6).join(', ')}): el navegador no los habla. Ponlos en una app como v2rayNG o FlClash y conéctate a ella desde Más.`);
  if (malas.length) p.push(`No entendí ${contar(malas.length, 'línea', 'líneas')}: ${malas.slice(0, 3).map((x) => x.slice(0, 60)).join(' | ')}${malas.length > 3 ? '...' : ''}`);
  $('l-resumen').replaceChildren(...p.map((texto) => el('p', { texto })));
  $('l-agregar').disabled = !servidores.length && !perfiles.length;
}
$('l-texto').addEventListener('input', resumir); $('l-tipo').addEventListener('change', resumir);
$('l-archivo').addEventListener('change', async () => {
  const f = $('l-archivo').files[0]; if (!f) return;
  if (f.size > 5e6) { avisar('Ese archivo es muy grande para ser una lista.', true); return; }
  $('l-texto').value = await f.text(); resumir();
});
$('f-lista').addEventListener('submit', async (ev) => {
  ev.preventDefault(); resumir();
  await guardar({ servidores: [...datos.servidores, ...leido.servidores], perfiles: [...datos.perfiles, ...leido.perfiles] });
  $('d-lista').close(); mostrar('servidores'); avisar('Agregados. Toca Probar todos para ver cuáles conectan.');
});

// ---- Perfil ----
let perfil = null; let orden = [];
function pintarOrden() { for (const s of $('pf-servidores').querySelectorAll('input')) { const n = orden.indexOf(s.value); s.checked = n >= 0; s.closest('label').querySelector('.etiqueta').textContent = n < 0 ? '' : String(n + 1); s.closest('label').querySelector('.etiqueta').hidden = n < 0; } }
function abrirPerfil(p) {
  perfil = p || null; orden = p ? [...p.servidores] : [];
  $('dp-titulo').textContent = p ? 'Editar perfil' : 'Nuevo perfil'; $('pf-nombre').value = p ? p.nombre : ''; $('pf-aviso').textContent = '';
  $('pf-servidores').replaceChildren(...datos.servidores.map((s) => el('label', { clase: 'opcion' },
    el('input', { type: 'checkbox', value: s.id, onchange: (ev) => { orden = ev.target.checked ? [...orden, s.id] : orden.filter((x) => x !== s.id); pintarOrden(); } }), el('span', {}, s.nombre, el('small', { texto: `${TIPOS[s.tipo].nombre} ${direccion(s)}` })), el('span', { clase: 'etiqueta puesto' }))));
  for (const r of document.getElementsByName('modo')) r.checked = (r.value === 'inteligente') === (!p || p.inteligente);
  $('pf-alcance').value = p ? p.alcance : 'todo'; $('pf-sitios').value = p ? p.sitios.join('\n') : ''; $('pf-sitios-caja').hidden = $('pf-alcance').value === 'todo';
  pintarOrden(); $('d-perfil').showModal();
}
$('pf-alcance').addEventListener('change', () => { $('pf-sitios-caja').hidden = $('pf-alcance').value === 'todo'; });
$('f-perfil').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  try {
    const p = limpiarPerfil({ id: perfil && perfil.id, nombre: $('pf-nombre').value, servidores: orden, inteligente: document.querySelector('[name="modo"]:checked').value === 'inteligente', alcance: $('pf-alcance').value, sitios: $('pf-sitios').value }, datos.servidores);
    const i = datos.perfiles.findIndex((x) => x.id === p.id);
    await guardar({ perfiles: i < 0 ? [...datos.perfiles, p] : datos.perfiles.with(i, p) }); $('d-perfil').close();
  } catch (e) { $('pf-aviso').textContent = e.message; }
});
for (const b of document.querySelectorAll('[data-cerrar]')) b.addEventListener('click', () => b.closest('dialog').close());

// ---- Mi red, Guías ----
const lugar = { get datos() { return datos; }, intentar, avisar, mostrar, guardar };
iniciarRed(lugar); await iniciarOpciones(lugar); await iniciarGuias(lugar);

// ---- Más ----
$('lista-apps').append(...APPS.map((a) => el('li', { clase: 'fila-app' }, el('div', {}, el('b', { texto: a.nombre }), el('p', { clase: 'meta', texto: `Puerto ${a.puerto}. Para ${a.para}.` })),
  boton('agregar', 'Agregar', async () => {
    if (datos.servidores.some((s) => s.host === '127.0.0.1' && s.puerto === a.puerto)) { avisar(`${a.nombre} ya está en Servidores.`); return; }
    await guardar({ servidores: [...datos.servidores, limpiarServidor({ nombre: a.nombre, tipo: a.tipo, host: '127.0.0.1', puerto: a.puerto })] }); avisar(`${a.nombre} está en Servidores. Ábrela antes de conectar.`);
  }))));
const copia = (conClaves) => descargar(exportar(datos, conClaves), `kiwi-nxt-proxy${conClaves ? '-con-claves' : ''}.json`);
$('copias').append(boton('descargar', 'Guardar sin contraseñas', () => copia(false)), botonConfirmar('descargar', 'Guardar con contraseñas', () => copia(true), ''),
  boton('copiar', 'Copiar como texto', async () => { try { await copiar(datos.servidores.map(enTexto).join('\n')); avisar('Copiado, con usuarios y contraseñas.'); } catch (e) { avisar(e.message, true); } }));
$('local').addEventListener('change', () => guardar({ local: $('local').checked }));
$('borrar-todo').append(botonConfirmar('borrar', 'Borrar todo y apagar', async () => { await pedir('desconectar'); await guardar({ servidores: [], perfiles: [] }); await chrome.storage.local.remove(['ruido', 'ruidoUso', 'caminos', 'redes', 'vps']); resultados.clear(); mostrar('servidores'); }));

chrome.storage.onChanged.addListener(async (c, area) => { if (area === 'local' && ['servidores', 'perfiles', 'estado', 'local'].some((k) => c[k])) { datos = await leer(); pintar(); } });
mostrar(location.hash.slice(1)); pintar();
