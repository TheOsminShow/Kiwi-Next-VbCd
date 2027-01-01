// Pantalla "Pasar sesion": exportar las cookies del sitio en un formato estandar
// (JSON, cadena de encabezado o Netscape) para pasarlas a otro Kiwi o a otro editor
// de cookies, y recibirlas de vuelta. Texto plano, sin nada "encriptado".
import { el, bytes, copiarTexto, descargarBlob } from './ui.js';
import { sitioDe, cabeEn } from './cookies.js';
import { FORMATOS, exportar, parsear } from './formato-cookies.js';
import { leerCookies, cargarCookies } from './sesion.js';

const EXT = { json: 'json', header: 'txt', netscape: 'txt' };
const NOMBRE_FORMATO = { json: 'JSON', header: 'cadena de encabezado', netscape: 'Netscape' };

export function crearPasarSesion({ tabId, avisar }) {
  let modo = 'enviar';
  let formato = 'json';
  let limpiar = true;
  let recibido = null;   // { cookies, formato, dominios, vencidas }
  let pegado = '';
  let resultado = null;
  let volver = () => {};

  const pasos = (...items) => el('ol', { clase: 'pasos' }, ...items.map((x) => el('li', {}, ...[].concat(x))));
  const aviso = (...t) => el('p', { clase: 'cuidado', role: 'note' }, ...t);

  async function enviar() {
    const { sitio } = await sitioDe(tabId);
    if (!sitio) return [el('p', { clase: 'vacio', texto: 'Abre una página web con tu cuenta y vuelve aquí.' })];
    const cookies = await leerCookies(tabId, sitio);
    if (!cookies.length) return [el('p', { clase: 'vacio', texto: `${sitio} no tiene cookies.` })];
    const ocultas = cookies.filter((c) => c.httpOnly).length;
    const texto = exportar(cookies, formato);
    const salida = el('textarea', { clase: 'campo salida', id: 'salida-sesion', rows: '6', readonly: '', 'aria-label': 'Cookies en texto', spellcheck: 'false' });
    salida.value = texto;
    const selector = el('div', { clase: 'segmentos tres', role: 'tablist', 'aria-label': 'Formato' },
      ...FORMATOS.map(([id, n]) => el('button', { role: 'tab', 'aria-selected': String(id === formato), 'data-formato': id, texto: n, onclick: () => { formato = id; volver(); } })));
    return [
      el('div', { clase: 'tarjeta', id: 'resumen-sesion' }, el('div', { clase: 'titulo' }, el('strong', { texto: sitio })),
        el('p', { clase: 'meta', texto: `${cookies.length} ${cookies.length === 1 ? 'cookie' : 'cookies'}, ${ocultas} HttpOnly (de las que la página no puede ver)` })),
      aviso(el('strong', { texto: 'Esto abre tu cuenta sin contraseña. ' }), 'Pásalo solo entre tus dispositivos y bórralo al terminar.'),
      el('label', { clase: 'etiqueta-campo', texto: 'Formato (JSON es el recomendado)' }), selector,
      salida,
      el('button', { clase: 'primario', id: 'guardar-sesion', texto: `Guardar como .${EXT[formato]}`, onclick: () => {
        const nombre = `cookies-${sitio.replace(/[^a-z0-9.-]/gi, '_')}.${EXT[formato]}`;
        descargarBlob(new Blob([texto], { type: formato === 'json' ? 'application/json' : 'text/plain;charset=utf-8' }), nombre);
        avisar('Guardado en Descargas: ' + nombre);
      } }),
      el('button', { clase: 'boton grande', id: 'copiar-sesion', texto: 'Copiar al portapapeles', onclick: async () => {
        try { await copiarTexto(texto); avisar(`${cookies.length} cookies copiadas (${NOMBRE_FORMATO[formato]}, ${bytes(texto.length)}).`); }
        catch (e) { avisar('No se pudo copiar: ' + e.message, true); }
      } }),
      el('p', { clase: 'meta', texto: 'Texto plano, como lo da Chromium. Lo aceptan Cookie-Editor y otros editores (formatos: JSON, cadena de encabezado, Netscape).' }),
      el('h3', { texto: 'Qué sigue' }),
      pasos('Manda el archivo a tu otro teléfono: Quick Share, Bluetooth, cable o un chat contigo mismo.',
        ['En el otro teléfono abre ', el('strong', { texto: sitio }), ' en Kiwi NXT.'],
        ['Toca el DevKit, luego ', el('strong', { texto: 'Abrir DevKit > Aplicación > Pasar sesión > Recibir' }), ', o pégalo en tu editor de cookies.'],
        'Elige el archivo o pega el texto y toca "Cargar cookies".'),
      el('p', { clase: 'meta', texto: 'Un chat puede cambiar comillas o tabulaciones: si al pegar falla, usa el archivo. No cierres sesión en este teléfono: el sitio la cerraría también en el otro.' }),
    ];
  }

  async function leer(texto, origen) {
    pegado = texto;
    resultado = null;
    try { recibido = parsear(texto, origen); avisar(''); }
    catch (e) { recibido = null; avisar(e.message, true); }
    volver();
  }

  async function recibir() {
    const pagina = await sitioDe(tabId);
    const { origen, sitio } = pagina;
    const archivo = el('input', { type: 'file', id: 'archivo-sesion', accept: '.txt,.json,text/plain,application/json', clase: 'oculto',
      onchange: async () => { if (archivo.files[0]) await leer(await archivo.files[0].text(), origen); } });
    const area = el('textarea', { clase: 'campo', id: 'texto-sesion', rows: '4', placeholder: 'O pega aquí las cookies (JSON, Netscape o cadena de encabezado)', 'aria-label': 'Texto de las cookies', spellcheck: 'false', autocomplete: 'off',
      oninput: () => { pegado = area.value; }, onpaste: () => setTimeout(() => leer(area.value, origen)) });
    area.value = pegado.length > 20000 ? pegado.slice(0, 20000) + '…' : pegado;
    const partes = [
      el('h3', { texto: '1. Trae las cookies' }), archivo,
      el('button', { clase: recibido ? 'boton grande' : 'primario', id: 'elegir-archivo', texto: 'Elegir el archivo', onclick: () => archivo.click() }),
      area, el('button', { clase: 'boton', id: 'leer-texto', texto: 'Revisar el texto', onclick: () => leer(pegado, origen) }),
    ];
    if (recibido) {
      const s = recibido;
      const casilla = el('input', { type: 'checkbox', id: 'limpiar-antes', onchange: () => { limpiar = casilla.checked; } });
      casilla.checked = limpiar;
      const ajenas = s.cookies.filter((c) => !cabeEn(c.domain, pagina));
      const deOtros = s.dominios.filter((d) => !cabeEn(d, pagina));
      const ninguna = ajenas.length === s.cookies.length;
      const cargarla = el('button', { clase: 'primario', id: 'cargar-sesion', texto: 'Cargar cookies', onclick: async () => {
        cargarla.disabled = true; cargarla.textContent = 'Cargando...';
        try {
          // Lo que se reviso en pantalla era para ese sitio: si la pestaña cambio, se revisa otra vez.
          const ahora = await sitioDe(tabId);
          if (ahora.sitio !== sitio) { avisar(`La pestaña ahora está en ${ahora.sitio || 'una página sin sitio'}. Revisa y toca otra vez "Cargar cookies".`, true); volver(); return; }
          const r = await cargarCookies(tabId, s.cookies, { limpiar, pagina });
          resultado = [`Listo: ${r.puestas} ${r.puestas === 1 ? 'cookie puesta' : 'cookies puestas'}`, r.vencidas ? `${r.vencidas} ya habían vencido` : '',
            r.ajenas ? `${r.ajenas} de otros sitios, sin cargar` : '',
            r.malas.length ? `Chromium no aceptó: ${r.malas.join(', ')}` : ''].filter(Boolean).join(' · ') + '.';
          recibido = null; pegado = '';
          avisar('Cookies cargadas. Vuelve a la pestaña de la página y revisa tu cuenta.');
        } catch (e) { avisar('No se pudo cargar: ' + e.message, true); }
        volver();
      } });
      partes.push(el('h3', { texto: '2. Revisa y carga' }),
        el('div', { clase: 'tarjeta', id: 'vista-sesion' }, el('div', { clase: 'titulo' }, el('strong', { texto: s.dominios[0] || 'Cookies' }), el('span', { clase: 'etiqueta', texto: NOMBRE_FORMATO[s.formato] })),
          el('p', { clase: 'meta', texto: `${s.cookies.length} ${s.cookies.length === 1 ? 'cookie' : 'cookies'} · ${s.dominios.length} ${s.dominios.length === 1 ? 'dominio' : 'dominios'}` }),
          el('p', { clase: 'meta', texto: 'Dominios: ' + s.dominios.join(', ') }),
          s.vencidas ? el('p', { clase: 'motivo', texto: `${s.vencidas} cookies ya vencieron y no se cargan. Si no entra tu cuenta, exporta la sesión otra vez.` }) : null,
          ninguna ? el('p', { clase: 'motivo', texto: `Estas cookies son de otro sitio (${s.dominios[0]}). Ábrelo primero en esta pestaña y vuelve a cargar.` })
            : ajenas.length ? el('p', { clase: 'motivo', texto: `${ajenas.length} ${ajenas.length === 1 ? 'cookie no es' : 'cookies no son'} de ${sitio} y no se ${ajenas.length === 1 ? 'carga' : 'cargan'}: ${deOtros.join(', ')}. Si también las quieres, abre ese sitio y carga el archivo ahí.` }) : null),
        aviso('Carga solo cookies tuyas: si son de otra persona, entrarías a su cuenta.'),
        el('label', { clase: 'opcion' }, casilla, ' Quitar antes las cookies que este sitio ya tenía (recomendado)'), cargarla);
    }
    if (resultado) {
      partes.push(el('p', { clase: 'listo', id: 'resultado-sesion', role: 'status', texto: resultado }),
        el('details', { clase: 'seccion' }, el('summary', {}, el('span', { texto: '¿No apareció tu cuenta?' })),
          el('ul', { clase: 'ayuda' },
            el('li', { texto: 'Hazlo en la misma página de la que son las cookies (ábrela antes de cargar).' }),
            el('li', { texto: 'Algunos sitios atan la sesión al teléfono o a la red (bancos y, a veces, Google). Ahí toca entrar con tu contraseña.' }),
            el('li', { texto: 'Los que guardan la cuenta en localStorage o IndexedDB (como WhatsApp Web) no se pasan solo con cookies.' }))));
    }
    return partes;
  }

  return {
    async pintar(repintar) {
      volver = repintar;
      const interruptor = el('div', { clase: 'segmentos', role: 'tablist', 'aria-label': 'Enviar o recibir' }, ...[['enviar', 'Enviar'], ['recibir', 'Recibir']].map(([id, t]) => el('button', {
        role: 'tab', 'aria-selected': String(modo === id), 'data-modo': id, texto: t, onclick: () => { modo = id; repintar(); } })));
      return [el('div', { clase: 'encabezado' }, el('h3', { texto: 'Pasar sesión a otro Kiwi NXT' })), interruptor, ...(modo === 'enviar' ? await enviar() : await recibir())];
    },
  };
}
