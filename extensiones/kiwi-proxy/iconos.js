// Iconos de línea, dibujados en un cuadro de 24 x 24. Toman el color del texto.
const TRAZOS = {
  agregar: 'M12 5v14M5 12h14',
  pegar: 'M9 5H6v15h12V5h-3M9 3h6v4H9zM9 12h6M9 16h4',
  probar: 'M5.5 18.5a9 9 0 1 1 13 0M12 14l4-5M12 14h.01',
  revisar: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5M11 8v3l2 2',
  editar: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  borrar: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  recargar: 'M20 11a8 8 0 1 0-1.5 5.5M20 4v7h-7',
  descargar: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  ver: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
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
