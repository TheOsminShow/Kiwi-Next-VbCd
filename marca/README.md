# Marca de Kiwi NXT

<p align="center"><img src="kiwi-nxt-icono-512.png" alt="Icono de Kiwi NXT" width="160"></p>

**Nombre:** Kiwi NXT. **Nombre completo:** Kiwi NXT Browser: El Navegador enfocado en Extensiones para Android.

**Lema:** Extensiones de Chrome en Android, sin recortes (en inglés: *Chrome extensions on Android, no compromises*). Los 3 pilares que se repiten en el README y las imágenes: extensiones completas, liviano y protegido desde el inicio.

## Archivos

| Archivo | Para qué |
|---|---|
| `kiwi-nxt-icono.svg`, `kiwi-nxt-icono-512.png`, `kiwi-nxt-icono-192.png` | Icono completo (fondo + kiwi) para README, redes y tiendas |
| `kiwi-nxt-monocromo.svg` | Silueta en un color (impresión, marcas de agua) |
| `kiwi-nxt-banner.png`, `kiwi-nxt-banner-en.png` | Cabecera del README en español y en inglés (1280 x 400), fondo claro |
| `../docs/pilares.png`, `../docs/pilares-en.png` | Los 3 pilares en tarjetas para el README (1280 x 400, al doble de resolución). Iconos de Material Icons (Apache 2.0) |
| `kiwi-nxt-social.png` | Vista al compartir el enlace del repositorio (1280 x 640). Súbela en GitHub: **Settings > General > Social preview** |
| `vista-previa-iconos.png` | Cómo se ve el icono en cada launcher y con tema |
| `icono.py` | Genera todo lo anterior y el icono del navegador (parche `kiwi-next-branding`). Los textos del banner y de los pilares están en `TEXTOS`, en los 2 idiomas |
| `iconos_menu.py` | Dibuja los iconos del menú del navegador (parches `kiwi-menu-iconos` y `kiwi-menu-modo-noche`) |
| `vista-previa-menu.png` | Los iconos del menú en claro y en oscuro |
| `renderizar.js` | Saca los PNG con Chromium |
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
3. Saca las imágenes (necesita Playwright y la fuente Poppins de Google Fonts en una carpeta):
   ```bash
   node marca/renderizar.js /ruta/a/poppins
   ```
4. Regenera el kit (ver [`kit/README.md`](kit/README.md)).
5. Para el navegador, regenera el parche `kiwi-next-branding.patch` con la salida de `python3 marca/icono.py ic_launcher` (archivos `ic_launcher.xml` e `ic_launcher_round.xml`) y guarda la versión anterior en `patches/KiwiNext/anteriores/`.

## Uso del nombre y el logo

El nombre y el logo identifican al proyecto oficial. Los forks son bienvenidos, pero deben usar su propio nombre y logo para no confundirse con Kiwi NXT.
