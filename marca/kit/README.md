# Kit de marca de Kiwi NXT

Abre primero **Manual de marca Kiwi NXT.pdf**: explica qué pieza usar, colores, tipografía y línea gráfica.

| Carpeta | Qué trae |
|---|---|
| `01-isotipo` | El kiwi solo. Con aro, y `simple` (sin aro) para tamaños chicos o una tinta |
| `02-logotipo` | El nombre solo |
| `03-imagotipo` | Kiwi y nombre: horizontal, vertical y con "Browser" |
| `04-icono-app` | Icono de la app, favicon y archivos de Android (icono adaptable y notificación) |
| `05-iconos` | Iconos del menú y de los tres pilares |
| `06-redes` | Avatar, publicación, historia, portada e imagen destacada |
| `07-fondos` | Fondos de teléfono y escritorio, y el patrón |
| `08-colores` | Paleta para CSS, JSON, Android y GIMP o Inkscape |
| `09-tipografia` | Poppins, con su licencia |
| `fuente` | Los scripts que generan todo |

El degradado va del verde de Kiwi Browser (Dev) al azul de Kiwi Browser, unidos por el turquesa.

Versiones de los logos: `color` (fondo claro), `negativo` (fondo oscuro), `tinta`, `blanco` y `negro` (una sola tinta).

## Volver a generarlo

```bash
pip install fonttools skia-pathops uharfbuzz
cd fuente && python3 generar.py && node render.js
```

Las formas y los colores salen de `icono.py` e `iconos_menu.py`, que en el repositorio están en `marca/`. El ZIP del kit lleva una copia de los dos en `fuente`.

## Licencias

- Poppins: SIL Open Font License 1.1 (`09-tipografia/OFL.txt`).
- Iconos de los pilares: Material Icons de Google, Apache 2.0.
- El nombre y el logo identifican al proyecto oficial. Los forks usan los suyos.
