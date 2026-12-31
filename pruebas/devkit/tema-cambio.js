// El interruptor de tema claro y oscuro de las 3 extensiones (DevKit, Tienda y Proxy): sigue al
// navegador o al teléfono si no se toca, manda la persona si lo toca, y se conserva.
const { RAIZ, ok, navegador, terminar, romper } = require('./util.js');
const fs = require('fs');
const CARPETAS = ['kiwi-devkit', 'kiwi-tienda', 'kiwi-proxy'].map((n) => `${RAIZ}/extensiones/${n}`);
const VERSIONES = { 'Kiwi NXT DevKit': '0.2.5b', 'Kiwi NXT Tienda': '0.2.6', 'Kiwi NXT Proxy': '0.0.5.1' };
const PAGINAS = { 'Kiwi NXT DevKit': ['popup.html', 'devkit.html'], 'Kiwi NXT Tienda': ['popup.html'], 'Kiwi NXT Proxy': ['popup.html', 'pagina.html'] };
const CLARO = 'rgb(255, 255, 255)'; const OSCURO = 'rgb(21, 23, 26)';

(async () => {
  for (const f of ['tema.css', 'tema.js']) ok(new Set(CARPETAS.map((c) => fs.readFileSync(`${c}/${f}`, 'utf8'))).size === 1, `0) ${f} es el mismo en las 3 extensiones`);
  const ctx = await navegador(CARPETAS, { hasTouch: true, isMobile: true, colorScheme: 'light', viewport: { width: 412, height: 915 } }, ['--no-proxy-server']);
  for (let i = 0; i < 100 && ctx.serviceWorkers().length < 3; i++) await new Promise((r) => { setTimeout(r, 100); });
  ok(ctx.serviceWorkers().length === 3, '0) las 3 extensiones cargan juntas');
  const errores = [];
  for (const sw of ctx.serviceWorkers()) {
    const { name, version, version_name: nombre } = await sw.evaluate(() => chrome.runtime.getManifest()); const id = new URL(sw.url()).host;
    ok((nombre || version) === VERSIONES[name], `1) ${name} ${nombre || version}`);
    const paginas = [];
    for (const p of PAGINAS[name]) { const pg = await ctx.newPage(); pg.on('pageerror', (e) => errores.push(`${name} ${p}: ${e}`)); await pg.goto(`chrome-extension://${id}/${p}`); await pg.waitForSelector('.cambio-tema svg'); paginas.push(pg); }
    const como = (pg) => pg.evaluate(() => ({ fondo: getComputedStyle(document.documentElement).backgroundColor, si: document.querySelector('.cambio-tema').getAttribute('aria-checked') }));
    const es = async (pg, color) => { const fin = Date.now() + 5000; let x; do { x = await como(pg); if (x.fondo === color && x.si === String(color === OSCURO)) return true; await pg.waitForTimeout(50); } while (Date.now() < fin); return false; };
    const todas = async (color) => (await Promise.all(paginas.map((pg) => es(pg, color)))).every(Boolean);
    const sistema = async (colorScheme) => { for (const pg of paginas) await pg.emulateMedia({ colorScheme }); };
    const guardado = () => sw.evaluate(async () => (await chrome.storage.local.get('tema')).tema);
    const tocar = async (pg) => { await pg.bringToFront(); await pg.locator('.cambio-tema').tap(); };
    const [una] = paginas; const otra = paginas.at(-1);
    const dicen = await Promise.all(paginas.map((pg) => pg.locator('[data-version]').first().textContent()));
    ok(dicen.every((v) => v === VERSIONES[name]), `1) ${name}: sus páginas dicen la misma versión`);

    await sistema('light'); const empieza = await todas(CLARO); await sistema('dark');
    ok(empieza && await todas(OSCURO) && await guardado() === undefined, `2) ${name}: sin tocar nada sigue al teléfono, y cambia sola con la página abierta`);
    await sistema('light'); await todas(CLARO); await tocar(una);
    ok(await todas(OSCURO) && await guardado() === 'oscuro', `3) ${name}: el interruptor la pone oscura aunque el teléfono esté en claro${paginas.length > 1 ? ', en el menú y en la pestaña' : ''}`);
    await otra.reload(); await otra.waitForSelector('.cambio-tema svg');
    ok(await es(otra, OSCURO), `3) ${name}: se conserva al abrir otra vez`);
    await tocar(otra); const vuelve = await todas(CLARO) && await guardado() === 'sistema'; await sistema('dark');
    ok(vuelve && await todas(OSCURO), `4) ${name}: si vuelve a quedar igual que el teléfono, lo sigue otra vez`);
    await tocar(una); const clara = await todas(CLARO) && await guardado() === 'claro'; await sistema('light'); const sigue = await todas(CLARO); await sistema('dark');
    ok(clara && sigue && await todas(CLARO), `4) ${name}: y se puede dejar clara con el teléfono en oscuro`);
    ok(await una.evaluate(() => ['sistema', 'claro', 'oscuro'].every((t) => !document.querySelector('[data-tema-opcion]') || document.querySelector(`[data-tema-opcion="${t}"]`).getAttribute('aria-checked') === String(t === 'claro'))), `5) ${name}: el selector Sistema, Claro y Oscuro dice lo mismo`);
    await una.locator('.cambio-tema').focus(); await una.keyboard.press('Space');
    ok(await todas(OSCURO) && await una.getByRole('switch', { name: 'Tema oscuro' }).isChecked(), `5) ${name}: también con el teclado, y un lector de pantalla lo lee como interruptor`);

    const mal = [];
    for (const pg of paginas) {
      await (await ctx.newCDPSession(pg)).send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      for (const width of [320, 412]) {
        await pg.setViewportSize({ width, height: 700 });
        const m = await pg.evaluate(() => { const r = document.querySelector('.cambio-tema').getBoundingClientRect(); return { alto: r.height, ancho: r.width, dentro: r.left >= 0 && r.right <= innerWidth, sobra: document.documentElement.scrollWidth - innerWidth }; });
        if (m.alto < 44 || m.ancho < 44 || !m.dentro || m.sobra > 0) mal.push(`${pg.url().split('/').pop()} a ${width}: ${JSON.stringify(m)}`);
      }
    }
    ok(!mal.length, `6) ${name}: el interruptor mide 44 px o más y cabe en 320 px ${mal.join(' | ')}`);
    if (process.env.CAPTURAS) for (const pg of paginas) for (const t of ['claro', 'oscuro']) { await pg.setViewportSize({ width: 412, height: 700 }); await pg.evaluate((x) => globalThis.kiwiTema.poner(x), t); await pg.bringToFront(); await pg.waitForTimeout(250); await pg.screenshot({ path: `${process.env.CAPTURAS}/tema-${name.split(' ').pop()}-${pg.url().split('/').pop()}-${t}.png` }); }
    for (const pg of paginas) await pg.close();
  }
  ok(!errores.length, `sin errores de JavaScript ${errores.join(' | ')}`);
  await ctx.close(); terminar('tema-cambio');
})().catch(romper);
