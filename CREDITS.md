<p align="right"><b>English</b> · <a href="#créditos-y-licencias">Español</a></p>

# Credits and licenses

The code in this repository is released under [GPL-3.0](LICENSE). It builds on the work of other open source projects. This page lists what comes from each one and under which license. Every adapted file also keeps its notice inside the patch that adds it, in [`patches/KiwiNext/`](patches/KiwiNext/).

## The browser

| Project | License | What Kiwi NXT uses |
|---|---|---|
| [Kiwi Browser](https://github.com/kiwibrowser) and [src.next](https://github.com/kiwibrowser/src.next), by Arnaud Granal and community | BSD-3-Clause | The idea and the path this project continues |
| [Chromium](https://www.chromium.org/) | BSD-3-Clause | The engine |
| [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) | BSD-3-Clause | The patches that remove Google services |
| [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) | GPL-3.0 | The Android base |
| [Helium](https://github.com/imputnet/helium), by imput | GPL-3.0 | Noise against fingerprinting, the disguised tracker check, the WebRTC setting and other privacy and performance patches ([full list](docs/PARCHES-HELIUM.md), in Spanish) |
| [Bare Browser](https://github.com/BareBrowser/bare-browser), Copyright (c) 2026, Bare contributors | BSD-3-Clause ([full text](#bsd-3-clause-bare-browser)) | Side tab panel, menu from the bottom, downloads with another app and the video player with gestures, all optional |

## The built-in extensions

| Extension | License | Notes |
|---|---|---|
| [uBlock Origin](https://github.com/gorhill/uBlock), by Raymond Hill and contributors | GPL-3.0 | Its author's own release, with a fixed `key`, the `dns` permission and 2 small changes from Helium ([details](extensiones/README.md), in Spanish) |
| Tamper Dev, based on Tamper Chrome by Google LLC | Apache 2.0 ([text and notice](extensiones/licencias/)) | Ported to Manifest V3 |
| Kiwi NXT DevKit, Kiwi NXT Tienda and Kiwi NXT Proxy | GPL-3.0 | Made for this project. The DevKit's Console tab is by [duchuAz](https://github.com/duchuAz/Kiwi-Next-VbCd), and so is the idea of the player's "Stay active in the background" option (own code) |

Most of the tracking codes that Kiwi NXT can remove from the links you share come from uBlock Origin's ["Privacy" list](https://github.com/uBlockOrigin/uAssets) (GPL-3.0).

## Images

The [Poppins](https://github.com/itfoundry/Poppins) typeface (SIL Open Font License) and Kiwi NXT's own icons. The icons on the 3 pillars are Material Icons (Apache 2.0).

## Trademarks

Chrome and Chromium are trademarks of Google LLC. Kiwi NXT is an independent project: it isn't affiliated with Google, with the authors of the original Kiwi Browser or with any of the projects on this page, and none of them endorses it.

## BSD-3-Clause: Bare Browser

```text
Copyright (c) 2026, Bare contributors

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

---

# Créditos y licencias

El código de este repositorio se publica bajo [GPL-3.0](LICENSE) y se apoya en el trabajo de otros proyectos de código abierto. Aquí está qué viene de cada uno y con qué licencia. Además, cada archivo adaptado conserva su aviso dentro del parche que lo agrega, en [`patches/KiwiNext/`](patches/KiwiNext/).

## El navegador

| Proyecto | Licencia | Qué usa Kiwi NXT |
|---|---|---|
| [Kiwi Browser](https://github.com/kiwibrowser) y [src.next](https://github.com/kiwibrowser/src.next), de Arnaud Granal y su comunidad | BSD-3-Clause | La idea y el camino que este proyecto continúa |
| [Chromium](https://www.chromium.org/) | BSD-3-Clause | El motor |
| [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) | BSD-3-Clause | Los parches que quitan los servicios de Google |
| [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) | GPL-3.0 | La base para Android |
| [Helium](https://github.com/imputnet/helium), de imput | GPL-3.0 | El ruido contra el rastreo por huella, la búsqueda de rastreadores disfrazados, el ajuste de WebRTC y otros parches de privacidad y rendimiento ([la lista completa](docs/PARCHES-HELIUM.md)) |
| [Bare Browser](https://github.com/BareBrowser/bare-browser), Copyright (c) 2026, Bare contributors | BSD-3-Clause ([texto completo](#bsd-3-clause-bare-browser)) | El panel lateral de pestañas, el menú desde abajo, la descarga con otra app y el reproductor de video con gestos, todos opcionales |

## Las extensiones incluidas

| Extensión | Licencia | Notas |
|---|---|---|
| [uBlock Origin](https://github.com/gorhill/uBlock), de Raymond Hill y colaboradores | GPL-3.0 | La versión que publica su autor, con una `key` fija, el permiso `dns` y 2 cambios pequeños de Helium ([cuáles](extensiones/README.md)) |
| Tamper Dev, basado en Tamper Chrome de Google LLC | Apache 2.0 ([texto y aviso](extensiones/licencias/)) | Llevado a Manifest V3 |
| Kiwi NXT DevKit, Kiwi NXT Tienda y Kiwi NXT Proxy | GPL-3.0 | Hechas para este proyecto. La pestaña Consola del DevKit es de [duchuAz](https://github.com/duchuAz/Kiwi-Next-VbCd), y también la idea de la opción "Seguir activo en segundo plano" del reproductor (código propio) |

La mayoría de los códigos de rastreo que Kiwi NXT puede quitar de los enlaces que compartes sale de la [lista "Privacy"](https://github.com/uBlockOrigin/uAssets) de uBlock Origin (GPL-3.0).

## Imágenes

La tipografía [Poppins](https://github.com/itfoundry/Poppins) (SIL Open Font License) y los iconos propios de Kiwi NXT. Los de los 3 pilares son de Material Icons (Apache 2.0).

## Marcas

Chrome y Chromium son marcas de Google LLC. Kiwi NXT es un proyecto independiente: no está afiliado a Google, a los autores del Kiwi Browser original ni a ningún proyecto de esta página, y ninguno de ellos lo respalda.
