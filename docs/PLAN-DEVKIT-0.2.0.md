# Kiwi NXT DevKit 0.2.0: tema oscuro, interfaz formal y tamaños por pantalla

> Los paneles se rediseñaron después, en la 0.2.1: `docs/PLAN-DEVKIT-0.2.1.md`. El tema y los tamaños por pantalla siguen como se explican aquí.

Cambia cómo se ve el DevKit, no lo que hace. Los permisos y el código de los paneles (Red, Aplicación, Fuentes y Rendimiento) son los mismos de la 0.1.7.

Este documento se escribió a partir del código del `.zip` de la 0.2.0 que se probó en el teléfono.

## Qué cambia

**Tema**
- 3 opciones: **Sistema** (la de fábrica), **Claro** y **Oscuro**. Están en el menú de la extensión y en el engrane de la pestaña del DevKit.
- La elección se guarda en `chrome.storage.local`. El menú y la pestaña la comparten y cambian al momento.
- `tema.js` guarda una copia en `localStorage` y la aplica antes de pintar, para que no haya un destello blanco al abrir en oscuro.

**Interfaz**
- Los colores y las medidas están juntos en `tema.css`, con su versión clara y oscura. Los demás CSS usan esas variables.
- La cabecera lleva el estado de la conexión, el nombre, la versión y los ajustes.
- Las cifras tienen el mismo ancho, así no se mueven al cambiar.

**Tamaños**

| Pantalla | Qué cambia |
|---|---|
| Menos de 360 px | Una sola columna y menos margen |
| De 360 a 599 px | La vista normal de teléfono |
| De 600 a 819 px | Resumen en 4 columnas y tarjetas de Aplicación en 2 |
| 820 px o más | Tabla de peticiones con el detalle al lado, y menú lateral en Aplicación |
| Teléfono acostado, con 480 px de alto o menos | La cabecera no se queda fija |
| Pantalla táctil | Botones principales de 44 px. Los chicos miden 40 px |

También respeta los bordes de la pantalla (muesca) y la opción de reducir movimiento.

## Dónde está

- `extensiones/kiwi-devkit/tema.css` y `tema.js`: nuevos.
- `comun.css`, `devkit.css`, `popup.css`, `devkit.html` y `popup.html`: usan el tema.
- `pruebas/devkit/tema.js`: 21 comprobaciones del tema, el contraste y los tamaños.

## Si se cambia algo

- Un color nuevo va en `tema.css`, con `light-dark(claro, oscuro)`.
- Después de cambiar la extensión: subir la versión, correr `scripts/07-extensiones-incluidas.py` y volver a crear el `.zip`, como dice `extensiones/README.md`.
