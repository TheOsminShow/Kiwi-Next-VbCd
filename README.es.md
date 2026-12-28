<p align="right"><a href="README.md">English</a> · <b>Español</b></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="marca/kiwi-nxt-banner-oscuro.webp">
    <img src="marca/kiwi-nxt-banner.webp" alt="Kiwi NXT Browser: extensiones de Chrome en Android, sin recortes" width="100%">
  </picture>
</p>

<p align="center">
  <a href="#instalar"><b>Descargar el APK</b></a> &nbsp;·&nbsp;
  <a href="#tu-navegador-a-tu-gusto">Interfaz</a> &nbsp;·&nbsp;
  <a href="#protegido-desde-el-inicio">Privacidad</a> &nbsp;·&nbsp;
  <a href="#extensiones-sin-recortes">Extensiones</a> &nbsp;·&nbsp;
  <a href="#estado">Estado</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.es.md">Contribuir</a>
</p>

<p align="center">
  <a href="../../releases/latest"><img alt="Última versión" src="https://img.shields.io/github/v/release/TheOsminShow/Kiwi-Next-VbCd?label=versi%C3%B3n&color=2F7FD6&labelColor=10263F"></a>
  <img alt="Android 10+" src="https://img.shields.io/badge/Android-10%2B-76DB93?logo=android&logoColor=white&labelColor=10263F">
  <img alt="arm64-v8a" src="https://img.shields.io/badge/arquitectura-arm64--v8a-38BDB8?labelColor=10263F">
  <img alt="Chromium 159" src="https://img.shields.io/badge/base-ungoogled--chromium%20159-2F7FD6?labelColor=10263F">
  <img alt="Extensiones MV2 y MV3" src="https://img.shields.io/badge/extensiones-MV2%20%2B%20MV3-2F7FD6?labelColor=10263F">
  <img alt="Licencia GPL-3.0" src="https://img.shields.io/badge/licencia-GPL--3.0-5F7B96?labelColor=10263F">
</p>

# Kiwi NXT: navegador para Android con extensiones de Chrome

Kiwi NXT es un navegador gratis para Android que usa extensiones de Chrome, Manifest V2 y V3, y trae uBlock Origin completo. Es la continuación no oficial de [Kiwi Browser](https://github.com/kiwibrowser/src.next), con un Chromium actual y sin servicios de Google. Arranca ligero y protegido; lo demás lo enciendes tú.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/pilares-oscuro.webp">
    <img src="docs/pilares.webp" alt="Los 3 pilares de Kiwi NXT: extensiones sin recortes, ligero y protegido desde el inicio" width="100%">
  </picture>
</p>

## Tu navegador, a tu gusto

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/interfaz-oscuro.webp">
    <img src="docs/interfaz.webp" alt="Cuatro caras del mismo navegador: clásica, limpia, con el panel lateral de pestañas y en negro puro" width="100%">
  </picture>
</p>

Kiwi NXT abre con la interfaz que ya conoce quien usó Kiwi. Si prefieres una más despejada, entra a **Configuración > Diseño > Estilo de la interfaz** y elige **Limpio**: los botones, el menú y las pestañas bajan al alcance del pulgar. Cada parte tiene además su propio interruptor, así que puedes armar tu mezcla.

Cada pestaña nueva abre la página de inicio del propio navegador: el buscador, tus accesos directos y una fila con tus favoritos, historial, descargas y extensiones. Sin noticias ni tarjetas sugeridas.

<table>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-inicio.webp" alt="Página de inicio con el logo de Kiwi, el buscador, los accesos directos y una fila con Favoritos, Historial, Descargas y Extensiones" width="100%"><br><b>Página de inicio</b><br><sub>Tus accesos y<br>4 botones a la mano</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-estilo.webp" alt="Ajuste Estilo de la interfaz con las opciones Clásico y Limpio" width="100%"><br><b>Un solo toque</b><br><sub>Clásico, Limpio<br>o tu propia mezcla</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-menu-abajo.webp" alt="Menú principal subiendo desde la parte de abajo de la pantalla" width="100%"><br><b>Menú desde abajo</b><br><sub>Las mismas opciones,<br>cerca del pulgar</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-lectura.webp" alt="Artículo con las barras escondidas y una pastilla con el nombre del sitio" width="100%"><br><b>Al leer</b><br><sub>Las barras se esconden,<br>el nombre del sitio queda</sub></td>
  </tr>
</table>

También puedes elegir los botones de la barra de abajo, deslizarla para cambiar de pestaña, abrir tus pestañas en un panel lateral, oscurecer las páginas web o usar negro puro en pantallas OLED.

## Protegido desde el inicio

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/proteccion-oscuro.webp">
    <img src="docs/proteccion.webp" alt="Protecciones: uBlock Origin, ruido contra huellas, rastreadores disfrazados y dirección local oculta vienen encendidos; enlaces limpios y borrar al salir son opcionales" width="100%">
  </picture>
</p>

El uBlock Origin completo viene instalado, con sus listas contra anuncios, rastreadores y malware ya encendidas. El navegador pone su parte: cambia un poco lo que cada sitio puede leer de tu teléfono, ayuda a uBlock Origin a descubrir rastreadores que se hacen pasar por parte del sitio y no muestra en las llamadas la dirección de tu teléfono en la red local. Si algo falla en un sitio, puedes quitar el ruido solo ahí.

No hay cuenta de Google, ni sincronización, ni estadísticas de uso, y ya no aparecen el botón ni los avisos para iniciar sesión. Tampoco hay Safe Browsing, así que Google no te avisa de sitios peligrosos: uBlock Origin y el DNS seguro que elijas cubren una parte. En [`SECURITY.md`](SECURITY.md) está lo que conviene saber antes de usarlo con cuentas delicadas.

## Extensiones sin recortes

Instalas extensiones de Chrome desde un `.zip`, un `.crx` o una de 3 tiendas, y siguen funcionando con el modo de desarrollador apagado. Funcionan las de Manifest V2, que Chrome ya no acepta, y también las V3. Se abren desde el menú de extensiones, así la barra queda despejada, y su ventana se adapta a tu pantalla.

<table>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-ublock.webp" alt="Panel de uBlock Origin con 6 peticiones bloqueadas en una página de prueba" width="100%"><br><b>uBlock Origin</b><br><sub>El bloqueador completo,<br>con sus listas encendidas</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-tienda.webp" alt="Panel de Kiwi NXT Tienda con Chrome Web Store, Edge Add-ons y Opera Addons" width="100%"><br><b>Kiwi NXT Tienda</b><br><sub>Extensiones de 3 tiendas,<br>con un botón</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-red.webp" alt="Panel Red del DevKit con la velocidad y la lista de peticiones" width="100%"><br><b>Kiwi NXT DevKit</b><br><sub>Red, almacenamiento,<br>código y rendimiento</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/tamper-dev.webp" alt="Tamper Dev con una petición interceptada" width="100%"><br><b>Tamper Dev</b><br><sub>Intercepta y edita<br>peticiones sin un proxy</sub></td>
  </tr>
</table>

Estas 4 vienen incluidas y puedes quitar la que quieras. El DevKit se hizo para este navegador y lleva a tu teléfono lo que hace F12 en una computadora: perfiles de velocidad de red, cada petición, cookies y almacenamiento, el código de la página y sus Web Vitals.

## Ligero de fábrica

El navegador arranca en modo **Ligero**: guarda menos páginas en memoria y, con el ahorro de batería del teléfono encendido, dibuja menos cuadros por segundo. Si a tu teléfono le sobra potencia, en **Configuración > Rendimiento y batería** hay un modo **Completo** y un límite de cuadros que pones tú.

Lo que gasta memoria o batería es opcional y viene apagado. Esto te espera para cuando quieras encenderlo:

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Función | Qué hace y dónde se enciende |
|:-:|---|---|
| <img src="docs/iconos/video.svg" width="36" alt=""> | **Reproductor con gestos** | Video a pantalla completa con gestos para el tiempo, el brillo y el volumen, más velocidad, subtítulos y ventana flotante<br><sub>Configuración > Video y audio</sub> |
| <img src="docs/iconos/audio.svg" width="36" alt=""> | **Sonido con la pantalla apagada** | Los videos siguen sonando al bloquear el teléfono o abrir otra app<br><sub>Configuración > Video y audio</sub> |
| <img src="docs/iconos/descargas.svg" width="36" alt=""> | **Descargar con otra app** | Manda tus descargas al gestor que elijas<br><sub>Configuración > Descargas</sub> |
| <img src="docs/iconos/enlaces.svg" width="36" alt=""> | **Enlaces limpios** | Quita los códigos de rastreo de los enlaces que copias o compartes<br><sub>Configuración > Privacidad y seguridad > Protección contra el rastreo</sub> |
| <img src="docs/iconos/borrar.svg" width="36" alt=""> | **Borrar datos al salir** | Historial, cookies, caché, formularios y permisos: tú eliges qué se va<br><sub>Configuración > Privacidad y seguridad</sub> |
| <img src="docs/iconos/dns.svg" width="36" alt=""> | **DNS seguro** | 14 servicios para elegir, 4 de ellos contra anuncios y malware ([cuál elegir](docs/DNS-SEGURO.md))<br><sub>Configuración > Privacidad y seguridad</sub> |

<details>
<summary><b>Lo que se extrañaba de Kiwi, y más capturas</b></summary>
<br>

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Función | Cómo funciona |
|:-:|---|---|
| <img src="docs/iconos/menu.svg" width="36" alt=""> | **Un menú a tu manera** | Cada opción tiene su propio icono y, si quieres, las extensiones salen primero |
| <img src="docs/iconos/oscuro.svg" width="36" alt=""> | **Modo noche ajustable** | También oscurece las páginas web. Puedes ponerlas en grises, cambiar el contraste y atenuar las fotos |
| <img src="docs/iconos/pestanas.svg" width="36" alt=""> | **Pestañas a tu manera** | En cuadrícula, en la lista clásica de títulos o como pila de carpetas |
| <img src="docs/iconos/buscar.svg" width="36" alt=""> | **Barra y gestos** | La barra puede quedarse siempre visible y conservar la dirección al tocarla. Deslizar desde un borde va atrás o adelante |
| <img src="docs/iconos/historial.svg" width="36" alt=""> | **Aviso de versión nueva** | En Configuración > Acerca de, cuando lo pides o cada 15 días. Nunca instala nada por su cuenta |

<table>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-extensiones.webp" alt="Menú de extensiones con Kiwi NXT DevKit, Kiwi NXT Tienda, Tamper Dev y uBlock Origin" width="100%"><br><b>Extensiones</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-menu.webp" alt="Menú principal con un icono propio para cada opción" width="100%"><br><b>Menú clásico</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-pestanas.webp" alt="Cuadrícula con 6 pestañas abiertas" width="100%"><br><b>Cuadrícula</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-buzon.webp" alt="Pestañas como tarjetas encimadas, con el título y una franja de cada página" width="100%"><br><b>Pila de carpetas</b></td>
  </tr>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-rastreo.webp" alt="Pantalla Protección contra el rastreo" width="100%"><br><b>Contra el rastreo</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-consumo.webp" alt="Pantalla Rendimiento y batería con los modos Ligero y Completo" width="100%"><br><b>Ligero o Completo</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-borrar.webp" alt="Pantalla Borrar datos al salir, con un interruptor para cada tipo de dato" width="100%"><br><b>Borrar al salir</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-dns.webp" alt="Lista de servicios de DNS seguro" width="100%"><br><b>DNS seguro</b></td>
  </tr>
  <tr>
    <td colspan="2" align="center" valign="top"><img src="docs/capturas/nav-video.webp" alt="Video a pantalla completa con los controles del reproductor con gestos" width="100%"><br><b>Reproductor con gestos</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-rendimiento.webp" alt="Panel Rendimiento del DevKit con las métricas de la página" width="100%"><br><b>Métricas del DevKit</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-sesion.webp" alt="Panel del DevKit para pasar una sesión a otro teléfono" width="100%"><br><b>Pasar la sesión</b></td>
  </tr>
</table>

La comparación con el Kiwi original, función por función, está en [`docs/KIWI-PARIDAD.md`](docs/KIWI-PARIDAD.md).

</details>

<sub>Capturas reales del navegador en un Android 10 emulado: la página de inicio y la interfaz limpia son de la 159.0.8154.112-r3; las demás, de la r2. Las del DevKit y Tamper Dev son de Chromium de escritorio a tamaño de teléfono. El navegador sigue el idioma de tu teléfono; Tamper Dev está en inglés. "Café Kiwi" y los demás sitios son páginas de prueba.</sub>

## Instalar

1. Revisa que tu teléfono tenga **Android 10 o más nuevo** y sea de **64 bits** (arm64-v8a), como casi todos los que salieron desde 2017.
2. Baja un APK de la [última versión](../../releases/latest), en *Assets*. Los dos son el mismo navegador, con la misma firma:
   - `KiwiNXT-arm64-smalldownload.apk` (182 MB): baja más rápido y ocupa más espacio ya instalado.
   - `KiwiNXT-arm64-smallinstall.apk` (306 MB): tarda más en bajar y ocupa menos ya instalado.
3. Ábrelo. Si Android lo pide, permite instalar apps de esa fuente.
4. Abre Kiwi NXT. Las extensiones incluidas aparecen después de unos segundos.

Las versiones nuevas se instalan encima y conservan tus datos. Kiwi NXT nunca se actualiza solo: en Configuración > Acerca de te dice si hay una nueva.

## Estado

- **Versión estable:** [159.0.8154.112-r3](../../releases/tag/v159.0.8154.112-r3), del 27 de diciembre de 2026, con todo lo de esta página. Trae los 754 arreglos de seguridad de Chromium de diciembre, 50 de ellos críticos (algunos solo afectan a computadoras).
- **¿Vienes de una versión anterior?** Instálala encima: conservas tus pestañas, extensiones y datos. Si la r2 se te cierra sola al abrirla, esta es la versión que lo corrige.
- **Lo que sigue:** las próximas semanas son de mantenimiento, con arreglos para fallas graves de Chromium 159 y de Android. Después viene Chromium 160.
- **Teléfonos probados:** Galaxy Note 9, Galaxy S10, Redmi Note 13 y Galaxy A15, entre todas las versiones. Las funciones más nuevas se comprobaron en un Android 10 emulado, así que [tus reportes](../../issues) desde más teléfonos ayudan mucho.
- **Pruebas automáticas:** el DevKit, la Tienda y Tamper Dev pasan 256 comprobaciones en un Chromium de verdad en cada cambio, además de las de parches y scripts. Están en [`pruebas/`](pruebas/).
- **No todas las extensiones de escritorio funcionan en un teléfono.** Si una falla, [abre un issue](../../issues): para eso es el proyecto.

<details>
<summary><b>Base técnica</b></summary>
<br>

| Parte | Detalle |
|---|---|
| Motor | Chromium **159.0.8154.112**, con los parches de [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) y [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) |
| Arquitectura | `arm64` (arm64-v8a) |
| Paquete | `org.kiwinext.browser`: se instala junto a otros navegadores, también junto al Kiwi original |
| Capa Kiwi NXT | Parches en [`patches/KiwiNext/`](patches/KiwiNext/), extensiones en [`extensiones/`](extensiones/), marca en [`marca/`](marca/) |
| Compilación | Gratis en GitHub Actions, por tramos ([guía](tutoriales/GUIA-GITHUB-GRATIS.md)), o en tu propia máquina ([guía](tutoriales/COMPILAR.md)) |

</details>

## Súmate

Puedes reportar un error, avisar de una extensión que no funciona, traducir, mejorar la documentación o mandar código. Todo empieza en [`CONTRIBUTING.es.md`](CONTRIBUTING.es.md). Para reportar un problema de seguridad, mira [`SECURITY.md`](SECURITY.md#seguridad).

¿Quieres tu propio navegador? Haz un fork, cambia el nombre, el paquete y el repositorio en [`config.env`](config.env) y compílalo gratis en tu cuenta de GitHub.

| Dónde | Qué encuentras |
|---|---|
| [`docs/`](docs/) | Índice de la documentación: funciones, DNS, planes e informe técnico |
| [`tutoriales/`](tutoriales/) | Compilar gratis en GitHub, en un servidor rentado o en tu PC |
| [`extensiones/`](extensiones/README.md) | Las extensiones incluidas: cómo se usan, se prueban y se actualizan |
| [`marca/`](marca/) | Logo, iconos y las imágenes de esta página |

## Licencia

Kiwi NXT es software libre con licencia [GPL-3.0](LICENSE). Se apoya en otros proyectos de código abierto: quiénes son y qué viene de cada uno está en [`CREDITS.md`](CREDITS.md#créditos-y-licencias). Es un proyecto independiente: no está afiliado a Google ni a los autores del Kiwi Browser original.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="marca/kit/03-imagotipo/svg/kiwi-nxt-horizontal-blanco.svg">
    <img src="marca/kit/03-imagotipo/svg/kiwi-nxt-horizontal-color.svg" alt="Kiwi NXT" height="48">
  </picture>
</p>
