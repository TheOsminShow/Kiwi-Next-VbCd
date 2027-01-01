// Guías de Kiwi NXT Proxy: el guion que deja listo un VPS, lo que va en el teléfono y el asistente.
// No crea ningún servidor. Con los programas de verdad se prueba en vps-real.js.
const { TMP, ok, conElDedo, romper } = require('./util.js');
const { abrir } = require('./proxy-util.js');
const { certificado, escuchar } = require('./proxies.js');
const { execFileSync, spawnSync } = require('child_process'); const fs = require('fs'); const path = require('path'); const https = require('https'); const crypto = require('crypto');

(async () => {
  const web = https.createServer(certificado(TMP), (q, r) => { r.end('hola'); }); const pWeb = await escuchar(web);
  const x = await abrir({ masMapa: (P, cerrado) => [`MAP 203-0-113-5.sslip.io:443 127.0.0.1:${pWeb}`, `MAP 203.0.113.9:443 127.0.0.1:${pWeb}`, `MAP 203-0-113-6.sslip.io:443 127.0.0.1:${cerrado}`] });
  const { pg, id, S, guardar } = x;

  // 1) El guion
  const g = await pg.evaluate(async () => {
    const v = await import('./vps.js'); const h = v.datosHttps(); const h2 = v.datosHttps(); const r = await v.datosReality();
    const raro = { tipo: 'http', host: 'pr.oxylabs.io', puerto: 7777, usuario: "customer-A'B$(touch x)`id`-cc-US", clave: 'c"\\$HOME\nFIN_KIWI' };
    const que = (f, ...a) => { try { return f(...a); } catch (e) { return 'avisa'; } };
    return { h, h2, r: { ...r, ip: '203.0.113.5' }, raro, guiones: { https: v.guionHttps(h), dominio: v.guionHttps({ ...h, dominio: 'casa.ejemplo.com' }), reality: v.guionReality(r), comprado: v.guionReality(r, raro), socks: v.guionReality(r, { ...raro, tipo: 'socks5' }), tls: v.guionReality(r, { ...raro, tipo: 'https' }) },
      config: v.configXray(r, raro), enlace: v.enlaceVless({ ...r, ip: '203.0.113.5' }), yaml: v.yamlMihomo({ ...r, ip: '203.0.113.5' }), serv: v.servidorDeVps({ ...h, ip: '203.0.113.5' }),
      dominios: ['https://Casa.Ejemplo.com/x', '', 'a b.com', '203.0.113.5', 'casa', 'x.com;reboot'].map((t) => que(v.limpiarDominio, t)).join(), ips: ['203.0.113.5', '256.1.1.1', '1.2.3', 'a'].map(v.esIp).join(), privadas: ['10.0.0.4', '172.20.1.1', '192.168.1.1', '100.64.1.1', '203.0.113.5', '172.33.1.1'].map(v.ipPrivada).join(), malos: ['www.apple.com', 'www.microsoft.com', 'ya.ru', 'www.python.org'].map((s) => !!v.disfrazMalo(s)).join(),
      lee: [['https', { llego: true, ok: true }], ['https', { error: 'net::ERR_CERT_AUTHORITY_INVALID' }], ['reality', { error: 'net::ERR_CERT_COMMON_NAME_INVALID' }], ['https', { error: 'net::ERR_CONNECTION_REFUSED' }], ['reality', { error: 'TIEMPO' }]].map(([c, d]) => v.leerVps(c, d).listo).join() };
  });
  const malos = [];
  for (const [n, texto] of Object.entries(g.guiones)) {
    const f = path.join(TMP, `${n}.sh`); fs.writeFileSync(f, texto); const s = spawnSync('bash', ['-n', f], { encoding: 'utf8' }); if (s.status) malos.push(`${n}: ${s.stderr}`);
    const c = spawnSync('shellcheck', [f], { encoding: 'utf8' }); if (!c.error && c.status) malos.push(`${n}: ${c.stdout.slice(0, 400)}`);
  }
  ok(!malos.length, `1) los ${Object.keys(g.guiones).length} guiones están bien escritos (bash y shellcheck) ${malos.join(' | ')}`);
  ok(Object.values(g.guiones).every((t) => t.startsWith('#!/bin/bash\n') && !/\r|undefined|\[object|NaN/.test(t) && Buffer.byteLength(t) < 16000), '1) empiezan como los pide la casilla del VPS y caben en ella (16 KB)');
  // Una contraseña con comillas, $( ) o la marca del final no puede salirse de su sitio.
  const dentro = (t) => execFileSync('bash', ['-c', `${t.slice(t.indexOf('cat > "$temporal/config.json"'), t.indexOf('# La versión más nueva'))}cat "$temporal/config.json"`], { env: { ...process.env, temporal: TMP }, encoding: 'utf8' });
  ok(JSON.stringify(JSON.parse(dentro(g.guiones.comprado))) === JSON.stringify(g.config) && !fs.existsSync('x') && g.config.outbounds[0].settings.pass === g.raro.clave, '1) una contraseña rara llega entera y no se ejecuta');
  const reglas = g.config.routing.rules; ok(g.config.outbounds[0].tag === 'comprado' && reglas[0].outboundTag === 'bloqueo' && reglas[0].ip.includes('10.0.0.0/8') && reglas[0].ip.includes('::/128') && !JSON.stringify(g.config).includes('blackhole') && !/"(servers|vnext|users)"/.test(JSON.stringify(g.config)), '1) Xray: formato nuevo, sin entrar a la red interna del VPS');
  const udp = reglas.filter((r) => r.network === 'udp'); const nombres = g.config.outbounds.find((s) => s.tag === udp[0].outboundTag);
  ok(udp[0].port === '53' && nombres.settings?.redirect === '1.1.1.1:53' && udp[1].outboundTag === 'bloqueo' && !udp[1].port && !g.config.outbounds.some((s) => s.protocol === 'freedom' && !s.settings), '1) Xray con un proxy comprado: nada sale directo a donde pida el sitio; los nombres van siempre a 1.1.1.1');
  const publica = crypto.createPublicKey(crypto.createPrivateKey({ key: { kty: 'OKP', crv: 'X25519', d: g.r.privada, x: g.r.publica }, format: 'jwk' })).export({ format: 'jwk' }).x;
  ok(publica === g.r.publica && /^[0-9a-f]{16}$/.test(g.r.corto) && g.h.clave.length === 24 && g.h.clave !== g.h2.clave && /\.test$/.test(g.h.secreto), '1) llaves y contraseñas nuevas cada vez');
  const u = new URL(g.enlace.replace('vless:', 'http:')); ok(u.username === g.r.uuid && u.host === '203.0.113.5:443' && u.searchParams.get('pbk') === g.r.publica && u.searchParams.get('sni') === g.r.sni && g.yaml.includes(`public-key: "${g.r.publica}"`), '1) el enlace de v2rayNG y el archivo de FlClash llevan los mismos datos');
  ok(g.serv.host === '203-0-113-5.sslip.io' && g.serv.tipo === 'https' && g.serv.dominioSecreto === g.h.secreto, '1) sin dominio usa uno gratis hecho con la IP');
  ok(g.dominios === 'casa.ejemplo.com,,avisa,avisa,avisa,avisa' && g.ips === 'true,false,false,false' && g.privadas === 'true,true,true,true,false,false' && g.malos === 'true,true,true,false', `1) revisa el dominio, la IP y el sitio que se imita (${g.dominios})`);
  ok(g.lee === 'true,false,true,false,false', `1) sabe si el VPS ya está listo (${g.lee})`);

  // 2) El asistente del puente
  await guardar({ servidores: [S('isp', 'socks5', 7777, { host: 'prov.test', usuario: 'a', clave: 'b' }), S('viejo', 'socks4', 1080, { host: 'v.test' }), S('app', 'socks5', 10808)] });
  const servidores = () => pg.evaluate(async () => (await chrome.storage.local.get('servidores')).servidores);
  await pg.evaluate(() => { location.hash = '#guias'; location.reload(); }); await pg.waitForSelector('#guias:not([hidden]) [data-guia="https"]');
  await pg.locator('#guias .lista [data-guia="https"]').tap(); ok(await pg.locator('#g-https').getAttribute('open') !== null && await pg.locator('#vh-despues').isHidden(), '2) VPS de puente abre su guía');
  await pg.locator('#vh-hacer').tap(); await pg.waitForSelector('#vh-despues:not([hidden])'); const guion = await pg.locator('#vh-guion').inputValue(); ok(guion.startsWith('#!/bin/bash') && /probe_resistance/.test(guion) && /\tadmin off\n/.test(guion) && / ::\/128 /.test(guion) && !/caddy reload/.test(guion), '2) Hacer el guion lo escribe con sus claves');
  const aviso = async () => { await pg.waitForSelector('#aviso:not([hidden])'); const t = await pg.locator('#aviso').textContent(); await pg.evaluate(() => { document.getElementById('aviso').hidden = true; }); return t; };
  await pg.locator('#vh-ip').fill('192.168.1.5'); await pg.locator('#vh-agregar').tap(); ok(/interna/.test(await aviso()), '2) avisa si la IP es la interna');
  await pg.locator('#vh-ip').fill('203.0.113.6'); await pg.locator('#vh-comprobar').tap(); await pg.waitForSelector('#vh-salida [data-listo="false"]'); ok(/no ha terminado/.test(await pg.locator('#vh-salida').textContent()), '2) Comprobar: dice si todavía no está listo');
  await pg.locator('#vh-ip').fill('203.0.113.5'); await pg.locator('#vh-comprobar').tap(); await pg.waitForSelector('#vh-salida [data-listo="true"]'); ok(true, '2) Comprobar: y cuando ya contesta');
  ok(await pg.locator('#vh-usar').isHidden(), '2) no pide elegir proxy antes de agregar el puente');
  await pg.locator('#vh-agregar').tap(); await pg.waitForSelector('#vh-usar:not([hidden])'); const s = (await servidores()).find((y) => y.nombre === 'Mi VPS');
  ok(s && s.host === '203-0-113-5.sslip.io' && s.tipo === 'https' && guion.includes(`basic_auth ${s.usuario} ${s.clave}`) && guion.includes(`probe_resistance ${s.dominioSecreto}`), '2) Agregar lo pone en Servidores con las claves del guion');
  const pueden = await pg.locator('#vh-proxy option').evaluateAll((l) => l.map((o) => o.value)); ok(pueden.join() === 'isp', `2) ofrece solo los proxies que pueden ir por el puente (${pueden})`);
  await pg.locator('#vh-puente').tap(); await pg.waitForSelector('#vh-final p', { timeout: 40000 }); const isp = (await servidores()).find((y) => y.id === 'isp'); ok(isp.entrada === s.id && isp.entradaCuando === 'siempre', '2) Pasar por el puente: el proxy comprado queda detrás del VPS');
  const final = await pg.locator('#vh-final').textContent(); ok(/Falla el puente/.test(final), `2) y si no conecta, dice cuál de los dos falla (${final})`);
  const pac = await pg.evaluate(async () => { const { caminosDe } = await import('./datos.js'); const { listaDe } = await import('./pac.js'); const t = (await chrome.storage.local.get('servidores')).servidores; return listaDe(caminosDe(t.find((q) => q.id === 'isp'), t)); });
  ok(pac === '[https://203-0-113-5.sslip.io:443 socks5://prov.test:7777]; PROXY 127.0.0.1:9', `2) teléfono, VPS por el 443, proxy (${pac})`);
  await pg.locator('#vh-agregar').tap(); await pg.waitForTimeout(300); ok((await servidores()).filter((y) => y.tipo === 'https').length === 1, '2) agregarlo otra vez no lo repite');

  // Desde Servidores también se llega: ahí es donde se busca.
  await pg.locator('#t-servidores').tap(); await pg.locator('#barra-servidores button', { hasText: 'Agregar' }).first().tap(); await pg.evaluate(() => { document.querySelector('#f-servidor details').open = true; }); await pg.locator('#f-servidor [data-guia="https"]').tap();
  ok(await pg.locator('#guias').isVisible() && !await pg.locator('#f-servidor').isVisible(), '2) al editar un servidor hay un enlace a la guía del puente');

  // 3) El de REALITY
  await pg.locator('#guias .lista [data-guia="reality"]').tap(); await pg.locator('#vr-sni').fill('www.apple.com'); await pg.locator('#vr-hacer').tap(); ok(/Elige otro/.test(await aviso()), '3) no deja imitar un sitio que llama la atención');
  await pg.locator('#vr-sni').fill(''); await pg.locator('#vr-salida').selectOption('isp'); await pg.locator('#vr-hacer').tap(); await pg.waitForSelector('#vr-despues:not([hidden])');
  ok(/"address": "prov\.test"/.test(await pg.locator('#vr-guion').inputValue()), '3) puede salir por el proxy comprado desde el propio VPS');
  await pg.locator('#vr-ip').fill('203.0.113.9'); await pg.locator('#vr-comprobar').tap(); await pg.waitForSelector('#vr-salida-texto [data-listo="true"]'); ok(true, '3) Comprobar reconoce a REALITY');
  const baja = async (rotulo) => { const [d] = await Promise.all([pg.waitForEvent('download'), pg.locator('#guias button', { hasText: rotulo }).last().tap()]); return `${d.suggestedFilename()} ${fs.readFileSync(await d.path(), 'utf8').slice(0, 16)}`; };
  const yaml = await baja('Guardar para FlClash'); ok(yaml === 'mi-vps.yaml mixed-port: 7890', `3) guarda el archivo de FlClash (${yaml})`);

  // 4) Se conserva, cabe y se borra
  await pg.reload(); await pg.waitForSelector('#guias:not([hidden]) [data-guia="https"]'); ok(await pg.locator('#vh-guion').inputValue() === guion, '4) al volver sigue el mismo guion');
  const dedo = await conElDedo(pg); const mal = [];
  for (const width of [320, 412]) {
    await pg.setViewportSize({ width, height: 800 }); await pg.evaluate(() => { for (const d of document.querySelectorAll('#guias details')) d.open = true; }); await pg.waitForTimeout(150);
    const m = await pg.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, bajos: [...document.querySelectorAll('nav button, #guias button, #guias summary, #guias select, #guias a, #guias input')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < (b.tagName === 'A' ? 40 : 44)).map((b) => b.textContent || b.id), cortado: [...document.querySelectorAll('nav button')].filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent) }));
    if (m.sobra > 0 || m.bajos.length || m.cortado.length) mal.push(`${width}: ${JSON.stringify(m)}`);
    if (process.env.CAPTURAS) await pg.screenshot({ path: `${process.env.CAPTURAS}/guias-${width}.png`, fullPage: true, animations: 'disabled' });
  }
  ok(dedo && !mal.length, `4) las 5 pestañas y las guías caben en 320 px ${mal.join(' ')}`);
  ok(await pg.evaluate(() => [...document.querySelectorAll('#guias a')].every((a) => a.protocol === 'https:' && a.rel === 'noreferrer')), '4) los enlaces no dicen de dónde vienen');
  await pg.evaluate(() => { location.hash = '#mas'; location.reload(); }); await pg.waitForSelector('#borrar-todo button'); const b = pg.locator('#borrar-todo button'); await b.tap(); await b.tap(); await pg.waitForTimeout(500);
  ok(await pg.evaluate(async () => Object.keys(await chrome.storage.local.get(['vps', 'ruido', 'redes'])).length === 0), '4) Borrar todo borra también las claves del VPS');
  void id; web.close(); web.closeAllConnections(); await x.cerrar('vps');
})().catch(romper);
