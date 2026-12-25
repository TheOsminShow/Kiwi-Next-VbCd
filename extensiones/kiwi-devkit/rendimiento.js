// Panel Rendimiento: Web Vitals por navegacion (tambien las suaves de una SPA),
// interacciones lentas con el script culpable, memoria y nodos, y grabar una
// traza para abrirla en DevTools de una PC.
import { enviar } from './cdp.js';
import { el, bytes, ponerPestanas, descargarBlob } from './ui.js';
import { ejecutarEnPagina, MUNDO } from './pagina.js';

const SECCIONES = [['metricas', 'Métricas'], ['interacciones', 'Interacciones'], ['memoria', 'Memoria'], ['traza', 'Grabar traza']];
// Umbrales de web.dev: hasta el primero es "bueno", hasta el segundo "mejorable".
const UMBRALES = { lcp: [2500, 4000], inp: [200, 500], cls: [0.1, 0.25], fcp: [1800, 3000], ttfb: [800, 1800] };
const NOMBRES = { lcp: 'LCP', inp: 'INP', cls: 'CLS', fcp: 'FCP', ttfb: 'TTFB' };
const AYUDA = {
  lcp: 'Cuándo se pintó lo más grande de la pantalla',
  inp: 'Cuánto tarda en responder a toques y teclas (la peor respuesta)',
  cls: 'Cuánto se movió el contenido sin que lo tocaras',
  fcp: 'Cuándo apareció el primer texto o imagen',
  ttfb: 'Cuánto tardó en llegar el primer byte del servidor',
};
const CALIFICACION = { bueno: 'Bueno', medio: 'Mejorable', malo: 'Malo', nada: 'Sin dato' };
// Categorias de la traza: las del panel Rendimiento de DevTools.
const CATEGORIAS = ['-*', 'blink.console', 'blink.user_timing', 'devtools.timeline', 'disabled-by-default-devtools.timeline',
  'disabled-by-default-devtools.timeline.frame', 'disabled-by-default-devtools.timeline.stack',
  'disabled-by-default-devtools.target-rundown', 'disabled-by-default-devtools.v8-source-rundown',
  'disabled-by-default-layout_shift.debug', 'disabled-by-default-v8.compile', 'disabled-by-default-v8.cpu_profiler',
  'latencyInfo', 'loading', 'v8.execute'];
const MAX_TRAZA_MS = 30000;
const MUESTRAS = 90;

// ---------------------------------------------------------------------------
// Se ejecuta DENTRO de la pagina, en el mundo aislado del DevKit (ve el DOM y
// las metricas, pero no las variables de la pagina). No usa nada de fuera.
export function colectorRendimiento() {
  if (window !== window.top) return 'marco';
  if (globalThis.__kiwiRendimiento) return 'ya';
  const desde = performance.now();
  const nav0 = performance.getEntriesByType('navigation')[0];
  const activacion = (nav0 && nav0.activationStart) || 0;
  const d = { carga: null, fcp: null, lcp: null, suaves: [], icps: [], cambios: [], interacciones: new Map(), loafs: [] };
  const describir = (n) => {
    if (!n || n.nodeType !== 1) return null;
    let s = n.tagName.toLowerCase();
    if (n.id) s += '#' + n.id;
    else if (typeof n.className === 'string' && n.className.trim()) s += '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.');
    if (n.tagName === 'IMG' && n.currentSrc) s += ' (' + n.currentSrc.split(/[?#]/)[0].split('/').pop().slice(0, 40) + ')';
    return s.slice(0, 90);
  };
  // Si el navegador no da navigationId (versiones viejas), se decide por el tiempo.
  const navEn = (e) => {
    if (e.navigationId !== undefined) return e.navigationId;
    let id = d.carga ? d.carga.id : 0;
    for (const s of d.suaves) if (s.inicio <= e.startTime) id = s.id;
    return id;
  };
  const ver = (type, fn, extra) => {
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { try { fn(e); } catch (err) { /* entrada rara */ } } })
        .observe({ type, buffered: true, ...extra });
    } catch (e) {
      // Tipo no soportado en esta version.
    }
  };
  ver('navigation', (e) => { d.carga = { id: e.navigationId !== undefined ? e.navigationId : 0, url: e.name, tipo: e.type, ttfb: Math.max(0, e.responseStart - activacion) }; });
  ver('paint', (e) => { if (e.name === 'first-contentful-paint') d.fcp = Math.max(0, e.startTime - activacion); });
  ver('largest-contentful-paint', (e) => { d.lcp = { t: Math.max(0, e.startTime - activacion), el: describir(e.element), url: e.url || '' }; });
  ver('soft-navigation', (e) => {
    d.suaves.push({ id: e.navigationId !== undefined ? e.navigationId : e.startTime, url: e.name, inicio: e.startTime, tipo: e.navigationType || '',
      interaccion: e.interactionId, pintura: e.presentationTime || e.paintTime || null });
    if (d.suaves.length > 50) d.suaves.shift();
  });
  // Tras una navegacion suave, Chromium no da LCP: da "interaction-contentful-paint" de la interaccion que la causo.
  ver('interaction-contentful-paint', (e) => {
    const l = e.largestContentfulPaint;
    d.icps.push({ interaccion: e.interactionId, t: e.presentationTime || e.paintTime || (e.startTime + e.duration), el: describir(l && l.element), url: (l && l.url) || '' });
    if (d.icps.length > 500) d.icps.shift();
  });
  ver('layout-shift', (e) => {
    if (!e.hadRecentInput) d.cambios.push({ nav: navEn(e), t: e.startTime, v: e.value });
    if (d.cambios.length > 2000) d.cambios.shift();
  });
  ver('event', (e) => {
    if (!e.interactionId) return;
    let i = d.interacciones.get(e.interactionId);
    if (!i) {
      i = { id: e.interactionId, nav: navEn(e), inicio: e.startTime, dur: 0, tipos: [], obj: null, ps: Infinity, pe: 0 };
      d.interacciones.set(e.interactionId, i);
      if (d.interacciones.size > 300) d.interacciones.delete(d.interacciones.keys().next().value);
    }
    i.dur = Math.max(i.dur, e.duration);
    i.inicio = Math.min(i.inicio, e.startTime);
    if (!i.tipos.includes(e.name)) i.tipos.push(e.name);
    if (!i.obj) i.obj = describir(e.target);
    i.ps = Math.min(i.ps, e.processingStart);
    i.pe = Math.max(i.pe, e.processingEnd);
  }, { durationThreshold: 16 });
  ver('long-animation-frame', (e) => {
    d.loafs.push({ inicio: e.startTime, dur: e.duration, scripts: [...(e.scripts || [])].sort((a, b) => b.duration - a.duration).slice(0, 3)
      .map((s) => ({ url: s.sourceURL || '', fn: s.sourceFunctionName || '', inv: s.invoker || '', dur: Math.round(s.duration) })) });
    if (d.loafs.length > 200) d.loafs.shift();
  });

  // CLS: la peor "ventana" de cambios (huecos de menos de 1 s, hasta 5 s).
  const cls = (lista) => {
    let max = 0;
    let actual = 0;
    let inicio = 0;
    let previo = 0;
    for (const c of lista) {
      if (actual > 0 && (c.t - previo > 1000 || c.t - inicio > 5000)) actual = 0;
      if (actual === 0) inicio = c.t;
      actual += c.v;
      previo = c.t;
      max = Math.max(max, actual);
    }
    return lista.length ? max : 0;
  };
  // INP: la peor interaccion (con 50 o mas, se ignora una de cada 50).
  const inp = (lista) => {
    if (!lista.length) return null;
    const orden = [...lista].sort((a, b) => b.dur - a.dur);
    return orden[Math.min(orden.length - 1, Math.floor(orden.length / 50))];
  };
  const nombreDe = (tipos) => (tipos.some((t) => t.startsWith('key')) ? 'tecla' : 'toque');

  globalThis.__kiwiRendimiento = {
    leer() {
      const interacciones = [...d.interacciones.values()].map((i) => {
        const fin = i.inicio + i.dur;
        const scripts = d.loafs.filter((l) => l.inicio < fin && l.inicio + l.dur > i.inicio).flatMap((l) => l.scripts)
          .sort((a, b) => b.dur - a.dur).slice(0, 3);
        return { id: i.id, nav: i.nav, inicio: Math.round(i.inicio), dur: Math.round(i.dur), tipo: nombreDe(i.tipos), obj: i.obj,
          retraso: Math.max(0, Math.round(i.ps - i.inicio)), proceso: Math.max(0, Math.round(i.pe - i.ps)),
          presentacion: Math.max(0, Math.round(fin - i.pe)), scripts };
      });
      const resumen = (id) => {
        const propias = interacciones.filter((i) => i.nav === id);
        const peor = inp(propias);
        return { cls: cls(d.cambios.filter((c) => c.nav === id)), inp: peor ? peor.dur : null, inpDe: peor && { tipo: peor.tipo, obj: peor.obj }, n: propias.length };
      };
      const navs = [];
      if (d.carga) {
        navs.push({ id: d.carga.id, tipo: 'carga', url: d.carga.url, inicio: 0, sub: d.carga.tipo, ttfb: d.carga.ttfb, fcp: d.fcp,
          lcp: d.lcp && d.lcp.t, lcpEl: d.lcp && d.lcp.el, lcpUrl: d.lcp && d.lcp.url, ...resumen(d.carga.id) });
      }
      for (const s of d.suaves) {
        const icps = d.icps.filter((x) => x.interaccion === s.interaccion);
        const ultima = icps[icps.length - 1];
        navs.push({ id: s.id, tipo: 'suave', url: s.url, inicio: Math.round(s.inicio), sub: s.tipo, ttfb: null,
          fcp: s.pintura ? Math.max(0, s.pintura - s.inicio) : null, lcp: ultima ? Math.max(0, ultima.t - s.inicio) : null,
          lcpEl: ultima && ultima.el, lcpUrl: ultima && ultima.url, ...resumen(s.id) });
      }
      return { doc: performance.timeOrigin, url: location.href, titulo: document.title, desde: Math.round(desde),
        ahora: Math.round(performance.now()), navs, interacciones, tareasLargas: d.loafs.length };
    },
  };
  return 'instalado';
}

function leerColector() {
  return globalThis.__kiwiRendimiento ? globalThis.__kiwiRendimiento.leer() : null;
}

// ---------------------------------------------------------------------------
// La traza de una extension solo trae el proceso de la pagina: falta el evento
// TracingStartedInBrowser con el que DevTools encuentra el marco principal.
// Se agrega aqui (comprobado con el motor de trazas de DevTools).
export function prepararTraza(texto, marco) {
  let datos;
  try { datos = JSON.parse(texto); } catch (e) { return { texto, eventos: null, agregado: false }; }
  const ev = Array.isArray(datos) ? datos : (datos.traceEvents || []);
  if (!ev.length || ev.some((e) => e.name === 'TracingStartedInBrowser')) return { texto, eventos: ev.length, agregado: false };
  let pid = null;
  let ts = Infinity;
  for (const e of ev) {
    if (e.ts > 0 && e.ts < ts) ts = e.ts;
    const a = e.args || {};
    if (pid === null && (a.frame === marco.frameId || (a.data && a.data.frame === marco.frameId))) pid = e.pid;
  }
  const hilos = ev.filter((e) => e.ph === 'M' && e.name === 'thread_name' && e.args && e.args.name === 'CrRendererMain');
  if (pid === null && hilos.length) pid = hilos[0].pid;
  const hilo = hilos.find((h) => h.pid === pid);
  if (pid === null || !hilo) return { texto, eventos: ev.length, agregado: false };
  const inicio = {
    name: 'TracingStartedInBrowser', cat: 'disabled-by-default-devtools.timeline', ph: 'I', s: 't',
    ts: ts === Infinity ? 0 : ts, pid, tid: hilo.tid,
    args: { data: { frameTreeNodeId: 1, persistentIds: true, frames: [{ frame: marco.frameId, url: marco.url, name: '',
      processId: pid, isOutermostMainFrame: true, isInPrimaryMainFrame: true }] } },
  };
  const k = texto.indexOf('[');
  if (!Array.isArray(datos) && /^\s*\{\s*"traceEvents"\s*:\s*\[/.test(texto)) {
    return { texto: texto.slice(0, k + 1) + JSON.stringify(inicio) + ',' + texto.slice(k + 1), eventos: ev.length + 1, agregado: true };
  }
  ev.unshift(inicio);
  return { texto: JSON.stringify(datos), eventos: ev.length, agregado: true };
}

// ---------------------------------------------------------------------------
const nota = (k, v) => (v === null || v === undefined ? 'nada' : v <= UMBRALES[k][0] ? 'bueno' : v <= UMBRALES[k][1] ? 'medio' : 'malo');
function tiempo(ms) {
  if (ms === null || ms === undefined) return 'n/a';
  return ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(2) + ' s';
}
const valor = (k, v) => (v === null || v === undefined ? 'n/a' : k === 'cls' ? String(Math.round(v * 1000) / 1000) : tiempo(v));
function ruta(url) {
  try { const u = new URL(url); return (u.pathname + u.search) || '/'; } catch (e) { return url; }
}
const leerSesion = async (clave) => (await chrome.storage.session.get(clave))[clave] || {};

export function crearPanelRendimiento({ tabId, contenedor, avisar }) {
  let seccion = 'metricas';
  let scriptId = null;
  let actual = null;           // ultima lectura del colector
  const anteriores = [];       // lecturas finales de cargas anteriores
  let rendimientoActivo = false;
  const muestras = [];         // memoria
  let soloLentas = false;
  let ocupado = false;
  // Traza
  let grabando = null;         // { inicio, marco, recarga, reloj }
  let ultimaTraza = null;      // { blob, nombre, eventos, agregado }
  let leyendo = false;
  let ultimaFirma = '';

  const chips = el('div', { clase: 'chips', role: 'tablist', 'aria-label': 'Secciones de Rendimiento' });
  const cuerpo = el('div', { clase: 'rend-cuerpo', id: 'rend-cuerpo' });
  contenedor.replaceChildren(chips, cuerpo);

  function pintarChips() {
    ponerPestanas(chips, ...SECCIONES.map(([id, nombre]) => el('button', {
      clase: 'chip', role: 'tab', 'aria-selected': String(id === seccion), 'data-seccion': id, texto: nombre,
      onclick: () => { seccion = id; pintarChips(); pintar(); ciclo(); },
    })));
  }

  // ---------- Colector ----------
  async function asegurarColector() {
    if (!scriptId) {
      const r = await enviar(tabId, 'Page.addScriptToEvaluateOnNewDocument', { source: `(${colectorRendimiento.toString()})()`, worldName: MUNDO });
      scriptId = r.identifier;
      const colectores = await leerSesion('colectores');
      colectores[tabId] = scriptId;
      await chrome.storage.session.set({ colectores });
    }
    return ejecutarEnPagina(tabId, colectorRendimiento);
  }

  async function leer() {
    let r = await ejecutarEnPagina(tabId, leerColector);
    if (!r) {
      await asegurarColector();
      r = await ejecutarEnPagina(tabId, leerColector);
    }
    if (!r) return;
    if (actual && actual.doc !== r.doc) {
      anteriores.unshift(actual);
      anteriores.length = Math.min(anteriores.length, 5);
    }
    actual = r;
  }

  async function muestrearMemoria() {
    if (!rendimientoActivo) {
      await enviar(tabId, 'Performance.enable', { timeDomain: 'timeTicks' });
      rendimientoActivo = true;
    }
    const { metrics } = await enviar(tabId, 'Performance.getMetrics');
    const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
    muestras.push(m);
    if (muestras.length > MUESTRAS) muestras.shift();
  }

  async function ciclo() {
    if (ocupado || contenedor.hidden || document.hidden) return;
    ocupado = true;
    try {
      if (seccion === 'memoria') await muestrearMemoria();
      else if (seccion === 'metricas' || seccion === 'interacciones') await leer();
      pintar();
    } catch (e) {
      if (seccion !== 'traza') pintarError(e);
    } finally {
      ocupado = false;
    }
  }
  let tic = 0;
  setInterval(() => { tic++; if (seccion !== 'memoria' || tic % 2 === 0) ciclo(); }, 1000);

  function pintarError(e) {
    cuerpo.replaceChildren(el('p', { clase: 'vacio', texto: 'Esperando a la página... (' + e.message + ')' }));
  }

  // ---------- Pintar ----------
  function encabezado(titulo, ...botones) {
    return el('div', { clase: 'encabezado' }, el('h3', { texto: titulo }), el('div', { clase: 'botones' }, ...botones));
  }
  const botonRecargar = () => el('button', { clase: 'boton primario-chico', 'data-accion': 'recargar-medir', texto: 'Recargar y medir', onclick: async () => {
    try {
      await asegurarColector();
      await chrome.tabs.reload(tabId);
      avisar('Recargando: el DevKit mide desde el inicio.');
    } catch (e) {
      avisar('No se pudo recargar: ' + e.message, true);
    }
  } });

  function tarjetaNavegacion(n, vieja) {
    const metricas = ['lcp', 'inp', 'cls', 'fcp', ...(n.tipo === 'carga' ? ['ttfb'] : [])];
    const titulo = n.tipo === 'carga' ? 'Carga' : 'Navegación suave' + (n.sub ? ' · ' + n.sub : '');
    const cuando = n.tipo === 'suave' ? `a los ${(n.inicio / 1000).toFixed(1)} s` : (vieja ? 'anterior' : '');
    const detalles = [];
    if (n.lcpEl) detalles.push(`LCP: ${n.lcpEl}`);
    if (n.inpDe) detalles.push(`INP: ${n.inpDe.tipo} en ${n.inpDe.obj || 'la página'}`);
    detalles.push(`${n.n} interacci${n.n === 1 ? 'ón' : 'ones'}`);
    return el('li', { clase: 'tarjeta nav-tarjeta', 'data-tipo': n.tipo, 'data-url': n.url },
      el('div', { clase: 'titulo' }, el('span', { clase: 'etiqueta' + (n.tipo === 'suave' ? ' suave' : ''), texto: titulo }),
        el('strong', { clase: 'ruta', texto: ruta(n.url) }), cuando && el('span', { clase: 'meta', texto: cuando })),
      el('div', { clase: 'metricas' }, ...metricas.map((k) => {
        const v = n[k];
        const c = nota(k, v);
        return el('div', { clase: 'metrica ' + c, 'data-metrica': k, title: AYUDA[k] + ' · ' + CALIFICACION[c] },
          el('span', { clase: 'nombre', texto: NOMBRES[k] }), el('span', { clase: 'valor-metrica', texto: valor(k, v) }),
          el('span', { clase: 'nota', texto: CALIFICACION[c] }));
      })),
      el('p', { clase: 'meta', texto: detalles.join(' · ') }));
  }

  function pintarMetricas() {
    const partes = [encabezado('Web Vitals por navegación', botonRecargar())];
    if (!actual) {
      partes.push(el('p', { clase: 'vacio', texto: 'Midiendo...' }));
      return partes;
    }
    if (actual.desde > 1500) {
      partes.push(el('p', { clase: 'pista', texto: `El DevKit empezó a medir a los ${(actual.desde / 1000).toFixed(1)} s de abrir la página: los toques rápidos de antes no cuentan. Toca "Recargar y medir" para medir desde el inicio.` }));
    }
    const navs = [...actual.navs].reverse();
    partes.push(el('ul', { clase: 'lista', id: 'navegaciones' }, ...navs.map((n) => tarjetaNavegacion(n, false))));
    if (!navs.length) partes.push(el('p', { clase: 'vacio', texto: 'Esta página todavía no tiene datos de navegación.' }));
    partes.push(el('p', { clase: 'meta', texto: 'Las navegaciones suaves (SPA) se detectan solas. LCP, FCP y TTFB se miden desde el inicio de cada navegación. Verde: bueno; naranja: mejorable; rojo: malo (umbrales de web.dev).' }));
    if (anteriores.length) {
      partes.push(el('h4', { clase: 'grupo', texto: 'Cargas anteriores' }));
      partes.push(el('ul', { clase: 'lista', id: 'anteriores' }, ...anteriores.flatMap((a) => [...a.navs].reverse().map((n) => tarjetaNavegacion(n, true)))));
    }
    return partes;
  }

  function pintarInteracciones() {
    const casilla = el('input', { type: 'checkbox', id: 'solo-lentas' });
    casilla.checked = soloLentas;
    casilla.addEventListener('change', () => { soloLentas = casilla.checked; pintar(); });
    const partes = [encabezado('Interacciones', botonRecargar()),
      el('label', { clase: 'opcion' }, casilla, ' Solo las lentas (más de 200 ms)')];
    if (!actual) return [...partes, el('p', { clase: 'vacio', texto: 'Midiendo...' })];
    const todas = [...actual.interacciones].reverse();
    const lentas = todas.filter((i) => i.dur > 200).length;
    partes.push(el('p', { clase: 'meta', id: 'resumen-interacciones', texto: `${todas.length} interacciones, ${lentas} lenta${lentas === 1 ? '' : 's'}. Tareas largas vistas: ${actual.tareasLargas}.` }));
    const visibles = soloLentas ? todas.filter((i) => i.dur > 200) : todas;
    if (!visibles.length) {
      partes.push(el('p', { clase: 'vacio', texto: todas.length ? 'Ninguna lenta.' : 'Toca la página o escribe en ella: cada respuesta aparece aquí.' }));
      return partes;
    }
    partes.push(el('ul', { clase: 'lista', id: 'interacciones' }, ...visibles.map((i) => {
      const c = nota('inp', i.dur);
      const total = Math.max(1, i.retraso + i.proceso + i.presentacion);
      const barra = el('div', { clase: 'desglose-barra', 'aria-hidden': 'true' },
        ...[['retraso', i.retraso], ['proceso', i.proceso], ['presentacion', i.presentacion]].map(([k, v]) => {
          const s = el('span', { clase: k });
          s.style.width = (v / total * 100).toFixed(1) + '%';
          return s;
        }));
      return el('li', { clase: 'tarjeta interaccion', 'data-objetivo': i.obj || '', 'data-dur': String(i.dur) },
        el('div', { clase: 'titulo' }, el('span', { clase: 'metrica-chica ' + c, texto: tiempo(i.dur) }),
          el('strong', { texto: `${i.tipo === 'tecla' ? 'Tecla' : 'Toque'} en ${i.obj || 'la página'}` }),
          el('span', { clase: 'meta', texto: `a los ${(i.inicio / 1000).toFixed(1)} s` })),
        barra,
        el('p', { clase: 'meta', texto: `Espera ${i.retraso} ms · Código ${i.proceso} ms · Pintar ${i.presentacion} ms` }),
        i.scripts.length ? el('ul', { clase: 'scripts' }, ...i.scripts.map((s) => el('li', {
          texto: `${s.inv || s.fn || 'script'}${s.url ? ' · ' + ruta(s.url) : ''} · ${s.dur} ms` }))) : null);
    })));
    return partes;
  }

  function grafico(serie, etiqueta) {
    const ancho = 300;
    const alto = 48;
    if (serie.length < 2) return el('p', { clase: 'meta', texto: etiqueta + ': juntando datos...' });
    const min = Math.min(...serie);
    const max = Math.max(...serie);
    const rango = max - min || 1;
    const puntos = serie.map((v, i) => `${(i / (serie.length - 1) * ancho).toFixed(1)},${(alto - 2 - (v - min) / rango * (alto - 4)).toFixed(1)}`).join(' ');
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    svg.setAttribute('class', 'grafico');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', etiqueta);
    const linea = document.createElementNS(ns, 'polyline');
    linea.setAttribute('points', puntos);
    svg.append(linea);
    return el('figure', { clase: 'figura' }, el('figcaption', { clase: 'meta', texto: etiqueta }), svg);
  }

  function pintarMemoria() {
    const partes = [encabezado('Memoria y nodos')];
    const m = muestras[muestras.length - 1];
    if (!m) return [...partes, el('p', { clase: 'vacio', texto: 'Midiendo...' })];
    const previa = muestras[muestras.length - 2];
    let ocupacion = null;
    if (previa && m.Timestamp > previa.Timestamp) ocupacion = Math.min(100, Math.round((m.TaskDuration - previa.TaskDuration) / (m.Timestamp - previa.Timestamp) * 100));
    const filas = [
      ['heap', 'Memoria JS usada', `${bytes(m.JSHeapUsedSize)} de ${bytes(m.JSHeapTotalSize)}`],
      ['nodos', 'Nodos del DOM', Math.round(m.Nodes).toLocaleString('es')],
      ['listeners', 'Listeners de eventos', Math.round(m.JSEventListeners).toLocaleString('es')],
      ['documentos', 'Documentos / marcos', `${Math.round(m.Documents)} / ${Math.round(m.Frames)}`],
      ['ocupacion', 'Hilo principal ocupado', ocupacion === null ? 'n/a' : ocupacion + ' %'],
      ['layouts', 'Layouts', `${Math.round(m.LayoutCount)} (${tiempo(m.LayoutDuration * 1000)})`],
      ['estilos', 'Recalcular estilos', `${Math.round(m.RecalcStyleCount)} (${tiempo(m.RecalcStyleDuration * 1000)})`],
      ['scripts', 'Tiempo en scripts', tiempo(m.ScriptDuration * 1000)],
    ];
    partes.push(el('dl', { clase: 'memoria', id: 'memoria' }, ...filas.map(([id, k, v]) => el('div', { 'data-dato': id }, el('dt', { texto: k }), el('dd', { texto: v })))));
    partes.push(grafico(muestras.map((x) => x.JSHeapUsedSize), 'Memoria JS (últimos 3 min)'));
    partes.push(grafico(muestras.map((x) => x.Nodes), 'Nodos del DOM (últimos 3 min)'));
    partes.push(el('p', { clase: 'meta', texto: 'Se actualiza cada 2 s. Si la memoria o los nodos solo suben al usar la página, puede haber una fuga. Liberar memoria a mano no se puede: Chromium no deja a las extensiones usar HeapProfiler.' }));
    return partes;
  }

  function pintarTraza() {
    const partes = [encabezado('Grabar traza')];
    partes.push(el('p', { clase: 'meta', texto: 'Graba lo que hace la página (JavaScript, estilos, layout, pintado y red) en un archivo .json. Ábrelo en una PC: DevTools > Rendimiento > Cargar perfil, o en ui.perfetto.dev.' }));
    if (leyendo) {
      partes.push(el('p', { clase: 'pista', id: 'estado-traza', texto: 'Preparando el archivo...' }));
    } else if (grabando) {
      const s = ((Date.now() - grabando.inicio) / 1000).toFixed(1);
      partes.push(el('p', { clase: 'pista grabando', id: 'estado-traza', texto: `● Grabando ${s} s${grabando.recarga ? ' (recarga)' : ''}. Se detiene sola a los ${MAX_TRAZA_MS / 1000} s.` }));
      partes.push(el('button', { clase: 'boton grande peligro', id: 'detener-traza', texto: 'Detener y guardar', onclick: () => detenerTraza() }));
    } else {
      partes.push(el('div', { clase: 'botones' },
        el('button', { clase: 'boton primario-chico', id: 'grabar', texto: 'Grabar', onclick: () => grabarTraza(false) }),
        el('button', { clase: 'boton', id: 'grabar-recarga', texto: 'Grabar recarga', onclick: () => grabarTraza(true) })));
      partes.push(el('p', { clase: 'meta', texto: '"Grabar recarga" recarga la página y se detiene sola 3 s después de que termina de cargar.' }));
    }
    if (ultimaTraza) {
      partes.push(el('div', { clase: 'tarjeta', id: 'ultima-traza' },
        el('strong', { texto: ultimaTraza.nombre }),
        el('p', { clase: 'meta', texto: `${bytes(ultimaTraza.blob.size)} · ${ultimaTraza.eventos === null ? '?' : ultimaTraza.eventos.toLocaleString('es')} eventos${ultimaTraza.perdida ? ' · el búfer se llenó: faltan datos' : ''}` }),
        el('button', { clase: 'boton', id: 'descargar-traza', texto: 'Descargar otra vez', onclick: () => descargarBlob(ultimaTraza.blob, ultimaTraza.nombre) })));
    }
    return partes;
  }

  function pintar() {
    if (contenedor.hidden) return;
    const vistas = { metricas: pintarMetricas, interacciones: pintarInteracciones, memoria: pintarMemoria, traza: pintarTraza };
    // No repintar mientras se escribe o se toca un control (evita perder el foco).
    const enfocado = document.activeElement;
    if (enfocado && cuerpo.contains(enfocado) && enfocado.tagName === 'INPUT' && enfocado.type !== 'checkbox') return;
    // Si nada cambio, no se repinta (la lista no salta mientras se lee).
    const firma = seccion + '|' + (seccion === 'memoria' ? muestras.length + ':' + JSON.stringify(muestras[muestras.length - 1] || null)
      : seccion === 'traza' ? Date.now() : JSON.stringify(actual) + anteriores.length + soloLentas);
    if (firma === ultimaFirma) return;
    ultimaFirma = firma;
    cuerpo.replaceChildren(...vistas[seccion]());
  }

  // ---------- Traza ----------
  function esperarEvento(metodo, ms) {
    return new Promise((ok, mal) => {
      const reloj = setTimeout(() => { chrome.debugger.onEvent.removeListener(oir); mal(new Error('Chromium no respondió a tiempo')); }, ms);
      function oir(fuente, m, p) {
        if (fuente.tabId !== tabId || m !== metodo) return;
        clearTimeout(reloj);
        chrome.debugger.onEvent.removeListener(oir);
        ok(p);
      }
      chrome.debugger.onEvent.addListener(oir);
    });
  }

  async function grabarTraza(recarga) {
    try {
      const { frameTree } = await enviar(tabId, 'Page.getFrameTree');
      await enviar(tabId, 'Tracing.start', {
        categories: CATEGORIAS.join(','), options: 'sampling-frequency=10000',
        transferMode: 'ReturnAsStream', streamFormat: 'json',
      });
      grabando = { inicio: Date.now(), marco: { frameId: frameTree.frame.id, url: frameTree.frame.url }, recarga };
      grabando.limite = setTimeout(() => detenerTraza(), MAX_TRAZA_MS);
      grabando.reloj = setInterval(() => { if (seccion === 'traza') pintar(); }, 500);
      if (recarga) {
        const carga = esperarEvento('Page.loadEventFired', MAX_TRAZA_MS);
        await chrome.tabs.reload(tabId);
        carga.then(() => setTimeout(() => { if (grabando) detenerTraza(); }, 3000), () => {});
      }
      avisar('Grabando la traza.');
    } catch (e) {
      grabando = null;
      avisar('No se pudo grabar: ' + e.message, true);
    }
    pintar();
  }

  async function detenerTraza() {
    if (!grabando || leyendo) return;
    const { marco } = grabando;
    clearTimeout(grabando.limite);
    clearInterval(grabando.reloj);
    grabando = null;
    leyendo = true;
    pintar();
    try {
      const completa = esperarEvento('Tracing.tracingComplete', 60000);
      await enviar(tabId, 'Tracing.end');
      const { stream, dataLossOccurred } = await completa;
      const trozos = [];
      const decodificador = new TextDecoder();
      try {
        for (;;) {
          const c = await enviar(tabId, 'IO.read', { handle: stream, size: 1 << 20 });
          if (c.base64Encoded) {
            const bin = atob(c.data);
            const b = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
            trozos.push(decodificador.decode(b, { stream: !c.eof }));
          } else {
            trozos.push(c.data);
          }
          if (c.eof) break;
        }
      } finally {
        enviar(tabId, 'IO.close', { handle: stream }).catch(() => {});
      }
      const { texto, eventos, agregado } = prepararTraza(trozos.join(''), marco);
      let host = 'pagina';
      try { host = new URL(marco.url).host.replace(/[^\w.-]/g, '_') || host; } catch (e) { /* url rara */ }
      const fecha = new Date();
      const dos = (n) => String(n).padStart(2, '0');
      const nombre = `traza-${host}-${fecha.getFullYear()}${dos(fecha.getMonth() + 1)}${dos(fecha.getDate())}-${dos(fecha.getHours())}${dos(fecha.getMinutes())}${dos(fecha.getSeconds())}.json`;
      ultimaTraza = { blob: new Blob([texto], { type: 'application/json' }), nombre, eventos, agregado, perdida: !!dataLossOccurred };
      descargarBlob(ultimaTraza.blob, nombre);
      avisar(`Traza guardada: ${nombre} (${bytes(ultimaTraza.blob.size)}).`);
    } catch (e) {
      avisar('No se pudo guardar la traza: ' + e.message, true);
    } finally {
      leyendo = false;
      pintar();
    }
  }

  chrome.debugger.onDetach.addListener((fuente) => {
    if (fuente.tabId !== tabId) return;
    scriptId = null;
    rendimientoActivo = false;
    if (grabando) { clearTimeout(grabando.limite); clearInterval(grabando.reloj); grabando = null; }
  });

  async function cargar() {
    pintarChips();
    try {
      await asegurarColector();
      await leer();
    } catch (e) {
      pintarError(e);
      return;
    }
    pintar();
  }

  return {
    cargar,
    estado: () => ({ seccion, actual, anteriores, muestras: muestras.length, ultima: muestras[muestras.length - 1], grabando: !!grabando, leyendo,
      ultimaTraza: ultimaTraza && { nombre: ultimaTraza.nombre, tamano: ultimaTraza.blob.size, eventos: ultimaTraza.eventos, agregado: ultimaTraza.agregado } }),
  };
}
