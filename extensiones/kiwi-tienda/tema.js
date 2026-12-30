// Tema de las 3 extensiones de Kiwi NXT (DevKit, Tienda y Proxy usan este mismo archivo): Sistema,
// Claro u Oscuro. Es un script normal (no modulo) y va en <head> para poner el tema antes de
// pintar: asi no hay un destello blanco al abrir en oscuro.
// La eleccion se guarda en chrome.storage.local (la comparten el menu y la pestana) y una
// copia en localStorage, que se puede leer sin esperar.
(() => {
  const TEMAS = ['sistema', 'claro', 'oscuro'];
  const raiz = document.documentElement;
  // En Kiwi NXT esto dice si el navegador esta en oscuro, y el navegador sigue al telefono.
  const sistemaOscuro = matchMedia('(prefers-color-scheme: dark)');
  const esOscuro = () => (raiz.dataset.tema ? raiz.dataset.tema === 'oscuro' : sistemaOscuro.matches);
  const pintar = () => {
    const tema = raiz.dataset.tema || 'sistema';
    for (const b of document.querySelectorAll('[data-tema-opcion]')) b.setAttribute('aria-checked', String(b.dataset.temaOpcion === tema));
    for (const b of document.querySelectorAll('.cambio-tema')) b.setAttribute('aria-checked', String(esOscuro()));
  };
  const aplicar = (t) => {
    const tema = TEMAS.includes(t) ? t : 'sistema';
    if (tema === 'sistema') raiz.removeAttribute('data-tema'); else raiz.dataset.tema = tema;
    try { localStorage.setItem('kiwi-tema', tema); } catch (e) { /* sin localStorage */ }
    pintar();
  };
  let copia = null;
  try { copia = localStorage.getItem('kiwi-tema'); } catch (e) { /* sin localStorage */ }
  aplicar(copia);
  chrome.storage.local.get('tema').then(({ tema }) => aplicar(tema || copia));
  chrome.storage.onChanged.addListener((cambios, area) => { if (area === 'local' && cambios.tema) aplicar(cambios.tema.newValue); });
  sistemaOscuro.addEventListener('change', pintar);

  const poner = (tema) => { aplicar(tema); return chrome.storage.local.set({ tema: TEMAS.includes(tema) ? tema : 'sistema' }); };
  // El interruptor pasa de claro a oscuro. Si queda igual que el sistema, vuelve a seguirlo:
  // asi la extension cambia sola cuando el telefono cambie de tema.
  const cambiar = () => { const oscuro = !esOscuro(); return poner(oscuro === sistemaOscuro.matches ? 'sistema' : oscuro ? 'oscuro' : 'claro'); };
  globalThis.kiwiTema = { poner, cambiar, actual: () => raiz.dataset.tema || 'sistema' };

  const SOL = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1';
  const LUNA = 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z';
  const dibujo = (clase, trazo) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); const linea = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', clase); svg.setAttribute('aria-hidden', 'true'); linea.setAttribute('d', trazo); svg.append(linea);
    return svg;
  };
  const dibujar = (b) => {
    const pista = document.createElement('span'); pista.className = 'pista';
    const perilla = document.createElement('span'); perilla.className = 'perilla';
    pista.append(perilla, dibujo('sol', SOL), dibujo('luna', LUNA)); b.replaceChildren(pista);
    b.addEventListener('click', cambiar);
  };
  document.addEventListener('DOMContentLoaded', () => {
    for (const b of document.querySelectorAll('.cambio-tema')) dibujar(b);
    for (const b of document.querySelectorAll('[data-tema-opcion]')) b.addEventListener('click', () => poner(b.dataset.temaOpcion));
    const m = chrome.runtime.getManifest();
    for (const v of document.querySelectorAll('[data-version]')) v.textContent = m.version_name || m.version;
    pintar();
  });
})();
