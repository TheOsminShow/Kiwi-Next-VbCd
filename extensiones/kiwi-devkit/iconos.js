// Iconos de línea del DevKit, dibujados en un cuadro de 24 x 24. Toman el color del texto.
const TRAZOS = {
  recargar: 'M20 11a8 8 0 1 0-1.5 5.5M20 4v7h-7',
  limpiar: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M5.7 5.7l12.6 12.6',
  velocidad: 'M5.5 18.5a9 9 0 1 1 13 0M12 14l4-5M12 14h.01',
  opciones: 'M4 7h7M19 7h1M4 17h1M13 17h7M15 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6M9 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  volver: 'M20 12H4M11 5l-7 7 7 7',
  agregar: 'M12 5v14M5 12h14',
  copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
  borrar: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  descargar: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  formatear: 'M9 4H8a2 2 0 0 0-2 2v3a3 3 0 0 1-2 3 3 3 0 0 1 2 3v3a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v3a3 3 0 0 0 2 3 3 3 0 0 0-2 3v3a2 2 0 0 1-2 2h-1',
  candado: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  arriba: 'M6 15l6-6 6 6',
  abajo: 'M6 9l6 6 6-6',
};
const SVG = 'http://www.w3.org/2000/svg';

export function icono(nombre) {
  const svg = document.createElementNS(SVG, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', class: 'icono', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  const trazo = document.createElementNS(SVG, 'path');
  trazo.setAttribute('d', TRAZOS[nombre]);
  svg.append(trazo);
  return svg;
}
