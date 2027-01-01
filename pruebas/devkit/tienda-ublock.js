// Kiwi NXT Tienda: uBlock Origin desde el GitHub de su autor. GitHub es de mentira, pero el .zip es el
// de verdad (extensiones/ublock-origin.zip), y el resultado se compara con lo que arma el navegador.
const { RAIZ, TMP, ok, navegador, conElDedo, terminar, romper } = require('./util.js');
const fs = require('fs'); const crypto = require('crypto'); const { execFileSync } = require('child_process');
const EXT = RAIZ + '/extensiones/kiwi-tienda'; const UBO = 'bncimfmgabhhplnbdohifclfceoimpjo';
const python = (codigo, ...args) => execFileSync('python3', ['-I', '-c', codigo, ...args], { encoding: 'utf8' });
execFileSync('python3', [RAIZ + '/scripts/07-extensiones-incluidas.py', '--sacar', TMP + '/incluidas']);
// Otra versión del mismo .zip: cambia el manifest y, si se pide, un texto de un archivo.
const ORIGINAL = RAIZ + '/extensiones/ublock-origin.zip';
const variante = (destino, manifest, ...cambio) => { python(`
import json, sys, zipfile
de, a, m, ruta, viejo, nuevo = (sys.argv[1:] + ['', '', ''])[:6]
with zipfile.ZipFile(de) as z, zipfile.ZipFile(a, 'w', zipfile.ZIP_DEFLATED) as s:
    for i in z.infolist():
        d = z.read(i)
        if i.filename.endswith('/manifest.json') and i.filename.count('/') == 1: d = json.dumps({**json.loads(d), **json.loads(m)}).encode()
        if ruta and i.filename.endswith(ruta): assert viejo.encode() in d; d = d.replace(viejo.encode(), nuevo.encode())
        s.writestr(i, d)
`, ORIGINAL, `${TMP}/${destino}`, JSON.stringify(manifest), ...cambio); return fs.readFileSync(`${TMP}/${destino}`); };
const DEV = 'uBlock Origin development build';
const version = python("import json,sys,zipfile\nz=zipfile.ZipFile(sys.argv[1]);print(json.loads(z.read([n for n in z.namelist() if n.endswith('/manifest.json') and n.count('/')==1][0]))['version'])", ORIGINAL).trim();
const ZIPS = {
  [version]: fs.readFileSync(ORIGINAL),
  '9.1.0': variante('a.zip', { version: '9.1.0' }),
  '9.1.1b2': variante('b.zip', { version: '9.1.1.2', name: DEV, update_url: 'https://otro.test/' }),
  '9.1.1b3': variante('c.zip', { version: '9.1.1.3', name: DEV }, 'js/vapi-background-ext.js', 'vAPI.Net', 'vAPI.Red'),
  '9.1.1rc1': variante('d.zip', { version: '9.1.1.101', name: 'Otra cosa' }),
};
const sha = (b) => 'sha256:' + crypto.createHash('sha256').update(b).digest('hex');
const release = (nombre, mas = {}, archivo = {}) => ({ tag_name: nombre, draft: false, prerelease: /[a-z]/.test(nombre), assets: [
  { name: `uBlock0_${nombre}.firefox.signed.xpi`, digest: 'sha256:0' }, { name: `uBlock0_${nombre}.chromium.zip`, digest: sha(ZIPS[nombre] || Buffer.from('')), ...archivo }], ...mas });

(async () => {
  const ctx = await navegador(EXT, { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, acceptDownloads: true }, ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND']);
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 20000 });
  await sw.evaluate((id) => {
    self.pedidos = [];
    self.fetch = async (url) => { self.pedidos.push(String(url)); return self.github ? Response.json(self.github) : new Response('{}', { status: 403 }); };
    chrome.management.getAll = async () => [{ id, name: 'uBlock Origin', version: self.tengo, type: 'extension', enabled: true }];
  }, UBO);
  const pop = await ctx.newPage(); const errores = []; pop.on('pageerror', (e) => errores.push(String(e)));
  const abrir = async () => {
    await pop.goto(new URL('popup.html', sw.url()).href);
    await pop.evaluate((zips) => {
      const real = self.fetch; self.bajadas = [];
      self.fetch = async (url, o) => {
        if (!String(url).startsWith('https://')) return real(url, o);
        self.bajadas.push(url);
        if (self.sinRed) throw new TypeError('Failed to fetch');
        const b64 = zips[/download\/([^/]+)\//.exec(url)[1]];
        return b64 ? new Response(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))) : new Response('', { status: 404 });
      };
      chrome.tabs.create = async ({ url }) => { self.abierta = url; };
    }, Object.fromEntries(Object.entries(ZIPS).map(([n, b]) => [n, b.toString('base64')])));
  };
  const mirar = () => pop.evaluate(() => ({ resumen: document.getElementById('resumen').textContent, texto: document.querySelector('.ublock small').textContent, aviso: document.querySelector('.ublock .aviso').textContent,
    botones: [...document.querySelectorAll('.ublock .botones button')].map((b) => b.textContent), casilla: document.querySelector('.ublock input')?.checked, ancho: document.documentElement.scrollWidth <= innerWidth }));
  const revisar = async (tengo, github) => {
    await sw.evaluate(([t, g]) => { self.tengo = t; self.github = g; }, [tengo, github]);
    await abrir(); await pop.locator('#actualizaciones').tap(); await pop.waitForSelector('.ublock'); return mirar();
  };
  const tocar = (t) => pop.locator('.ublock button', { hasText: t }).tap();
  const termino = async () => { await pop.waitForFunction(() => { const t = document.querySelector('.ublock .aviso').textContent; return t && !t.startsWith('Bajando'); }, null, { timeout: 30000 }); return mirar(); };
  const bajar = async (t, como) => { const [d] = await Promise.all([pop.waitForEvent('download', { timeout: 30000 }), tocar(t)]); await d.saveAs(`${TMP}/${como}`); return d.suggestedFilename(); };
  const leer = (f) => JSON.parse(python("import base64,json,sys,zipfile,hashlib\nz=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None\nprint(json.dumps({'m':json.loads(z.read('manifest.json')),'h':{n:hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist()}}))", `${TMP}/${f}`));
  const TODAS = [release('9.1.1b2'), release('9.1.0'), release(version), release('9.0.9b9')];

  await abrir();
  ok((await sw.evaluate(() => self.pedidos.length)) === 0, '1) abrir el menú no le pregunta nada a GitHub');
  let x = await revisar(version, TODAS);
  ok(x.texto === `Tienes la ${version}. En GitHub está la 9.1.0.` && x.botones.join() === 'Actualizar a la 9.1.0' && /uBlock Origin tiene una versión nueva/.test(x.resumen), '2) ofrece la estable más nueva');
  ok(x.casilla === false && /de prueba/.test(await pop.locator('.ublock label').innerText()), '3) las preliminares vienen apagadas, con su advertencia');
  const pedidos = await sw.evaluate(() => self.pedidos.splice(0));
  ok(pedidos.length === 1 && pedidos[0].startsWith('https://api.github.com/repos/gorhill/uBlock/releases') && !pedidos[0].includes(version), '4) pregunta una vez, al GitHub de su autor, y no dice qué versión tienes');
  await pop.locator('.ublock input').tap(); x = await mirar();
  ok(x.botones.join('|') === 'Actualizar a la 9.1.0|Probar la 9.1.1b2, preliminar' && x.ancho, '5) al encenderlas salen las dos, y cabe en 360 px');
  if (process.env.CAPTURA) await pop.screenshot({ path: process.env.CAPTURA, fullPage: true });
  await conElDedo(pop);
  ok((await pop.$$eval('.ublock button, .ublock label', (n) => n.map((b) => b.getBoundingClientRect().height))).every((h) => h >= 44), '6) los botones se pueden tocar con el dedo');

  const nombre = await bajar('Probar', 'prelim.zip'); x = await termino();
  ok(nombre === 'uBlock-para-Kiwi-NXT-9.1.1b2.zip' && /^Listo/.test(x.aviso) && /advertencia/.test(x.aviso), '7) guarda el .zip y dice cómo instalarlo');
  const p = leer('prelim.zip'); const incluida = (r) => crypto.createHash('sha256').update(fs.readFileSync(`${TMP}/incluidas/${UBO}/${r}`)).digest('hex');
  const id = [...crypto.createHash('sha256').update(Buffer.from(p.m.key, 'base64')).digest('hex').slice(0, 32)].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
  ok(id === UBO && p.m.version === '9.1.1.2' && !p.m.update_url && p.m.permissions.includes('dns'), '8) lleva la identidad del incluido: conserva filtros y ajustes');
  ok(['js/contentscript.js', 'js/vapi-background-ext.js', 'js/vapi-background-dns.js', 'KIWI-NXT-NOTICE.txt'].every((r) => p.h[r] === incluida(r)), '9) y los cambios de Kiwi NXT, iguales a los del incluido');
  await pop.locator('.aviso button').tap();
  ok(await pop.evaluate(() => self.abierta) === 'chrome://extensions/', '10) el botón abre Extensiones');
  x = await revisar(version, TODAS);
  ok(x.casilla === true, '11) recuerda que quieres ver las preliminares');

  // Ya en una preliminar
  x = await revisar('9.1.1.2', TODAS);
  ok(/Al día|preliminar/.test(x.texto) && x.texto.startsWith('Tienes la 9.1.1b2, que es preliminar.') && !x.botones.length && /No hay una preliminar más nueva/.test(x.texto), '12) con la 9.1.1b2 puesta: dice su nombre de GitHub y que no hay otra');
  await pop.locator('.ublock input').tap(); x = await mirar();
  ok(x.botones.join() === 'Volver a la 9.1.0', '13) al apagar las preliminares ofrece volver a la estable');
  x = await revisar('9.1.1.2', [release(version)]); await bajar('Volver', 'misma.zip');
  const q = leer('misma.zip'); const dir = `${TMP}/incluidas/${UBO}`;
  const suyos = fs.readdirSync(dir, { recursive: true }).filter((r) => fs.statSync(`${dir}/${r}`).isFile());
  const distintos = [...new Set([...suyos, ...Object.keys(q.h)])].filter((r) => !suyos.includes(r) || (r !== 'manifest.json' && q.h[r] !== incluida(r)));
  const enOrden = (o) => JSON.stringify(o, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
  if (enOrden(q.m) !== enOrden(JSON.parse(fs.readFileSync(`${dir}/manifest.json`, 'utf8')))) distintos.push('manifest.json');
  ok(!distintos.length, `14) la misma versión del incluido sale con los mismos ${suyos.length} archivos${distintos.length ? ': ' + distintos.slice(0, 3) : ''}`);
  x = await revisar('9.1.1.2', [release('9.1.2', {}, { digest: 'sha256:1' })]);
  ok(x.botones.join() === 'Actualizar a la 9.1.2', '15) cuando sale la estable siguiente, la ofrece');

  // Lo que no debe pasar
  x = await revisar('9.1.0', TODAS); ok(/^Al día: 9\.1\.0/.test(x.texto) && !x.botones.length && x.resumen === 'No hay actualizaciones.', '16) al día: sin botones');
  x = await revisar(version, null); ok(/GitHub no contestó/.test(x.texto) && !x.botones.length && /Faltó revisar/.test(x.resumen), '17) si GitHub no contesta lo dice');
  x = await revisar(version, [release('9.1.0', { prerelease: true }), release(version)]);
  ok(!x.botones.length, '18) una que su autor marca como preliminar no se ofrece como estable');
  x = await revisar(version, [release('9.5.0', { draft: true }), release('9.4.0', {}, { digest: null }), release('../../x/9.3.0'), { tag_name: '9.2.0', assets: [] }, release(version)]);
  ok(/^Al día/.test(x.texto), '19) no ofrece borradores, versiones sin archivo o sin huella, ni nombres raros');
  let hubo = 0; pop.on('download', () => { hubo++; });
  const malo = async (n, github, boton) => { await revisar(version, github); await tocar(boton || 'Actualizar'); const r = await termino(); await pop.waitForTimeout(200); return r.aviso; };
  ok(/no es el que publicó su autor/.test(await malo(1, [release('9.1.0', {}, { digest: sha(Buffer.from('otro')) })])) && !hubo, '20) si la huella no coincide, no guarda nada');
  ok(/GitHub contestó 404/.test(await malo(2, [release('9.7.0')])) && !hubo, '21) si el archivo ya no está, lo dice');
  await sw.evaluate(() => chrome.storage.local.set({ preliminares: true }));
  ok(/no es la versión de uBlock Origin/.test(await malo(3, [release('9.1.1rc1'), release(version)], 'Probar')) && !hubo, '22) si el .zip trae otra extensión, no guarda nada');
  const a = await malo(4, [release('9.1.1b3'), release(version)], 'Probar');
  ok(/no acepta estas mejoras de Kiwi NXT: descubrir rastreadores disfrazados\. Funcionará sin ellas/.test(a) && !hubo, '23) si una mejora no entra, avisa antes de guardar');
  await bajar('Bajar sin esas mejoras', 'sin.zip'); const s = leer('sin.zip');
  ok(!s.m.permissions.includes('dns') && !s.h['js/vapi-background-dns.js'] && s.h['js/contentscript.js'] === incluida('js/contentscript.js'), '24) y la guarda sin esa mejora ni su permiso, pero con la otra');
  await revisar(version, TODAS); await pop.evaluate(() => { self.sinRed = true; }); await tocar('Actualizar'); x = await termino();
  ok(/Mira tu conexión/.test(x.aviso) && await pop.locator('.ublock .botones button').first().isEnabled(), '25) sin conexión lo dice y deja volver a tocar');
  ok(!errores.length, `26) sin errores en el menú${errores.length ? ': ' + errores[0] : ''}`);
  await ctx.close(); terminar('tienda-ublock');
})().catch(romper);
