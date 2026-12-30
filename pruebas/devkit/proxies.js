// Proxies de mentira para las pruebas: HTTP, HTTPS, SOCKS4 y SOCKS5, con o sin usuario. Cada uno
// lleva cualquier sitio a su propio servidor, que contesta como la página de prueba de Cloudflare con
// la IP y el país de ese proxy: así se sabe por cuál salió cada pedido.
const net = require('net'); const tls = require('tls'); const http = require('http'); const https = require('https');
const { execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');

function certificado(carpeta) {
  const [llave, cert] = ['llave.pem', 'cert.pem'].map((n) => path.join(carpeta, n));
  if (!fs.existsSync(cert)) execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1', '-keyout', llave, '-out', cert], { stdio: 'ignore' });
  return { key: fs.readFileSync(llave), cert: fs.readFileSync(cert) };
}
const escuchar = (servidor, puerto = 0, en = '127.0.0.1') => new Promise((r) => { servidor.listen(puerto, en, () => r(servidor.address().port)); });

// opciones: { ip, pais, usuario, clave, claves: { usuario: { clave, ip, pais } }, secreto, lento, relleno, en }
async function crear(tipo, carpeta, opciones = {}) {
  const pem = certificado(carpeta); const abiertas = new Set();
  const claves = opciones.claves || (opciones.usuario ? { [opciones.usuario]: { clave: opciones.clave, ip: opciones.ip, pais: opciones.pais } } : null);
  const p = { tipo, visitas: [], cabeceras: [], pedidas: 0, trozos: [], conexiones: 0 };
  const pagina = (quien) => (q, r) => {
    p.visitas.push(`${q.headers.host}${q.url.split('?')[0]}`); p.cabeceras.push(q.headers);
    if (q.url.startsWith('/cdn-cgi/trace')) { setTimeout(() => { r.setHeader('content-type', 'text/plain'); r.end(`fl=1\nip=${quien.ip}\nts=1\nloc=${quien.pais}\n`); }, opciones.lento || 0); return; }
    r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(`<title>por ${quien.ip}</title>${' '.repeat(opciones.relleno || 0)}`);
  };
  const fines = new Map();
  const fin = async (quien) => {
    if (!fines.has(quien)) { const web = http.createServer(pagina(quien)); const seguro = https.createServer(pem, pagina(quien)); fines.set(quien, { 80: await escuchar(web), 443: await escuchar(seguro), cerrar: () => { web.close(); web.closeAllConnections(); seguro.close(); seguro.closeAllConnections(); } }); }
    return fines.get(quien);
  };
  const vigilar = (s) => { abiertas.add(s); s.on('close', () => abiertas.delete(s)); s.on('error', () => s.destroy()); };
  const unir = (a, b, resto) => { vigilar(b); if (resto && resto.length) b.write(resto); a.pipe(b); b.pipe(a); a.on('close', () => b.destroy()); b.on('close', () => a.destroy()); };
  // Otro proxy de estas pruebas (para las cadenas) se alcanza de verdad; lo demás va al servidor propio.
  const destino = async (host, puerto, quien) => (host === '127.0.0.1' ? net.connect(puerto, host) : net.connect((await fin(quien))[puerto === 443 ? 443 : 80], '127.0.0.1'));
  const base = { ip: opciones.ip || '203.0.113.1', pais: opciones.pais || 'US' };
  const quienEs = (usuario, clave) => { if (!claves) return base; const c = Object.hasOwn(claves, usuario) && claves[usuario]; if (c && !c.ip) Object.assign(c, base); return c && c.clave === clave ? c : null; };

  const atenderHttp = (s) => {
    let junto = Buffer.alloc(0);
    const leer = async (d) => {
      if (!junto.length) p.trozos.length = 0;
      p.trozos.push(d.toString('latin1')); junto = Buffer.concat([junto, d]);
      const i = junto.indexOf('\r\n\r\n'); if (i < 0) return;
      const cabeza = junto.subarray(0, i).toString('latin1'); const resto = junto.subarray(i + 4); junto = Buffer.alloc(0);
      const [metodo, a] = cabeza.split(' '); const basica = (/^proxy-authorization: basic (.+)$/im.exec(cabeza) || [])[1];
      const [u, ...c] = Buffer.from(basica || '', 'base64').toString().split(':'); const quien = quienEs(u, c.join(':'));
      const url = metodo === 'CONNECT' ? null : new URL(a.startsWith('/') ? `http://yo${a}` : a);
      const host = url ? url.hostname : a.replace(/:\d+$/, ''); const puerto = url ? Number(url.port || 80) : Number(a.split(':').at(-1));
      if (!quien) {
        // probe_resistance de Caddy: sin la clave es una web cualquiera, menos en el dominio secreto.
        if (opciones.secreto && host !== opciones.secreto) { s.write('HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\n\r\n'); return; }
        p.pedidas++; s.write('HTTP/1.1 407 Proxy Authentication Required\r\nProxy-Authenticate: Basic realm="proxy"\r\nContent-Length: 0\r\n\r\n'); return;
      }
      if (a.startsWith('/')) { s.end('HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n'); return; }
      p.conexiones++; s.off('data', leer); s.pause();
      const b = await destino(host, puerto, quien);
      if (metodo === 'CONNECT') { s.write('HTTP/1.1 200 OK\r\n\r\n'); unir(s, b, resto); } else unir(s, b, Buffer.concat([Buffer.from(cabeza.replace(a, url.pathname + url.search).replace(/^proxy-.*\r\n/gim, '') + '\r\n\r\n', 'latin1'), resto]));
      s.resume();
    };
    s.on('data', leer);
  };
  const atenderSocks = (s) => {
    let junto = Buffer.alloc(0); let paso = 'saludo'; let quien = claves ? null : base;
    const leer = async (d) => {
      junto = Buffer.concat([junto, d]);
      const usar = (n) => { const x = junto.subarray(0, n); junto = junto.subarray(n); return x; };
      if (tipo === 'socks4') {
        const i = junto.indexOf(0, 8); if (i < 0) return;
        if (junto[0] !== 4) { s.destroy(); return; }
        const puerto = junto.readUInt16BE(2); usar(i + 1); p.conexiones++; s.off('data', leer);
        s.write(Buffer.from([0, 0x5a, 0, 0, 0, 0, 0, 0])); unir(s, await destino('sitio', puerto, base), junto); return;
      }
      if (paso === 'saludo') {
        if (junto[0] !== 5) { s.destroy(); return; } if (junto.length < 2 + junto[1]) return;
        const metodos = [...usar(2 + junto[1])].slice(2); const metodo = claves ? 2 : 0; p.ofrece = metodos;
        if (!metodos.includes(metodo)) { p.pedidas++; s.end(Buffer.from([5, 0xff])); return; }
        s.write(Buffer.from([5, metodo])); paso = claves ? 'clave' : 'pedido';
      }
      if (paso === 'clave' && junto.length >= 2 && junto.length >= 3 + junto[1] && junto.length >= 3 + junto[1] + junto[2 + junto[1]]) {
        const n = junto[1]; const x = usar(3 + n + junto[2 + n]); quien = quienEs(x.subarray(2, 2 + n).toString(), x.subarray(3 + n).toString());
        s.write(Buffer.from([1, quien ? 0 : 1])); if (!quien) { s.end(); return; } paso = 'pedido';
      }
      if (paso === 'pedido' && junto.length >= 5) {
        const largo = { 1: 10, 3: 7 + junto[4], 4: 22 }[junto[3]]; if (junto.length < largo) return;
        const x = usar(largo); const host = x[3] === 3 ? x.subarray(5, 5 + x[4]).toString() : x[3] === 1 ? [...x.subarray(4, 8)].join('.') : '::1'; const puerto = x.readUInt16BE(largo - 2);
        p.conexiones++; s.off('data', leer); s.write(Buffer.from([5, 0, 0, 1, 0, 0, 0, 0, 0, 0])); unir(s, await destino(host, puerto, quien), junto);
      }
    };
    s.on('data', leer);
  };
  const atender = (s) => { vigilar(s); s.setNoDelay(true); (tipo.startsWith('socks') ? atenderSocks : atenderHttp)(s); };
  const servidor = tipo === 'https' ? tls.createServer({ ...pem, ALPNProtocols: ['http/1.1'] }, atender) : net.createServer(atender);
  servidor.on('tlsClientError', () => {});
  p.puerto = await escuchar(servidor, opciones.puerto, opciones.en);
  p.cerrar = () => { servidor.close(); for (const s of abiertas) s.destroy(); for (const f of fines.values()) f.cerrar(); };
  p.cortar = () => { servidor.close(); for (const s of abiertas) s.destroy(); };
  return p;
}
async function puertoCerrado() { const s = net.createServer(); const p = await escuchar(s); await new Promise((r) => { s.close(r); }); return p; }
module.exports = { crear, puertoCerrado, escuchar, certificado };
if (require.main === module) (async () => { // node proxies.js carpeta tipo[,usuario,clave]... : deja los proxies abiertos
  const [carpeta, ...lista] = process.argv.slice(2); let n = 1;
  for (const x of lista) { const [tipo, usuario, clave] = x.split(','); const p = await crear(tipo, carpeta, { ip: `203.0.113.${n}`, pais: 'SV', usuario, clave }); console.log(`${n++} ${tipo} ${p.puerto}`); setInterval(() => { if (p.trozos.length > 1) { console.log(`trozos ${tipo} ${JSON.stringify(p.trozos)}`); p.trozos.length = 0; } }, 200).unref(); }
  console.log('listo');
})();
