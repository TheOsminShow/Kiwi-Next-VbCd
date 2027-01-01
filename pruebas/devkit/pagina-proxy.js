// La lanza ../pagina-proxy.sh, con la carpeta de los archivos de chrome://proxy ya parchados.
// El navegador de verdad les contesta; aquí chrome.send guarda lo que pide la página.
const { TMP, ok, terminar, romper } = require('./util.js');
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const archivo = (n) => fs.readFileSync(path.join(process.argv[2], n), 'utf8');
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM || undefined });
  const p = await b.newPage({ viewport: { width: 412, height: 915 } }); const errores = []; p.on('pageerror', (e) => errores.push(String(e)));
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url()).pathname;
    if (u === '/') return r.fulfill({ contentType: 'text/html', body: archivo('proxy_config.html').replace('chrome://proxy/', '/').replace(/chrome:\/\/resources/g, '') });
    if (u === '/proxy_config.js') return r.fulfill({ contentType: 'text/javascript', body: archivo('proxy_config.js').replace('chrome://resources/js/util.js', '/util.js') });
    if (u === '/util.js') return r.fulfill({ contentType: 'text/javascript', body: 'export const $ = (id) => document.getElementById(id);' });
    return r.fulfill({ contentType: 'text/css', body: u === '/proxy_config.css' ? archivo('proxy_config.css') : '' });
  });
  await p.addInitScript(() => { window.enviado = []; window.chrome = { send: (...a) => window.enviado.push(a) }; });
  await p.goto('http://proxy.prueba/'); await p.waitForFunction(() => window.ProxyConfigView);
  const vista = (f, x) => p.evaluate(([a, c]) => ProxyConfigView.getInstance()[a](c), [f, x]);
  const puesto = { pending: false, config: { auto_detect: false, rules: { type: 'list', single_proxies: 'SOCKS5 previo:1', bypass_rules: '', reverse_bypass: false } } };
  await vista('onProxyConfigChanged', puesto);
  ok(!await p.isVisible('#apply-error'), 'página: al abrir no hay error');
  await p.fill('#single-proxies', '1.2.3.4:8080'); await p.click('#apply');
  ok(await p.evaluate(() => enviado.at(-1)[1][0].rules.single_proxies) === '1.2.3.4:8080' && await p.isDisabled('#apply'), 'página: manda lo escrito');
  await vista('onApplyError', 'single-proxies'); const t = await p.textContent('#apply-error');
  ok(await p.isVisible('#apply-error') && /Nothing was saved/.test(t) && /socks5:\/\/1\.2\.3\.4:1080/.test(t), 'página: dice que no guardó y cómo escribirlo');
  ok(await p.inputValue('#single-proxies') === '1.2.3.4:8080' && await p.isEnabled('#apply') && await p.getAttribute('#single-proxies', 'aria-invalid') === 'true', 'página: deja lo escrito, marca la casilla y se puede volver a intentar');
  ok(await p.evaluate(() => document.getElementById('apply-error').getBoundingClientRect().right <= innerWidth && document.getElementById('single-proxies').nextElementSibling.id === 'apply-error'), 'página: el error cabe en la pantalla de un teléfono, junto a la casilla');
  if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, 'pagina-proxy.png'), fullPage: true });
  await p.click('#reset'); ok(!await p.isVisible('#apply-error') && await p.inputValue('#single-proxies') === 'SOCKS5 previo:1' && !await p.$('[aria-invalid]'), 'página: Reset quita el error y vuelve a lo que hay');
  for (const [id, dice] of [['pac-url', /must start with https/], ['http-proxies', /at least one proxy/], ['bypass-rules', /nothing would use the proxy/]]) { await vista('onApplyError', id); ok(dice.test(await p.textContent('#apply-error')), `página: mensaje de ${id}`); }
  await p.fill('#bypass-rules', 'otro.com\nhttps://banco.com/'); await p.check('#reverse-bypass'); await p.click('#apply');
  ok(await p.evaluate(() => JSON.stringify(enviado.at(-1)[1][0].rules)).then((r) => /otro\.com\\nhttps/.test(r) && /"reverse_bypass":true/.test(r)), 'página: manda las reglas, una por línea');
  await vista('onApplyError', 'bypass-rules'); const regla = await p.textContent('#apply-error');
  ok(/Nothing was saved/.test(regla) && /\*\.example\.com/.test(regla) && /without anything after/.test(regla) && await p.getAttribute('#bypass-rules', 'aria-invalid') === 'true' && await p.inputValue('#bypass-rules') === 'otro.com\nhttps://banco.com/', 'página: una regla que no sirve se marca, con cómo escribirla');
  ok(/www\.example\.com/.test(await p.textContent('.outline-box:has(#bypass-rules)')), 'página: dice que example.com no incluye www.example.com');
  await vista('onProxyConfigChanged', puesto); ok(!await p.isVisible('#apply-error'), 'página: al guardar bien se quita el error');
  ok(errores.length === 0, 'página: sin errores de JavaScript ' + errores.join(' / '));
  await b.close(); terminar('pagina-proxy');
})().catch(romper);
