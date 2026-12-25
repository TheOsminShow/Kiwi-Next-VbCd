// Tema del DevKit: Sistema, Claro u Oscuro. Es un script normal (no modulo) y va en <head>
// para poner el tema antes de pintar: asi no hay un destello blanco al abrir en oscuro.
// La eleccion se guarda en chrome.storage.local (la comparten el menu y la pestana) y una
// copia en localStorage, que se puede leer sin esperar.
(() => {
  const TEMAS = ['sistema', 'claro', 'oscuro'];
  const raiz = document.documentElement;
  const aplicar = (t) => {
    const tema = TEMAS.includes(t) ? t : 'sistema';
    if (tema === 'sistema') raiz.removeAttribute('data-tema'); else raiz.dataset.tema = tema;
    try { localStorage.setItem('kiwi-tema', tema); } catch (e) { /* sin localStorage */ }
    for (const b of document.querySelectorAll('[data-tema-opcion]')) b.setAttribute('aria-checked', String(b.dataset.temaOpcion === tema));
    return tema;
  };
  let copia = null;
  try { copia = localStorage.getItem('kiwi-tema'); } catch (e) { /* sin localStorage */ }
  aplicar(copia);
  chrome.storage.local.get('tema').then(({ tema }) => aplicar(tema || copia));
  chrome.storage.onChanged.addListener((cambios, area) => { if (area === 'local' && cambios.tema) aplicar(cambios.tema.newValue); });

  const poner = (tema) => { aplicar(tema); return chrome.storage.local.set({ tema: TEMAS.includes(tema) ? tema : 'sistema' }); };
  globalThis.kiwiTema = { poner, actual: () => raiz.dataset.tema || 'sistema' };

  document.addEventListener('DOMContentLoaded', () => {
    for (const b of document.querySelectorAll('[data-tema-opcion]')) b.addEventListener('click', () => poner(b.dataset.temaOpcion));
    for (const v of document.querySelectorAll('[data-version]')) v.textContent = chrome.runtime.getManifest().version;
    aplicar(raiz.dataset.tema || 'sistema');
  });
})();
