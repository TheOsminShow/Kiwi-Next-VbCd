// Pantalla "Pasar sesion": enviar la cuenta abierta a otro telefono o recibirla.
import { el, bytes, copiarTexto, descargarBlob } from './ui.js';
import { sitioDe } from './cookies.js';
import { leerSesion, empaquetar, desempaquetar, cargarSesion } from './sesion.js';

const LARGO_CHAT = 4000; // Telegram parte los mensajes de mas de 4096 letras.

export function crearPasarSesion({ tabId, avisar }) {
  let modo = 'enviar';
  let conAlmacen = true;
  let limpiar = true;
  let recibido = null;     // sesion ya leida, lista para cargar
  let pegado = '';
  let resultado = null;    // texto de la ultima carga
  let repintar = () => {};

  const pasos = (...items) => el('ol', { clase: 'pasos' }, ...items.map((x) => el('li', {}, ...[].concat(x))));
  const aviso = (...t) => el('p', { clase: 'cuidado', role: 'note' }, ...t);

  async function enviar() {
    const { origen, url, sitio } = await sitioDe(tabId);
    if (!sitio) return [el('p', { clase: 'vacio', texto: 'Abre una página web con tu cuenta y vuelve aquí.' })];
    const s = await leerSesion(tabId, { origen, url, sitio, conAlmacen: true });
    const ocultas = s.cookies.filter((c) => c.httpOnly).length;
    const entradas = s.local.length + s.sesion.length;
    const casilla = el('input', { type: 'checkbox', id: 'con-almacen', onchange: () => { conAlmacen = casilla.checked; } });
    casilla.checked = conAlmacen;
    const preparar = async () => {
      const paquete = await leerSesion(tabId, { origen, url, sitio, conAlmacen });
      if (!paquete.cookies.length && !paquete.local.length && !paquete.sesion.length) throw new Error('este sitio no guardó nada');
      return empaquetar(paquete);
    };
    const hacer = (f) => async () => { try { await f(await preparar()); } catch (e) { avisar('No se pudo: ' + e.message, true); } };
    return [
      el('div', { clase: 'tarjeta', id: 'resumen-sesion' }, el('div', { clase: 'titulo' }, el('strong', { texto: sitio })),
        el('p', { clase: 'meta', texto: `${s.cookies.length} ${s.cookies.length === 1 ? 'cookie' : 'cookies'} (${ocultas} HttpOnly, de las que la página no puede ver) · ${entradas} ${entradas === 1 ? 'entrada' : 'entradas'} de almacenamiento` })),
      aviso(el('strong', { texto: 'Esto abre tu cuenta sin contraseña. ' }), 'Pásalo solo entre tus teléfonos y bórralo al terminar.'),
      entradas ? el('label', { clase: 'opcion' }, casilla, ' Incluir Local Storage y Session Storage (varios sitios guardan ahí la cuenta)') : null,
      el('button', { clase: 'primario', id: 'guardar-sesion', texto: 'Guardar en un .txt', onclick: hacer((t) => {
        const nombre = `sesion-${sitio.replace(/[^a-z0-9.-]/gi, '_')}-${new Date().toLocaleDateString('sv')}.txt`;
        descargarBlob(new Blob([t], { type: 'text/plain;charset=utf-8' }), nombre);
        avisar('Guardado en Descargas: ' + nombre);
      }) }),
      el('button', { clase: 'boton grande', id: 'copiar-sesion', texto: 'Copiar al portapapeles', onclick: hacer(async (t) => {
        await copiarTexto(t);
        avisar('Sesión copiada (' + bytes(t.length) + ').' + (t.length > LARGO_CHAT ? ' Es larga y un chat la puede cortar: mejor usa el .txt.' : ''));
      }) }),
      el('h3', { texto: 'Qué sigue' }),
      pasos('Manda el .txt a tu otro teléfono: Quick Share, Bluetooth, cable o un chat contigo mismo.',
        ['En el otro teléfono abre ', el('strong', { texto: sitio }), ' en Kiwi NXT.'],
        ['Toca el DevKit, luego ', el('strong', { texto: 'Abrir DevKit > Aplicación > Pasar sesión > Recibir' }), '.'],
        'Elige el .txt o pega el texto y toca "Cargar sesión".'),
      el('p', { clase: 'meta', texto: 'No cierres sesión en este teléfono: el sitio la cerraría también en el otro.' }),
    ];
  }

  async function leer(texto) {
    pegado = texto;
    resultado = null;
    try {
      recibido = await desempaquetar(texto);
      avisar('');
    } catch (e) {
      recibido = null;
      avisar(e.message, true);
    }
    repintar();
  }

  async function recibir() {
    const { origen } = await sitioDe(tabId);
    const archivo = el('input', { type: 'file', id: 'archivo-sesion', accept: '.txt,.json,text/plain,application/json', clase: 'oculto', onchange: async () => { if (archivo.files[0]) await leer(await archivo.files[0].text()); } });
    const area = el('textarea', { clase: 'campo', id: 'texto-sesion', rows: '4', placeholder: 'O pega aquí el texto que copiaste', 'aria-label': 'Texto de la sesión', spellcheck: 'false', autocomplete: 'off',
      oninput: () => { pegado = area.value; }, onpaste: () => setTimeout(() => leer(area.value)) });
    area.value = pegado.length > 20000 ? pegado.slice(0, 20000) + '…' : pegado;
    const partes = [
      el('h3', { texto: '1. Trae la sesión' }), archivo,
      el('button', { clase: recibido ? 'boton grande' : 'primario', id: 'elegir-archivo', texto: 'Elegir el .txt', onclick: () => archivo.click() }),
      area, el('button', { clase: 'boton', id: 'leer-texto', texto: 'Revisar el texto', onclick: () => leer(pegado) }),
    ];
    if (recibido) {
      const s = recibido;
      const casilla = el('input', { type: 'checkbox', id: 'limpiar-antes', onchange: () => { limpiar = casilla.checked; } });
      casilla.checked = limpiar;
      const cargarla = el('button', { clase: 'primario', id: 'cargar-sesion', texto: 'Cargar sesión', onclick: async () => {
        cargarla.disabled = true;
        cargarla.textContent = 'Cargando...';
        try {
          const r = await cargarSesion(tabId, s, { limpiar, origenActual: origen });
          resultado = [`Listo: ${r.puestas} ${r.puestas === 1 ? 'cookie puesta' : 'cookies puestas'}`, r.entradas ? `${r.entradas} entradas de almacenamiento` : '', r.vencidas ? `${r.vencidas} ya habían vencido` : '',
            r.malas.length ? `Chromium no aceptó: ${r.malas.join(', ')}` : '', r.filasMalas ? `${r.filasMalas} entradas no cupieron` : ''].filter(Boolean).join(' · ') + '.';
          recibido = null;
          pegado = '';
          avisar('Sesión cargada. Vuelve a la pestaña de la página y revisa tu cuenta.');
        } catch (e) {
          avisar('No se pudo cargar: ' + e.message, true);
        }
        repintar();
      } });
      const otro = s.origen && s.origen !== origen;
      partes.push(el('h3', { texto: '2. Revisa y carga' }),
        el('div', { clase: 'tarjeta', id: 'vista-sesion' }, el('div', { clase: 'titulo' }, el('strong', { texto: s.sitio || s.dominios[0] || 'Sesión' })),
          el('p', { clase: 'meta', texto: [`${s.cookies.length} cookies`, s.local.length + s.sesion.length ? `${s.local.length + s.sesion.length} entradas de almacenamiento` : '', s.creado ? 'guardada el ' + new Date(s.creado).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' }) : ''].filter(Boolean).join(' · ') }),
          el('p', { clase: 'meta', texto: 'Dominios: ' + s.dominios.join(', ') }),
          s.vencidas ? el('p', { clase: 'motivo', texto: `${s.vencidas} cookies ya vencieron y no se cargan. Si no entra tu cuenta, guarda la sesión otra vez.` }) : null,
          otro ? el('p', { clase: 'meta', texto: 'Esta pestaña se va a mover a ' + s.origen + '.' }) : null),
        aviso('Carga solo sesiones tuyas: si es de otra persona, entrarías a su cuenta.'),
        el('label', { clase: 'opcion' }, casilla, ' Quitar antes lo que este sitio ya guardó aquí (recomendado)'), cargarla);
    }
    if (resultado) {
      partes.push(el('p', { clase: 'listo', id: 'resultado-sesion', role: 'status', texto: resultado }),
        el('details', { clase: 'seccion' }, el('summary', {}, el('span', { texto: '¿No apareció tu cuenta?' })),
          el('ul', { clase: 'ayuda' },
            el('li', { texto: 'Algunos sitios atan la sesión al teléfono o a la red (bancos y, a veces, Google). Ahí toca entrar con tu contraseña.' }),
            el('li', { texto: 'Los que guardan la cuenta en IndexedDB, como WhatsApp Web, no se pueden pasar así.' }),
            el('li', { texto: 'Si cerraste sesión en el primer teléfono, el sitio ya la canceló: entra de nuevo y repite.' }))));
    }
    return partes;
  }

  return {
    async pintar(volver) {
      repintar = volver;
      const interruptor = el('div', { clase: 'segmentos', role: 'tablist', 'aria-label': 'Enviar o recibir' }, ...[['enviar', 'Enviar'], ['recibir', 'Recibir']].map(([id, t]) => el('button', {
        role: 'tab', 'aria-selected': String(modo === id), 'data-modo': id, texto: t, onclick: () => { modo = id; volver(); } })));
      return [el('div', { clase: 'encabezado' }, el('h3', { texto: 'Pasar sesión a otro Kiwi NXT' })), interruptor, ...(modo === 'enviar' ? await enviar() : await recibir())];
    },
  };
}
