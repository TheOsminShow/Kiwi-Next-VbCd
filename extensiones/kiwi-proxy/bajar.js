// Lee una respuesta por partes y se detiene al llegar a "tope": no baja un archivo entero.
const dormir = (ms) => new Promise((r) => { setTimeout(r, ms); });

// parado: llegaron datos y de pronto nada más, o la conexión se cortó a la mitad.
// lento: se acabó el tiempo, pero todavía estaban llegando.
export async function leerHasta(respuesta, tope, { quieto = 6000, senal } = {}) {
  const lector = respuesta.body && respuesta.body.getReader();
  let bytes = 0; let parado = false; let completo = false;
  while (lector && bytes < tope) {
    const trozo = await Promise.race([lector.read().catch(() => 'cortado'), dormir(quieto).then(() => 'quieto')]);
    if (typeof trozo === 'string') { parado = !(trozo === 'cortado' && senal && senal.aborted); break; }
    if (trozo.done) { completo = true; break; }
    bytes += trozo.value.length;
  }
  if (lector) lector.cancel().catch(() => {});
  return { bytes, parado, lento: !parado && !completo && bytes < tope };
}
