<p align="right"><b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="marca/kiwi-nxt-banner-en-oscuro.webp">
    <img src="marca/kiwi-nxt-banner-en.webp" alt="Kiwi NXT Browser: Chrome extensions on Android, no compromises" width="100%">
  </picture>
</p>

<p align="center">
  <b>Unofficial continuation of <a href="https://github.com/kiwibrowser/src.next">Kiwi Browser (src.next)</a> for Android:</b><br>
  current Chromium, MV2 and MV3 extensions, and built-in developer tools.
</p>

<p align="center">
  <a href="../../releases"><b>Download the APK</b></a> &nbsp;·&nbsp;
  <a href="#whats-inside">What's inside</a> &nbsp;·&nbsp;
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="../../releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/TheOsminShow/Kiwi-Next-VbCd?label=version&color=2F7FD6&labelColor=10263F"></a>
  <img alt="Android 10+" src="https://img.shields.io/badge/Android-10%2B-76DB93?logo=android&logoColor=white&labelColor=10263F">
  <img alt="arm64-v8a" src="https://img.shields.io/badge/arch-arm64--v8a-38BDB8?labelColor=10263F">
  <img alt="Chromium 158" src="https://img.shields.io/badge/based%20on-ungoogled--chromium%20158-2F7FD6?labelColor=10263F">
  <img alt="MV2 and MV3 extensions" src="https://img.shields.io/badge/extensions-MV2%20%2B%20MV3-2F7FD6?labelColor=10263F">
  <img alt="GPL-3.0 license" src="https://img.shields.io/badge/license-GPL--3.0-5F7B96?labelColor=10263F">
</p>

Kiwi NXT is an Android browser built around one idea: Chrome extensions should work on your phone the way they do on your computer. It picks up where Kiwi Browser left off, runs on a current Chromium with no Google services, and comes protected from day one. And it stays light while doing it.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/pilares-en-oscuro.webp">
    <img src="docs/pilares-en.webp" alt="The three pillars of Kiwi NXT: full extension support, lightweight, and protected from day one" width="100%">
  </picture>
</p>

## Full extension support

You install Chrome extensions from a `.zip` or `.crx`, and they keep working after you turn developer mode off. Manifest V2 extensions run, the kind Chrome no longer accepts (which is why the full uBlock Origin works here), and so do V3 ones.

The things that usually break on a phone are handled. An extension's menu opens even when it isn't pinned to the toolbar, and since r7 its window adapts to your screen and to what it shows. Extensions that open their own window get a tab instead, like in Kiwi. And if Android kills an extension to free memory, it comes back on its own.

## Lightweight

It's built on [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android): no Google account, no sync, no Google services running in the background. Kiwi NXT also skips preloading pages you may never open, and it isolates sites the way Chrome for Android does instead of giving every site its own process. That leaves the memory for your tabs.

It's built only for 64-bit phones (arm64-v8a), which covers almost every phone released since 2017.

## Protected from day one

uBlock Origin comes installed, with its lists against ads, trackers and malware sites already on. A page without ads also loads less and uses less data and battery.

In Settings you can add secure DNS, which encrypts your lookups, and pick it from 14 services. The first ones on the list, such as AdGuard DNS, block ads and malware at the same time. Until you pick one, your connection's DNS is used. None of this goes through Google: Kiwi NXT ships without Safe Browsing and doesn't sync your history to any account.

## See it in action

<table>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-ublock.webp" alt="uBlock Origin panel with 6 blocked requests on a test page" width="100%"><br><b>uBlock Origin</b><br><sub>The full blocker,<br>with its lists already on</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-extensiones.webp" alt="Extensions menu with Kiwi NXT DevKit, Kiwi NXT Tienda, Tamper Dev and uBlock Origin" width="100%"><br><b>Built-in extensions</b><br><sub>They open from the menu,<br>pinned or not</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-tienda.webp" alt="Kiwi NXT Tienda panel with Chrome Web Store, Edge Add-ons and Opera Addons" width="100%"><br><b>Kiwi NXT Tienda</b><br><sub>Extensions from 3 stores,<br>with one button</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-dns.webp" alt="List of secure DNS services, with AdGuard DNS first" width="100%"><br><b>Secure DNS</b><br><sub>14 services, some of<br>them against ads</sub></td>
  </tr>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-menu.webp" alt="Main menu with its own icon for every option" width="100%"><br><b>Its own menu icons</b><br><sub>A different drawing<br>for every option</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-oscuro.webp" alt="Menu with the dark theme on" width="100%"><br><b>Dark theme</b><br><sub>Turn it on and off<br>from the menu</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-pestanas.webp" alt="Tab grid with six open tabs" width="100%"><br><b>Your tabs</b><br><sub>As a grid,<br>or as a list if you prefer</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/nav-buzon.webp" alt="Tabs as overlapping cards, with the title and a strip of each page" width="100%"><br><b>Stack of folders</b><br><sub>Another way to see<br>your tabs</sub></td>
  </tr>
  <tr>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-red.webp" alt="DevKit Network panel with the speed and the request list" width="100%"><br><b>DevKit: Network</b><br><sub>From 5G to offline,<br>and every request</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-rendimiento.webp" alt="DevKit Performance panel with the page metrics" width="100%"><br><b>DevKit: Performance</b><br><sub>Web Vitals, and which<br>script slows you down</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/devkit-sesion.webp" alt="DevKit session transfer panel" width="100%"><br><b>DevKit: Move a session</b><br><sub>Take your signed-in<br>account to another phone</sub></td>
    <td nowrap width="25%" align="center" valign="top"><img src="docs/capturas/tamper-dev.webp" alt="Tamper Dev with an intercepted request" width="100%"><br><b>Tamper Dev</b><br><sub>Intercept and edit<br>requests without a proxy</sub></td>
  </tr>
</table>

<p align="center"><sub>Real screenshots. The first 2 rows are the browser (r5 and r6) on an emulated Android 10; the last one is the built-in DevKit and Tamper Dev, in Chromium at phone size. The browser follows your phone's language (Spanish here), the DevKit is in Spanish and Tamper Dev in English. The "Café Kiwi" shop is a test page.</sub></p>

## What's inside

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Included | What it's for |
|:-:|---|---|
| <img src="docs/iconos/bloqueador.svg" width="36" alt=""> | **uBlock Origin** | The full blocker (MV2), with its lists against ads, trackers and malware. You manage it from its panel. |
| <img src="docs/iconos/devkit.svg" width="36" alt=""> | **Kiwi NXT DevKit** | Developer tools on your phone: network speed, cookies and storage, the page's code and its performance (Web Vitals). |
| <img src="docs/iconos/peticiones.svg" width="36" alt=""> | **Tamper Dev** | Intercepts and edits HTTP and HTTPS requests without setting up a proxy. |
| <img src="docs/iconos/dns.svg" width="36" alt=""> | **Secure DNS** | 14 services one tap away in Settings > Privacy and security. 4 of them block ads and malware at the same time. [Which one to pick](docs/DNS-SEGURO.md) (in Spanish). |
| <img src="docs/iconos/extensiones.svg" width="36" alt=""> | **`.zip` and `.crx` installs** | From `chrome://extensions`, also with the `manifest.json` inside a folder. They stay on without developer mode. The old format (CRX2), like the one from Opera, works too. |
| <img src="docs/iconos/tienda.svg" width="36" alt=""> | **Kiwi NXT Tienda** | One button to add extensions from Chrome Web Store, Edge Add-ons and Opera Addons. |

### What people missed from Kiwi

| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Feature | How it works |
|:-:|---|---|
| <img src="docs/iconos/menu.svg" width="36" alt=""> | **A menu your way** | Every option has its own icon and, if you like, extensions come first (Settings > Appearance). |
| <img src="docs/iconos/oscuro.svg" width="36" alt=""> | **Adjustable night mode** | In Settings > Appearance > Theme you can darken web pages too, turn them grayscale, raise or lower the contrast and dim the photos. The "Dark theme" turns on from the menu. |
| <img src="docs/iconos/pestanas.svg" width="36" alt=""> | **Tabs your way** | As a grid, as the classic list of titles or as a stack of folders (Settings > Appearance). |
| <img src="docs/iconos/buscar.svg" width="36" alt=""> | **Toolbar and gestures** | The toolbar can stay visible all the time and keep the address when you tap it. With navigation buttons, swiping from an edge goes back or forward. |
| <img src="docs/iconos/borrar.svg" width="36" alt=""> | **Clear data from the menu** | History, cookies, cache and tabs, from all time and with a confirmation. You can also close all tabs on exit. |
| <img src="docs/iconos/historial.svg" width="36" alt=""> | **New version notice** | In Settings > About: when you ask for it or every 15 days. It takes you to the download and never installs anything by itself. |

All of this is in **[r7](../../releases)**, the newest stable version. If you have r5 or older, update to get Kiwi NXT Tienda, the old `.crx` format, the dark theme in the menu and the stack of folders.

The feature-by-feature breakdown is in [`docs/KIWI-PARIDAD.md`](docs/KIWI-PARIDAD.md) (in Spanish).

<details>
<summary><b>The DevKit panels</b></summary>
<br>

Open it from the extensions icon, on the page you want to inspect.

| Panel | What it does |
|---|---|
| Network | 8 speed profiles (from 5G to offline), request list and load timings |
| Application | Cookies (HttpOnly ones too), Local and Session Storage, IndexedDB, Cache Storage, service workers and clearing site data |
| Sources | The page's files with syntax colors, search and a button to format minified code |
| Performance | LCP, INP, CLS, FCP and TTFB for each navigation (single-page apps too), slow interactions with the script to blame, memory, and traces to open in desktop DevTools |

</details>

## Install

1. Check that your phone runs **Android 10 or newer** and is **64-bit** (arm64-v8a).
2. Download the APK of the newest version from [Releases](../../releases). If there is only one (`KiwiNXT-arm64.apk`), that is the one. If there are 2, pick either: they are the same browser with the same signature.
   - `KiwiNXT-arm64-smalldownload.apk` (about 190 MB): faster to download. It takes more space once installed, because Android unpacks its libraries.
   - `KiwiNXT-arm64-smallinstall.apk` (about 365 MB): slower to download, but it takes less space once installed.
3. Open it. If Android asks, allow installing apps from that source.
4. Open Kiwi NXT. After a few seconds, uBlock Origin, Kiwi NXT DevKit, Kiwi NXT Tienda and Tamper Dev show up in `chrome://extensions`.

New versions install on top and keep your data, whichever APK you had.

### Getting more out of it

- Block ads and malware through DNS too: Settings > Privacy and security > Use secure DNS > AdGuard DNS (Ads + Malware). If a page stops working, use Quad9 (9.9.9.9), which only blocks malware and phishing. There are more: [which one to pick](docs/DNS-SEGURO.md) (in Spanish). If no page loads on some network (some schools and offices block secure DNS), switch back to your connection's provider.
- Add the phishing list from uBlock's panel: ⚙ > Filter lists > Malware protection, security > Phishing URL Blocklist > Apply changes. It uses a bit more memory.
- Pin your favorite extensions by tapping them in the extensions menu. The phone toolbar fits 1 or 2, more in landscape, and the rest still open from the menu.

If you already had uBlock Origin installed from its `.zip`, yours stays and it isn't duplicated.

## Status

- Builds for free on GitHub Actions and on rented servers. Tested on Galaxy Note 9, Galaxy S10, Redmi Note 13 and Galaxy A15.
- The DevKit, the store helper, Tamper Dev and the extension fixes pass 256 end-to-end tests on Chromium 159. They live in [`pruebas/`](pruebas/) (in Spanish) and run on every change, along with the script tests.
- Already confirmed on a Galaxy S10: the DevKit and Tamper Dev work, the debugging notice no longer shows up, a downloaded `.crx` opens its install prompt, and the dark theme turns on and off from the menu.
- **On r3 or older? Update.** In those versions, extensions installed from a `.zip`, including the 3 built-in ones, disappear when you reopen the browser. Install the new version on top and the built-in ones come back on their own with their settings.
- Still to be tested on more phones: the Kiwi features in the table above, the toolbar and windows that adapt to each screen, the secure DNS list and Chrome-style site isolation.
- uBlock Origin stays current on its own: every Monday a workflow checks for a new release and prepares the update. Its filter lists update by themselves on the phone.
- Every new ungoogled-chromium-android release is checked in minutes with `scripts/06-probar-version.sh` before building it.

<details>
<summary><b>Under the hood</b></summary>
<br>

| Part | Details |
|---|---|
| Engine | Chromium **158.0.8127.88**, from [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) `158.0.8127.88-1` |
| Architecture | `arm64` (arm64-v8a) |
| Package | `org.kiwinext.browser`: installs alongside other browsers, including the original Kiwi |
| Kiwi NXT layer | Patches in [`patches/KiwiNext/`](patches/KiwiNext/), extensions in [`extensiones/`](extensiones/), branding in [`marca/`](marca/) |
| Building | Free on GitHub Actions, in stages ([guide](tutoriales/GUIA-GITHUB-GRATIS.md)), or on your own machine ([guide](tutoriales/COMPILAR.md)); guides are in Spanish |

</details>

## Join in

Kiwi NXT belongs to the people who use it. You can report a bug, flag an extension that doesn't work, translate, improve the docs or send code; it all starts in [`CONTRIBUTING.md`](CONTRIBUTING.md). Issues and pull requests in English are welcome.

Want your own browser? Fork it, change the name, the package and the repository in [`config.env`](config.env), and build it for free on your GitHub account. Your fork's new-tab shortcuts point to your repository, not this one.

## Documentation

These documents are in Spanish for now. If you need one of them in English, open an issue.

| Where | What you'll find |
|---|---|
| [`tutoriales/`](tutoriales/) | Build for free on GitHub, on a rented server or on your PC, and [measure memory use](tutoriales/MEDIR-MEMORIA.md) |
| [`extensiones/README.md`](extensiones/README.md) | DevKit, Tienda (store helper), Tamper Dev and uBlock Origin: usage, tests and how to update the bundled ones |
| [`marca/`](marca/) | Logo, icons, the images in this README and how to regenerate them. The [brand kit](marca/kit/) has the manual (PDF, in Spanish) and ready-to-use pieces |
| [`docs/`](docs/) | Technical report, parity with Kiwi Browser and DevKit plan |

## Credits and licenses

- [Kiwi Browser](https://github.com/kiwibrowser), by Arnaud Granal and its community, and its [src.next](https://github.com/kiwibrowser/src.next) project: the idea and the path Kiwi NXT continues.
- [Chromium](https://www.chromium.org/) (BSD-3-Clause), [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) (BSD-3-Clause) and [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) (GPL-3.0).
- [uBlock Origin](https://github.com/gorhill/uBlock), by Raymond Hill and contributors (GPL-3.0), included unchanged except for its `key`.
- [Bare Browser](https://github.com/BareBrowser/bare-browser), Copyright (c) 2026, Bare contributors (BSD-3-Clause): the optional side tab panel is adapted from its code.
- Tamper Dev, based on Tamper Chrome by Google LLC (Apache 2.0, see [`extensiones/licencias/`](extensiones/licencias/)).
- The images use the Poppins font (SIL Open Font License) and Kiwi NXT's own icons; the ones on the 3 pillars are Material Icons (Apache 2.0).

The code in this repository is released under the GPL-3.0 license ([`LICENSE`](LICENSE)). Chrome and Chromium are trademarks of Google LLC. Kiwi NXT is an independent project, not affiliated with Google or the authors of the original Kiwi Browser.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="marca/kit/03-imagotipo/svg/kiwi-nxt-horizontal-blanco.svg">
    <img src="marca/kit/03-imagotipo/svg/kiwi-nxt-horizontal-color.svg" alt="Kiwi NXT" height="48">
  </picture>
</p>
