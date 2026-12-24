// Dibuja las imagenes del repositorio con el kit de marca: banner del README, vista para redes,
// los 3 pilares, los iconos de las tablas y las capturas dentro de un telefono.
//
//   node marca/repositorio.js                 todo
//   node marca/repositorio.js banner social   solo esas (banner, social, pilares, iconos, capturas)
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
    sombra: '0 10px 26px rgba(16,38,63,.10)', etiqueta: `color:${COLOR.petroleo};background:#DDF6F2;border-color:#BFD6F0`, aro: COLOR.azul },
  oscuro: { fondo: `linear-gradient(135deg,${COLOR.tinta},#0B1A2C)`, logo: 'negativo', titulo: '#fff', texto: '#C9D6E4', tarjeta: '#17324F', borde: 'rgba(255,255,255,.10)',
    sombra: '0 10px 26px rgba(0,0,0,.25)', etiqueta: 'color:#BFF0EA;background:rgba(56,189,184,.16);border-color:rgba(56,189,184,.40)', aro: COLOR.turquesa },
};

const TEXTOS = {
  es: {
    lema: 'Extensiones de Chrome en Android, sin recortes',
    etiquetas: ['MV2 y MV3', 'uBlock Origin incluido', 'DNS seguro', 'Liviano', 'Código abierto'],
    pilares: [
      ['extension', 'Extensiones sin recortes', 'MV2 y MV3 desde un .zip o .crx, con menús y ventanas que caben en el teléfono.', ['MV2 y MV3', '.zip y .crx']],
      ['hoja', 'Liviano', 'Sin servicios de Google ni precarga de páginas. La memoria se queda para tus pestañas.', ['ungoogled-chromium', 'arm64']],
      ['escudo', 'Protegido desde el inicio', 'uBlock Origin incluido y DNS contra anuncios y malware a un toque.', ['uBlock Origin', 'DNS seguro']],
    ],
  },
  en: {
    lema: 'Chrome extensions on Android, no compromises',
    etiquetas: ['MV2 & MV3', 'uBlock Origin built in', 'Secure DNS', 'Lightweight', 'Open source'],
    pilares: [
      ['extension', 'Full extension support', 'MV2 and MV3 from a .zip or .crx, with menus and windows that fit your phone.', ['MV2 & MV3', '.zip & .crx']],
      ['hoja', 'Lightweight', 'No Google services and no page preloading. Memory stays with your tabs.', ['ungoogled-chromium', 'arm64']],
      ['escudo', 'Protected from day one', 'uBlock Origin built in, and DNS that blocks ads and malware one tap away.', ['uBlock Origin', 'Secure DNS']],
    ],
  },
};

// Globo con candado para el DNS seguro: no es una opcion del menu, asi que se dibuja aqui con el mismo trazo.
const DNS = `<g fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18.2,8.1A7.9,7.9 0 1,0 10.4,18.7"/><path d="M10.7,2.9c-4,4.4 -4.1,11.2 -0.3,15.8M10.7,2.9c1.4,1.5 2.3,3.3 2.7,5.2M3.4,8.1h14.8M3.4,13.4h6.4"/><path d="M15,14.8v-1.4a2.2,2.2 0 0,1 4.4,0v1.4"/></g>
<rect x="12.8" y="14.8" width="8.8" height="6.8" rx="1.7" fill="currentColor"/>`;

// Iconos de las tablas del README: nombre del archivo en docs/iconos -> icono del menu o de los pilares (o el dibujo).
const ICONOS = {
  bloqueador: 'pilares/escudo', devkit: 'menu/more_tools', peticiones: 'menu/customize', tienda: 'menu/downloads', dns: DNS,
  extensiones: 'menu/extensions', menu: 'menu/settings', oscuro: 'menu/dark_theme', pestanas: 'menu/tab_groups', borrar: 'menu/delete_data', buscar: 'menu/find', historial: 'menu/history',
};

// Capturas (marca/pantallas/) de la galeria del README, y las que van juntas en las guias.
const CAPTURAS = ['nav-ublock', 'nav-extensiones', 'nav-tienda', 'nav-dns', 'nav-menu', 'nav-oscuro', 'nav-pestanas', 'nav-buzon', 'devkit-red', 'devkit-rendimiento', 'devkit-sesion', 'tamper-dev'];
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

function banner(idioma, tema) {
  const t = TEMAS[tema]; const x = TEXTOS[idioma];
  return pagina(`<div class="b">${kiwi(786, 36, 430, 'color', t.aro)}<div class="t">${imagen(`03-imagotipo/svg/kiwi-nxt-horizontal-browser-${t.logo}.svg`, 'height:104px;display:block')}
    <p>${x.lema}</p>${etiquetas(x.etiquetas)}</div></div>`,
  `.b{position:relative;width:1280px;height:400px;overflow:hidden;border-radius:28px;background:${t.fondo}}.t{position:absolute;left:64px;top:0;bottom:0;width:660px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
   p{margin:24px 0 22px;font-size:26px;font-weight:500;color:${t.texto};white-space:nowrap}.etiquetas{display:flex;flex-wrap:wrap;gap:10px;max-width:600px}.etiquetas span{font-size:17px;padding:5px 16px;border:1px solid;border-radius:99px;${t.etiqueta}}`);
}

// La vista al compartir el enlace es una sola, asi que va en el idioma principal del repositorio.
function social() {
  const x = TEXTOS.en;
  return pagina(`<div class="b">${kiwi(622, 134, 580, 'blanco', '#fff')}<div class="t">${imagen('02-logotipo/svg/kiwi-nxt-logotipo-tinta.svg', 'height:74px;display:block')}
    <p>${x.lema}</p>${etiquetas(['MV2 & MV3', 'uBlock Origin', 'Open source'])}</div></div>`,
  `.b{position:relative;width:1280px;height:640px;overflow:hidden;background:${DEGRADADO}}.t{position:absolute;left:72px;top:0;bottom:0;width:540px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
   p{margin:34px 0 34px;font-size:50px;line-height:1.16;letter-spacing:-1px;font-weight:600;color:${COLOR.tinta}}.etiquetas{display:flex;gap:10px}.etiquetas span{font-size:20px;font-weight:500;padding:7px 18px;border-radius:99px;color:${COLOR.tinta};background:rgba(255,255,255,.34);white-space:nowrap}`);
}

function pilares(idioma, tema) {
  const t = TEMAS[tema];
  return pagina(`<div class="f">${TEXTOS[idioma].pilares.map(([icono, titulo, texto, e]) => `<div class="c"><header><div class="i">${imagen(`05-iconos/pilares/${icono}.svg`, 'width:34px;height:34px;filter:brightness(0) invert(1)')}</div><h3>${titulo}</h3></header><p>${texto}</p>${etiquetas(e)}</div>`).join('')}</div>`,
  `.f{display:flex;gap:24px;width:1280px;height:340px}.c{flex:1;display:flex;flex-direction:column;padding:28px;border:1px solid ${t.borde};border-radius:28px;background:${t.fondo}}header{display:flex;align-items:center;gap:18px;min-height:68px;margin-bottom:16px}
   .i{flex:none;width:62px;height:62px;border-radius:17px;background:${DEGRADADO};display:flex;align-items:center;justify-content:center}h3{margin:0;font-size:27px;line-height:1.18;font-weight:600;letter-spacing:-.4px;color:${t.titulo}}
   p{margin:0;flex:1;font-size:21.5px;line-height:1.45;color:${t.texto}}.etiquetas{display:flex;gap:8px;margin-top:14px}.etiquetas span{font-size:16px;padding:4px 13px;border:1px solid;border-radius:99px;${t.etiqueta}}`);
}

// Capturas en telefonos sobre el degradado: una sola cortada abajo (galeria del README) o varias enteras (guias).
const TELEFONO = `.b{position:relative;overflow:hidden;border-radius:36px;background:${DEGRADADO}}.tel{padding:12px;border-radius:52px;background:${COLOR.tinta};box-shadow:0 18px 44px rgba(16,38,63,.38)}.tel img{display:block;width:100%;border-radius:40px}`;
const pantalla = (nombre) => url(MARCA, 'pantallas', ['webp', 'png'].map((e) => `${nombre}.${e}`).find((a) => fs.existsSync(path.join(MARCA, 'pantallas', a))) || nombre);
const captura = (nombre) => pagina(`<div class="b"><div class="tel"><img src="${pantalla(nombre)}" alt=""></div></div>`, `${TELEFONO}.b{width:540px;height:760px}.tel{position:absolute;left:58px;top:52px;width:424px}`);
const hoja = (lista) => pagina(`<div class="b">${lista.map((n) => `<div class="tel"><img src="${pantalla(n)}" alt=""></div>`).join('')}</div>`, `${TELEFONO}.b{height:860px;display:flex;justify-content:center;align-items:center;gap:36px}.tel{width:384px}`);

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
    if (toca('banner')) await sacar(banner(idioma, tema), 1280, 400, 'marca/kiwi-nxt-banner' + fin);
    if (toca('pilares')) await sacar(pilares(idioma, tema), 1280, 340, 'docs/pilares' + fin);
  }
  // GitHub pide 1280x640 y menos de 1 MB.
  if (toca('social')) await sacar(social(), 1280, 640, 'marca/kiwi-nxt-social.png', 1);
  if (toca('iconos')) { fs.mkdirSync(path.join(RAIZ, 'docs/iconos'), { recursive: true }); for (const [n, rel] of Object.entries(ICONOS)) fs.writeFileSync(path.join(RAIZ, 'docs/iconos', n + '.svg'), iconoDeTabla(rel)); console.log('listo docs/iconos'); }
  if (toca('capturas')) {
    for (const n of CAPTURAS) await sacar(captura(n), 540, 760, `docs/capturas/${n}.webp`);
    for (const [n, lista] of Object.entries(HOJAS)) await sacar(hoja(lista), 40 + lista.length * 420, 860, `docs/capturas/${n}.webp`);
  }
  await navegador.close(); fs.rmSync(tmp, { recursive: true });
})().catch((e) => { console.error(e); process.exit(1); });
