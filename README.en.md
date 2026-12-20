<p align="right"><a href="README.md">Español</a> · <b>English</b></p>

<p align="center">
  <img src="marca/kiwi-nxt-banner.png" alt="Kiwi NXT Browser: the extension-focused browser for Android" width="100%">
</p>

<h1 align="center">Kiwi NXT Browser</h1>
<p align="center"><b>The Extension-Focused Browser for Android</b><br>Kiwi is back: more modern, lighter and open to everyone.</p>

<p align="center">
  <img alt="Android 10+" src="https://img.shields.io/badge/Android-10%2B-3DDC84?logo=android&logoColor=white">
  <img alt="arm64-v8a" src="https://img.shields.io/badge/arch-arm64--v8a-2F7FD6">
  <img alt="Chromium 158" src="https://img.shields.io/badge/base-ungoogled--chromium%20158-4FD8C4">
  <img alt="MV2 and MV3 extensions" src="https://img.shields.io/badge/extensions-MV2%20%2B%20MV3-10263F">
  <img alt="GPL-3.0 license" src="https://img.shields.io/badge/license-GPL--3.0-blue">
</p>

<p align="center">
  <a href="../../releases"><b>⬇️ Download the APK</b></a> &nbsp;·&nbsp;
  <a href="#features"><b>✨ Features</b></a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md"><b>🤝 Contribute</b></a>
</p>

> 🚀 **Kiwi NXT is ready for launch.** An open-source, independent browser built for one thing: making your favorite extensions work on your Android phone.

## Miss Kiwi Browser?

For years, Kiwi Browser was **the** browser for using desktop extensions on Android. **Kiwi NXT rescues and modernizes it**, starting from Kiwi Browser and its maintenance project **src.next**: a current Chromium, without the weight of Google services, and the features that made Kiwi loved brought back in new ways.

And this time it belongs to everyone: the code is open, anyone can contribute, and anyone can make their own fork.

## Why Kiwi NXT

| | |
|---|---|
| 🧩 **Extensions first** | Install Chrome extensions from a `.zip` or `.crx`, with **Manifest V2 still working** (the one Chrome removed) as well as Manifest V3. They keep working with developer mode turned off. |
| 🪶 **Light, like the original Kiwi** | Built on [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android): no Google account, no sync and no Google services running in the background. Sites are isolated the way Chrome for Android does it, not all of them: more memory for your tabs. |
| 📱 **Made for modern phones** | Built for **arm64-v8a** (ARMv8, 64-bit), the format of almost every phone since 2017. The toolbar and extension windows adapt to each screen size. |
| 🛠️ **Built-in DevKit** | Desktop F12 tools on your phone: network throttling, cookies and storage, page source and performance (Web Vitals). |
| 🔧 **Built-in Tamper Dev** | Intercept and edit HTTP/HTTPS requests without a proxy. Both its Manifest V2 and V3 versions work. |
| 🛡️ **uBlock Origin built in** | Comes installed in its full MV2 version, with its lists against ads, trackers and malware. Pages load less and use less data and battery. |
| 🔒 **Protection without Google** | No Safe Browsing and no data for Google: you're covered by uBlock's malware lists and, if you want, **Quad9** (secure DNS that blocks malware and phishing), one tap away in Settings. |
| 🐞 **Fewer extension bugs** | Extension menus open even when not pinned and fit on the screen, extension windows open as tabs, and an extension that Android kills comes back on its own. |

## See it in action

<p align="center"><img src="docs/capturas.png" alt="Kiwi NXT DevKit (network speed, performance and sources) and Tamper Dev" width="100%"></p>
<p align="center"><sub>Kiwi NXT DevKit and Tamper Dev, as bundled, running in Chromium 158 at phone size. Screenshot labels are in Spanish.</sub></p>

## Features

**Kiwi NXT DevKit** comes installed: open it from the extensions icon on the page you want to inspect.

| Panel | What it does |
|---|---|
| **Network** | 8 speed profiles (5G, 4G+, 4G, 3G+, 3G, 2G, offline), request list and load times |
| **Application** | Cookies (including HttpOnly), Local/Session Storage, IndexedDB, Cache Storage, service workers and clear site data |
| **Sources** | Page files with syntax colors, search and a **Format** button to read minified code |
| **Performance** | LCP, INP, CLS, FCP and TTFB per navigation (single-page apps too), slow interactions with the script responsible, memory, and traces you can open in DevTools on a PC |

The DevKit interface is in Spanish for now; translations are welcome.

**What Kiwi NXT brings back from Kiwi Browser:** install `.zip` and `.crx` from `chrome://extensions` (also a `.zip` with `manifest.json` inside a folder), extensions without developer mode, extension windows as tabs, and recovery of extensions that Android kills. Feature by feature (in Spanish): [`docs/KIWI-PARIDAD.md`](docs/KIWI-PARIDAD.md).

## Install in one minute

1. Check your phone: **Android 10 or newer** and **64-bit** (arm64-v8a). Almost every phone since 2017 is.
2. Download `KiwiNXT-arm64.apk` from [**Releases**](../../releases).
3. Open it on your phone. If Android asks, allow installing apps from that source.
4. Open Kiwi NXT: after a few seconds, **Kiwi NXT DevKit**, **Tamper Dev** and **uBlock Origin** show up in `chrome://extensions`.

New versions install on top and keep your data: download the new APK from Releases and open it.

## Protected from day one

1. **uBlock Origin comes installed.** It blocks ads, trackers and malware sites. Tap it in the extensions menu to see what it blocked or to turn it off on a site.
2. **Quad9 (optional, 1 minute):** Settings > Privacy and security > **Use secure DNS** > choose another provider > **Quad9 (9.9.9.9)**. It blocks malware and phishing domains on every page. If no page loads on some network (some schools and offices block secure DNS), switch back to your connection's provider.
3. **More against phishing (optional):** uBlock panel > ⚙ > **Filter lists** > **Malware protection, security** > check **Phishing URL Blocklist** > **Apply changes**. It uses a bit more memory.

Already had uBlock Origin installed from its `.zip`? Yours stays and it isn't duplicated.

To pin an extension to the toolbar, tap it in the extensions menu. The phone toolbar fits 1 or 2 pinned icons (more in landscape); the rest stay in the extensions menu, and their menus still open.

## Under the hood

| | |
|---|---|
| Engine | Chromium **158.0.8127.88**, from [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) `158.0.8127.88-1` |
| Architecture | `arm64` (arm64-v8a) |
| Package | `org.kiwinext.browser`: installs alongside other browsers, including the original Kiwi |
| Kiwi NXT layer | Patches in [`patches/KiwiNext/`](patches/KiwiNext/), extensions in [`extensiones/`](extensiones/), branding in [`marca/`](marca/) |
| Building | Free on GitHub Actions, in stages ([guide](tutoriales/GUIA-GITHUB-GRATIS.md)), or on your own machine ([guide](tutoriales/COMPILAR.md)); guides are in Spanish |

## Project status

- ✅ Builds for free on GitHub Actions and on rented servers; tested on Galaxy Note 9, Galaxy S10, Redmi Note 13 and Galaxy A15.
- ✅ DevKit, bundled Tamper Dev and the extension fixes are tested on Chromium 158: 90 end-to-end tests ([`docs/INFORME.md`](docs/INFORME.md), in Spanish).
- 🧪 New, to be tested on phones: toolbar and windows that adapt to each screen, uBlock Origin built in, Quad9 in secure DNS and less memory with Chrome's site isolation. They build and apply on 158; uBlock was tested packed exactly as it ships.
- 🔜 Every new ungoogled-chromium-android release is checked in minutes with `scripts/06-probar-version.sh` before building it.

## Join us

Kiwi NXT grows with its community. Everything helps: reporting a bug, flagging an extension that doesn't work, translating, improving the docs or writing code. Start with [`CONTRIBUTING.md`](CONTRIBUTING.md) (issues and pull requests in English are welcome too).

Want your own browser? **Fork it**: change the name, the package and the repository in [`config.env`](config.env) and build it for free on your GitHub account. Your fork's new-tab shortcuts point to your repository, not this one.

## Documentation

| | |
|---|---|
| [`tutoriales/`](tutoriales/) | Step-by-step guides: build for free on GitHub, on a rented server or on your PC, and [measure memory](tutoriales/MEDIR-MEMORIA.md) |
| [`extensiones/README.md`](extensiones/README.md) | DevKit, Tamper Dev and uBlock Origin: usage, tests and how to update the bundled ones |
| [`marca/`](marca/) | Logo, icons, banner and how to regenerate them |
| [`docs/`](docs/) | Technical report, parity with Kiwi Browser and DevKit plan |

## Credits and licenses

- **[Kiwi Browser](https://github.com/kiwibrowser)** by Arnaud Granal and its community, and its **src.next** project: the idea and the path Kiwi NXT continues.
- **[Chromium](https://www.chromium.org/)** (BSD-3-Clause), **[ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium)** (BSD-3-Clause) and **[ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android)** (GPL-3.0).
- **Tamper Dev**, based on Tamper Chrome by Google LLC (Apache 2.0, see [`extensiones/licencias/`](extensiones/licencias/)).
- **[uBlock Origin](https://github.com/gorhill/uBlock)** by Raymond Hill and contributors (GPL-3.0), included unchanged except for its `key`.
- The brand images use the Poppins font (SIL Open Font License).

The code in this repository is released under the **GPL-3.0** license ([`LICENSE`](LICENSE)). Chrome and Chromium are trademarks of Google LLC. Kiwi NXT is an independent project, not affiliated with Google or the authors of the original Kiwi Browser.
