<p align="right"><b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="marca/kiwi-nxt-banner-en-oscuro.webp">
    <img src="marca/kiwi-nxt-banner-en.webp" alt="Kiwi NXT Browser: Chrome extensions on Android, no compromises" width="100%">
  </picture>
</p>

<p align="center">
  <a href="#install"><b>Download the APK</b></a> &nbsp;·&nbsp;
  <a href="#your-browser-your-look">Look</a> &nbsp;·&nbsp;
  <a href="#protected-from-day-one">Privacy</a> &nbsp;·&nbsp;
  <a href="#full-extension-support">Extensions</a> &nbsp;·&nbsp;
  <a href="#status">Status</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="../../releases/latest"><img alt="Latest version" src="https://img.shields.io/github/v/release/TheOsminShow/Kiwi-Next-VbCd?label=version&color=2F7FD6&labelColor=10263F"></a>
  <img alt="Android 10+" src="https://img.shields.io/badge/Android-10%2B-76DB93?logo=android&logoColor=white&labelColor=10263F">
  <img alt="arm64-v8a" src="https://img.shields.io/badge/arch-arm64--v8a-38BDB8?labelColor=10263F">
  <img alt="Chromium 159" src="https://img.shields.io/badge/based%20on-ungoogled--chromium%20159-2F7FD6?labelColor=10263F">
  <img alt="MV2 and MV3 extensions" src="https://img.shields.io/badge/extensions-MV2%20%2B%20MV3-2F7FD6?labelColor=10263F">
  <img alt="GPL-3.0 license" src="https://img.shields.io/badge/license-GPL--3.0-5F7B96?labelColor=10263F">
</p>

# Kiwi NXT: Android browser with Chrome extensions

Kiwi NXT is a free Android browser that runs Chrome extensions, both Manifest V2 and V3, with the full uBlock Origin built in. It's the unofficial continuation of [Kiwi Browser](https://github.com/kiwibrowser/src.next), on a current Chromium with no Google services. It starts light and protected; everything else is yours to turn on.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/pilares-en-oscuro.webp">
    <img src="docs/pilares-en.webp" alt="The three pillars of Kiwi NXT: full extension support, lightweight, and protected from day one" width="100%">
  </picture>
</p>

## Your browser, your look

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/interfaz-en-oscuro.webp">
    <img src="docs/interfaz-en.webp" alt="Four looks of the same browser: classic, clean, with the side tab panel and in pure black" width="100%">
  </picture>
</p>

Kiwi NXT opens with the interface Kiwi users already know. If you'd rather have a cleaner one, go to **Settings > Appearance > Interface style** and choose **Clean**: the buttons, the menu and the tabs move within reach of your thumb. Each piece also has its own switch, so you can make your own mix.

Every new tab opens the browser's own home page: the search box, your shortcuts, and one row with your bookmarks, history, downloads and extensions. No news and no suggested cards.

<table>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-inicio-en.webp" alt="Home page with the Kiwi logo, the search box, shortcuts and a row with Bookmarks, History, Downloads and Extensions" width="100%"><br><b>Home page</b><br><sub>Your shortcuts and<br>four quick buttons</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-estilo-en.webp" alt="Interface style setting with the Classic and Clean options" width="100%"><br><b>One tap</b><br><sub>Classic or Clean,<br>or your own mix</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-menu-abajo-en.webp" alt="Main menu coming up from the bottom of the screen" width="100%"><br><b>Bottom menu</b><br><sub>Same options,<br>closer to your thumb</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-lectura-en.webp" alt="Article with the bars hidden and a small pill with the site name" width="100%"><br><b>While reading</b><br><sub>The bars hide,<br>the site name stays</sub></td>
  </tr>
</table>

You can also choose the buttons on the bottom bar, slide it to change tabs, open your tabs in a side panel, darken web pages or use pure black on OLED screens.

## Protected from day one

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/proteccion-en-oscuro.webp">
    <img src="docs/proteccion-en.webp" alt="Protections: uBlock Origin, noise against fingerprints, disguised trackers and hidden local address are on; clean links and clear on exit are optional" width="100%">
  </picture>
</p>

The full uBlock Origin comes installed, with its lists against ads, trackers and malware already on. The browser adds its own part: it slightly changes what each site can read about your phone, helps uBlock Origin uncover trackers that pose as part of the site, and keeps your phone's local address out of calls. You can turn the noise off for a single site if something breaks.

There's no Google account, no sync and no usage statistics: the sign-in button and its reminders are gone too. There's no Safe Browsing either, so Google won't warn you about dangerous sites: uBlock Origin and the secure DNS you choose cover part of that. [`SECURITY.md`](SECURITY.md) explains what to keep in mind before using it for sensitive accounts.

## Full extension support

Install Chrome extensions from a `.zip`, a `.crx` or one of 3 stores, and they keep working with developer mode off. Manifest V2 extensions run, the kind Chrome no longer accepts, and so do V3 ones. They open from the extensions menu, which keeps the toolbar clear, and their windows adapt to your screen.

<table>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-ublock-en.webp" alt="uBlock Origin panel with 6 blocked requests on a test page" width="100%"><br><b>uBlock Origin</b><br><sub>The full blocker,<br>with its lists already on</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-tienda-en.webp" alt="Kiwi NXT Tienda panel with Chrome Web Store, Edge Add-ons and Opera Addons" width="100%"><br><b>Kiwi NXT Tienda</b><br><sub>Extensions from 3 stores,<br>with one button</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-red.webp" alt="DevKit Network panel with the speed and the request list" width="100%"><br><b>Kiwi NXT DevKit</b><br><sub>Network, storage, code<br>and performance</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/tamper-dev.webp" alt="Tamper Dev with an intercepted request" width="100%"><br><b>Tamper Dev</b><br><sub>Intercept and edit<br>requests without a proxy</sub></td>
  </tr>
</table>

These 4 come built in, and you can remove any of them. The DevKit is made for this browser and brings to your phone what F12 does on a computer: network speed profiles, every request, cookies and storage, the page's code and its Web Vitals.

## Light by default

The browser starts in **Light** mode: it keeps fewer pages in memory and, when your phone's battery saver is on, draws fewer frames per second. If your phone has power to spare, **Settings > Performance and battery** has a **Full** mode and a frame limit you can set yourself.

Anything that costs memory or battery is optional and comes turned off. These are waiting for you to turn them on:

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Feature | What it does and where to turn it on |
|:-:|---|---|
| <img src="docs/iconos/video.svg" width="36" alt=""> | **Player with gestures** | Full screen video with swipes for time, brightness and volume, plus speed, subtitles and a floating window<br><sub>Settings > Video and audio</sub> |
| <img src="docs/iconos/audio.svg" width="36" alt=""> | **Sound with the screen off** | Videos keep playing when you lock the phone or open another app<br><sub>Settings > Video and audio</sub> |
| <img src="docs/iconos/descargas.svg" width="36" alt=""> | **Download with another app** | Sends your downloads to the download manager you choose<br><sub>Settings > Downloads</sub> |
| <img src="docs/iconos/enlaces.svg" width="36" alt=""> | **Clean links** | Removes tracking codes from the links you copy or share<br><sub>Settings > Privacy and security > Anti-tracking protection</sub> |
| <img src="docs/iconos/borrar.svg" width="36" alt=""> | **Delete data on exit** | History, cookies, cache, form data and permissions: you choose which ones go<br><sub>Settings > Privacy and security</sub> |
| <img src="docs/iconos/dns.svg" width="36" alt=""> | **Secure DNS** | 14 services to choose from, 4 of them against ads and malware ([which one to pick](docs/DNS-SEGURO.md), in Spanish)<br><sub>Settings > Privacy and security</sub> |

<details>
<summary><b>What people missed from Kiwi, and more screenshots</b></summary>
<br>

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Feature | How it works |
|:-:|---|---|
| <img src="docs/iconos/menu.svg" width="36" alt=""> | **A menu your way** | Every option has its own icon and, if you like, extensions come first |
| <img src="docs/iconos/oscuro.svg" width="36" alt=""> | **Adjustable night mode** | Darkens web pages too. You can turn them grayscale, change the contrast and dim the photos |
| <img src="docs/iconos/pestanas.svg" width="36" alt=""> | **Tabs your way** | As a grid, as the classic list of titles or as a stack of folders |
| <img src="docs/iconos/buscar.svg" width="36" alt=""> | **Toolbar and gestures** | The toolbar can stay visible and keep the address when you tap it. Swiping from an edge goes back or forward |
| <img src="docs/iconos/historial.svg" width="36" alt=""> | **New version notice** | In Settings > About, when you ask for it or every 15 days. It never installs anything by itself |

<table>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-extensiones-en.webp" alt="Extensions menu with Kiwi NXT DevKit, Kiwi NXT Tienda, Tamper Dev and uBlock Origin" width="100%"><br><b>Built-in extensions</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-menu-en.webp" alt="Main menu with its own icon for every option" width="100%"><br><b>Classic menu</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-pestanas-en.webp" alt="Tab grid with six open tabs" width="100%"><br><b>Tab grid</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-buzon-en.webp" alt="Tabs as overlapping cards, with the title and a strip of each page" width="100%"><br><b>Folder stack</b></td>
  </tr>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-rastreo-en.webp" alt="Anti-tracking protection screen" width="100%"><br><b>Anti-tracking</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-consumo-en.webp" alt="Performance and battery screen with the Light and Full modes" width="100%"><br><b>Light or Full</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-borrar-en.webp" alt="Delete data on exit screen, with one switch per kind of data" width="100%"><br><b>Delete on exit</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-dns-en.webp" alt="List of secure DNS services" width="100%"><br><b>Secure DNS</b></td>
  </tr>
  <tr>
    <td colspan="2" align="center" valign="top"><img src="docs/capturas/nav-video.webp" alt="Full screen video with the gesture player controls" width="100%"><br><b>Player with gestures</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-rendimiento.webp" alt="DevKit Performance panel with the page metrics" width="100%"><br><b>DevKit metrics</b></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-sesion.webp" alt="DevKit panel to move a session to another phone" width="100%"><br><b>Move a session</b></td>
  </tr>
</table>

The feature-by-feature comparison with the original Kiwi is in [`docs/KIWI-PARIDAD.md`](docs/KIWI-PARIDAD.md) (in Spanish).

</details>

<sub>Real screenshots of the browser on an emulated Android 10: the home page and the clean interface are from 159.0.8154.112-r3, the rest from r2. The DevKit and Tamper Dev ones are from desktop Chromium at phone size. The browser follows your phone's language; the DevKit and Tienda are in Spanish. "Café Kiwi" and the other sites are test pages.</sub>

## Install

1. Check that your phone runs **Android 10 or newer** and is **64-bit** (arm64-v8a), like almost every phone released since 2017.
2. Download an APK of the [latest version](../../releases/latest), under *Assets*. Both are the same browser, with the same signature:
   - `KiwiNXT-arm64-smalldownload.apk` (182 MB): downloads faster, takes more space once installed.
   - `KiwiNXT-arm64-smallinstall.apk` (306 MB): downloads slower, takes less space once installed.
3. Open it. If Android asks, allow installing apps from that source.
4. Open Kiwi NXT. The built-in extensions show up after a few seconds.

New versions install on top and keep your data. Kiwi NXT never updates itself: Settings > About tells you when there's a new one.

## Status

- **Stable version:** [159.0.8154.112-r3](../../releases/tag/v159.0.8154.112-r3), from December 27, 2026, with everything on this page. It brings Chromium's 754 security fixes from December, 50 of them critical (some only affect computers).
- **Coming from an earlier version?** Install it on top: your tabs, extensions and data stay. If the r2 closes by itself when you open it, this is the version that fixes it.
- **Next:** the coming weeks are for maintenance, with fixes for serious flaws in Chromium 159 and Android. After that comes Chromium 160.
- **Tested phones:** Galaxy Note 9, Galaxy S10, Redmi Note 13 and Galaxy A15, between them and across versions. The newest features have been checked on an emulated Android 10, so [reports](../../issues) from more phones are very welcome.
- **Automatic tests:** the DevKit, Tienda and Tamper Dev go through 256 checks in a real Chromium on every change, on top of the ones for patches and scripts. They're in [`pruebas/`](pruebas/).
- **Not every desktop extension works on a phone.** If one doesn't, [open an issue](../../issues): that's what the project is for.

<details>
<summary><b>Under the hood</b></summary>
<br>

| Part | Detail |
|---|---|
| Engine | Chromium **159.0.8154.112**, with the patches of [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) and [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) |
| Architecture | `arm64` (arm64-v8a) |
| Package | `org.kiwinext.browser`: installs next to other browsers, the original Kiwi included |
| Kiwi NXT layer | Patches in [`patches/KiwiNext/`](patches/KiwiNext/), extensions in [`extensiones/`](extensiones/), brand in [`marca/`](marca/) |
| Building | Free on GitHub Actions, in stages ([guide](tutoriales/GUIA-GITHUB-GRATIS.md)), or on your own machine ([guide](tutoriales/COMPILAR.md)). Both in Spanish |

</details>

## Join in

You can report a bug, tell us about an extension that doesn't work, translate, improve the docs or send code. It all starts in [`CONTRIBUTING.md`](CONTRIBUTING.md). To report a security problem, see [`SECURITY.md`](SECURITY.md).

Want your own browser? Fork this repository, change the name, package and repository in [`config.env`](config.env), and build it for free on your GitHub account.

| Where | What you'll find |
|---|---|
| [`docs/`](docs/) | Index of the documentation: features, DNS, plans and technical report |
| [`tutoriales/`](tutoriales/) | Building for free on GitHub, on a rented server or on your PC |
| [`extensiones/`](extensiones/README.md) | The built-in extensions: how to use, test and update them |
| [`marca/`](marca/) | Logo, icons and the images on this page |

Most of the documentation is in Spanish.

## License

Kiwi NXT is free software under the [GPL-3.0](LICENSE) license. It builds on other open source projects: who they are and what comes from each one is in [`CREDITS.md`](CREDITS.md). It's an independent project, not affiliated with Google or with the authors of the original Kiwi Browser.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="marca/kit/03-imagotipo/svg/kiwi-nxt-horizontal-blanco.svg">
    <img src="marca/kit/03-imagotipo/svg/kiwi-nxt-horizontal-color.svg" alt="Kiwi NXT" height="48">
  </picture>
</p>
