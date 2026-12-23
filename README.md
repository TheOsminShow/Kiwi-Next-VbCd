<p align="right"><b>Español</b> · <a href="README.en.md">English</a></p>

<p align="center">
  <img src="marca/kiwi-nxt-banner.png" alt="Kiwi NXT Browser: extensiones de Chrome en Android, sin recortes" width="100%">
</p>

<p align="center">
  <a href="../../releases"><b>Descargar el APK</b></a> &nbsp;·&nbsp;
  <a href="#qué-trae">Qué trae</a> &nbsp;·&nbsp;
  <a href="#instalar">Instalar</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Aportar</a>
</p>

<p align="center">
  <img alt="Android 10+" src="https://img.shields.io/badge/Android-10%2B-3DDC84?logo=android&logoColor=white">
  <img alt="arm64-v8a" src="https://img.shields.io/badge/arquitectura-arm64--v8a-2F7FD6">
  <img alt="Chromium 158" src="https://img.shields.io/badge/base-ungoogled--chromium%20158-38BDB8">
  <img alt="Extensiones MV2 y MV3" src="https://img.shields.io/badge/extensiones-MV2%20%2B%20MV3-10263F">
  <img alt="Licencia GPL-3.0" src="https://img.shields.io/badge/licencia-GPL--3.0-blue">
</p>

Kiwi NXT es un navegador para Android construido alrededor de una idea: que las extensiones de Chrome funcionen en el teléfono como en la computadora. Retoma el camino de Kiwi Browser, lo monta sobre un Chromium actual sin servicios de Google y llega con protección desde el primer día. Todo eso sin volverse pesado.

<p align="center">
  <img src="docs/pilares.png" alt="Los tres pilares de Kiwi NXT: extensiones sin recortes, liviano y protegido desde el inicio" width="100%">
</p>

## Extensiones sin recortes

Instalas extensiones de Chrome desde un `.zip` o un `.crx`, y siguen funcionando aunque apagues el modo de desarrollador. Corren las Manifest V2, las que Chrome ya no acepta (por eso aquí sí funciona uBlock Origin completo), y también las V3.

Lo que en otros navegadores falla en el teléfono, aquí está resuelto. El menú de una extensión abre aunque no esté fijada en la barra y cabe en la pantalla. Las extensiones que abren su propia ventana lo hacen en una pestaña, como en Kiwi. Y si Android cierra una extensión para liberar memoria, vuelve sola.

## Liviano

La base es [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android): no hay cuenta de Google, ni sincronización, ni servicios de Google corriendo en segundo plano. Kiwi NXT tampoco precarga páginas que quizá no abras, y aísla los sitios como lo hace Chrome para Android en vez de darle un proceso a cada uno. La memoria se queda para tus pestañas.

Se compila solo para teléfonos de 64 bits (arm64-v8a), que son casi todos los que salieron desde 2017.

## Protegido desde el inicio

uBlock Origin viene instalado, con sus listas contra anuncios, rastreadores y sitios de malware ya activas. Una página sin anuncios también carga menos y gasta menos datos y batería.

En Ajustes puedes sumar un DNS seguro, que cifra tus consultas, y elegirlo entre 14 servicios. Los primeros de la lista, como AdGuard DNS, bloquean anuncios y malware a la vez. Mientras no elijas uno se usa el de tu conexión. Nada de esto pasa por Google: Kiwi NXT no trae Safe Browsing ni sincroniza tu historial con ninguna cuenta.

## Míralo en acción

<p align="center"><img src="docs/capturas.png" alt="Capturas: panel de uBlock Origin con 5 anuncios bloqueados, velocidad de red y rendimiento del DevKit, y Tamper Dev" width="100%"></p>
<p align="center"><sub>Capturas reales en Chromium a tamaño de teléfono: el panel de uBlock Origin sobre una página de prueba, Kiwi NXT DevKit y Tamper Dev, tal como vienen incluidos.</sub></p>

## Qué trae

| Incluido | Para qué sirve |
|---|---|
| **uBlock Origin** | El bloqueador completo (MV2), con sus listas contra anuncios, rastreadores y malware. Lo administras desde su panel. |
| **Kiwi NXT DevKit** | Herramientas de desarrollo en el teléfono: velocidad de red, cookies y almacenamiento, el código de la página y su rendimiento (Web Vitals). |
| **Tamper Dev** | Intercepta y edita peticiones HTTP y HTTPS sin configurar un proxy. |
| **Kiwi NXT Tienda** | Un botón para añadir extensiones desde Chrome Web Store, Edge Add-ons y Opera Addons. Llega con la siguiente versión. |
| **DNS seguro** | 14 servicios a un toque en Ajustes > Privacidad y seguridad. 4 bloquean anuncios y malware a la vez. [Cuál elegir](docs/DNS-SEGURO.md). |
| **Lo que se extrañaba de Kiwi** | Instalar `.zip` y `.crx` desde `chrome://extensions` (también con el `manifest.json` dentro de una carpeta), extensiones sin modo de desarrollador y ventanas de extensión como pestañas. |

El detalle función por función está en [`docs/KIWI-PARIDAD.md`](docs/KIWI-PARIDAD.md).

<details>
<summary><b>Los paneles del DevKit</b></summary>
<br>

Ábrelo desde el icono de extensiones, en la página que quieras revisar.

| Panel | Qué hace |
|---|---|
| Red | 8 perfiles de velocidad (de 5G a sin conexión), lista de peticiones y tiempos de carga |
| Aplicación | Cookies (también las HttpOnly), Local y Session Storage, IndexedDB, Cache Storage, service workers y borrar datos del sitio |
| Fuentes | Los archivos de la página con colores, búsqueda y un botón para formatear código minificado |
| Rendimiento | LCP, INP, CLS, FCP y TTFB de cada navegación (también en apps de una sola página), interacciones lentas con el script culpable, memoria y trazas para abrir en las DevTools de una PC |

</details>

## Instalar

1. Revisa que tu teléfono tenga **Android 10 o más nuevo** y sea de **64 bits** (arm64-v8a).
2. Baja el APK de la versión más nueva en [Releases](../../releases). Si trae uno solo (`KiwiNXT-arm64.apk`), es ese. Si trae 2, elige uno: son el mismo navegador con la misma firma.
   - `KiwiNXT-arm64-smalldownload.apk` (unos 190 MB): se baja más rápido. Ya instalado ocupa más, porque Android descomprime sus librerías.
   - `KiwiNXT-arm64-smallinstall.apk` (unos 365 MB): tarda más en bajar, pero ya instalado ocupa menos.
3. Ábrelo. Si Android pregunta, permite instalar apps de esa fuente.
4. Abre Kiwi NXT. En unos segundos aparecen uBlock Origin, Kiwi NXT DevKit y Tamper Dev en `chrome://extensions`.

Las versiones nuevas se instalan encima y conservas tus datos, sin importar qué APK tenías.

### Para sacarle más

- Bloquea anuncios y malware también por DNS: Ajustes > Privacidad y seguridad > Usar DNS seguro > AdGuard DNS (Ads + Malware). Si una página deja de funcionar, usa Quad9 (9.9.9.9), que solo bloquea malware y phishing. Hay más: [cuál elegir](docs/DNS-SEGURO.md). Si en alguna red no carga ninguna página (pasa en algunas escuelas y oficinas), regresa al proveedor de tu conexión.
- Suma la lista contra phishing desde el panel de uBlock: ⚙ > Listas de filtros > Malware y seguridad > Phishing URL Blocklist > Aplicar cambios. Usa un poco más de memoria.
- Fija tus extensiones favoritas tocándolas en el menú de extensiones. En la barra del teléfono caben 1 o 2, más en horizontal, y las demás abren igual desde el menú.

Si ya tenías uBlock Origin instalado desde su `.zip`, se queda el tuyo y no se duplica.

## Estado

- Compila gratis en GitHub Actions y en servidores propios. Se ha probado en Galaxy Note 9, Galaxy S10, Redmi Note 13 y Galaxy A15.
- El DevKit, la Tienda, Tamper Dev y los arreglos de extensiones pasan 184 pruebas de punta a punta en Chromium 158. Están en [`pruebas/`](pruebas/) y corren solas en cada cambio, junto con las de los scripts.
- **Error conocido hasta la versión r3:** las extensiones instaladas desde un `.zip`, también las 3 incluidas, desaparecen al volver a abrir el navegador. Ya está corregido en el código y llega con la siguiente versión. Al instalarla encima, las incluidas regresan solas con sus ajustes.
- Por probar en teléfonos: ese arreglo, la barra, las ventanas y la página de extensiones que se adaptan a cada pantalla, uBlock Origin incluido, la lista de DNS seguro y el aislamiento de sitios como Chrome.
- uBlock Origin se mantiene al día solo: cada lunes un flujo revisa si salió una versión nueva y prepara el cambio. Sus listas de filtros se actualizan solas en el teléfono.
- Cada versión nueva de ungoogled-chromium-android se revisa en minutos con `scripts/06-probar-version.sh` antes de compilarla.

<details>
<summary><b>Base técnica</b></summary>
<br>

| Parte | Detalle |
|---|---|
| Motor | Chromium **158.0.8127.88**, de [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) `158.0.8127.88-1` |
| Arquitectura | `arm64` (arm64-v8a) |
| Paquete | `org.kiwinext.browser`: se instala junto a otros navegadores, también junto al Kiwi original |
| Capa Kiwi NXT | Parches en [`patches/KiwiNext/`](patches/KiwiNext/), extensiones en [`extensiones/`](extensiones/), marca en [`marca/`](marca/) |
| Compilación | Gratis en GitHub Actions, por tramos ([guía](tutoriales/GUIA-GITHUB-GRATIS.md)), o en tu propia máquina ([guía](tutoriales/COMPILAR.md)) |

</details>

## Súmate

Kiwi NXT es de quien lo usa. Puedes reportar un error, avisar de una extensión que no funciona, traducir, mejorar la documentación o mandar código; todo empieza en [`CONTRIBUTING.md`](CONTRIBUTING.md).

¿Quieres tu propio navegador? Haz un fork, cambia el nombre, el paquete y el repositorio en [`config.env`](config.env) y compílalo gratis en tu cuenta de GitHub. Los accesos de la pestaña nueva de tu fork llevan a tu repositorio, no a este.

## Documentación

| Dónde | Qué encuentras |
|---|---|
| [`tutoriales/`](tutoriales/) | Compilar gratis en GitHub, en un servidor rentado o en tu PC, y [medir cuánta memoria usa](tutoriales/MEDIR-MEMORIA.md) |
| [`extensiones/README.md`](extensiones/README.md) | DevKit, Tienda, Tamper Dev y uBlock Origin: uso, pruebas y cómo actualizar las que vienen incluidas |
| [`marca/`](marca/) | Logo, iconos, banner y cómo regenerarlos |
| [`docs/`](docs/) | Informe técnico, paridad con Kiwi Browser y plan del DevKit |

## Créditos y licencias

- [Kiwi Browser](https://github.com/kiwibrowser), de Arnaud Granal y su comunidad, y su proyecto src.next: la idea y el camino que Kiwi NXT continúa.
- [Chromium](https://www.chromium.org/) (BSD-3-Clause), [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) (BSD-3-Clause) y [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) (GPL-3.0).
- [uBlock Origin](https://github.com/gorhill/uBlock), de Raymond Hill y colaboradores (GPL-3.0), incluido sin cambios salvo su `key`.
- Tamper Dev, basado en Tamper Chrome de Google LLC (Apache 2.0, ver [`extensiones/licencias/`](extensiones/licencias/)).
- Las imágenes usan la fuente Poppins (SIL Open Font License) e iconos de Material Icons (Apache 2.0).

El código de este repositorio se publica bajo la licencia GPL-3.0 ([`LICENSE`](LICENSE)). Chrome y Chromium son marcas de Google LLC. Kiwi NXT es un proyecto independiente: no está afiliado a Google ni a los autores del Kiwi Browser original.
