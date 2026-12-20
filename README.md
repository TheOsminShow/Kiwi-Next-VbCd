<p align="right"><b>Español</b> · <a href="README.en.md">English</a></p>

<p align="center">
  <img src="marca/kiwi-nxt-banner.png" alt="Kiwi NXT Browser: el navegador enfocado en extensiones para Android" width="100%">
</p>

<h1 align="center">Kiwi NXT Browser</h1>
<p align="center"><b>El Navegador enfocado en Extensiones para Android</b><br>Kiwi vuelve: más moderno, más liviano y abierto a todos.</p>

<p align="center">
  <img alt="Android 10+" src="https://img.shields.io/badge/Android-10%2B-3DDC84?logo=android&logoColor=white">
  <img alt="arm64-v8a" src="https://img.shields.io/badge/arquitectura-arm64--v8a-2F7FD6">
  <img alt="Chromium 158" src="https://img.shields.io/badge/base-ungoogled--chromium%20158-4FD8C4">
  <img alt="Extensiones MV2 y MV3" src="https://img.shields.io/badge/extensiones-MV2%20%2B%20MV3-10263F">
  <img alt="Licencia GPL-3.0" src="https://img.shields.io/badge/licencia-GPL--3.0-blue">
</p>

<p align="center">
  <a href="../../releases"><b>⬇️ Descargar el APK</b></a> &nbsp;·&nbsp;
  <a href="#funciones"><b>✨ Funciones</b></a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md"><b>🤝 Aportar</b></a>
</p>

> 🚀 **Kiwi NXT está listo para su lanzamiento.** Un navegador de código abierto, independiente y hecho para una sola cosa: que tus extensiones favoritas funcionen en tu teléfono Android.

## ¿Extrañas Kiwi Browser?

Kiwi Browser fue durante años **el** navegador para usar extensiones de escritorio en Android. **Kiwi NXT lo rescata y lo moderniza**, partiendo de Kiwi Browser y de su proyecto de mantenimiento **src.next**: un Chromium actual, sin el peso de los servicios de Google, y las funciones que hicieron querido a Kiwi traídas de vuelta por caminos nuevos.

Y esta vez es **de todos**: el código está abierto, cualquiera puede aportar y cada quien puede hacer su propio fork.

## Por qué Kiwi NXT

| | |
|---|---|
| 🧩 **Extensiones primero** | Instala extensiones de Chrome desde un `.zip` o `.crx`, con **Manifest V2 activo** (el que Chrome quitó) y también Manifest V3. Siguen funcionando con el modo desarrollador apagado. |
| 🪶 **Liviano, como el Kiwi original** | Basado en [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android): sin cuenta de Google, sin sincronización y sin servicios de Google cargando en segundo plano. Aísla los sitios como Chrome para Android, no todos: más memoria para tus pestañas. |
| 📱 **Hecho para teléfonos modernos** | Compilado para **arm64-v8a** (ARMv8, 64 bits), el formato de casi todos los teléfonos desde 2017. La barra y las ventanas de extensiones se adaptan al tamaño de cada pantalla. |
| 🛠️ **DevKit incluido** | Las F12 de la PC, en el teléfono: velocidad de red, cookies y almacenamiento, código de la página y rendimiento (Web Vitals). |
| 🔧 **Tamper Dev incluido** | Intercepta y edita peticiones HTTP/HTTPS sin proxy. Funcionan sus versiones Manifest V2 y V3. |
| 🛡️ **uBlock Origin incluido** | Viene instalado en su versión MV2 completa, con sus listas contra anuncios, rastreadores y malware. Las páginas cargan menos y gastan menos datos y batería. |
| 🔒 **Protección sin Google** | Sin Safe Browsing ni datos para Google: te protegen las listas de malware de uBlock y, si quieres, **Quad9** (DNS seguro que bloquea malware y phishing), a un toque en Ajustes. |
| 🐞 **Menos errores con extensiones** | Los menús de extensiones abren aunque no estén fijadas y caben en la pantalla, las ventanas de extensiones se abren como pestañas, y una extensión que Android cierra vuelve sola. |

## Míralo en acción

<p align="center"><img src="docs/capturas.png" alt="Kiwi NXT DevKit (velocidad de red, rendimiento y fuentes) y Tamper Dev" width="100%"></p>
<p align="center"><sub>Kiwi NXT DevKit y Tamper Dev, tal como vienen incluidos, en Chromium 158 a tamaño de teléfono.</sub></p>

## Funciones

**Kiwi NXT DevKit** viene instalado: ábrelo desde el icono de extensiones, en la página que quieras revisar.

| Panel | Qué hace |
|---|---|
| **Red** | 8 perfiles de velocidad (5G, 4G+, 4G, 3G+, 3G, 2G, sin conexión), lista de peticiones y tiempos de carga |
| **Aplicación** | Cookies (también HttpOnly), Local/Session Storage, IndexedDB, Cache Storage, service workers y borrar datos del sitio |
| **Fuentes** | Archivos de la página con colores, búsqueda y botón **Formatear** para leer código minificado |
| **Rendimiento** | LCP, INP, CLS, FCP y TTFB por navegación (también en apps de una sola página), interacciones lentas con el script culpable, memoria y trazas para abrir en DevTools de una PC |

**Lo que Kiwi NXT rescata de Kiwi Browser:** instalar `.zip` y `.crx` desde `chrome://extensions` (también `.zip` con el `manifest.json` dentro de una carpeta), extensiones sin modo desarrollador, ventanas de extensiones como pestañas y recuperación de extensiones que Android cierra. El detalle, función por función: [`docs/KIWI-PARIDAD.md`](docs/KIWI-PARIDAD.md).

## Instálalo en un minuto

1. Revisa tu teléfono: **Android 10 o más nuevo** y **64 bits** (arm64-v8a). Casi todos los teléfonos desde 2017 lo son.
2. Baja `KiwiNXT-arm64.apk` de [**Releases**](../../releases).
3. Ábrelo en el teléfono. Si Android pregunta, permite instalar apps de esa fuente.
4. Abre Kiwi NXT: a los pocos segundos aparecen **Kiwi NXT DevKit**, **Tamper Dev** y **uBlock Origin** en `chrome://extensions`.

Las versiones nuevas se instalan encima y conservan tus datos: baja el APK nuevo de Releases y ábrelo.

## Protegido desde el primer día

1. **uBlock Origin ya viene instalado.** Bloquea anuncios, rastreadores y sitios con malware. Tócalo en el menú de extensiones para ver qué bloqueó o para apagarlo en un sitio.
2. **Quad9 (opcional, 1 minuto):** Ajustes > Privacidad y seguridad > **Usar DNS seguro** > elige otro proveedor > **Quad9 (9.9.9.9)**. Bloquea dominios de malware y phishing en todas las páginas. Si en alguna red ninguna página carga (algunas escuelas u oficinas bloquean el DNS seguro), vuelve al proveedor de tu conexión.
3. **Más contra phishing (opcional):** panel de uBlock > ⚙ > **Listas de filtros** > **Malware y seguridad** > marca **Phishing URL Blocklist** > **Aplicar cambios**. Usa algo más de memoria.

¿Ya tenías uBlock Origin instalado desde su `.zip`? Se queda el tuyo y no se duplica.

Para fijar una extensión en la barra, tócala en el menú de extensiones. En la barra del teléfono caben 1 o 2 iconos fijados (más en horizontal); los demás quedan en el menú de extensiones y su menú se abre igual.

## Base técnica

| | |
|---|---|
| Motor | Chromium **158.0.8127.88**, de [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) `158.0.8127.88-1` |
| Arquitectura | `arm64` (arm64-v8a) |
| Paquete | `org.kiwinext.browser`: se instala junto a otros navegadores, también junto al Kiwi original |
| Capa Kiwi NXT | Parches en [`patches/KiwiNext/`](patches/KiwiNext/), extensiones en [`extensiones/`](extensiones/), marca en [`marca/`](marca/) |
| Compilación | Gratis en GitHub Actions, por tramos ([guía](tutoriales/GUIA-GITHUB-GRATIS.md)), o en tu propia máquina ([guía](tutoriales/COMPILAR.md)) |

## Estado del proyecto

- ✅ Compila gratis en GitHub Actions y en servidores propios; probado en Galaxy Note 9, Galaxy S10, Redmi Note 13 y Galaxy A15.
- ✅ DevKit, Tamper Dev incluido y los arreglos de extensiones, probados en Chromium 158: 90 pruebas de punta a punta ([`docs/INFORME.md`](docs/INFORME.md)).
- 🧪 Nuevo, por probar en teléfonos: barra y ventanas que se adaptan a cada pantalla, uBlock Origin incluido, Quad9 en DNS seguro y menos memoria con el aislamiento de Chrome. Compilan y entran en la 158; uBlock se probó empacado tal como va.
- 🔜 Cada versión nueva de ungoogled-chromium-android se revisa en minutos con `scripts/06-probar-version.sh` antes de compilarla.

## Únete

Kiwi NXT crece con su comunidad. Todo suma: reportar un error, avisar de una extensión que no funciona, traducir, mejorar la documentación o escribir código. Empieza por [`CONTRIBUTING.md`](CONTRIBUTING.md).

¿Quieres tu propio navegador? **Haz un fork**: cambia el nombre, el paquete y el repositorio en [`config.env`](config.env) y compílalo gratis en tu cuenta de GitHub. Los accesos de la pestaña nueva de tu fork llevan a tu repositorio, no a este.

## Documentación

| | |
|---|---|
| [`tutoriales/`](tutoriales/) | Guías paso a paso: compilar gratis en GitHub, en un servidor rentado o en tu PC, y [medir la memoria](tutoriales/MEDIR-MEMORIA.md) |
| [`extensiones/README.md`](extensiones/README.md) | DevKit, Tamper Dev y uBlock Origin: uso, pruebas y cómo actualizar las que vienen incluidas |
| [`marca/`](marca/) | Logo, iconos, banner y cómo regenerarlos |
| [`docs/`](docs/) | Informe técnico, paridad con Kiwi Browser y plan del DevKit |

## Créditos y licencias

- **[Kiwi Browser](https://github.com/kiwibrowser)** de Arnaud Granal y su comunidad, y su proyecto **src.next**: la idea y el camino que Kiwi NXT continúa.
- **[Chromium](https://www.chromium.org/)** (BSD-3-Clause), **[ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium)** (BSD-3-Clause) y **[ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android)** (GPL-3.0).
- **Tamper Dev**, basado en Tamper Chrome de Google LLC (Apache 2.0, ver [`extensiones/licencias/`](extensiones/licencias/)).
- **[uBlock Origin](https://github.com/gorhill/uBlock)** de Raymond Hill y colaboradores (GPL-3.0), incluido sin cambios salvo su `key`.
- Las imágenes de la marca usan la fuente Poppins (SIL Open Font License).

El código de este repositorio se publica bajo la licencia **GPL-3.0** ([`LICENSE`](LICENSE)). Chrome y Chromium son marcas de Google LLC. Kiwi NXT es un proyecto independiente: no está afiliado a Google ni a los autores del Kiwi Browser original.
