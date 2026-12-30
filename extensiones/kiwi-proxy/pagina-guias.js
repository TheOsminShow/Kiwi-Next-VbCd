// Guías: el asistente que hace el guion para un VPS propio, lo comprueba y lo deja puesto.
import { el, boton, botonConfirmar, pedir, copiar, descargar, textoResultado } from './ui.js';
import { TIPOS, direccion, limpiarServidor, nuevoId } from './datos.js';
import { DISFRACES, datosHttps, datosReality, disfrazMalo, dominioDeIp, enlaceVless, esIp, guionHttps, guionReality, ipPrivada, leerVps, limpiarDominio, servidorDeVps, yamlMihomo } from './vps.js';

const $ = (id) => document.getElementById(id);

export async function iniciarGuias(lugar) {
  // Las claves del servidor se guardan para poder volver a ver el guion y el enlace. Solo en el teléfono.
  let { vps = {} } = await chrome.storage.local.get('vps');
  const guardar = async (clase, datos) => { vps = { ...vps, [clase]: datos }; await chrome.storage.local.set({ vps }); };
  const intentar = (hacer) => async (ev) => { try { await hacer(ev); } catch (e) { lugar.avisar(`No se pudo: ${e.message}`, true); } };
  const local = (s) => s.host === '127.0.0.1';

  lugar.guia = (id) => { lugar.mostrar('guias'); const g = $(`g-${id}`); g.open = true; g.scrollIntoView({ block: 'start' }); g.querySelector('summary').focus({ preventScroll: true }); };
  for (const b of document.querySelectorAll('[data-guia]')) b.addEventListener('click', () => { const d = b.closest('dialog'); if (d) d.close(); lugar.guia(b.dataset.guia); });

  const botonesGuion = (clase, texto) => [
    boton('copiar', 'Copiar el guion', intentar(async () => { await copiar(texto()); lugar.avisar('Copiado. Pégalo entero en la casilla del VPS. Lleva tus claves: no lo compartas.'); }), 'primario-chico'),
    boton('descargar', 'Guardar', () => descargar(texto(), 'kiwi.sh', 'text/x-shellscript')),
    botonConfirmar('recargar', 'Hacer otras claves', intentar(async () => { const d = await (clase === 'https' ? datosHttps() : datosReality()); await guardar(clase, { ...d, ...(clase === 'https' ? { dominio: vps.https.dominio } : { sni: vps.reality.sni, salida: vps.reality.salida }), ip: vps[clase].ip }); pintar(); lugar.avisar('Claves nuevas. Las de antes solo sirven en el VPS que ya tenías.'); }), '')];
  const leerIp = (id) => {
    const ip = $(id).value.trim(); if (!esIp(ip)) throw new Error('escribe la IP del VPS, por ejemplo 203.0.113.5.');
    if (ipPrivada(ip)) throw new Error('esa es una dirección interna. Copia la IP pública (IPv4) del panel de tu proveedor.'); return ip;
  };
  const comprobar = (clase, host) => async (ev) => {
    const salida = $(clase === 'https' ? 'vh-salida' : 'vr-salida-texto'); salida.replaceChildren();
    const r = await lugar.intentar(ev.currentTarget, async () => pedir('mirar-vps', { host: await host() })); if (!r) return;
    const v = leerVps(clase, r); salida.replaceChildren(el('p', { clase: `resultado ${v.listo ? 'bien' : 'mal'}`, 'data-listo': String(v.listo), texto: v.texto }));
  };

  // ---- Puente HTTPS ----
  const guionH = () => guionHttps(vps.https);
  $('vh-hacer').addEventListener('click', intentar(async () => {
    const dominio = limpiarDominio($('vh-dominio').value);
    await guardar('https', { ...(vps.https || datosHttps()), dominio }); pintar(); $('vh-guion').scrollIntoView({ block: 'nearest' });
  }));
  $('vh-comprobar').addEventListener('click', comprobar('https', async () => { await guardar('https', { ...vps.https, ip: leerIp('vh-ip') }); return vps.https.dominio || dominioDeIp(vps.https.ip); }));
  $('vh-agregar').addEventListener('click', intentar(async () => {
    await guardar('https', { ...vps.https, ip: leerIp('vh-ip') });
    const nuevo = servidorDeVps(vps.https); const todos = lugar.datos.servidores; const ya = todos.find((s) => s.tipo === 'https' && s.host === nuevo.host && s.puerto === 443);
    const s = limpiarServidor({ ...nuevo, id: ya ? ya.id : nuevoId(), nombre: ya ? ya.nombre : nuevo.nombre }, todos);
    await lugar.guardar({ servidores: ya ? todos.map((x) => (x.id === ya.id ? { ...s, puertosExtra: ya.puertosExtra } : x)) : [...todos, s] });
    lugar.avisar(ya ? 'Actualizado en Servidores.' : 'Agregado en Servidores. Ahora elige qué proxy pasa por él.');
  }));
  const puenteDe = () => { const h = vps.https && (vps.https.dominio || (vps.https.ip && dominioDeIp(vps.https.ip))); return h && lugar.datos.servidores.find((s) => s.tipo === 'https' && s.host === h && s.puerto === 443); };
  const pueden = (p) => lugar.datos.servidores.filter((s) => s.id !== p.id && s.tipo !== 'socks4' && !local(s) && !lugar.datos.servidores.some((x) => x.entrada === s.id));
  $('vh-puente').addEventListener('click', async (ev) => {
    const p = puenteDe(); const s = lugar.datos.servidores.find((x) => x.id === $('vh-proxy').value); if (!p || !s) return;
    const todos = lugar.datos.servidores; const b = ev.currentTarget;
    const r = await lugar.intentar(b, async () => { await lugar.guardar({ servidores: todos.map((x) => (x.id === s.id ? limpiarServidor({ ...x, entrada: p.id, entradaCuando: 'siempre' }, todos) : x)) }); return { suyo: await pedir('probar', { ids: [s.id] }), solo: await pedir('probar', { ids: [p.id] }) }; }); if (!r) return;
    const bien = r.suyo.find((x) => x.ok); const solo = r.solo.find((x) => x.ok);
    const porque = solo ? `El puente solo sí conecta. Si tu proveedor pide autorizar tu IP, autoriza la del VPS: ${vps.https.ip}. Si no, revisa los datos del proxy, y que tu Kiwi NXT sea más nuevo que la v159.0.8154.112-r3: los de antes no saben pasar un proxy por dentro de otro.` : `Falla el puente. ${textoResultado(r.solo[0])}`;
    $('vh-final').replaceChildren(el('p', { clase: `resultado ${bien ? 'bien' : 'mal'}`, texto: bien ? `Listo. ${s.nombre} sale por el puente: ${textoResultado(bien)}. Conéctalo en Servidores.` : `${s.nombre} ya quedó con el puente, pero no conecta. ${porque}` }));
  });

  // ---- VLESS + REALITY ----
  $('vr-sitios').append(...DISFRACES.map((d) => el('option', { value: d })));
  const salidaDe = () => lugar.datos.servidores.find((s) => s.id === (vps.reality && vps.reality.salida));
  const guionR = () => guionReality(vps.reality, salidaDe());
  $('vr-hacer').addEventListener('click', async (ev) => {
    const d = await lugar.intentar(ev.currentTarget, async () => {
      const base = vps.reality || await datosReality(); const sni = limpiarDominio($('vr-sni').value) || base.sni; const malo = disfrazMalo(sni); if (malo) throw new Error(malo);
      return { ...base, sni, salida: $('vr-salida').value };
    });
    if (d) { await guardar('reality', d); pintar(); $('vr-guion').scrollIntoView({ block: 'nearest' }); }
  });
  $('vr-comprobar').addEventListener('click', comprobar('reality', async () => { await guardar('reality', { ...vps.reality, ip: leerIp('vr-ip') }); return vps.reality.ip; }));
  const conIp = (hacer) => intentar(async () => { await guardar('reality', { ...vps.reality, ip: leerIp('vr-ip') }); await hacer(); });
  $('vr-app').append(boton('copiar', 'Copiar para v2rayNG', conIp(async () => { await copiar(enlaceVless(vps.reality)); lugar.avisar('Copiado. En la app toca + y elige importar del portapapeles.'); }), 'primario-chico'),
    boton('descargar', 'Guardar para FlClash', conIp(() => descargar(yamlMihomo(vps.reality), 'mi-vps.yaml', 'text/yaml'))));

  function pintar() {
    const { https: h, reality: r } = vps; const { servidores } = lugar.datos;
    const ponerEn = (id, valor) => { if (document.activeElement !== $(id)) $(id).value = valor; };
    $('vh-despues').hidden = !h; $('vr-despues').hidden = !r;
    $('vh-hacer').textContent = h ? 'Volver a hacer el guion' : 'Hacer el guion'; $('vr-hacer').textContent = r ? 'Volver a hacer el guion' : 'Hacer el guion';
    if (h) { ponerEn('vh-dominio', h.dominio); $('vh-guion').value = guionH(); $('vh-botones').replaceChildren(...botonesGuion('https', guionH)); ponerEn('vh-ip', h.ip); }
    $('vh-apunta').textContent = h && h.dominio ? `En la página donde compraste ${h.dominio}, crea un registro A que apunte a esa IP.` : '';
    const p = puenteDe(); const lista = p ? pueden(p) : []; const elegido = $('vh-proxy').value;
    $('vh-usar').hidden = !p; $('vh-usar-con').hidden = !lista.length; $('vh-usar-sin').hidden = !!lista.length;
    $('vh-proxy').replaceChildren(...lista.map((s) => el('option', { value: s.id, texto: `${s.nombre} (${TIPOS[s.tipo].nombre} ${direccion(s)})` }))); if (lista.some((s) => s.id === elegido)) $('vh-proxy').value = elegido;
    // El VPS solo puede salir por un proxy que se alcance desde internet.
    const sirven = servidores.filter((s) => s.tipo !== 'socks4' && !local(s) && !(p && s.id === p.id)); const salida = document.activeElement === $('vr-salida') ? $('vr-salida').value : r ? r.salida : '';
    $('vr-salida').replaceChildren(el('option', { value: '', texto: 'Con la IP del VPS (lo usual)' }), ...sirven.map((s) => el('option', { value: s.id, texto: `Por ${s.nombre} (${TIPOS[s.tipo].nombre})` }))); $('vr-salida').value = sirven.some((s) => s.id === salida) ? salida : '';
    if (r) { ponerEn('vr-sni', r.sni); $('vr-guion').value = guionR(); $('vr-botones').replaceChildren(...botonesGuion('reality', guionR)); ponerEn('vr-ip', r.ip); }
  }
  chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.vps) { vps = c.vps.newValue || {}; pintar(); } });
  lugar.alPintar = pintar; pintar();
}
