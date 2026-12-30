// Lo que se sabe de cada proveedor de proxies: en qué puertos atiende y qué conviene saber.
// Sale de su documentación y de guías de terceros (docs/PLAN-PROXY-0.0.5.md). Los puertos cambian según
// el plan, así que solo sirven para probarlos: nunca se cambia nada sin haber conectado.
export const PROVEEDORES = [
  { nombre: 'Oxylabs', es: /(^|\.)oxylabs\.io$/, puertos: [7777], nota: 'Acepta el tipo HTTPS, que va cifrado hasta su servidor.' },
  { nombre: 'IPRoyal', es: /(^|\.)iproyal\.com$/, puertos: [12321, 32325], nota: 'HTTP en el 12321 y SOCKS5 en el 32325. El país y la sesión van en la contraseña.' },
  { nombre: 'Froxy', es: /(^|\.)froxy\.com$/, puertos: [9000, 9001, 9002], nota: 'Atiende del 9000 al 9999, y solo deja visitar sitios en los puertos 80 y 443.' },
  { nombre: 'Novada', es: /(^|\.)novada\.(pro|com)$/, puertos: [7777, 7788], nota: 'El 7788 es de algunos planes.' },
  { nombre: 'Novproxy', es: /(^|\.)novproxy\.(io|com)$/, puertos: [1000], nota: '' },
  { nombre: 'NaProxy', es: /(^|\.)naproxy\.(net|com)$/, puertos: [1000], nota: '' },
];
export const proveedorDe = (host) => PROVEEDORES.find((p) => p.es.test(String(host || '').toLowerCase())) || null;

// Los puertos donde vale la pena buscar un servidor: los suyos, los de su proveedor y los que más pasan.
export const puertosPosibles = (s) => (s.host === '127.0.0.1' ? [s.puerto]
  : [...new Set([s.puerto, ...s.puertosExtra, ...(proveedorDe(s.host)?.puertos || []), 443, 80, 8443, 8080])].slice(0, 10));
