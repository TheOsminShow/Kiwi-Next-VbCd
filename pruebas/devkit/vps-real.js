// Lo que hace el guion del VPS, con los programas de verdad: Caddy, Xray y mihomo. No entra a internet.
// No va en correr.sh porque hay que bajarlos aparte. Las rutas van en CADDY (puede haber varias, con comas), XRAY y MIHOMO:
//   CADDY=/ruta/caddy XRAY=/ruta/xray MIHOMO=/ruta/mihomo node vps-real.js
// Usa "unshare" para darles un /etc/hosts propio: salida.test, sitio.test e isp.test son 127.0.0.2, que aquí
// hace de internet, y dentro.test es 127.0.0.1, que hace de red interna del VPS.
const { TMP, ok, terminar, romper, RAIZ } = require('./util.js');
const { abrir } = require('./proxy-util.js');
const { crear, certificado, escuchar, puertoCerrado } = require('./proxies.js');
const { spawn, execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path'); const net = require('net'); const tls = require('tls'); const http = require('http'); const http2 = require('http2');
const { CADDY = '', XRAY, MIHOMO } = process.env; const FUERA = '127.0.0.2'; const procesos = [];
const dormir = (ms) => new Promise((r) => { setTimeout(r, ms); });
const modulo = (n) => import(`file://${RAIZ}/extensiones/kiwi-proxy/${n}.js`);

function andar(programa, args, mas = {}) {
  const p = spawn('unshare', ['-rm', 'sh', '-c', `mount --bind "${TMP}/hosts" /etc/hosts && exec "$0" "$@"`, programa, ...args], { env: { PATH: process.env.PATH, HOME: TMP, ...mas }, stdio: ['ignore', 'pipe', 'pipe'] });
  p.texto = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { p.texto += d; }); procesos.push(p); return p;
}
async function abierto(puerto, p) { for (let i = 0; i < 80; i++) { if (await new Promise((r) => { const s = net.connect(puerto, '127.0.0.1', () => { s.destroy(); r(true); }); s.on('error', () => r(false)); })) return; await dormir(100); } throw new Error(`no abrió el puerto ${puerto}: ${p.texto.slice(-600)}`); }
// Lo que contesta un socket ya unido con el destino.
const leerWeb = (s, host, limite = 6000) => new Promise((r) => { let t = ''; const fin = () => r((/<title>([^<]*)/.exec(t) || [, t.slice(0, 60)])[1]); s.on('data', (d) => { t += d; if (/<\/title>/.test(t)) fin(); }); s.on('close', fin); s.on('error', fin); setTimeout(fin, limite); s.write(`GET / HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`); });
const unDato = (s) => new Promise((r, no) => { s.once('data', r); s.once('error', no); s.once('close', () => no(new Error('cerrado'))); });

(async () => {
  if (!CADDY && !XRAY) { console.log('Falta CADDY o XRAY. Lee el principio de vps-real.js'); process.exit(2); }
  fs.writeFileSync(`${TMP}/hosts`, `127.0.0.1 localhost dentro.test\n${FUERA} salida.test sitio.test isp.test\n`);
  const pem = certificado(TMP); const v = await modulo('vps'); const visitas = [];
  const web = (nombre) => http.createServer((q, r) => { visitas.push(nombre); r.end(`<title>${nombre}</title>`); });
  const sitio = web('sitio'); const pSitio = await escuchar(sitio, 0, FUERA); const dentro = web('dentro'); const pDentro = await escuchar(dentro);
  const isp = { http: await crear('http', TMP, { ip: '198.51.100.1', usuario: 'ana', clave: 'c:1@x', en: FUERA }), socks5: await crear('socks5', TMP, { ip: '198.51.100.2', usuario: 'ana', clave: 'c:1@x', en: FUERA }), https: await crear('https', TMP, { ip: '198.51.100.3', usuario: 'ana', clave: 'c:1@x', en: FUERA }) };

  // ---- El puente ----
  const caddies = [];
  for (const [i, programa] of CADDY.split(',').filter(Boolean).entries()) {
    const d = v.datosHttps(); const puerto = await puertoCerrado(); const web80 = await puertoCerrado(); fs.mkdirSync(`${TMP}/www`, { recursive: true }); fs.writeFileSync(`${TMP}/www/index.html`, '<title>Notas del huerto</title>');
    // Cambia solo lo que depende del VPS: el puerto, el certificado, la carpeta, y que 127.0.0.2 cuente como internet.
    const texto = v.caddyfile(d, 'puente.test').replace('{\n', `{\n\thttp_port ${web80}\n\thttps_port ${puerto}\n`).replace(':443, puente.test {', `:${puerto}, puente.test:${puerto} {\n\ttls ${TMP}/cert.pem ${TMP}/llave.pem`).replace('acl {', `acl {\n\t\t\tallow ${FUERA}/32`).replace('/var/www/html', `${TMP}/www`);
    const archivo = `${TMP}/Caddyfile${i}`; fs.writeFileSync(archivo, texto); const p = andar(programa, ['run', '--config', archivo, '--adapter', 'caddyfile']); await abierto(puerto, p); const n = `Caddy ${i + 1}`;
    const llave = `Basic ${Buffer.from(`${d.usuario}:${d.clave}`).toString('base64')}`; caddies.push({ d, puerto, n, p });
    const tunel = async (destino, conLlave = true) => {
      const s = tls.connect({ host: '127.0.0.1', port: puerto, servername: 'puente.test', ca: pem.cert, checkServerIdentity: () => undefined, ALPNProtocols: ['http/1.1'] }); await new Promise((r, no) => { s.once('secureConnect', r); s.once('error', no); });
      s.write(`CONNECT ${destino} HTTP/1.1\r\nHost: ${destino}\r\n${conLlave ? `Proxy-Authorization: ${llave}\r\n` : ''}\r\n`); return { s, codigo: (await unDato(s)).toString().split(' ')[1] };
    };
    const a = await tunel(`sitio.test:${pSitio}`); const t = a.codigo === '200' ? await leerWeb(a.s, 'sitio.test') : ''; ok(t === 'sitio', `${n}: con la clave lleva a internet (${a.codigo} ${t})`);
    visitas.length = 0; const b = await tunel(`dentro.test:${pDentro}`); const c = await tunel(`127.0.0.1:${pDentro}`); const vacia = await tunel(`[::]:${pDentro}`); for (const x of [b, c, vacia]) if (x.codigo === '200') await leerWeb(x.s, 'dentro.test', 1500); ok(!visitas.length, `${n}: no deja entrar a la red interna del VPS, ni por nombre (${b.codigo} ${c.codigo} ${vacia.codigo})`); ok(await new Promise((r) => { const s = net.connect(2019, '127.0.0.1', () => { s.destroy(); r(false); }); s.on('error', () => r(true)); }), `${n}: su panel interno está apagado`);
    const e = await tunel(`sitio.test:${pSitio}`, false); ok(!['200', '407'].includes(e.codigo), `${n}: sin la clave no dice que es un proxy (${e.codigo})`);
    // El proxy comprado, por dentro: lo mismo que hace el navegador con [https://puente socks5://comprado].
    const f = await tunel(`isp.test:${isp.http.puerto}`); f.s.write(`CONNECT tienda.test:80 HTTP/1.1\r\nHost: tienda.test:80\r\nProxy-Authorization: Basic ${Buffer.from('ana:c:1@x').toString('base64')}\r\n\r\n`); const g = (await unDato(f.s)).toString().split(' ')[1]; const h = await leerWeb(f.s, 'tienda.test'); ok(h === 'por 198.51.100.1', `${n}: detrás va un proxy HTTP comprado (${g} ${h})`);
    const j = await tunel(`isp.test:${isp.socks5.puerto}`); j.s.write(Buffer.from([5, 1, 2])); await unDato(j.s); j.s.write(Buffer.from([1, 3, ...Buffer.from('ana'), 5, ...Buffer.from('c:1@x')])); await unDato(j.s); j.s.write(Buffer.from([5, 1, 0, 3, 11, ...Buffer.from('tienda.test'), 0, 80])); await unDato(j.s); const k = await leerWeb(j.s, 'tienda.test'); ok(k === 'por 198.51.100.2', `${n}: y un SOCKS5 con contraseña (${k})`);
  }

  // ---- REALITY ----
  if (XRAY) {
    // El sitio que se imita: TLS 1.3 y HTTP/2, como los de verdad.
    const imitado = http2.createSecureServer({ ...pem, allowHTTP1: true, minVersion: 'TLSv1.3' }, (q, r) => { r.end('<title>sitio imitado</title>'); }); const pImitado = await escuchar(imitado);
    const base = { ...await v.datosReality(), ip: '127.0.0.1' }; const pares = execFileSync(XRAY, ['x25519', '-i', base.privada], { encoding: 'utf8' }); ok(pares.includes(base.publica), 'Xray: la llave pública es la de la privada');
    for (const [nombre, salida, espera] of [['con la IP del VPS', null, 'sitio'], ['por un HTTP comprado', { tipo: 'http', host: 'isp.test', puerto: isp.http.puerto, usuario: 'ana', clave: 'c:1@x' }, 'por 198.51.100.1'], ['por un SOCKS5 comprado', { tipo: 'socks5', host: 'isp.test', puerto: isp.socks5.puerto, usuario: 'ana', clave: 'c:1@x' }, 'por 198.51.100.2']]) {
      const puerto = await puertoCerrado(); const c = v.configXray(base, salida); const entrada = c.inbounds[0]; entrada.port = puerto; entrada.streamSettings.realitySettings.target = `127.0.0.1:${pImitado}`;
      c.routing.rules.unshift({ type: 'field', ip: [`${FUERA}/32`], network: 'tcp', outboundTag: c.outbounds[0].tag }); if (!salida) c.outbounds[0].settings = { firewall: [{ action: 'allow', ip: [`${FUERA}/32`] }] };
      const archivo = `${TMP}/x${puerto}.json`; fs.writeFileSync(archivo, JSON.stringify(c)); const x = andar(XRAY, ['run', '-config', archivo]); await abierto(puerto, x);
      if (!salida) {
        const s = tls.connect({ host: '127.0.0.1', port: puerto, servername: base.sni, rejectUnauthorized: false, ALPNProtocols: ['h2', 'http/1.1'] }); await new Promise((r, no) => { s.once('secureConnect', r); s.once('error', no); });
        ok(s.getPeerCertificate().raw.equals(Buffer.from(pem.cert.toString().replace(/-----[^-]+-----|\s/g, ''), 'base64')) && s.alpnProtocol === 'h2', 'Xray: quien lo visita ve el certificado del sitio que se imita'); s.destroy();
      }
      if (!MIHOMO) { ok(!/failed|panic/i.test(x.texto), `Xray ${nombre}: arranca`); continue; }
      // mihomo con el archivo de FlClash tal cual, y con el enlace de v2rayNG.
      for (const forma of salida ? ['archivo'] : ['archivo', 'enlace', 'enlace en Xray']) {
        const carpeta = `${TMP}/m${puerto}${forma}`; fs.mkdirSync(carpeta); const local = await puertoCerrado(); let y = v.yamlMihomo(base).replace('mixed-port: 7890', `mixed-port: ${local}`).replace('port: 443', `port: ${puerto}`).replace('- IP-CIDR,10.', '- DOMAIN-SUFFIX,test,Salida\n  - IP-CIDR,10.');
        if (forma === 'enlace') { fs.writeFileSync(`${carpeta}/enlace.txt`, v.enlaceVless(base).replace(':443?', `:${puerto}?`)); y = `mixed-port: ${local}\nmode: rule\nproxy-providers:\n  yo:\n    type: file\n    path: ./enlace.txt\nproxy-groups:\n  - {name: Salida, type: select, use: [yo]}\nrules:\n  - MATCH,Salida\n`; }
        fs.writeFileSync(`${carpeta}/config.yaml`, y); let m;
        if (forma === 'enlace en Xray') { // v2rayNG hace esto con el enlace
          const u = new URL(v.enlaceVless(base).replace('vless:', 'http:')); const q = (n) => u.searchParams.get(n);
          fs.writeFileSync(`${carpeta}/c.json`, JSON.stringify({ log: { loglevel: 'warning' }, inbounds: [{ listen: '127.0.0.1', port: local, protocol: 'http' }], outbounds: [{ protocol: 'vless', settings: { address: u.hostname, port: puerto, id: u.username, flow: q('flow'), encryption: q('encryption') }, streamSettings: { network: q('type'), security: q('security'), realitySettings: { serverName: q('sni'), fingerprint: q('fp'), publicKey: q('pbk'), shortId: q('sid') } } }] })); m = andar(XRAY, ['run', '-config', `${carpeta}/c.json`]);
        } else m = andar(MIHOMO, ['-d', carpeta]); await abierto(local, m);
        const pedir = (host, p) => new Promise((r) => { const s = net.connect(local, '127.0.0.1', () => leerWebPor(s, host, p).then(r)); s.on('error', () => r('error')); });
        const leerWebPor = async (s, host, p) => { s.write(`CONNECT ${host}:${p} HTTP/1.1\r\nHost: ${host}:${p}\r\n\r\n`); try { await unDato(s); } catch (e) { return 'cerrado'; } return leerWeb(s, host, 4000); };
        const t = await pedir('sitio.test', salida ? 80 : pSitio); ok(t === espera, `Xray ${nombre}, con el ${forma}: llega (${t})${t === espera ? '' : ` ${x.texto.slice(-500)} ${m.texto.slice(-500)}`}`);
        visitas.length = 0; await pedir('dentro.test', pDentro); ok(!visitas.length, `Xray ${nombre}, con el ${forma}: no entra a la red interna`);
        m.kill();
      }
      x.kill();
    }
    imitado.close();
  }

  // ---- La extensión con cada Caddy ----
  if (caddies.length) {
    const x = await abrir({ masMapa: () => caddies.map(({ puerto }, i) => `MAP puente${i}.test:443 127.0.0.1:${puerto}`) }); const { pg, page, S, guardar, pedir } = x;
    const caminoDe = (r) => r && r.map((q) => (q.ok ? `ok ${q.ip}` : q.error || q.codigo)).join();
    for (const [i, { d, n }] of caddies.entries()) {
      const puente = { ...S('puente', 'https', 443), ...v.servidorDeVps({ ...d, dominio: `puente${i}.test` }) };
      await guardar({ servidores: [puente] }); const mira = await pedir('mirar-vps', { host: `puente${i}.test` }); ok(v.leerVps('https', mira).listo, `${n}: Comprobar dice que está listo (${JSON.stringify(mira)})`);
      const r = await pedir('conectar', { id: 's:puente' }); let t = ''; try { await page.goto(`http://sitio.test:${pSitio}/`, { timeout: 8000 }); t = await page.title(); } catch (e) { t = e.message.slice(0, 90); }
      ok(t === 'sitio', `${n}: el navegador sale por él con lo que pone la guía (${t}; ${caminoDe(Array.isArray(r) ? r : null) || JSON.stringify(r).slice(0, 200)})`); await pedir('desconectar');
    }
    for (const c of caddies) c.p.kill();
    await x.pg.close(); await x.ctx.close(); for (const p of Object.values(x.P)) p.cerrar(); void pg;
  }
  for (const p of procesos) p.kill(); for (const p of Object.values(isp)) p.cerrar(); sitio.close(); dentro.close();
  terminar('vps-real');
})().catch((e) => { for (const p of procesos) { p.kill(); if (p.texto) console.error(p.texto.slice(-400)); } romper(e); });
