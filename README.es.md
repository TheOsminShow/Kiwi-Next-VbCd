<p align="right"><a href="README.md">English</a> · <b>Español</b></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="marca/kiwi-nxt-banner-oscuro.webp">
    <img src="marca/kiwi-nxt-banner.webp" alt="Kiwi NXT Browser: extensiones de Chrome en Android, sin recortes" width="100%">
  </picture>
</p>

<p align="center">
  <b>Continuación no oficial de <a href="https://github.com/kiwibrowser/src.next">Kiwi Browser (src.next)</a> para Android:</b><br>
  Chromium actual, extensiones MV2 y MV3, y herramientas de desarrollo incluidas.
</p>

<p align="center">
  <a href="../../releases"><b>Descargar el APK</b></a> &nbsp;·&nbsp;
  <a href="#qué-trae">Qué trae</a> &nbsp;·&nbsp;
  <a href="#instalar">Instalar</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.es.md">Aportar</a>
</p>

<p align="center">
  <a href="../../releases"><img alt="Última versión" src="https://img.shields.io/github/v/release/TheOsminShow/Kiwi-Next-VbCd?label=versi%C3%B3n&color=2F7FD6&labelColor=10263F"></a>
  <img alt="Android 10+" src="https://img.shields.io/badge/Android-10%2B-76DB93?logo=android&logoColor=white&labelColor=10263F">
  <img alt="arm64-v8a" src="https://img.shields.io/badge/arquitectura-arm64--v8a-38BDB8?labelColor=10263F">
  <img alt="Chromium 158" src="https://img.shields.io/badge/base-ungoogled--chromium%20158-2F7FD6?labelColor=10263F">
  <img alt="Extensiones MV2 y MV3" src="https://img.shields.io/badge/extensiones-MV2%20%2B%20MV3-2F7FD6?labelColor=10263F">
  <img alt="Licencia GPL-3.0" src="https://img.shields.io/badge/licencia-GPL--3.0-5F7B96?labelColor=10263F">
</p>

Kiwi NXT es un navegador para Android construido alrededor de una idea: que las extensiones de Chrome funcionen en el teléfono como en la computadora. Retoma el camino de Kiwi Browser, lo monta sobre un Chromium actual sin servicios de Google y llega con protección desde el primer día. Todo eso sin volverse pesado.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/pilares-oscuro.webp">
    <img src="docs/pilares.webp" alt="Los tres pilares de Kiwi NXT: extensiones sin recortes, liviano y protegido desde el inicio" width="100%">
  </picture>
</p>

## Extensiones sin recortes

Instalas extensiones de Chrome desde un `.zip` o un `.crx`, y siguen funcionando aunque apagues el modo de desarrollador. Corren las Manifest V2, las que Chrome ya no acepta (por eso aquí sí funciona uBlock Origin completo), y también las V3.

Lo que en otros navegadores falla en el teléfono, aquí está resuelto. El menú de una extensión abre aunque no esté fijada en la barra y, desde la r7, su ventana se adapta a tu pantalla y a lo que muestra. Las extensiones que abren su propia ventana lo hacen en una pestaña, como en Kiwi. Y si Android cierra una extensión para liberar memoria, vuelve sola.

## Liviano

La base es [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android): no hay cuenta de Google, ni sincronización, ni servicios de Google corriendo en segundo plano. Kiwi NXT tampoco precarga páginas que quizá no abras, y aísla los sitios como lo hace Chrome para Android en vez de darle un proceso a cada uno. La memoria se queda para tus pestañas.

Se compila solo para teléfonos de 64 bits (arm64-v8a), que son casi todos los que salieron desde 2017.

## Protegido desde el inicio

uBlock Origin viene instalado, con sus listas contra anuncios, rastreadores y sitios de malware ya activas. Una página sin anuncios también carga menos y gasta menos datos y batería.

En Ajustes puedes sumar un DNS seguro, que cifra tus consultas, y elegirlo entre 14 servicios. Los primeros de la lista, como AdGuard DNS, bloquean anuncios y malware a la vez. Mientras no elijas uno se usa el de tu conexión. Nada de esto pasa por Google: Kiwi NXT no trae Safe Browsing ni sincroniza tu historial con ninguna cuenta.

## Míralo en acción

<table>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-ublock.webp" alt="Panel de uBlock Origin con 6 peticiones bloqueadas en una página de prueba" width="100%"><br><b>uBlock Origin</b><br><sub>El bloqueador completo,<br>con sus listas ya puestas</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-extensiones.webp" alt="Menú de extensiones con Kiwi NXT DevKit, Kiwi NXT Tienda, Tamper Dev y uBlock Origin" width="100%"><br><b>Extensiones incluidas</b><br><sub>Se abren desde el menú,<br>aunque no estén fijadas</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-tienda.webp" alt="Panel de Kiwi NXT Tienda con Chrome Web Store, Edge Add-ons y Opera Addons" width="100%"><br><b>Kiwi NXT Tienda</b><br><sub>Extensiones de 3 tiendas,<br>con un botón</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-dns.webp" alt="Lista de servicios de DNS seguro, con AdGuard DNS al principio" width="100%"><br><b>DNS seguro</b><br><sub>14 servicios, también<br>contra anuncios</sub></td>
  </tr>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-menu.webp" alt="Menú principal con un icono propio en cada opción" width="100%"><br><b>Iconos propios</b><br><sub>Un dibujo distinto<br>para cada opción</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-oscuro.webp" alt="Menú con el Tema oscuro encendido" width="100%"><br><b>Tema oscuro</b><br><sub>Se enciende y se apaga<br>desde el menú</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-pestanas.webp" alt="Vista de pestañas en cuadrícula con seis pestañas abiertas" width="100%"><br><b>Tus pestañas</b><br><sub>En cuadrícula,<br>o en lista si la prefieres</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-buzon.webp" alt="Pestañas como tarjetas encimadas, con el título y un trozo de cada página" width="100%"><br><b>Buzón de carpetas</b><br><sub>Otra forma de ver<br>tus pestañas</sub></td>
  </tr>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-red.webp" alt="Panel Red del DevKit con la velocidad y la lista de peticiones" width="100%"><br><b>DevKit: Red</b><br><sub>De 5G a sin conexión,<br>y cada petición</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-rendimiento.webp" alt="Panel Rendimiento del DevKit con las métricas de la página" width="100%"><br><b>DevKit: Rendimiento</b><br><sub>Las Web Vitals<br>y qué script te frena</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-sesion.webp" alt="Panel Pasar sesión del DevKit" width="100%"><br><b>DevKit: Pasar sesión</b><br><sub>Lleva tu cuenta abierta<br>a otro teléfono</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/tamper-dev.webp" alt="Tamper Dev con una petición interceptada" width="100%"><br><b>Tamper Dev</b><br><sub>Intercepta y edita<br>peticiones sin proxy</sub></td>
  </tr>
</table>

<p align="center"><sub>Capturas reales. Las 2 primeras filas son del navegador (r5 y r6) en un Android 10 emulado; la última, el DevKit y Tamper Dev que vienen incluidos, en Chromium a tamaño de teléfono. La tienda «Café Kiwi» es una página de prueba.</sub></p>

## Qué trae

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Incluido | Para qué sirve |
|:-:|---|---|
| <img src="docs/iconos/bloqueador.svg" width="36" alt=""> | **uBlock Origin** | El bloqueador completo (MV2), con sus listas contra anuncios, rastreadores y malware. Lo administras desde su panel. |
| <img src="docs/iconos/devkit.svg" width="36" alt=""> | **Kiwi NXT DevKit** | Herramientas de desarrollo en el teléfono: velocidad de red, cookies y almacenamiento, el código de la página y su rendimiento (Web Vitals). |
| <img src="docs/iconos/peticiones.svg" width="36" alt=""> | **Tamper Dev** | Intercepta y edita peticiones HTTP y HTTPS sin configurar un proxy. |
| <img src="docs/iconos/dns.svg" width="36" alt=""> | **DNS seguro** | 14 servicios a un toque en Ajustes > Privacidad y seguridad. 4 bloquean anuncios y malware a la vez. [Cuál elegir](docs/DNS-SEGURO.md). |
| <img src="docs/iconos/extensiones.svg" width="36" alt=""> | **Instalar `.zip` y `.crx`** | Desde `chrome://extensions`, también con el `manifest.json` dentro de una carpeta. Siguen encendidas sin el modo de desarrollador. También acepta el formato viejo (CRX2), como el de Opera. |
| <img src="docs/iconos/tienda.svg" width="36" alt=""> | **Kiwi NXT Tienda** | Un botón para añadir extensiones desde Chrome Web Store, Edge Add-ons y Opera Addons. |

### Lo que se extrañaba de Kiwi

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Función | Cómo funciona |
|:-:|---|---|
| <img src="docs/iconos/menu.svg" width="36" alt=""> | **Menú a tu manera** | Cada opción tiene su icono y, si quieres, las extensiones salen primero (Ajustes > Apariencia). |
| <img src="docs/iconos/oscuro.svg" width="36" alt=""> | **Modo noche ajustable** | En Ajustes > Apariencia > Tema puedes oscurecer también las páginas, pasarlas a escala de grises, subir o bajar el contraste y atenuar las fotos. El "Tema oscuro" se enciende desde el menú. |
| <img src="docs/iconos/pestanas.svg" width="36" alt=""> | **Pestañas a tu gusto** | En cuadrícula, en la lista clásica de títulos o en un buzón de carpetas (Ajustes > Apariencia). |
| <img src="docs/iconos/buscar.svg" width="36" alt=""> | **Barra y gestos** | La barra puede quedarse siempre visible y no borrar la dirección al tocarla. Con botones de navegación, deslizar desde un borde va atrás o adelante. |
| <img src="docs/iconos/borrar.svg" width="36" alt=""> | **Borrar datos desde el menú** | Historial, cookies, caché y pestañas, desde siempre y con confirmación. También puedes cerrar todas las pestañas al salir. |
| <img src="docs/iconos/historial.svg" width="36" alt=""> | **Aviso de versión nueva** | En Ajustes > Acerca de: cuando tú lo pidas o cada 15 días. Te lleva a la descarga; no instala nada por su cuenta. |

Todo esto está en la **[r7](../../releases)**, la versión estable más nueva. Si tienes la r5 o una anterior, actualiza para tener Kiwi NXT Tienda, el formato `.crx` viejo, el tema oscuro en el menú y el buzón de carpetas.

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
4. Abre Kiwi NXT. En unos segundos aparecen uBlock Origin, Kiwi NXT DevKit, Kiwi NXT Tienda y Tamper Dev en `chrome://extensions`.

Las versiones nuevas se instalan encima y conservas tus datos, sin importar qué APK tenías.

### Para sacarle más

- Bloquea anuncios y malware también por DNS: Ajustes > Privacidad y seguridad > Usar DNS seguro > AdGuard DNS (Ads + Malware). Si una página deja de funcionar, usa Quad9 (9.9.9.9), que solo bloquea malware y phishing. Hay más: [cuál elegir](docs/DNS-SEGURO.md). Si en alguna red no carga ninguna página (pasa en algunas escuelas y oficinas), regresa al proveedor de tu conexión.
- Suma la lista contra phishing desde el panel de uBlock: ⚙ > Listas de filtros > Malware y seguridad > Phishing URL Blocklist > Aplicar cambios. Usa un poco más de memoria.
- Fija tus extensiones favoritas tocándolas en el menú de extensiones. En la barra del teléfono caben 1 o 2, más en horizontal, y las demás abren igual desde el menú.

Si ya tenías uBlock Origin instalado desde su `.zip`, se queda el tuyo y no se duplica.

## Estado

- Compila gratis en GitHub Actions y en servidores propios. Se ha probado en Galaxy Note 9, Galaxy S10, Redmi Note 13 y Galaxy A15.
- El DevKit, la Tienda, Tamper Dev y los arreglos de extensiones pasan 256 pruebas de punta a punta en Chromium 159. Están en [`pruebas/`](pruebas/) y corren solas en cada cambio, junto con las de los scripts.
- En el Galaxy S10 ya se comprobó que funcionan el DevKit y Tamper Dev, que no sale el aviso de depuración, que una `.crx` descargada abre su ventana para instalarla y que el tema oscuro se enciende y se apaga desde el menú.
- **¿Tienes la r3 o una anterior? Actualiza.** En esas versiones, las extensiones instaladas desde un `.zip`, también las 3 incluidas, desaparecen al volver a abrir el navegador. Al instalar la nueva encima, las incluidas regresan solas con sus ajustes.
- Por probar en más teléfonos: las funciones de Kiwi de la tabla de arriba, la barra y las ventanas que se adaptan a cada pantalla, la lista de DNS seguro y el aislamiento de sitios como Chrome.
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

Kiwi NXT es de quien lo usa. Puedes reportar un error, avisar de una extensión que no funciona, traducir, mejorar la documentación o mandar código; todo empieza en [`CONTRIBUTING.es.md`](CONTRIBUTING.es.md).

¿Quieres tu propio navegador? Haz un fork, cambia el nombre, el paquete y el repositorio en [`config.env`](config.env) y compílalo gratis en tu cuenta de GitHub. Los accesos de la pestaña nueva de tu fork llevan a tu repositorio, no a este.

## Documentación

| Dónde | Qué encuentras |
|---|---|
| [`tutoriales/`](tutoriales/) | Compilar gratis en GitHub, en un servidor rentado o en tu PC, y [medir cuánta memoria usa](tutoriales/MEDIR-MEMORIA.md) |
| [`extensiones/README.md`](extensiones/README.md) | DevKit, Tienda, Tamper Dev y uBlock Origin: uso, pruebas y cómo actualizar las que vienen incluidas |
| [`marca/`](marca/) | Logo, iconos, imágenes de este README y cómo regenerarlas. El [kit de marca](marca/kit/) trae el manual en PDF y las piezas listas |
| [`docs/`](docs/) | Informe técnico, paridad con Kiwi Browser y plan del DevKit |

## Créditos y licencias

- [Kiwi Browser](https://github.com/kiwibrowser), de Arnaud Granal y su comunidad, y su proyecto [src.next](https://github.com/kiwibrowser/src.next): la idea y el camino que Kiwi NXT continúa.
- [Chromium](https://www.chromium.org/) (BSD-3-Clause), [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) (BSD-3-Clause) y [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) (GPL-3.0).
- [uBlock Origin](https://github.com/gorhill/uBlock), de Raymond Hill y colaboradores (GPL-3.0), incluido sin cambios salvo su `key`.
- [Bare Browser](https://github.com/BareBrowser/bare-browser), Copyright (c) 2026, Bare contributors (BSD-3-Clause): el panel lateral de pestañas, que es opcional, está adaptado de su código.
- Tamper Dev, basado en Tamper Chrome de Google LLC (Apache 2.0, ver [`extensiones/licencias/`](extensiones/licencias/)).
- Las imágenes usan la fuente Poppins (SIL Open Font License) y los iconos propios de Kiwi NXT; los de los 3 pilares son de Material Icons (Apache 2.0).

El código de este repositorio se publica bajo la licencia GPL-3.0 ([`LICENSE`](LICENSE)). Chrome y Chromium son marcas de Google LLC. Kiwi NXT es un proyecto independiente: no está afiliado a Google ni a los autores del Kiwi Browser original.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="marca/kit/03-imagotipo/svg/kiwi-nxt-horizontal-blanco.svg">
    <img src="marca/kit/03-imagotipo/svg/kiwi-nxt-horizontal-color.svg" alt="Kiwi NXT" height="48">
  </picture>
</p>
