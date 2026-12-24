# Security

[En español](#seguridad)

## Reporting a vulnerability

Please don't describe it in a public issue.

1. Open the [Security tab](https://github.com/TheOsminShow/Kiwi-Next-VbCd/security) and choose **Report a vulnerability**. Only the maintainer can read it.
2. If that button isn't there, open an [issue](https://github.com/TheOsminShow/Kiwi-Next-VbCd/issues) that only asks for a private contact, with no details about the flaw.

Include the version from `chrome://version`, your Android version and the steps to reproduce it. A test page or extension helps a lot.

This is a one-person project, so there is no guaranteed response time and no bounty.

## Where to report each problem

| Where the flaw is | Where to report it |
|---|---|
| `patches/KiwiNext/`, `extensiones/`, `scripts/` or the workflows in this repository | Here |
| Chromium itself (it also happens in Chrome) | [Chromium](https://www.chromium.org/Home/chromium-security/reporting-security-bugs/) |
| The base we build on | [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) |
| uBlock Origin | [uBlock Origin](https://github.com/gorhill/uBlock/security) |

If you aren't sure, report it here.

## Supported versions

Only the newest stable [release](https://github.com/TheOsminShow/Kiwi-Next-VbCd/releases) gets fixes. There are no patches for older ones: update instead.

Good to know before you use it for sensitive accounts:

- **Chromium fixes arrive later than in Chrome.** Each new version has to be adapted, compiled and tested first. The Chromium version is in the title of each release and in `chrome://version`.
- **Nothing updates itself.** Kiwi NXT tells you about new versions in Settings > About, and you install them. For extensions, tap **Buscar actualizaciones** (check for updates) in Kiwi NXT Tienda.
- **There is no Safe Browsing.** ungoogled-chromium removes it, so Google doesn't warn you about dangerous sites. uBlock Origin and a secure DNS cover part of that.
- **Check that the APK is ours.** Each release lists the SHA-256 of its files and of the signing certificate.

---

# Seguridad

## Reportar una vulnerabilidad

Por favor no la describas en un issue público.

1. Abre la [pestaña Security](https://github.com/TheOsminShow/Kiwi-Next-VbCd/security) y elige **Report a vulnerability**. Solo lo lee quien mantiene el proyecto.
2. Si no aparece ese botón, abre un [issue](https://github.com/TheOsminShow/Kiwi-Next-VbCd/issues) que solo pida un contacto privado, sin contar la falla.

Incluye la versión que sale en `chrome://version`, tu versión de Android y los pasos para reproducirla. Una página o extensión de prueba ayuda mucho.

Es un proyecto de una sola persona: no hay un plazo de respuesta garantizado ni recompensas.

## Dónde reportar cada cosa

| Dónde está la falla | Dónde reportarla |
|---|---|
| `patches/KiwiNext/`, `extensiones/`, `scripts/` o los flujos de este repositorio | Aquí |
| Chromium (también pasa en Chrome) | [Chromium](https://www.chromium.org/Home/chromium-security/reporting-security-bugs/) |
| La base sobre la que compilamos | [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) |
| uBlock Origin | [uBlock Origin](https://github.com/gorhill/uBlock/security) |

Si no estás seguro, repórtala aquí.

## Versiones con soporte

Solo recibe arreglos la [versión](https://github.com/TheOsminShow/Kiwi-Next-VbCd/releases) estable más nueva. Las anteriores no se parchan: hay que actualizar.

Bueno saber antes de usarlo con cuentas delicadas:

- **Los arreglos de Chromium llegan después que en Chrome.** Cada versión nueva se adapta, se compila y se prueba primero. La versión de Chromium está en el título de cada release y en `chrome://version`.
- **Nada se actualiza solo.** Kiwi NXT avisa si hay versión nueva en Ajustes > Acerca de, y tú la instalas. Para las extensiones está el botón **Buscar actualizaciones** de Kiwi NXT Tienda.
- **No hay Safe Browsing.** ungoogled-chromium lo quita, así que Google no te avisa de sitios peligrosos. uBlock Origin y un DNS seguro cubren una parte.
- **Comprueba que el APK sea el nuestro.** Cada release trae el SHA-256 de sus archivos y el del certificado con que se firmó.
