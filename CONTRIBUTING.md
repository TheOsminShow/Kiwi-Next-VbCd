<p align="right"><b>English</b> · <a href="CONTRIBUTING.es.md">Español</a></p>

# Contributing to Kiwi NXT

Thanks for wanting to help. Kiwi NXT is an open project: reports, ideas, code, translations and documentation are all welcome, in English or Spanish. You can also make your own fork.

Most of the guides, scripts and code comments are in Spanish. If something isn't clear, ask in an issue.

## Reporting a bug

Open an issue with:

1. **Phone and Android version** (for example: Galaxy Note 9, Android 10).
2. **Kiwi NXT version** (`chrome://version`).
3. **What you did, what you expected and what happened.** If it's an extension, its name, version and where you installed it from.
4. Screenshots or a short video, if they help.

Extensions that don't work in Kiwi NXT (but do in desktop Chrome) make a good report: that's what the project is for.

## Contributing code

1. Fork the repository and create a branch for your change.
2. Changes to the browser go in as **patches** in `patches/KiwiNext/` (`diff -u` format, with a `description:` line that explains what it does and why). Check that they apply to the base version and that their CSS passes Chromium's style checker (if it doesn't, the build stops hours in):
   ```bash
   ./scripts/06-probar-version.sh
   ```
3. If you change a script, a GitHub workflow or the DevKit, run the tests (under 1 minute; see [`pruebas/README.md`](pruebas/README.md), in Spanish). They also run on their own in your pull request:
   ```bash
   ./pruebas/correr.sh
   ```
4. If you change `extensiones/kiwi-devkit/` or the Tamper Dev zip, regenerate its patch:
   ```bash
   ./scripts/07-extensiones-incluidas.py
   ```
5. If you change the logo, edit `marca/icono.py` (see [`marca/README.md`](marca/README.md), in Spanish).
6. Open a pull request that explains what changes, how you tested it and on which phone.

Good practices in this project:

- One patch per feature, with code comments that say "Kiwi NXT:" and why.
- If you change a patch listed in `patches/KiwiNext/anteriores/sin-nota.txt`, save the previous version in that folder (`name.vN.patch`), so half-finished builds can be continued.
- Test on a real phone when you can, and say in the PR what is left untested.

## Making your own fork

1. Fork this repository.
2. In [`config.env`](config.env), change `KN_NOMBRE` (the visible name), `KN_PACKAGE` (so it installs alongside Kiwi NXT) and, if you like, the logo in `marca/`.
3. Build it for free on your account by following [`tutoriales/GUIA-GITHUB-GRATIS.md`](tutoriales/GUIA-GITHUB-GRATIS.md) (in Spanish). The "Kiwi NXT" shortcut on the new tab page points to your repository (`KN_REPO`) on its own.

We ask that a fork doesn't present itself as the official Kiwi NXT: use your own name and logo.

## License

By contributing, you agree that your contribution is released under the project's license, [GPL-3.0](LICENSE).
