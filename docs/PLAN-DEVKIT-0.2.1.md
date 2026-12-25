# Kiwi NXT DevKit 0.2.1: paneles rediseñados

La 0.2.0 trajo el tema oscuro, pero los paneles seguían acomodados igual que en la 0.1.7. En un teléfono de 412 x 915, la primera petición de Red aparecía a 516 px de arriba. En la 0.2.1 aparece a 239 px.

No cambian los permisos ni lo que hace cada panel. Lo único que se agrega es **Copiar valor** en cookies y almacenamiento.

## Qué cambia

**Encabezado**
- Una sola línea con el icono, el título de la página y los ajustes. El punto del icono dice si el DevKit está conectado.
- Las 4 secciones quedan pegadas al encabezado y siempre a la vista.
- La versión pasó al menú de ajustes (el engrane).

**Red**
- Una barra con todo: recargar, limpiar, filtro, velocidad y opciones.
- **Velocidad** se abre encima de la lista. Con un perfil activo, el botón se pone rojo y dice cuál: `3G`, por ejemplo.
- **Opciones** junta el orden, Conservar la lista, Sin caché y Guardar HAR. Un punto azul avisa si alguna cambia lo que se ve.
- El resumen es una sola línea con las 5 cifras.
- Si la lista está vacía, sale un botón para recargar la página.

**Aplicación**
- Las cookies y los datos de Local y Session Storage son filas de una línea: nombre y principio del valor. Al tocar una se abre con todo lo demás, y sigue abierta después de guardar.
- Un candado marca las cookies `HttpOnly`.
- Actualizar, Agregar, Copiar todas y Borrar todas son iconos junto al título.

**Fuentes y Rendimiento**
- El visor de código lleva el nombre del archivo y sus botones en un renglón.
- Las 5 métricas caben en una fila, con un punto de color en lugar de 5 cajas.

**En todos**
- Los avisos flotan abajo y se van solos. Antes empujaban la página. Los de error se quedan hasta tocarlos.
- Los menús se cierran al tocar afuera o con Escape.
- En pantallas anchas los iconos llevan su texto.

## Dónde está

- `iconos.js`: nuevo. Los dibujos de los botones, sin archivos de imagen.
- `ui.js`: botón con icono, menús que se cierran solos y pestañas que dejan a la vista la elegida.
- `devkit.css`: escrito de nuevo, un bloque por panel.
- `tema.css`: la medida `--alto` (36 px, o 44 px con el dedo) y colores con más contraste.
- `pruebas/devkit/diseno.js`: 27 comprobaciones.

## Si se cambia algo

- **Un botón con icono:** `botonIcono('nombre', 'Texto')`. El texto siempre va: lo usan los lectores de pantalla y las pantallas anchas.
- **Un menú nuevo:** `<details class="desplegable">` con un `.menu` adentro. Se cierra solo.
- **El tamaño de los botones:** `--alto` en `tema.css`.
- Después: subir la versión, correr `scripts/07-extensiones-incluidas.py`, volver a crear el `.zip` y, si cambió cómo se ve, tomar otra vez las capturas (`marca/README.md`).
