// Baja uBlock Origin del GitHub de su autor y lo deja listo para Kiwi NXT: con la misma identidad del que
// viene incluido (así conserva filtros y ajustes) y con los cambios de Kiwi NXT. Lo que se le pone está en
// ublock.json, que sale de las mismas piezas que usa el navegador (scripts/07-extensiones-incluidas.py).
const MAXIMO = 40 * 1024 * 1024; // más grande que esto no es uBlock Origin
const ESPERA = 180000;
const texto = (bytes) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
const bytesDe = (t) => new TextEncoder().encode(t);
// Un error que se le puede enseñar a la persona.
const fallo = (paraTi) => Object.assign(new Error(paraTi), { paraTi });

export async function bajarUblock({ nombre, huella }) {
  const respuesta = await fetch(`https://github.com/gorhill/uBlock/releases/download/${nombre}/uBlock0_${nombre}.chromium.zip`,
    { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(ESPERA) });
  if (!respuesta.ok) throw fallo(`GitHub contestó ${respuesta.status}.`);
  if (Number(respuesta.headers.get('content-length')) > MAXIMO) throw fallo('El archivo es demasiado grande.');
  const datos = new Uint8Array(await respuesta.arrayBuffer());
  if (datos.length > MAXIMO) throw fallo('El archivo es demasiado grande.');
  // GitHub publica la huella de cada archivo. Si no coincide, llegó dañado o cambiado.
  const suya = [...new Uint8Array(await crypto.subtle.digest('SHA-256', datos))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (huella !== `sha256:${suya}`) throw fallo('El archivo no es el que publicó su autor.');
  return datos;
}

// --- .zip: solo lo que hace falta. Lo que no cambia se copia tal cual, sin descomprimirlo. ---
const TABLA = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = (b) => { let c = ~0; for (const x of b) c = TABLA[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const pasar = async (bytes, por) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(por)).arrayBuffer());
const vista = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

function leerZip(zip) {
  const v = vista(zip);
  let fin = zip.length - 22;
  while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw fallo('El archivo está dañado.');
  const entradas = new Map();
  let p = v.getUint32(fin + 16, true);
  for (let n = v.getUint16(fin + 10, true); n > 0; n--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw fallo('El archivo está dañado.');
    const largo = v.getUint16(p + 28, true); const extra = v.getUint16(p + 30, true); const nota = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const inicio = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const ruta = texto(zip.subarray(p + 46, p + 46 + largo));
    if (entradas.has(ruta)) throw fallo('El archivo está dañado.');
    entradas.set(ruta, { metodo: v.getUint16(p + 10, true), crc: v.getUint32(p + 16, true), tamano: v.getUint32(p + 24, true), datos: zip.subarray(inicio, inicio + v.getUint32(p + 20, true)) });
    p += 46 + largo + extra + nota;
  }
  return entradas;
}

async function abrir({ metodo, datos, crc, tamano }) {
  const bytes = metodo === 8 ? await pasar(datos, new DecompressionStream('deflate-raw')) : datos;
  if (bytes.length !== tamano || crc32(bytes) !== crc) throw fallo('El archivo está dañado.');
  return bytes;
}
const cerrar = async (bytes) => ({ metodo: 8, crc: crc32(bytes), tamano: bytes.length, datos: await pasar(bytes, new CompressionStream('deflate-raw')) });

function escribirZip(entradas) {
  const partes = []; const indice = []; let lugar = 0;
  for (const [ruta, e] of entradas) {
    const nombre = bytesDe(ruta);
    const local = new Uint8Array(30); const central = new Uint8Array(46);
    const [l, c] = [vista(local), vista(central)];
    l.setUint32(0, 0x04034b50, true); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true);
    for (const [d, en] of [[l, 4], [c, 6]]) { // lo mismo en los dos sitios; fecha fija: 1 de enero de 1980
      d.setUint16(en, 20, true); d.setUint16(en + 2, 0x800, true); d.setUint16(en + 4, e.metodo, true); d.setUint16(en + 8, 0x21, true);
      d.setUint32(en + 10, e.crc, true); d.setUint32(en + 14, e.datos.length, true); d.setUint32(en + 18, e.tamano, true); d.setUint16(en + 22, nombre.length, true);
    }
    c.setUint32(42, lugar, true);
    partes.push(local, nombre, e.datos); indice.push(central, nombre);
    lugar += 30 + nombre.length + e.datos.length;
  }
  const fin = new Uint8Array(22); const f = vista(fin);
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, entradas.size, true); f.setUint16(10, entradas.size, true);
  f.setUint32(12, indice.reduce((s, x) => s + x.length, 0), true); f.setUint32(16, lugar, true);
  return new Blob([...partes, ...indice, fin], { type: 'application/zip' });
}

// --- Cambios en formato diff. Cada trozo tiene que entrar exacto y en un solo sitio, o no se aplica nada. ---
export function aplicar(parche, archivos) {
  const nuevos = new Map();
  for (const parte of parche.split(/^(?=--- (?:a\/|\/dev\/null))/m).slice(1)) {
    const [de, a] = parte.split('\n', 2);
    const ruta = /^\+\+\+ b\/(\S+)/.exec(a)[1];
    const esNuevo = de.startsWith('--- /dev/null');
    if (esNuevo === archivos.has(ruta)) return null;
    let lineas = esNuevo ? [] : archivos.get(ruta).split('\n');
    let corrido = 0; let desde = 0;
    for (const trozo of parte.split(/^(?=@@ )/m).slice(1)) {
      const [cabeza, ...resto] = trozo.split('\n');
      const [, inicio, antes = 1, despues = 1] = /^@@ -(\d+)(?:,(\d+))? \+\d+(?:,(\d+))? @@/.exec(cabeza);
      const viejas = []; const nuevas = [];
      for (const linea of resto) {
        if (viejas.length >= antes && nuevas.length >= despues) break;
        if (linea[0] !== '+') viejas.push(linea.slice(1));
        if (linea[0] !== '-') nuevas.push(linea.slice(1));
      }
      if (esNuevo) { lineas = [...nuevas, '']; continue; }
      const entra = (i) => i >= desde && viejas.every((x, j) => lineas[i + j] === x);
      const ideal = inicio - 1 + corrido;
      const sitios = entra(ideal) ? [ideal] : lineas.keys().filter(entra).toArray();
      if (sitios.length !== 1) return null;
      lineas.splice(sitios[0], viejas.length, ...nuevas);
      desde = sitios[0] + nuevas.length;
      corrido = sitios[0] - inicio + 1 + nuevas.length - viejas.length;
    }
    nuevos.set(ruta, lineas.join('\n'));
  }
  return nuevos;
}

// Devuelve el .zip para Kiwi NXT y qué cambios no entraron en esta versión.
export async function preparar(bajado, { version }) {
  const piezas = await (await fetch('ublock.json')).json();
  let entradas = leerZip(bajado);
  // Su zip trae todo dentro de una carpeta: se quita.
  const raiz = [...entradas.keys()].find((r) => /^(?:[^/]+\/)?manifest\.json$/.test(r))?.slice(0, -'manifest.json'.length);
  if (raiz === undefined) throw fallo('El archivo no es uBlock Origin.');
  entradas = new Map([...entradas].filter(([r]) => r.startsWith(raiz) && !r.endsWith('/')).map(([r, e]) => [r.slice(raiz.length), e]));
  const manifest = JSON.parse(texto(await abrir(entradas.get('manifest.json'))));
  if (manifest.manifest_version !== 2 || !/^uBlock Origin( development build)?$/.test(manifest.name) || manifest.version !== version) throw fallo('El archivo no es la versión de uBlock Origin que se pidió.');

  const faltan = [];
  const cambiados = new Map();
  for (const [nombre, parche] of Object.entries(piezas.cambios)) {
    const rutas = [...parche.matchAll(/^\+\+\+ b\/(\S+)/gm)].map((m) => m[1]).filter((r) => entradas.has(r));
    const archivos = new Map(await Promise.all(rutas.map(async (r) => [r, cambiados.get(r) ?? texto(await abrir(entradas.get(r)))])));
    const nuevos = aplicar(parche, archivos);
    if (!nuevos) { faltan.push(nombre); continue; }
    for (const [ruta, t] of nuevos) cambiados.set(ruta, t);
  }
  // Los permisos son para esos cambios: si no entró el que los usa, no se piden.
  const permisos = piezas.permisos.filter((p) => !manifest.permissions.includes(p)
    && Object.entries(piezas.cambios).some(([nombre, parche]) => !faltan.includes(nombre) && parche.includes(`.${p}.`)));
  manifest.permissions.push(...permisos);
  manifest.key = piezas.key;
  delete manifest.update_url;
  cambiados.set('manifest.json', JSON.stringify(manifest, null, 2) + '\n');
  for (const [ruta, t] of Object.entries(piezas.agregar)) cambiados.set(ruta, t);
  for (const [ruta, t] of cambiados) entradas.set(ruta, await cerrar(bytesDe(t)));
  return { zip: escribirZip(entradas), faltan };
}

export function guardar(zip, nombre) {
  const url = URL.createObjectURL(zip);
  const enlace = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
