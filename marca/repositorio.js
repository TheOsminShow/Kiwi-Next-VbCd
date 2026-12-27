// Dibuja las imagenes del repositorio con el kit de marca: banner del README, vista para redes,
// los 3 pilares, la comparacion de interfaces, las protecciones, los iconos de las tablas y las
// capturas dentro de un telefono.
//
//   node marca/repositorio.js                 todo
//   node marca/repositorio.js banner social   solo esas (banner, social, pilares, interfaz, proteccion, iconos, capturas)
//
// Necesita Playwright con Chromium. Los logos y la fuente salen de marca/kit/.
// Para cambiar una captura, reemplaza su archivo en marca/pantallas/ y corre "capturas".
const { chromium } = require('playwright');
const aWebp = require('./webp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');

const MARCA = __dirname; const RAIZ = path.dirname(MARCA); const KIT = path.join(MARCA, 'kit');
const url = (...p) => 'file://' + path.join(...p).split(path.sep).map(encodeURIComponent).join('/');
const COLOR = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(KIT, '08-colores/colores.json'), 'utf8'))).map(([k, v]) => [k, v.hex]));
// El mismo degradado de marca/icono.py (MEDIO = 0.6).
const DEGRADADO = `linear-gradient(135deg,${COLOR.azul},${COLOR.turquesa} 60%,${COLOR.verde})`;

const TEMAS = {
  claro: { fondo: 'linear-gradient(135deg,#FFFFFF,#F1F8FB 55%,#E3F4F1)', logo: 'color', titulo: COLOR.tinta, texto: COLOR.grafito, tarjeta: '#fff', borde: 'rgba(16,38,63,.10)',
    sombra: '0 10px 26px rgba(16,38,63,.10)', etiqueta: `color:${COLOR.petroleo};background:#DDF6F2;border-color:#BFD6F0`, marco: COLOR.tinta },
  oscuro: { fondo: `linear-gradient(135deg,${COLOR.tinta},#0B1A2C)`, logo: 'negativo', titulo: '#fff', texto: '#C9D6E4', tarjeta: '#17324F', borde: 'rgba(255,255,255,.10)',
    sombra: '0 10px 26px rgba(0,0,0,.25)', etiqueta: 'color:#BFF0EA;background:rgba(56,189,184,.16);border-color:rgba(56,189,184,.40)', marco: '#2C4C6C' },
};

const TEXTOS = {
  es: {
    lema: 'Extensiones de Chrome en Android,<br>sin recortes',
    etiquetas: ['MV2 y MV3', 'uBlock Origin incluido', 'Interfaz a tu gusto', 'Ligero', 'Código abierto'],
    pilares: [
      ['extension', 'Extensiones sin recortes', 'MV2 y MV3 desde un .zip, un .crx o 3 tiendas, con ventanas que caben en el teléfono.', ['MV2 y MV3', '.zip y .crx']],
      ['hoja', 'Ligero', 'Arranca en modo Ligero y sin servicios de Google. Lo que gasta más viene apagado.', ['Modo Ligero', 'ungoogled']],
      ['escudo', 'Protegido desde el inicio', 'uBlock Origin incluido y ruido contra el rastreo, encendidos desde el primer día.', ['uBlock Origin', 'Contra el rastreo']],
    ],
    interfaz: {
      titulo: 'El mismo navegador, como tú lo quieras', texto: 'Arranca con la clásica de Kiwi. La limpia está a un solo ajuste.',
      telefonos: [['nav-clasica', 'Clásica', 'Así viene de fábrica'], ['nav-limpia', 'Limpia', 'Los botones, abajo'], ['nav-panel', 'Panel lateral', 'Tus pestañas, a un lado'], ['nav-negro', 'Negro puro', 'Para pantallas OLED']],
      nota: 'Estilo limpio inspirado en Arc y Helium',
    },
    proteccion: {
      titulo: 'Lo que un sitio no llega a saber de ti', nota: 'Incluye protecciones de Helium', siempre: 'Encendido', opcional: 'Opcional',
      tarjetas: [
        [1, 'pilares/escudo', 'uBlock Origin completo', 'Bloquea anuncios, rastreadores y sitios con malware.'],
        [1, 'huella', 'Ruido contra huellas', 'Dificulta que te reconozcan de un sitio a otro sin usar cookies.'],
        [1, 'antifaz', 'Rastreadores disfrazados', 'Descubre a los que se hacen pasar por parte del sitio.'],
        [1, 'dns', 'Dirección local oculta', 'En las llamadas, el sitio no ve la de tu teléfono en tu red.'],
        [0, 'menu/share', 'Enlaces limpios', 'Quita los códigos de rastreo de lo que copias o compartes.'],
        [0, 'menu/delete_data', 'Borrar al salir', 'Historial, cookies y caché: tú eliges qué se va.'],
      ],
    },
  },
  en: {
    lema: 'Chrome extensions on Android,<br>no compromises',
    etiquetas: ['MV2 & MV3', 'uBlock Origin built in', 'Your own look', 'Lightweight', 'Open source'],
    pilares: [
      ['extension', 'Full extension support', 'MV2 and MV3 from a .zip, a .crx or 3 stores, with windows that fit your phone.', ['MV2 & MV3', '.zip & .crx']],
      ['hoja', 'Lightweight', 'Starts in Light mode, with no Google services. Whatever costs more comes turned off.', ['Light mode', 'ungoogled']],
      ['escudo', 'Protected from day one', 'uBlock Origin built in and noise against tracking, both on from the first day.', ['uBlock Origin', 'Anti-tracking']],
    ],
    interfaz: {
      titulo: 'The same browser, your way', texto: "It starts with Kiwi's classic interface. The clean one is a single setting away.",
      telefonos: [['nav-clasica', 'Classic', 'How it comes'], ['nav-limpia', 'Clean', 'Buttons at the bottom'], ['nav-panel', 'Side panel', 'Your tabs, on the side'], ['nav-negro', 'Pure black', 'For OLED screens']],
      nota: 'Clean style inspired by Arc and Helium',
    },
    proteccion: {
      titulo: "What a site doesn't get to learn about you", nota: 'Includes protections from Helium', siempre: 'On', opcional: 'Optional',
      tarjetas: [
        [1, 'pilares/escudo', 'Full uBlock Origin', 'Blocks ads, trackers and malware sites.'],
        [1, 'huella', 'Noise against fingerprints', 'Makes it harder to recognize you from site to site without cookies.'],
        [1, 'antifaz', 'Disguised trackers', 'Uncovers the ones posing as part of the site.'],
        [1, 'dns', 'Hidden local address', "On calls, the site doesn't see your phone's address on your network."],
        [0, 'menu/share', 'Clean links', 'Removes tracking codes from what you copy or share.'],
        [0, 'menu/delete_data', 'Clear on exit', 'History, cookies and cache: you choose what goes.'],
      ],
    },
  },
};

// Lo que no es una opcion del menu se dibuja aqui con el mismo trazo: DNS seguro, huella, antifaz, video y audio.
const DIBUJOS = {
  dns: `<g fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18.2,8.1A7.9,7.9 0 1,0 10.4,18.7"/><path d="M10.7,2.9c-4,4.4 -4.1,11.2 -0.3,15.8M10.7,2.9c1.4,1.5 2.3,3.3 2.7,5.2M3.4,8.1h14.8M3.4,13.4h6.4"/><path d="M15,14.8v-1.4a2.2,2.2 0 0,1 4.4,0v1.4"/></g>
<rect x="12.8" y="14.8" width="8.8" height="6.8" rx="1.7" fill="currentColor"/>`,
  huella: `<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6.2,5.6a8.8,8.8 0 0,1 11.6,0"/><path d="M4.9,16.4c0.6,-1.4 0.9,-2.8 0.9,-4.2a6.2,6.2 0 0,1 12.4,0c0,1.8 -0.1,3.5 -0.4,5.1"/><path d="M8,19.3c0.8,-2.2 1.2,-4.6 1.2,-7.1a2.8,2.8 0 0,1 5.6,0c0,2.8 -0.3,5.4 -1,7.9"/><path d="M12,12.2c0,3 -0.4,5.9 -1.2,8.6"/></g>`,
  antifaz: `<g stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path fill="currentColor" fill-opacity="0.22" d="M2.8,8.4c3.2,-1.5 6.4,-1.1 9.2,0.4c2.8,-1.5 6,-1.9 9.2,-0.4c0.4,5.2 -1.5,8.4 -4.7,8.4c-2.1,0 -3,-1.9 -4.5,-1.9s-2.4,1.9 -4.5,1.9c-3.2,0 -5.1,-3.2 -4.7,-8.4z"/></g><g fill="currentColor"><ellipse cx="7.9" cy="11.7" rx="1.9" ry="1.35"/><ellipse cx="16.1" cy="11.7" rx="1.9" ry="1.35"/></g>`,
  video: `<rect x="2.9" y="4.9" width="18.2" height="14.2" rx="3" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.7"/><path fill="currentColor" d="M10.1,8.9v6.2a0.5,0.5 0 0,0 0.8,0.4l4.8,-3.1a0.5,0.5 0 0,0 0,-0.8l-4.8,-3.1a0.5,0.5 0 0,0 -0.8,0.4z"/>`,
  audio: `<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" fill-opacity="0.22" d="M3.4,9.4h3.4l4.9,-4.2v13.6l-4.9,-4.2h-3.4z"/><path d="M15,9.2a4,4 0 0,1 0,5.6M17.7,6.5a7.8,7.8 0 0,1 0,11"/></g>`,
};

// Iconos de las tablas del README: nombre del archivo en docs/iconos -> icono del menu o de los pilares (o el dibujo).
const ICONOS = {
  menu: 'menu/settings', oscuro: 'menu/dark_theme', pestanas: 'menu/tab_groups', buscar: 'menu/find', historial: 'menu/history', borrar: 'menu/delete_data',
  descargas: 'menu/downloads', enlaces: 'menu/share', video: DIBUJOS.video, audio: DIBUJOS.audio, dns: DIBUJOS.dns,
};

// Capturas (marca/pantallas/) de las galerias, y las que van juntas en las guias.
// Las nav-* estan en los 2 idiomas: nav-menu (español) y nav-menu-en (ingles). La del video no lleva texto.
// Las que faltan aqui (nav-clasica, nav-limpia, nav-panel y nav-negro) solo salen en el banner y en la imagen `interfaz`.
const NAVEGADOR = ['nav-estilo', 'nav-menu-abajo', 'nav-lectura', 'nav-buzon', 'nav-ublock', 'nav-tienda', 'nav-extensiones', 'nav-menu', 'nav-pestanas', 'nav-rastreo', 'nav-consumo', 'nav-borrar', 'nav-dns', 'nav-audio'];
const ACOSTADAS = ['nav-video'];
const HERRAMIENTAS = ['devkit-red', 'devkit-rendimiento', 'devkit-sesion', 'tamper-dev'];
const HOJAS = {
  'guia-devkit': ['devkit-menu', 'devkit-red'], 'guia-peticion': ['devkit-encabezados', 'devkit-tiempos', 'devkit-respuesta'], 'guia-sesion': ['devkit-sesion', 'devkit-sesion-recibir'],
  'guia-aplicacion': ['devkit-cookies', 'devkit-indexeddb', 'devkit-almacenamiento'], 'guia-fuentes': ['devkit-fuentes', 'devkit-codigo'], 'guia-rendimiento': ['devkit-rendimiento', 'devkit-interacciones', 'devkit-memoria'],
};

const FUENTE = [['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700]]
  .map(([n, w]) => `@font-face{font-family:Poppins;font-weight:${w};src:url(${url(KIT, `09-tipografia/Poppins-${n}.ttf`)})}`).join('');
const pagina = (cuerpo, css = '') => `<!doctype html><meta charset="utf-8"><style>${FUENTE}*{box-sizing:border-box}body{margin:0;font-family:Poppins}${css}</style>${cuerpo}`;
const imagen = (rel, estilo) => `<img src="${url(KIT, rel)}" style="${estilo}" alt="">`;
const etiquetas = (lista) => `<div class="etiquetas">${lista.map((e) => `<span>${e}</span>`).join('')}</div>`;

// El kiwi grande con su aro a escala. (x, y) es la esquina del kiwi, sin contar el aro.
// Medidas de marca/icono.py: el kiwi va de (26.23, 35.5) a (81.2, 84.9); el aro, centro (62.6, 46.2).
function kiwi(x, y, alto, version, colorAro) {
  const e = alto / 49.4; const r = 13.75 * e; const cx = x + (62.6 - 26.23) * e; const cy = y + (46.2 - 35.5) * e;
  return `<i style="position:absolute;left:${cx - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;border:${1.1 * e}px solid ${colorAro};opacity:.4"></i>`
    + imagen(`01-isotipo/svg/kiwi-nxt-isotipo-simple-${version}.svg`, `position:absolute;left:${x}px;top:${y}px;height:${alto}px`);
}

// La captura dentro de su telefono. La primera fila de la imagen se estira hacia arriba (el fondo del <i>)
// para que las esquinas redondas no tapen la hora ni la bateria.
const vidrio = (src) => `<i style="background-image:url('${src}')"><img src="${src}" alt=""></i>`;
const cssVidrio = (radio, aire) => `.tel i{display:block;overflow:hidden;padding-top:${aire}px;border-radius:${radio}px;background-size:100% 40000px;background-position:top}.tel img{display:block;width:100%}`;
// Un telefono suelto: `estilo` lo coloca y el alto de la pantalla sale de la captura.
const telefono = (nombre, idioma, estilo) => `<div class="tel" style="${estilo}">${vidrio(pantalla(nombre, idioma))}</div>`;
const cssTelefono = (marco) => `.tel{position:absolute;padding:9px;border-radius:36px;background:${marco};box-shadow:0 18px 44px rgba(16,38,63,.34)}${cssVidrio(27, 9)}`;

function banner(idioma, tema) {
  const t = TEMAS[tema]; const x = TEXTOS[idioma];
  return pagina(`<div class="b"><i class="aro"></i>${telefono('nav-clasica', idioma, 'left:752px;top:86px;width:214px;transform:rotate(-5deg)')}${telefono('nav-limpia', idioma, 'left:978px;top:38px;width:236px;transform:rotate(4deg)')}
    <div class="t">${imagen(`03-imagotipo/svg/kiwi-nxt-horizontal-browser-${t.logo}.svg`, 'height:96px;display:block')}<p>${x.lema}</p>${etiquetas(x.etiquetas)}</div></div>`,
  `${cssTelefono(t.marco)}.b{position:relative;width:1280px;height:440px;overflow:hidden;border-radius:28px;background:${t.fondo}}.t{position:absolute;left:64px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
   .aro{position:absolute;left:740px;top:-60px;width:560px;height:560px;border-radius:50%;background:${DEGRADADO};opacity:${tema === 'oscuro' ? '.42' : '.30'}}
   p{margin:24px 0 24px;font-size:30px;line-height:1.28;font-weight:600;letter-spacing:-.3px;color:${t.titulo}}.etiquetas{display:flex;flex-wrap:wrap;gap:10px;max-width:600px}.etiquetas span{font-size:17px;padding:5px 16px;border:1px solid;border-radius:99px;${t.etiqueta}}`);
}

// La vista al compartir el enlace es una sola, asi que va en el idioma principal del repositorio.
function social() {
  const x = TEXTOS.en;
  return pagina(`<div class="b">${telefono('nav-clasica', 'en', 'left:690px;top:132px;width:256px;transform:rotate(-5deg)')}${telefono('nav-limpia', 'en', 'left:958px;top:66px;width:280px;transform:rotate(4deg)')}
    <div class="t">${imagen('03-imagotipo/svg/kiwi-nxt-horizontal-tinta.svg', 'height:92px;display:block')}<p>${x.lema.replace('<br>', ' ')}</p>${etiquetas(['MV2 & MV3', 'uBlock Origin', 'Your own look'])}</div></div>`,
  `${cssTelefono(COLOR.tinta)}.b{position:relative;width:1280px;height:640px;overflow:hidden;background:${DEGRADADO}}.t{position:absolute;left:68px;top:0;bottom:0;width:590px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
   p{margin:34px 0 34px;text-wrap:balance;font-size:43px;line-height:1.18;letter-spacing:-1px;font-weight:600;color:${COLOR.tinta}}.etiquetas{display:flex;gap:10px}.etiquetas span{font-size:20px;font-weight:500;padding:7px 18px;border-radius:99px;color:${COLOR.tinta};background:rgba(255,255,255,.34);white-space:nowrap}`);
}

// Titulo a la izquierda y nota a la derecha, para las 2 imagenes anchas de abajo.
const encabezado = (titulo, texto, nota) => `<header><div><h2>${titulo}</h2>${texto ? `<p>${texto}</p>` : ''}</div><span class="nota">${nota}</span></header>`;
const cssEncabezado = (t) => `header{display:flex;justify-content:space-between;align-items:flex-start;gap:28px}h2{margin:0;font-size:36px;line-height:1.2;font-weight:600;letter-spacing:-.6px;color:${t.titulo}}header p{margin:8px 0 0;font-size:20.5px;color:${t.texto}}
   .nota{flex:none;margin-top:4px;font-size:17px;font-weight:500;padding:8px 20px;border:1px solid;border-radius:99px;${t.etiqueta}}`;

// Las 4 caras del navegador, una junto a otra.
function interfaz(idioma, tema) {
  const t = TEMAS[tema]; const x = TEXTOS[idioma].interfaz;
  return pagina(`<div class="b">${encabezado(x.titulo, x.texto, x.nota)}<div class="f">${x.telefonos.map(([n, nombre, texto]) => `<div><b>${nombre}</b><span>${texto}</span>${telefono(n, idioma, 'position:relative')}</div>`).join('')}</div></div>`,
  `${cssTelefono(t.marco)}.b{width:1280px;height:830px;overflow:hidden;border-radius:28px;padding:44px 48px 0;background:${t.fondo};border:1px solid ${t.borde}}${cssEncabezado(t)}.f{display:grid;grid-template-columns:repeat(4,1fr);gap:30px;margin-top:34px;text-align:center}
   .f b,.f span{display:block}.f b{font-size:23px;font-weight:600;color:${t.titulo}}.f span{font-size:16.5px;margin:2px 0 18px;color:${t.texto}}`);
}

function proteccion(idioma, tema) {
  const t = TEMAS[tema]; const x = TEXTOS[idioma].proteccion;
  const tarjeta = ([puesta, icono, titulo, texto]) => `<div class="c"><img src="data:image/svg+xml,${encodeURIComponent(iconoDeTabla(DIBUJOS[icono] || icono))}" alt=""><div><h3>${titulo}</h3><p>${texto}</p><em class="${puesta ? 'si' : ''}">${puesta ? x.siempre : x.opcional}</em></div></div>`;
  return pagina(`<div class="b">${encabezado(x.titulo, '', x.nota)}<div class="f">${x.tarjetas.map(tarjeta).join('')}</div></div>`,
  `.b{width:1280px;height:560px;border-radius:28px;padding:44px 48px;background:${t.fondo};border:1px solid ${t.borde}}${cssEncabezado(t)}.f{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:30px}
   .c{display:flex;gap:16px;height:188px;padding:22px 20px;border-radius:22px;background:${t.tarjeta};border:1px solid ${t.borde}}.c img{flex:none;width:52px;height:52px}h3{margin:0 0 6px;font-size:20px;line-height:1.25;font-weight:600;color:${t.titulo}}.c p{margin:0;font-size:16.5px;line-height:1.42;color:${t.texto}}
   .c div{display:flex;flex-direction:column;align-items:flex-start}em{margin-top:auto;font-style:normal;font-size:14px;padding:2px 12px;border:1px solid;border-radius:99px;${t.etiqueta}}em.si{color:${COLOR.tinta};background:${COLOR.verde};border-color:${COLOR.verde}}`);
}

function pilares(idioma, tema) {
  const t = TEMAS[tema];
  return pagina(`<div class="f">${TEXTOS[idioma].pilares.map(([icono, titulo, texto, e]) => `<div class="c"><header><div class="i">${imagen(`05-iconos/pilares/${icono}.svg`, 'width:34px;height:34px;filter:brightness(0) invert(1)')}</div><h3>${titulo}</h3></header><p>${texto}</p>${etiquetas(e)}</div>`).join('')}</div>`,
  `.f{display:flex;gap:24px;width:1280px;height:340px}.c{flex:1;display:flex;flex-direction:column;padding:28px;border:1px solid ${t.borde};border-radius:28px;background:${t.fondo}}header{display:flex;align-items:center;gap:18px;min-height:68px;margin-bottom:16px}
   .i{flex:none;width:62px;height:62px;border-radius:17px;background:${DEGRADADO};display:flex;align-items:center;justify-content:center}h3{margin:0;font-size:27px;line-height:1.18;font-weight:600;letter-spacing:-.4px;color:${t.titulo}}
   p{margin:0;flex:1;font-size:21.5px;line-height:1.45;color:${t.texto}}.etiquetas{display:flex;gap:8px;margin-top:14px}.etiquetas span{font-size:16px;padding:4px 13px;border:1px solid;border-radius:99px;${t.etiqueta}}`);
}

// Capturas en telefonos sobre el degradado: una sola cortada abajo (galeria del README) o varias enteras (guias).
const TELEFONO = `.b{position:relative;overflow:hidden;border-radius:36px;background:${DEGRADADO}}.tel{padding:12px;border-radius:52px;background:${COLOR.tinta};box-shadow:0 18px 44px rgba(16,38,63,.38)}${cssVidrio(40, 12)}`;
const pantalla = (nombre, idioma = 'es') => { const n = idioma === 'en' && fs.existsSync(path.join(MARCA, 'pantallas', `${nombre}-en.webp`)) ? nombre + '-en' : nombre; return url(MARCA, 'pantallas', n + '.webp'); };
// Si lo que importa esta abajo (el menu que sube, el nombre del sitio al leer), se corta el telefono por arriba.
const DESDE_ABAJO = ['nav-menu-abajo', 'nav-lectura'];
const captura = (nombre, idioma) => pagina(`<div class="b"><div class="tel">${vidrio(pantalla(nombre, idioma))}</div></div>`, `${TELEFONO}.b{width:540px;height:760px}.tel{position:absolute;left:58px;${DESDE_ABAJO.includes(nombre) ? 'bottom' : 'top'}:52px;width:424px}`);
// El telefono acostado ocupa el lugar de 2 capturas de la galeria.
const acostada = (nombre) => pagina(`<div class="b"><div class="tel"><img src="${pantalla(nombre)}" alt=""></div></div>`, `${TELEFONO}.b{width:1096px;height:760px;display:flex;align-items:center;justify-content:center}.tel{width:980px}.tel img{border-radius:40px}`);
const hoja = (lista) => pagina(`<div class="b">${lista.map((n) => `<div class="tel">${vidrio(pantalla(n))}</div>`).join('')}</div>`, `${TELEFONO}.b{height:860px;display:flex;justify-content:center;align-items:center;gap:36px}.tel{width:384px}`);

function iconoDeTabla(rel) {
  const svg = rel.startsWith('<') ? rel : fs.readFileSync(path.join(KIT, '05-iconos', rel + '.svg'), 'utf8');
  const dentro = svg.replace(/^[^]*?<svg[^>]*>|<\/svg>\s*$/g, '').replaceAll('currentColor', '#fff').replaceAll(COLOR.tinta, '#fff');
  const linea = !rel.startsWith('pilares/') ? ' fill="none" stroke-linecap="round" stroke-linejoin="round"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" width="44" height="44"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${COLOR.azul}"/><stop offset=".6" stop-color="${COLOR.turquesa}"/><stop offset="1" stop-color="${COLOR.verde}"/></linearGradient></defs>`
    + `<rect width="44" height="44" rx="12" fill="url(#g)"/><g transform="translate(9 9) scale(1.0833)"${linea}>${dentro}</g></svg>\n`;
}

(async () => {
  const pedidas = process.argv.slice(2); const toca = (que) => !pedidas.length || pedidas.includes(que);
  const navegador = await chromium.launch(); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kn-repo-'));
  const sacar = async (html, ancho, alto, salida, escala = 2) => {
    const archivo = path.join(tmp, 'pagina.html'); fs.writeFileSync(archivo, html); fs.mkdirSync(path.dirname(path.join(RAIZ, salida)), { recursive: true });
    const p = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: escala });
    await p.goto('file://' + archivo); await p.evaluate(() => document.fonts.ready);
    const rotas = await p.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src));
    if (rotas.length) throw new Error(`${salida}: no se pudo leer ${rotas.join(', ')}`);
    if (salida.endsWith('.webp')) await aWebp(navegador, p, path.join(RAIZ, salida)); else await p.screenshot({ path: path.join(RAIZ, salida) });
    await p.close(); console.log('listo', salida);
  };
  for (const idioma of ['es', 'en']) for (const tema of ['claro', 'oscuro']) {
    const fin = (idioma === 'en' ? '-en' : '') + (tema === 'oscuro' ? '-oscuro' : '') + '.webp';
    if (toca('banner')) await sacar(banner(idioma, tema), 1280, 440, 'marca/kiwi-nxt-banner' + fin);
    if (toca('pilares')) await sacar(pilares(idioma, tema), 1280, 340, 'docs/pilares' + fin);
    if (toca('interfaz')) await sacar(interfaz(idioma, tema), 1280, 830, 'docs/interfaz' + fin);
    if (toca('proteccion')) await sacar(proteccion(idioma, tema), 1280, 560, 'docs/proteccion' + fin);
  }
  // GitHub pide 1280x640 y menos de 1 MB.
  if (toca('social')) await sacar(social(), 1280, 640, 'marca/kiwi-nxt-social.png', 1);
  if (toca('iconos')) { fs.mkdirSync(path.join(RAIZ, 'docs/iconos'), { recursive: true }); for (const [n, rel] of Object.entries(ICONOS)) fs.writeFileSync(path.join(RAIZ, 'docs/iconos', n + '.svg'), iconoDeTabla(rel)); console.log('listo docs/iconos'); }
  if (toca('capturas')) {
    for (const [idioma, fin] of [['es', ''], ['en', '-en']]) {
      for (const n of NAVEGADOR) await sacar(captura(n, idioma), 540, 760, `docs/capturas/${n}${fin}.webp`);
    }
    for (const n of ACOSTADAS) await sacar(acostada(n), 1096, 760, `docs/capturas/${n}.webp`);
    for (const n of HERRAMIENTAS) await sacar(captura(n), 540, 760, `docs/capturas/${n}.webp`);
    for (const [n, lista] of Object.entries(HOJAS)) await sacar(hoja(lista), 40 + lista.length * 420, 860, `docs/capturas/${n}.webp`);
  }
  await navegador.close(); fs.rmSync(tmp, { recursive: true });
})().catch((e) => { console.error(e); process.exit(1); });
