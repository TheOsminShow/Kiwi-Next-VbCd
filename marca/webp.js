// Toma una captura de la pagina y la guarda en WebP: con degradados pesa unas 20 veces menos que en PNG.
// Playwright solo guarda PNG o JPEG, asi que la conversion la hace el mismo Chromium.
const fs = require('fs');

module.exports = async (navegador, pagina, salida, calidad = 0.92) => {
  const png = await pagina.screenshot({ omitBackground: true });
  const p = await navegador.newPage();
  const webp = await p.evaluate(async ([datos, q]) => {
    const imagen = await createImageBitmap(await (await fetch('data:image/png;base64,' + datos)).blob());
    const lienzo = Object.assign(document.createElement('canvas'), { width: imagen.width, height: imagen.height });
    lienzo.getContext('2d').drawImage(imagen, 0, 0);
    return lienzo.toDataURL('image/webp', q).split(',')[1];
  }, [png.toString('base64'), calidad]);
  await p.close(); fs.writeFileSync(salida, Buffer.from(webp, 'base64'));
};
