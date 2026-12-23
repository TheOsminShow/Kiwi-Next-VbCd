<p align="right"><a href="README.md">Español</a> · <b>English</b></p>

<p align="center">
  <img src="marca/kiwi-nxt-banner-en.png" alt="Kiwi NXT Browser: Chrome extensions on Android, no compromises" width="100%">
</p>

<p align="center">
  <a href="../../releases"><b>Download the APK</b></a> &nbsp;·&nbsp;
  <a href="#whats-inside">What's inside</a> &nbsp;·&nbsp;
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <img alt="Android 10+" src="https://img.shields.io/badge/Android-10%2B-3DDC84?logo=android&logoColor=white">
  <img alt="arm64-v8a" src="https://img.shields.io/badge/arch-arm64--v8a-2F7FD6">
  <img alt="Chromium 158" src="https://img.shields.io/badge/based%20on-ungoogled--chromium%20158-38BDB8">
  <img alt="MV2 and MV3 extensions" src="https://img.shields.io/badge/extensions-MV2%20%2B%20MV3-10263F">
  <img alt="GPL-3.0 license" src="https://img.shields.io/badge/license-GPL--3.0-blue">
</p>

Kiwi NXT is an Android browser built around one idea: Chrome extensions should work on your phone the way they do on your computer. It picks up where Kiwi Browser left off, runs on a current Chromium with no Google services, and comes protected from day one. And it stays light while doing it.

<p align="center">
  <img src="docs/pilares-en.png" alt="The three pillars of Kiwi NXT: full extension support, lightweight, and protected from day one" width="100%">
</p>

## Full extension support

You install Chrome extensions from a `.zip` or `.crx`, and they keep working after you turn developer mode off. Manifest V2 extensions run, the kind Chrome no longer accepts (which is why the full uBlock Origin works here), and so do V3 ones.

The things that usually break on a phone are handled. An extension's menu opens even when it isn't pinned to the toolbar, and it fits on the screen. Extensions that open their own window get a tab instead, like in Kiwi. And if Android kills an extension to free memory, it comes back on its own.

## Lightweight

It's built on [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android): no Google account, no sync, no Google services running in the background. Kiwi NXT also skips preloading pages you may never open, and it isolates sites the way Chrome for Android does instead of giving every site its own process. That leaves the memory for your tabs.

It's built only for 64-bit phones (arm64-v8a), which covers almost every phone released since 2017.

## Protected from day one

uBlock Origin comes installed, with its lists against ads, trackers and malware sites already on. A page without ads also loads less and uses less data and battery.

In Settings you can add secure DNS, which encrypts your lookups, and pick it from 14 services. The first ones on the list, such as AdGuard DNS, block ads and malware at the same time. Until you pick one, your connection's DNS is used. None of this goes through Google: Kiwi NXT ships without Safe Browsing and doesn't sync your history to any account.

## See it in action

<p align="center"><img src="docs/capturas-en.png" alt="Screenshots: uBlock Origin's panel with 5 ads blocked, DevKit network speed and performance, and Tamper Dev" width="100%"></p>
<p align="center"><sub>Real screenshots in Chromium at phone size: uBlock Origin's panel over a test page, Kiwi NXT DevKit and Tamper Dev, exactly as they ship. Their own interfaces are in Spanish or English depending on the extension.</sub></p>

## What's inside

| Included | What it's for |
|---|---|
| **uBlock Origin** | The full blocker (MV2), with its lists against ads, trackers and malware. You manage it from its panel. |
| **Kiwi NXT DevKit** | Developer tools on your phone: network speed, cookies and storage, the page's code and its performance (Web Vitals). |
| **Tamper Dev** | Intercepts and edits HTTP and HTTPS requests without setting up a proxy. |
| **Kiwi NXT Tienda** | One button to add extensions from Chrome Web Store, Edge Add-ons and Opera Addons. Coming in the next version. |
| **Secure DNS** | 14 services one tap away in Settings > Privacy and security. 4 of them block ads and malware at the same time. [Which one to pick](docs/DNS-SEGURO.md) (in Spanish). |
| **What people missed from Kiwi** | Installing `.zip` and `.crx` from `chrome://extensions` (also with the `manifest.json` inside a folder), extensions without developer mode, and extension windows as tabs. |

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
4. Open Kiwi NXT. After a few seconds, uBlock Origin, Kiwi NXT DevKit and Tamper Dev show up in `chrome://extensions`.

New versions install on top and keep your data, whichever APK you had.

### Getting more out of it

- Block ads and malware through DNS too: Settings > Privacy and security > Use secure DNS > AdGuard DNS (Ads + Malware). If a page stops working, use Quad9 (9.9.9.9), which only blocks malware and phishing. There are more: [which one to pick](docs/DNS-SEGURO.md) (in Spanish). If no page loads on some network (some schools and offices block secure DNS), switch back to your connection's provider.
- Add the phishing list from uBlock's panel: ⚙ > Filter lists > Malware protection, security > Phishing URL Blocklist > Apply changes. It uses a bit more memory.
- Pin your favorite extensions by tapping them in the extensions menu. The phone toolbar fits 1 or 2, more in landscape, and the rest still open from the menu.

If you already had uBlock Origin installed from its `.zip`, yours stays and it isn't duplicated.

## Status

- Builds for free on GitHub Actions and on rented servers. Tested on Galaxy Note 9, Galaxy S10, Redmi Note 13 and Galaxy A15.
- The DevKit, the store helper, Tamper Dev and the extension fixes pass 184 end-to-end tests on Chromium 158. They live in [`pruebas/`](pruebas/) (in Spanish) and run on every change, along with the script tests.
- **Known issue up to r3:** extensions installed from a `.zip`, including the 3 built-in ones, disappear when you reopen the browser. It's already fixed in the code and ships with the next version. Install it on top and the built-in ones come back on their own with their settings.
- Still to be tested on phones: that fix, the toolbar, windows and extensions page that adapt to each screen, the built-in uBlock Origin, the secure DNS list and Chrome-style site isolation.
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

| Where | What you'll find |
|---|---|
| [`tutoriales/`](tutoriales/) | Build for free on GitHub, on a rented server or on your PC, and [measure memory use](tutoriales/MEDIR-MEMORIA.md) |
| [`extensiones/README.md`](extensiones/README.md) | DevKit, Tienda (store helper), Tamper Dev and uBlock Origin: usage, tests and how to update the bundled ones |
| [`marca/`](marca/) | Logo, icons, banner and how to regenerate them |
| [`docs/`](docs/) | Technical report, parity with Kiwi Browser and DevKit plan |

## Credits and licenses

- [Kiwi Browser](https://github.com/kiwibrowser), by Arnaud Granal and its community, and its src.next project: the idea and the path Kiwi NXT continues.
- [Chromium](https://www.chromium.org/) (BSD-3-Clause), [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium) (BSD-3-Clause) and [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) (GPL-3.0).
- [uBlock Origin](https://github.com/gorhill/uBlock), by Raymond Hill and contributors (GPL-3.0), included unchanged except for its `key`.
- Tamper Dev, based on Tamper Chrome by Google LLC (Apache 2.0, see [`extensiones/licencias/`](extensiones/licencias/)).
- The images use the Poppins font (SIL Open Font License) and Material Icons (Apache 2.0).

The code in this repository is released under the GPL-3.0 license ([`LICENSE`](LICENSE)). Chrome and Chromium are trademarks of Google LLC. Kiwi NXT is an independent project, not affiliated with Google or the authors of the original Kiwi Browser.
