// Perfiles de red. Velocidades en bytes por segundo; latencia (ida y vuelta) en ms.
// Fuentes: perfiles de conectividad de WebPageTest (connectivity.ini) para 4G, 3G y 2G.
// 5G y 4G+ no tienen perfil estandar: son valores tipicos propuestos.
const kbps = (n) => Math.round((n * 1000) / 8);
const mbps = (n) => Math.round((n * 1000 * 1000) / 8);

export const SIN_MODIFICACION = 'sin-modificacion';

export const PERFILES = {
  [SIN_MODIFICACION]: { nombre: 'Sin modificación', detalle: 'velocidad real de tu conexión', insignia: '' },
  '5g':          { nombre: '5G',                     detalle: '100 / 50 Mbps · 20 ms',         insignia: '5G',  bajada: mbps(100), subida: mbps(50),  latencia: 20,  tipo: 'cellular4g', fuente: 'propuesta' },
  '4g-rapido':   { nombre: '4G Rápido (4G+)',        detalle: '40 / 15 Mbps · 40 ms',          insignia: '4G+', bajada: mbps(40),  subida: mbps(15),  latencia: 40,  tipo: 'cellular4g', fuente: 'propuesta' },
  '4g-lento':    { nombre: '4G Lento (4G)',          detalle: '9 / 9 Mbps · 170 ms',           insignia: '4G',  bajada: mbps(9),   subida: mbps(9),   latencia: 170, tipo: 'cellular4g', fuente: 'WebPageTest 4G' },
  '3g-rapido':   { nombre: '3G Rápido (HSPA+ 3.5G)', detalle: '1.6 Mbps / 768 Kbps · 150 ms',  insignia: '3G+', bajada: kbps(1600), subida: kbps(768), latencia: 150, tipo: 'cellular3g', fuente: 'WebPageTest 3G Fast' },
  '3g-lento':    { nombre: '3G Lento (UMTS)',        detalle: '400 / 400 Kbps · 400 ms',       insignia: '3G',  bajada: kbps(400), subida: kbps(400), latencia: 400, tipo: 'cellular3g', fuente: 'WebPageTest 3G Slow' },
  '2g':          { nombre: '2G',                     detalle: '280 / 256 Kbps · 800 ms',       insignia: '2G',  bajada: kbps(280), subida: kbps(256), latencia: 800, tipo: 'cellular2g', fuente: 'WebPageTest 2G' },
  'sin-conexion':{ nombre: 'Modo avión / Sin conexión', detalle: 'sin internet',               insignia: 'OFF', sinRed: true, tipo: 'none' },
};

export const ORDEN = [SIN_MODIFICACION, '5g', '4g-rapido', '4g-lento', '3g-rapido', '3g-lento', '2g', 'sin-conexion'];
