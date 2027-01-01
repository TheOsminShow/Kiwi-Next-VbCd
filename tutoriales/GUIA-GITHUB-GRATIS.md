# Guía: compilar Kiwi NXT GRATIS en GitHub

Para alguien que nunca ha programado. Todo se hace en el navegador: no necesitas Linux, ni servidor, ni tarjeta.

**Resultado:** 2 APK del mismo navegador (`-smalldownload` y `-smallinstall`); instalas uno en tu Galaxy Note 9.

| | |
|---|---|
| Costo | **0** (GitHub Actions es gratis en repos públicos) |
| Tu tiempo | Unos **30 minutos**, en 2 ratos |
| Espera | **Unas 15 horas** en las que GitHub compila solo (medido: 14 h 41 min el 21 de diciembre de 2026, en 3 tramos) |
| Necesitas | Tu cuenta de GitHub, una PC con navegador y tu Note 9 con **Android 10** |

Cómo funciona: un servidor gratis de GitHub solo puede trabajar 6 horas seguidas, y Chromium tarda más. Por eso la compilación va en **tramos**: cada tramo compila hasta 4.5 horas, guarda su avance y el siguiente sigue donde quedó. Es el mismo sistema que usa ungoogled-chromium-android para publicar sus versiones.

## Fase 0. Dejar listo el repo (5 minutos, una sola vez)

1. **Une los cambios a `main`.** Si hay un pull request abierto en tu repo, ábrelo y toca **Merge pull request** > **Confirm merge**. GitHub solo muestra el botón para compilar cuando el archivo del flujo está en `main`.
2. **Haz público el repo.** En tu repo: **Settings** > **General** > baja hasta **Danger Zone** > **Change visibility** > **Change to public** y confirma.
   - Queda visible: el código, las guías, el historial de cambios y los registros de cada compilación. Cualquiera con cuenta de GitHub podría bajar tu APK.
   - Sigue privado: tus secretos (la llave y su contraseña). GitHub los oculta también en los registros.
   - Si el repo sigue privado, el primer paso de la compilación se detiene en 1 minuto y te avisa: GitHub solo regala 2000 minutos al mes y 500 MB a los repos privados, y esto necesita unas 30 horas y varios GB.

## Fase 1. Crear tu llave de firma (10 minutos, una sola vez)

La llave "firma" tu Kiwi NXT. Sin ella no podrás instalar actualizaciones encima sin borrar tus extensiones.

1. En la página de tu repo: botón verde **Code** > pestaña **Codespaces** > **Create codespace on main**.
2. Espera 1 o 2 minutos: se abre un editor en el navegador. Abajo está la **Terminal**.
3. Haz clic en la Terminal, pega este comando (clic derecho > Pegar) y presiona Enter:
   ```bash
   bash scripts/05-llave-para-github.sh
   ```
4. Inventa una contraseña (mínimo 6 letras o números, sin comillas). Mientras escribes **no se ve nada**: es normal. Te la pide 2 veces. **Anótala en papel.**
5. Debes ver `LISTO. Tu llave esta en:` y se abre el archivo `KEYSTORE_B64.txt` con un texto largo. Deja el codespace abierto.

¿Ya tienes una llave del servidor rentado (`uc-release-key.keystore`)? Arrástrala al codespace y corre `bash scripts/05-llave-para-github.sh uc-release-key.keystore`: así usas la misma.

## Fase 2. Guardar 2 secretos en GitHub (5 minutos)

1. En otra pestaña, abre tu repo > **Settings** > **Secrets and variables** > **Actions** > **New repository secret**.
2. Primer secreto:
   - **Name:** `KEYSTORE_B64`
   - **Secret:** vuelve al codespace, haz clic dentro del texto de `KEYSTORE_B64.txt`, **Ctrl+A**, **Ctrl+C**, y pégalo aquí con **Ctrl+V**.
   - **Add secret**.
3. Segundo secreto: **New repository secret** > Name `KEYSTORE_PASS` > Secret: tu contraseña > **Add secret**.
4. **Respaldo (no te lo saltes):** en el codespace, en la lista de archivos de la izquierda, abre `resultado` > `llave-github`. Clic derecho en `kiwi-next-llave.keystore` > **Download**. Guárdalo en Google Drive o en una USB junto con tu contraseña.
5. Borra el codespace: abre `github.com/codespaces` > los 3 puntos de tu codespace > **Delete**.

## Fase 3. Arrancar la compilación (2 minutos)

1. En tu repo, pestaña **Actions**. Si aparece un botón para activar los workflows, tócalo.
2. A la izquierda, toca **Compilar Kiwi NXT**.
3. A la derecha, **Run workflow** > deja `Branch: main` y `arm64` > **Run workflow**.
4. Recarga la página. En 1 minuto, el trabajo **Revisar repo, llave y version** debe salir con una palomita verde.
   - Si sale con X roja, ábrelo: dice exactamente qué corregir. Corrígelo y repite el paso 3.

## Fase 4. Esperar (unas 15 horas)

Puedes cerrar todo. GitHub te avisa por correo si algo falla.

Para mirar cómo va: **Actions** > toca la compilación en curso. Verás esta lista:

- `Preparar`: baja Chromium y le aplica los parches (unos 20 minutos).
- `Tramo 1 de 10`, `Tramo 2 de 10`...: palomita verde = terminado; círculo amarillo = trabajando ahora.
- Lo normal es que termine en el tramo 3 o 4. Los tramos que no hagan falta salen en gris (saltados).

Está listo cuando el trabajo **Resumen** tiene palomita verde y dice `Kiwi NXT esta listo`.

## Fase 5. Bajar e instalar (10 minutos)

1. En la página de esa compilación, baja hasta **Artifacts** y toca **KiwiNXT-arm64**. Se baja un `.zip` (tienes que estar con tu sesión de GitHub iniciada; se borra a los 30 días).
2. Descomprímelo: trae 2 APK (hasta la r3, uno solo), `LEEME.txt` y `sha256.txt`. Son 2 APK del mismo navegador, con la misma firma: `KiwiNXT-arm64-smalldownload.apk` (unos 190 MB) se baja más rápido, pero ya instalado ocupa más porque Android descomprime sus librerías; `KiwiNXT-arm64-smallinstall.apk` (unos 365 MB) tarda más en bajar, pero ya instalado ocupa menos. Instala uno.
3. Pasa **uno** de los 2 APK al Note 9: por cable USB a la carpeta **Download**, o por Google Drive.
4. En el teléfono: **Mis archivos** > **Descargas** > toca el APK. Si pide permiso: **Ajustes** > **Permitir de esta fuente** > vuelve > **Instalar**.

## Fase 6. Revisar las extensiones incluidas (2 minutos)

1. Abre Kiwi NXT y espera unos segundos.
2. Abre `chrome://extensions`: deben estar **Kiwi NXT DevKit**, **Kiwi NXT Tienda**, **Kiwi NXT Proxy**, **Tamper Dev** y **uBlock Origin**.
3. Si uBlock Origin aparece sin el aviso "ya no es compatible", **MV2 funciona**.
4. Para instalar otras: **+ .crx / .zip**, elige el `.zip`, revisa qué podrá hacer y confirma (el **Modo de desarrollador** ya viene activado; si lo apagas, siguen funcionando, como en Kiwi).
5. **Comprueba que se quedan:** deja abierto el navegador 1 minuto, ciérralo desde recientes y vuelve a abrirlo. Deben seguir las 5. En los APK hasta la r3 desaparecían (sección 10.36 de [`docs/INFORME.md`](../docs/INFORME.md)).
6. Opcional: en Ajustes > Privacidad y seguridad > **Usar DNS seguro** elige **AdGuard DNS (Ads + Malware)**, que bloquea anuncios y malware, u [otro de la lista](../docs/DNS-SEGURO.md).

**Ya vienen instaladas:** Kiwi NXT DevKit (herramientas de desarrollo), Kiwi NXT Tienda (instala desde las tiendas de Chrome, Edge y Opera), Kiwi NXT Proxy (tus proxies, apagada hasta que la uses), Tamper Dev y uBlock Origin. Aparecen solas unos segundos después de abrir el navegador por primera vez. Si quitas una, no vuelve; para recuperarla, instala su zip de `extensiones/` con **+ .crx / .zip**.

**Extensiones que abren su propia ventana** (Tamper Dev, Dot Bypasser...): en Kiwi NXT se abren en una **pestaña nueva**, como en Kiwi. Si alguna funciona mejor como ventana flotante: `chrome://flags`, busca **Extension popup windows (Kiwi NXT)**, ponlo en **Enabled** y toca **Relaunch**. Los menús que salen al tocar un icono de extensión (como User Agent Switcher) no cambian, y se abren aunque la extensión no esté fijada en la barra: en ese caso salen junto al botón ⋮.

## Fase 7. Publicar en Releases (2 minutos)

Cuando un APK te guste, publícalo para que cualquiera lo baje desde **Releases** (el enlace "Download the APK" del README apunta ahí).

1. Copia el número de esa compilación: el que sale después de `/actions/runs/` en la dirección, o el `#6` de la lista de **Actions**.
2. **Actions** > **Publicar en Releases** > **Run workflow**.
3. En **run** pega ese número. En las 2 casillas de notas escribe qué cambió, primero en inglés y luego en español (opcional). Si llenas solo una, la release sale igual y la otra parte manda a leer esa. Marca **prueba** si es una versión para probar: el navegador solo la ofrece a quien activó las versiones de prueba en Ajustes > Acerca de.
4. **Run workflow**. En 1 o 2 minutos aparece la release `v158.0.8127.88-r1` con sus APK y sus datos. Las compilaciones hasta la r3 traen uno solo, `KiwiNXT-arm64.apk`; las siguientes, los 2. La siguiente con la misma base será `-r2`. No cambies la forma de la etiqueta ni resubas los APK a mano: con eso el navegador sabe si hay una versión más nueva.

Antes de publicar revisa que el APK lleve tu llave y la misma firma de la release anterior: así nadie pierde sus datos al actualizar. No publica un APK `-SIN-LLAVE`, uno vencido (los artefactos duran 30 días) ni un run que ya esté publicado. Si algo no cuadra, no publica nada y el **Resumen** dice por qué.

Para cambiar el texto después: abre la release y toca el lápiz.

¿Compilaste en un servidor rentado? Este mismo botón publica esos APK: sigue la Fase 9 de [`GUIA-UPCLOUD.md`](GUIA-UPCLOUD.md).

## Actualizar tu Kiwi NXT con un cambio chico (nombre, icono, un parche)

No hace falta compilar todo otra vez si la compilación anterior es de hace menos de 3 días y sigue en **Actions** (si borras un run, su árbol guardado se borra con él).

1. Une a `main` el pull request con el cambio.
2. Copia el número de tu última compilación (en la dirección, después de `/actions/runs/`).
3. **Run workflow** > en **continuar_run** pega ese número > **Run workflow**.
4. En **Tramo 1**, el paso **Poner al dia los parches del arbol** dice qué parches y archivos cambian (`Cambian: ...`) y termina con `Listo: ninja recompila solo lo que cambio`. Solo se recompila lo que tocan esos archivos. Tarda cerca de 1 hora si la compilación anterior guardó su árbol terminado (su último tramo dice `guardo el arbol terminado`). Si no lo guardó, repite el último tramo: hasta 5 horas.
5. Instala el APK nuevo **encima** del que tienes: como lleva tu misma llave, conservas tus extensiones y datos.

## Pasar a un Chromium más nuevo

Cuando ungoogled-chromium-android publique una versión nueva (hoy la más nueva es `158.0.8127.88-1`; encima de ella, Kiwi NXT ya usa Chromium 159.0.8154.112 con sus propios parches):

1. Mira qué cambia en la versión nueva: en tu PC o en un codespace corre `./scripts/13-anotar-base.sh ultima --anotar`. Te da 2 enlaces con lo que cambia y agrega una línea a `config.env` con los commits exactos. Ese script solo lee: no corre nada de la versión nueva.
2. Si lo que ves en los enlaces te cuadra, sube el cambio de `config.env`. Sin esa línea, una compilación con tu llave se detiene en el primer minuto.
3. **Run workflow** > en **version_base** escribe `ultima` > **Run workflow**. Deja **continuar_run** vacío: con otra versión se compila desde cero (unas 15 horas).
4. En 3 minutos, **Probar los parches en la version de la base** dice si cada parche de Kiwi entra (`OK` o `NO ENTRA`).
5. Si alguno dice `NO ENTRA`, la compilación no arranca y no se gasta nada: mándale a Claude ese resumen para adaptar el parche.
6. Si todo entra y el APK sale bien, deja esa versión fija: corre `./scripts/06-probar-version.sh ultima --aplicar` y sube el cambio de `config.env`.

¿Quieres probarla antes de anotarla? Marca **Compilar sin mi llave**. Tu llave no entra en esa compilación, y su árbol no se puede continuar después con ella.

## Si algo sale mal

| Ves esto | Qué hacer |
|---|---|
| En **Actions** no aparece "Compilar Kiwi NXT" o "Publicar en Releases" | Falta la Fase 0, paso 1: unir los cambios a `main` |
| X roja en **Revisar repo, llave y version** | Ábrelo y lee el mensaje rojo: dice qué secreto falta, si el repo sigue privado o si la versión de la base no está anotada |
| `Base sin anotar` | Esa versión de la base no tiene sus commits en `config.env`. Sigue los pasos 1 y 2 de **Pasar a un Chromium más nuevo** |
| X roja en **Firmar con tu llave** | La compilación ya terminó y no se pierde. Toca **Re-run failed jobs**: repite solo la firma, que tarda 2 minutos |
| `La contrasena no abre la llave` | Borra el secreto `KEYSTORE_PASS` y créalo otra vez con la contraseña correcta |
| El **Resumen** dice `Se acabaron los 10 tramos` | No se perdió nada. **Run workflow** otra vez y en **continuar_run** pon el número que te muestra el Resumen. Hazlo antes de 3 días |
| X roja en `Preparar` o en un `Tramo` | Primero toca **Re-run failed jobs** (arriba a la derecha): a veces es un corte de red. Si vuelve a fallar, abre el paso en rojo, copia las últimas 60 líneas y mándaselas a Claude con la dirección de la página. Cuando esté corregido, **Run workflow** con **continuar_run** = el número de ese run: sigue desde lo último guardado, sin empezar de cero |
| **Publicar en Releases** dice `Otra llave` o `Firma distinta` | Ese APK no lleva tu llave. Compila otra vez sin marcar **Compilar sin mi llave** y publica ese run |
| **Publicar en Releases** dice `APK vencido` | Pasaron más de 30 días. Compila otra vez y publica el run nuevo |
| `No pude quitar la version anterior` o `La version nueva no aplica` al continuar | El árbol guardado no se puede poner al día, y no se tocó. Compila de cero: **Run workflow** con **continuar_run** vacío |
| El teléfono dice "App no instalada" | Revisa que tenga Android 10. Si ya tenías otro Kiwi NXT firmado con otra llave, desinstálalo primero |

¿Quieres probar sin crear la llave? En **Run workflow** marca **Compilar sin mi llave**. Salen los 2 APK con `-SIN-LLAVE` en el nombre: sirven para probar, pero después no podrás instalar encima la versión con tu llave sin desinstalar y perder tus datos.
