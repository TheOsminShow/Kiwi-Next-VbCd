# Marca de Kiwi NXT

<p align="center"><img src="kiwi-nxt-icono-512.png" alt="Icono de Kiwi NXT" width="160"></p>

**Nombre:** Kiwi NXT. **Nombre completo:** Kiwi NXT Browser: El Navegador enfocado en Extensiones para Android.

**Lema:** Extensiones de Chrome en Android, sin recortes (en inglés: *Chrome extensions on Android, no compromises*). Los 3 pilares que se repiten en el README y las imágenes: extensiones sin recortes, ligero y protegido desde el inicio.

## Archivos

| Archivo | Para qué |
|---|---|
| `kiwi-nxt-icono.svg`, `kiwi-nxt-icono-512.png`, `kiwi-nxt-icono-192.png` | Icono completo (fondo + kiwi) para README, redes y tiendas |
| `kiwi-nxt-monocromo.svg` | Silueta en un color (impresión, marcas de agua) |
| `kiwi-nxt-banner.webp`, `kiwi-nxt-banner-oscuro.webp` y los mismos con `-en` | Cabecera del README en español y en inglés (1280 x 440, al doble de resolución). GitHub muestra la clara o la oscura según el tema de quien lo ve |
| `../docs/pilares*.webp` | Los 3 pilares en tarjetas para el README, también en 2 idiomas y 2 temas |
| `../docs/interfaz*.webp` | Las 4 caras del navegador, una junto a otra: clásica, limpia, panel lateral y negro puro |
| `../docs/proteccion*.webp` | Las 6 protecciones, con las que vienen encendidas y las opcionales |
| `../docs/iconos/` | Iconos del menú sobre el degradado de la marca, para las tablas del README |
| `../docs/capturas/` | Capturas dentro de un teléfono: las de la galería del README y las de la guía del DevKit. Las del navegador están en los 2 idiomas: `nav-menu` en español y `nav-menu-en` en inglés |
| `kiwi-nxt-social.png` | Vista al compartir el enlace del repositorio (1280 x 640), en inglés. Súbela en GitHub: **Settings > General > Social preview** |
| `vista-previa-iconos.png` | Cómo se ve el icono en cada launcher y con tema |
| `icono.py` | Dibuja el icono del navegador (parche `kiwi-next-branding`). `renderizar.js` saca de ahí los PNG y SVG de arriba |
| `iconos_menu.py` | Dibuja los iconos del menú del navegador (parches `kiwi-menu-iconos` y `kiwi-menu-modo-noche`) |
| `vista-previa-menu.png` | Los iconos del menú en claro y en oscuro |
| `repositorio.js` | Hace el banner, la vista social, los pilares, la comparación de interfaces, las protecciones, los iconos de las tablas y las capturas con teléfono, a partir del kit. Los textos están en `TEXTOS`, en los 2 idiomas |
| `pantallas/` | Las capturas tal cual, sin teléfono. Las `nav-*` son del navegador en Android; las demás las toma `capturar.js` del DevKit y Tamper Dev en Chromium, con una página de prueba |
| [`kit/`](kit/) | **Kit de marca:** manual en PDF, isotipo, logotipo e imagotipos en todas sus versiones, favicon, piezas para redes, fondos, paleta y tipografía |

![Vista previa de los iconos](vista-previa-iconos.png)

## Colores

| | |
|---|---|
| Verde Kiwi | `#76DB93` |
| Turquesa | `#38BDB8` |
| Azul | `#2F7FD6` |
| Tinta (texto y silueta) | `#10263F` |

El fondo del icono es un degradado de azul (arriba a la izquierda) a verde (abajo a la derecha), con el turquesa en medio, al 60 % del recorrido para que el azul ocupe más. Junta a los dos Kiwi: el azul de Kiwi Browser, liviano para cualquier teléfono, y el verde de Kiwi Browser (Dev), para quien desarrolla y prueba. Tipografía de las imágenes: Poppins.

## Por qué el icono se ve bien en todos los teléfonos

- Es un **icono adaptable** en vector: Android recorta la forma según el launcher (círculo en Pixel, squircle en One UI, cuadrado redondeado en MIUI/HyperOS) y se ve nítido en cualquier pantalla.
- El kiwi, con su **halo alrededor de la cabeza y el cuello** (en este proyecto Kiwi está canonizado; también recuerda al globo terráqueo del logo original de Kiwi Browser), queda **dentro de la zona segura** (un círculo de 66 dp de diámetro que todo launcher muestra). Así ninguna máscara le corta las patas, el pico ni el aro. `python3 marca/icono.py medidas` lo comprueba.
- Tiene **capa monocroma** para los iconos con tema (Material You en Android 13+ y One UI 6+), un poco más chica, como piden esos iconos.

## Cambiar el logo

1. Edita las formas o colores en `icono.py`.
2. Comprueba que el kiwi siga dentro de la zona segura: `python3 marca/icono.py medidas` (debe ser menor que 33).
3. Saca las imágenes del icono (necesita Playwright):
   ```bash
   node marca/renderizar.js
   ```
4. Regenera el kit (ver [`kit/README.md`](kit/README.md)) y luego las imágenes del repositorio, que salen de él:
   ```bash
   node marca/repositorio.js
   ```
5. Para el navegador, regenera el parche `kiwi-next-branding.patch` con la salida de `python3 marca/icono.py ic_launcher` (archivos `ic_launcher.xml` e `ic_launcher_round.xml`) y guarda la versión anterior en `patches/KiwiNext/anteriores/`.

## Cambiar las imágenes del repositorio

- **Textos de las imágenes:** `TEXTOS` en `repositorio.js`, y luego `node marca/repositorio.js` con las que cambiaste: `banner`, `social`, `pilares`, `interfaz`, `proteccion`, `iconos` o `capturas`. Sin nada, hace todas.
- **Menciones a otros navegadores:** van solo en las imágenes. En los textos, el crédito está en [`CREDITS.md`](../CREDITS.md), porque sus licencias lo piden.
- **Capturas del DevKit y Tamper Dev:** `node marca/capturar.js` las toma otra vez con la versión que haya en `extensiones/`, y `node marca/repositorio.js capturas` las pone en el teléfono.
- **Capturas del navegador:** tómalas con el flujo **Capturas** ([guía](../tutoriales/CAPTURAS.md)) o en un teléfono. Guarda la captura en `pantallas/`, a 720 px de ancho, con el mismo nombre (`nav-menu.webp` en español, `nav-menu-en.webp` en inglés) y corre `node marca/repositorio.js`.
- **Páginas de prueba de esas capturas:** `node marca/capturar.js sitio 8099 es` (o `en`) sirve en tu PC el café, las noticias, el tiempo, la radio, la biblioteca y las recetas que se ven en las imágenes. Así no aparece ningún sitio real. Las actuales salieron de un Android 10 emulado: la página de inicio y la interfaz limpia (`nav-limpia`, `nav-menu-abajo`, `nav-panel`, `nav-lectura` y `nav-negro`), con la versión 159.0.8154.112-r3; las demás, con la r2.

## Uso del nombre y el logo

El nombre y el logo identifican al proyecto oficial. Los forks son bienvenidos, pero deben usar su propio nombre y logo para no confundirse con Kiwi NXT.
