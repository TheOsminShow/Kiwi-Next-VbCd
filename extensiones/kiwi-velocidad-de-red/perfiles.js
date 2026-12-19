// Perfiles de red. Velocidades en bytes por segundo, latencia (ida y vuelta) en ms.
// Valores de los perfiles de conectividad de WebPageTest (connectivity.ini).
export const PERFILES = {
  '2g':        { nombre: '2G',          detalle: '280 / 256 Kbps, 800 ms', insignia: '2G',  bajada: 35000,   subida: 32000,   latencia: 800, tipo: 'cellular2g' },
  '3g-lento':  { nombre: '3G lento',    detalle: '400 / 400 Kbps, 400 ms', insignia: '3G-', bajada: 50000,   subida: 50000,   latencia: 400, tipo: 'cellular3g' },
  '3g-rapido': { nombre: '3G rápido',   detalle: '1.6 Mbps / 768 Kbps, 150 ms', insignia: '3G+', bajada: 200000, subida: 96000, latencia: 150, tipo: 'cellular3g' },
  '4g':        { nombre: '4G',          detalle: '9 / 9 Mbps, 170 ms',     insignia: '4G',  bajada: 1125000, subida: 1125000, latencia: 170, tipo: 'cellular4g' },
  'lte':       { nombre: 'LTE',         detalle: '12 / 12 Mbps, 70 ms',    insignia: 'LTE', bajada: 1500000, subida: 1500000, latencia: 70,  tipo: 'cellular4g' },
  'sin-red':   { nombre: 'Sin conexión', detalle: 'como modo avión',       insignia: 'OFF', bajada: 0,       subida: 0,       latencia: 0,   tipo: 'none', sinRed: true },
};
export const ORDEN = ['sin-limite', '2g', '3g-lento', '3g-rapido', '4g', 'lte', 'sin-red'];
