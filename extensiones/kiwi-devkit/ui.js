// Ayudas de interfaz compartidas por los paneles del DevKit.

// el('div', { clase: 'x', texto: 'hola', onclick: fn, 'data-x': '1' }, ...hijos)
export function el(etiqueta, atributos = {}, ...hijos) {
  const e = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'clase') e.className = v;
    else if (k === 'texto') e.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const h of hijos.flat()) {
    if (h === undefined || h === null || h === false) continue;
    e.append(h instanceof Node ? h : String(h));
  }
  return e;
}

export function bytes(n) {
  if (!n) return '0 B';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(2) + ' MB';
  return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
}

// Valor largo que se ve recortado y se abre al tocarlo.
export function valorLargo(texto) {
  const v = el('pre', { clase: 'valor', tabindex: '0', title: 'Toca para ver completo' },
    texto === '' ? '(vacío)' : String(texto));
  const alternar = () => v.classList.toggle('abierto');
  v.addEventListener('click', alternar);
  v.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); alternar(); } });
  return v;
}

// Boton para acciones que borran mucho: hay que tocarlo dos veces.
export function botonConfirmar(texto, accion, clase = 'peligro') {
  const b = el('button', { clase: 'boton ' + clase, texto, 'data-accion': texto.toLowerCase().replace(/\s+/g, '-') });
  let armado = false;
  let reloj;
  b.addEventListener('click', async () => {
    if (!armado) {
      armado = true;
      b.textContent = '¿Seguro? Toca otra vez';
      b.classList.add('armado');
      reloj = setTimeout(() => { armado = false; b.textContent = texto; b.classList.remove('armado'); }, 4000);
      return;
    }
    clearTimeout(reloj);
    armado = false;
    b.disabled = true;
    try {
      await accion();
    } finally {
      b.disabled = false;
      b.textContent = texto;
      b.classList.remove('armado');
    }
  });
  return b;
}

// Descarga un Blob con un nombre (funciona en la pestana del DevKit, tambien en Android).
export function descargarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const enlace = el('a', { href: url, download: nombre, clase: 'oculto' });
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
