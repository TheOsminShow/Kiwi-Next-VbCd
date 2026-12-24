<p align="right"><a href="CONTRIBUTING.md">English</a> · <b>Español</b></p>

# Cómo aportar a Kiwi NXT

Gracias por querer ayudar. Kiwi NXT es un proyecto abierto: se aceptan reportes, ideas, código, traducciones y documentación. También puedes hacer tu propio fork.

## Reportar un error

Abre un *issue* con:

1. **Teléfono y Android** (por ejemplo: Galaxy Note 9, Android 10).
2. **Versión de Kiwi NXT** (`chrome://version`).
3. **Qué hiciste, qué esperabas y qué pasó.** Si es una extensión, su nombre, versión y de dónde la instalaste.
4. Capturas o un video corto, si ayudan.

Las extensiones que no funcionan en Kiwi NXT (y sí en Chrome de escritorio) son un buen reporte: el proyecto existe para eso.

## Aportar código

1. Haz un fork y una rama para tu cambio.
2. Los cambios al navegador van como **parches** en `patches/KiwiNext/` (formato de `diff -u`, con una línea `description:` que explique qué hace y por qué). Revisa que entren en la versión de la base y que sus CSS pasen el revisor de estilo de Chromium (si no pasan, la compilación se detiene a las horas):
   ```bash
   ./scripts/06-probar-version.sh
   ```
3. Si cambias un script, un flujo de GitHub o el DevKit, corre las pruebas (menos de 1 minuto; ver [`pruebas/README.md`](pruebas/README.md)). En tu *pull request* también corren solas:
   ```bash
   ./pruebas/correr.sh
   ```
4. Si cambias `extensiones/kiwi-devkit/` o el zip de Tamper Dev, regenera su parche:
   ```bash
   ./scripts/07-extensiones-incluidas.py
   ```
5. Si cambias el logo, edita `marca/icono.py` (ver [`marca/README.md`](marca/README.md)).
6. Abre un *pull request* explicando qué cambia, cómo lo probaste y en qué teléfono.

Buenas prácticas del proyecto:

- Un parche por función, con comentarios en el código que digan "Kiwi NXT:" y por qué.
- Si cambias un parche que está en `patches/KiwiNext/anteriores/sin-nota.txt`, guarda la versión anterior en esa carpeta (`nombre.vN.patch`), para que las compilaciones a medias se puedan continuar.
- Prueba en un teléfono real cuando puedas, y di en el PR qué quedó sin probar.

## Hacer tu propio fork

1. Haz fork de este repositorio.
2. En [`config.env`](config.env) cambia `KN_NOMBRE` (nombre visible), `KN_PACKAGE` (para instalarlo junto a Kiwi NXT) y, si quieres, el logo en `marca/`.
3. Compílalo gratis en tu cuenta siguiendo [`tutoriales/GUIA-GITHUB-GRATIS.md`](tutoriales/GUIA-GITHUB-GRATIS.md). El acceso "Kiwi NXT" de la pestaña nueva lleva a tu repositorio (`KN_REPO`) solo.

Pedimos que un fork no se presente como Kiwi NXT oficial: usa tu propio nombre y logo.

## Licencia

Al aportar, aceptas que tu aporte se publique bajo la licencia del proyecto, [GPL-3.0](LICENSE).
