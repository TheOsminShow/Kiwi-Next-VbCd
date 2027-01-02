# Informe: Kiwi Browser Next personal sobre Chromium 158

Fecha del análisis: 16 de diciembre de 2026.
Todo lo de abajo se verificó leyendo el código y los binarios, salvo donde dice "sin verificar".

## 1. Veredicto en 5 líneas

1. El código público de Kiwi Next está en **Chromium 105** (agosto 2022). Los APK de 124, 132 y 137 se compilaron con código que **nunca se publicó**.
2. `ungoogled-chromium` (el repo que elegiste) **no compila para Android**: son parches para escritorio. Su hermano `ungoogled-chromium-android` sí, y ya va en **158.0.8127.88** (30 nov 2026).
3. Chromium 158 **ya trae extensiones para Android** (modo "desktop Android"). Es el mismo motor que usaba Kiwi, 3 años más nuevo; de Kiwi se portan sus comportamientos como parches (ver sección 9).
4. Manifest V2 **sigue vivo dentro de Chromium 158**: solo está apagado por una función. `ungoogled-chromium` lo reactiva con un parche de 4 archivos, y ese parche ya entra en la base Android.
5. Ruta recomendada: **base = ungoogled-chromium-android 158.0.8127.88-1**, encima una capa "Kiwi Next" con tus cambios. Compilar requiere una PC Linux potente o un servidor rentado: esta sesión en la nube no alcanza.

## 2. Qué hay en cada repositorio

| Repo | Qué es | Versión de Chromium | Última actividad | ¿Sirve? |
|---|---|---|---|---|
| `kiwibrowser/src` | Árbol completo de Chromium con Kiwi clásico | 77.0.3865.116 | 16 ago 2023 | Solo como referencia histórica |
| `kiwibrowser/extensions` | Prototipo de tienda de extensiones (9 archivos, 1 extensión de prueba) | n/a | 7 mar 2019 | No |
| `kiwibrowser/src.next` | **Capa** de 8.313 archivos que se monta sobre Chromium | rama `kiwi`: 105.0.5195.24 | 8 abr 2025 (solo README) | Sí, como catálogo de funciones a rescatar |

### 2.1 Cómo está armado `src.next`

- No es un Chromium completo. Tiene solo los archivos que Kiwi tocó (más algunos sin tocar).
- Rama `chromium`: esos mismos archivos, pero originales de Chromium. Se actualizó a **132.0.6834.83** el 20 ene 2025.
- Rama `kiwi`: los archivos con cambios de Kiwi. **Nunca se rebasó a 132.** Su último cambio de código es del 29 ago 2022: "Apply Kiwi changes to Chromium version 105.0.5195.24".
- Diferencia Kiwi vs Chromium 105: **575 archivos, +12.463 / −22.960 líneas** (incluye traducciones).
- Los workflows de GitHub **no compilan nada**. Llaman a servidores privados (`longbuild.find.kiwi`, almacenamiento por rclone con credenciales secretas) que ya no existen.

### 2.2 Releases de `src.next` vs código publicado

| Release (tag) | Fecha | Versión en notas | Commit del tag |
|---|---|---|---|
| 14310011181 ("Latest") | 7 abr 2025 | 137.0.7337.0 | `32dfc33` (solo mensaje de cierre) |
| 12867802748 | 20 ene 2025 | 132.0.6961.0 | `aa79eb0` (solo workflows) |
| 8822657649 | 24 abr 2024 | 124.0.6327.3 | `64f705f` (solo workflows) |

Conclusión: el código de 124, 132 y 137 no está en el repo. El README de Kiwi dice que su código de extensiones pasó a **Microsoft Edge Canary**, que es cerrado.

### 2.3 Tu APK (`com.kiwibrowser.browser-x64-14310011181-github.apk`)

- Paquete `com.kiwibrowser.browser`, versión **137.0.7337.0**, versionCode 733700009.
- minSdk 24 (Android 7), targetSdk 34.
- `libchrome.so` x86_64 de unos 166 MB. Trae mensajes internos `[Kiwi] DeveloperPrivate...`, `SandboxedUnpacker`, y el buscador `kiwisearchservices`.
- Es la build "Latest" del README. Sirve como **referencia de comportamiento**, no como código.

## 3. ungoogled-chromium y su versión Android

### 3.1 `ungoogled-chromium` (escritorio)

- No es un fork con código propio: es una **lista de 109 parches + listas de limpieza** que se aplican sobre Chromium oficial.
- Tags disponibles en la rama 158: `158.0.8127.36-1` (la que elegiste), `.88-1` y `.107-1`. Master ya va en **159.0.8154.58**.
- 158.0.8127.36 es la primera build de la rama 158: le faltan arreglos de seguridad que sí traen .88 y .107.
- Parche clave: `patches/core/ungoogled-chromium/extensions-manifestv2.patch` (4 archivos). Hace que `ShouldDisableLegacyExtensions()` devuelva `false` y quita los avisos de "MV2 obsoleto".

### 3.2 `ungoogled-chromium-android` (la base que recomiendo)

- Tag `158.0.8127.88-1`, del 30 nov 2026. Activo: último commit el 3 dic 2026.
- Aplica **todos** los parches de ungoogled-chromium (incluido el de MV2) y luego ~108 parches propios (Bromite, Cromite, Vanadium).
- Parches de extensiones que ya trae:
  - `Extensions/android-extensions-support.patch` (6.115 líneas): activa en teléfonos el modo "desktop Android" de Chromium, que es donde Google puso las extensiones.
  - `Extensions/Ultimatum/load-crx.patch`: permite instalar archivos `.crx` desde `chrome://extensions`.
  - `Own/enable-extensions-by-default.patch`: extensiones encendidas sin tocar flags.
- Compila `arm` y `arm64`. **No compila x64 de fábrica** (los scripts de Kiwi Next lo habilitan, sin garantía).
- Según su changelog, el soporte de extensiones volvió en la 152 y su README todavía dice "en progreso". Funcionamiento real en teléfono: **sin verificar**.

## 4. Estado de Manifest V2 en Chromium 158 oficial (verificado en el código)

| Pieza de MV2 | Estado en 158.0.8127.107 |
|---|---|
| `kMinimumSupportedManifestVersion` | Sigue en **2** (`extensions/common/extension.cc`) |
| `webRequestBlocking` | Permitido con `max_manifest_version: 2` |
| `background.page` / `background.persistent` | Siguen declarados para MV2 |
| `ManifestV2Handler::ShouldDisableLegacyExtensions()` | Devuelve `true`: **apagado en tiempo de ejecución** |

Traducción: el motor MV2 está completo; solo hay un interruptor apagado. El parche de ungoogled lo enciende. MV3 funciona igual, sin cambios.

**Riesgo principal:** cuando Google borre ese código (background pages, webRequest bloqueante), el parche de 4 archivos ya no alcanza. Ese día toca congelar la versión o cargar parches más grandes.

### 4.1 Extensiones en Android dentro de Chromium oficial

En `extensions/buildflags/buildflags.gni` de la 158:

- `enable_desktop_android_extensions = is_desktop_android`
- `enable_extensions_core = enable_extensions || enable_desktop_android_extensions`
- El propio archivo explica que la mayoría del código de extensiones ya se portó a Android.

Esto es lo que reemplaza el trabajo de Kiwi de 2019 a 2022.

### 4.2 Sobre "preferir MV2"

MV2 y MV3 conviven; no hay que elegir uno. "Preferir MV2" en la práctica significa:

1. Instalar la versión MV2 cuando una extensión tenga las dos (ej.: uBlock Origin en vez de uBlock Origin Lite).
2. Conseguir los MV2 fuera de la Chrome Web Store, que ya no los ofrece. Fuente práctica: los `.zip`/`.crx` que publica cada autor (uBlock Origin publica un `.zip` para Chromium en sus releases de GitHub).

## 5. Qué rescatar de Kiwi (src.next) y qué no

### 5.1 Ya viene en Chromium 158 (no portar)

| Función de Kiwi | Dónde está en 158 |
|---|---|
| Extensiones en Android | Modo desktop Android + parches de la base |
| Barra de direcciones abajo | `toolbar/settings/AddressBarSettingsFragment.java` |
| Modo oscuro para páginas | Flags `chrome://flags/#enable-force-dark` y `#darken-websites-checkbox-in-themes-setting` |

### 5.2 Portar en la fase 2 (prioridad de arriba abajo)

| Prioridad | Función | Archivos de Kiwi (rama `kiwi` de src.next) |
|---|---|---|
| 1 | Extensiones en el menú principal | `chrome/android/.../appmenu/AppMenuPropertiesDelegateImpl.java` (+280 líneas) |
| 2 | Instalar extensión desde `.zip` y desde archivos del teléfono | `extensions/browser/zipfile_installer.cc`, `DeveloperPrivateLoadUnpackedFunction` |
| 3 | Ajustes de descargas propios | `chrome/browser/download/.../DownloadSettings.java` (+82) |
| 4 | Ajustes del selector de pestañas | `settings/TabSwitcherSettings.java`, `RadioButtonGroupTabSwitcherPreference.java` |
| 5 | Ajustes de traducción | `translate/settings/TranslateSettings.java` |

### 5.3 No portar

| Función | Motivo |
|---|---|
| Buscador `kiwisearchservices` (`PersonalizeResults.java`, `components/search/search_url_fetcher.cc`) | Servicio externo de Kiwi, ya no existe y choca con la idea "ungoogled" |
| Bloqueador de anuncios interno en Blink (`base_fetch_context.cc` +699, `layout_object.cc` +451) | Mejor usar uBlock Origin MV2; tocar Blink rompe cada actualización |
| Cambios de user-agent por sitio | Frágil; se puede hacer con una extensión |

## 6. Por qué no compilé aquí

Esta sesión en la nube tiene 4 núcleos, 15 GB de RAM, ~60 GB de disco y su red bloquea `chromium.googlesource.com` y `chrome-infra-packages.appspot.com`, que son obligatorios para bajar Chromium. Aunque se abriera la red, el disco y la RAM no alcanzan.

## 7. Requisitos para compilar (estimados, no medidos)

| Recurso | Mínimo | Recomendado |
|---|---|---|
| Sistema | Linux x86_64 (Ubuntu 22.04/24.04) o WSL2 | Ubuntu 24.04 nativo |
| CPU | 8 núcleos | 16 o más |
| RAM | 16 GB + 16 GB de swap | 32 a 64 GB |
| Disco libre (SSD) | 150 GB | 250 GB |
| Descarga | ~40 a 60 GB | Conexión estable |

Tiempo de la primera compilación, aproximado: 3 a 5 h con 16 núcleos y 64 GB; 8 a 12 h con 8 núcleos y 32 GB. Las siguientes son mucho más rápidas gracias a `ccache`.

## 8. Plan por fases

| Fase | Resultado | Esfuerzo estimado |
|---|---|---|
| 1. Build base | APK "Kiwi Next" = ungoogled-chromium-android 158 con tu nombre de paquete y tu firma | 30 min de tu tiempo + horas de máquina |
| 2. Prueba MV2/MV3 | Lista de extensiones que funcionan (uBlock Origin MV2, Violentmonkey, Dark Reader, Bitwarden) | 1 a 2 bloques de 25 min |
| 3. Alma Kiwi | Parches de la tabla 5.2, uno por uno. Los 3 de extensiones de la sección 9 ya están hechos | 1 parche por sesión |
| 4. Mantenimiento | Subir de versión cuando salga un tag nuevo de ungoogled-chromium-android | 1 compilación por versión |

Plan B si la base Android se abandona: Chromium 158 oficial + `is_desktop_android = true` en `args.gn` + el parche MV2 de ungoogled-chromium.

## 9. Segunda revisión (16 dic 2026): extensiones de Kiwi, Galaxy Note 9 y scripts

### 9.1 Qué es "el sistema de extensiones de Kiwi"

Comparé la rama `kiwi` de src.next contra Chromium 105 (commit `7011172b` de la rama `chromium`). En extensiones, Kiwi cambia unos 25 archivos y pocas líneas en cada uno. El motor (carga de extensiones, background pages de MV2, webRequest bloqueante, service workers de MV3) es el motor de extensiones de Chromium de escritorio compilado para Android.

Chromium 158 trae ese mismo motor para Android de forma oficial, con 3 años más de arreglos. El código de Kiwi 105 copiado encima no compila en 158 y quitaría esos arreglos. Por eso, en este proyecto, "usar el sistema de Kiwi" significa: motor de 158 + los comportamientos de Kiwi portados como parches.

### 9.2 Ajustes de Kiwi y qué se hizo con cada uno

| Ajuste de Kiwi 105 | Archivo principal | Estado en Kiwi Next |
|---|---|---|
| Instalar `.zip` desde `chrome://extensions` | `toolbar.html`, `developer_private` | **Portado**: botón "+ .crx / .zip" (la base solo traía `.crx`) |
| `.zip` con `manifest.json` dentro de una subcarpeta | `zipfile_installer.cc` | **Portado**, sin la variable global que usaba Kiwi |
| Reiniciar una extensión cuando su proceso muere | `extension_registrar.cc` | **Portado**, con tope de 3 por sesión y sin revivir una que desactivaste |
| Extensiones en el menú | `AppMenuPropertiesDelegateImpl.java` | La base ya trae un menú de extensiones (más el parche `extensions-menu-null-guard`) |
| Aceptar instalaciones sin preguntar | `extension_install_prompt.cc` | No portado: Kiwi lo dejó como "TO DO" y aceptaba cualquier permiso |
| Quitar el chequeo de `web_accessible_resources` | `extension_protocols.cc` | No portado: deja que cualquier web lea archivos internos de tus extensiones |
| `'wasm-eval'` en la CSP por defecto de MV2 | `csp_info.cc` | Pendiente: portar solo si una extensión MV2 falla por WebAssembly |
| Esquema `chrome-search` y mensajes `[Kiwi]` | varios | No portado: eran del buscador de Kiwi y de depuración |

### 9.3 Verificación de los parches

- Los 4 parches de `patches/KiwiNext/` se aplicaron sobre los archivos reales de Chromium 158.0.8127.88, después de toda la serie de ungoogled-chromium y de ungoogled-chromium-android, con el mismo comando de la compilación (`patch -p1 --ignore-whitespace --forward`). Aplican sin "fuzz".
- Ninguno de esos archivos está en las listas de sustitución de dominios, así que ese paso no los altera.
- **Sin verificar:** que compilen (necesita el árbol completo de Chromium) y cómo se comportan en el teléfono.

### 9.4 Galaxy Note 9 (SM-N960U1, Snapdragon 845, 6 GB)

- Chromium 158 tiene `default_min_sdk_version = 29` en `build/config/android/config.gni`: **Android 10 mínimo** (verificado en el código).
- El Note 9 recibió Android 10 como su última versión mayor (dato conocido, sin verificar aquí). Confírmalo en tu teléfono; `04-instalar-en-telefono.sh` también lo revisa.
- Snapdragon 845 = `arm64`, que es la arquitectura por defecto de `config.env`.
- 6 GB de RAM: el reinicio automático ayuda cuando Android cierra procesos de extensiones para liberar memoria. La base activa el aislamiento estricto de sitios (parche Vanadium `0050`): más seguro, pero más procesos y más RAM. Si el Note 9 se queda corto, es candidato a revertir en la fase 3. Para medir: `adb shell dumpsys meminfo org.kiwinext.browser`.

### 9.5 Cambios en los scripts

| Script | Cambio | Motivo |
|---|---|---|
| `03-compilar.sh` | Con `--instalar-deps` ahora hace: herramientas básicas, descarga, dependencias de Chromium con tu contraseña, compilación con `--reanudar` | La base revisaba "sudo sin contraseña" **después** de 1 a 3 h de descarga; si fallaba, había que descargar todo otra vez |
| `03-compilar.sh` | Revisa `ccache`, `zip`, `unzip`, `getopt` y demás antes de empezar | Mismo problema: la base los revisa después de la descarga |
| `01-preparar.sh` | Ya no compila la WebView del sistema | La base la agrega en `arm64`; Kiwi Next no la usa y alarga la compilación |
| `04-instalar-en-telefono.sh` | Nuevo | Revisa Android 10, `arm64` y RAM del teléfono, e instala por USB |

Probado en esta sesión: `01-preparar.sh` real (clona la base y deja la serie, los flags y `build.sh` como se espera); `03-compilar.sh` en sus 4 modos y `04-instalar-en-telefono.sh` con programas simulados (un Note 9 con Android 10 instala; con Android 9 se detiene con aviso).

### 9.6 ¿Se puede compilar con estos archivos?

- **En esta sesión en la nube: no.** 4 núcleos, 15 GB de RAM, 60 GB libres, y la red sigue bloqueando `chromium.googlesource.com` y `chrome-infra-packages.appspot.com` (comprobado de nuevo).
- **En una PC Linux que cumpla la sección 7: sí.** El paquete trae todo lo propio; el código de Chromium (40 a 60 GB) se descarga solo en el paso 5.
- Si tu PC no alcanza: un servidor Linux rentado por horas con 16 núcleos y 64 GB sirve igual. Al terminar, solo bajas el APK y la carpeta `uc_keystore`.

### 9.7 Versión 156 o 158

El tag `156.0.8078.79-1` existe, pero recomiendo `158.0.8127.88-1`: es más nuevo y trae más arreglos de seguridad. Los parches de Kiwi Next se comprobaron solo contra 158.

## 10. Tercera revisión (16 dic 2026): compilar gratis en GitHub Actions

### 10.1 Veredicto

**Sí se puede compilar gratis en GitHub, con una condición: el repo tiene que ser público.** El flujo nuevo vive en este mismo repo (`.github/workflows/compilar.yml`); ya no hace falta fork de la base. Tarda de 1 a 2 días (estimado, no medido).

### 10.2 Límites de GitHub que deciden todo

| | Repo público | Repo privado (cuenta gratis) |
|---|---|---|
| Minutos | Gratis, sin tope, en runners estándar | 2000 al mes |
| Máquina | 4 vCPU, 16 GB de RAM | 2 vCPU |
| Artefactos | Sin cobro | 500 MB en total |
| Tiempo máximo por trabajo | 6 h | 6 h |
| ¿Alcanza para Chromium? | **Sí**, por tramos | **No**: el árbol que pasa entre tramos pesa varios GB |

Fuentes: documentación de facturación de GitHub Actions y el changelog del 1 de enero de 2026, que confirma que los runners estándar siguen gratis en repos públicos.

### 10.3 Cómo se resolvió

- La base ya trae un sistema de relevos para runners gratis (`build-steps.yml` + `.github/scripts/hosted-*.sh`): un trabajo descarga y parchea, y cada tramo compila 4.5 h y guarda el árbol como artefacto.
- El workflow de Kiwi Next reusa esos scripts **sin modificarlos**, desde el tag fijado en `config.env`. Antes de cada tramo arma la base con `scripts/01-preparar.sh` (la misma capa que en PC y servidor) y le pasa esa carpeta a `hosted-build.sh`.
- Cambios frente al flujo de la base: sin WebView (menos trabajo), 10 tramos en vez de 8, revisión de 1 minuto al inicio (repo público y llave válida), alias de la llave detectado solo, artefacto final `KiwiNext-arm64` con el APK renombrado, y un trabajo `Resumen` que dice en español qué sigue.
- La llave se crea una vez en GitHub Codespaces con `scripts/05-llave-para-github.sh` y se guarda como secretos `KEYSTORE_B64` y `KEYSTORE_PASS`.

### 10.4 Qué se probó y qué no

Probado en esta sesión:

1. `actionlint` y `shellcheck`: sin errores en el workflow, la acción y los scripts.
2. `01-preparar.sh` en modo CI, dos veces en carpetas distintas: la huella que usa `build.sh --resume` sale idéntica. Sin eso, cada tramo rechazaría el árbol del anterior.
3. `kn-revisar.sh` con 6 casos: todo bien, texto pegado con saltos de línea, contraseña mala, repo privado sin secretos, texto roto y compilación sin llave. Cada uno da el mensaje esperado.
4. `kn-firmar.sh` contra el `build/release.sh` real de la base, con un `apksigner` simulado: firma con la llave correcta, sale `KiwiNext-arm64.apk`, y con contraseña mala se detiene con aviso.
5. `05-llave-para-github.sh`: crea la llave (alias `uc`), la reusa si ya existe, y git no la ve.

Sin verificar:

- Una corrida real en GitHub. Esta sesión no puede lanzar ni leer GitHub Actions (su red lo bloquea).
- Cuántos tramos hacen falta. Evidencia indirecta de que el sistema funciona: la release `158.0.8127.88-1` de la base la publicó `github-actions` con 7 archivos, lo que coincide con su flujo gratuito para arm64 + arm (5 archivos + 2 de código fuente). El flujo con servidor propio publicaría 4.

### 10.5 Riesgos

| Riesgo | Qué pasa | Qué hacer |
|---|---|---|
| Un tramo no alcanza a enlazar `libchrome.so` en 4.5 h | El enlazado se repite en cada tramo | El caché de ThinLTO viaja dentro del árbol, así que cada intento avanza. Si aun así no termina: `use_thin_lto = false` en `flags/kiwi-next.gn` (APK algo más grande y lento) |
| GitHub cambia sus condiciones | Se pierde la ruta gratis | Ruta B (servidor rentado), con los mismos parches |
| Se pasan los 10 tramos | El run termina sin APK, sin perder nada | `continuar_run` con el número del run, antes de 3 días |
| El repo público expone el historial | Se ven parches, registros y el correo de los commits | La llave nunca se ve: va en Secrets |

### 10.6 Primera corrida real (17 y 18 dic 2026)

- `revisar` y `preparar` pasaron: la llave abre, Chromium se descargó y **todos los parches aplicaron** en GitHub.
- La compilación se detuvo en el paso **25806 de 36394** con un error de C++ en `kiwi-zip-con-subcarpeta.patch`: la función nueva `IsManifestAtRootOrFirstLevel`, que está fuera de la clase, llamaba a `ZipFileInstaller::IsManifestFile`, que es privada.
- Causa: en la sección 9.3 los parches se comprobaron **aplicando**, no **compilando**. Ese error solo lo detecta el compilador.
- Arreglo: la función ya no llama al método privado: hace la misma comparación por su cuenta. Se probó con un `FilePath` de reemplazo, con `-Wall -Wextra -Wshadow -Werror`, en 7 casos.
- Revisión de los otros 3 parches contra los archivos reales de la 158, con toda la cadena de parches anterior: `extension_registrar` ya compiló en la corrida real; `developer_private` usa solo funciones que ese mismo archivo ya usa (`display_name` es `base::FilePath` en la 158); los otros dos cambios son solo de texto.
- Para no empezar de cero: `kn-actualizar-arbol.sh` cambia en el árbol guardado la versión vieja del parche (`patches/KiwiNext/anteriores/`) por la nueva y actualiza la huella. Probado: el árbol resultante es idéntico a uno limpio con el parche nuevo, y si no reconoce el árbol no lo toca.
- Para que no se vuelva a perder un tramo: si la compilación falla, el tramo ahora guarda lo que alcanzó a compilar.

### 10.7 Nombre e icono (19 dic 2026)

- El APK traía el logo azul de Chromium (de la base). Ahora se llama **Kiwi Next Browser 2027** y tiene un icono propio: un kiwi blanco sobre un degradado turquesa-azul, en el estilo del logo de Kiwi Browser pero dibujado aquí (`docs/icono/icono.py`, vista previa en `docs/icono/vista-previa.png`).
- No se usó el icono exacto de Kiwi Browser por dos razones. Solo existe como imagen PNG antigua, que en Android 8+ queda como un círculo encogido dentro del icono y no tiene capa para iconos con tema. Además, es la marca de otro proyecto, y este repo y su APK son públicos.
- El icono va en vector dentro de `ic_launcher.xml` e `ic_launcher_round.xml`, con 3 capas: fondo, kiwi y una capa monocromática para los iconos con tema de Android 13+. Como solo cambia texto, entra por `kiwi-next-branding.patch`, sin archivos binarios ni cambios en `BUILD.gn`.
- Validado con `aapt2` (compilar y enlazar contra los recursos de Android 11): el nombre y el icono quedan bien, y las partes internas del icono no aparecen en `R.java`.
- Compatibilidad: `minSdk 29` (Android 10) y `targetSdk 36`. Instala en Android 10, 11, 12, 13, 14, 15 y 16. Android solo bloquea apps con `targetSdk` muy viejo (Android 14 bloquea menos de 23), así que también debería instalar en versiones futuras.
- Pendiente, si se quiere: los textos internos que dicen "Chromium" (por ejemplo "Acerca de Chromium") y el icono pequeño de notificaciones siguen siendo los de la base.

### 10.8 Kiwi NXT y versiones futuras (20 dic 2026)

- **Nombre:** "Kiwi NXT", definido en `config.env` (`KN_NOMBRE`). `01-preparar.sh` lo pone en el parche de branding. El APK sale como `KiwiNXT-arm64.apk`. El paquete `org.kiwinext.browser` no cambia, para que cada versión se instale encima.
- **Chromium más nuevo:** ungoogled-chromium-android sigue en `158.0.8127.88-1` (tag y rama `master`); Chromium 159 solo existe por ahora para escritorio. `scripts/06-probar-version.sh` prueba en unos segundos, sin bajar Chromium, si los parches de Kiwi entran en otra versión. Lo hace bajando solo los archivos que tocan y aplicándoles en orden los parches de ungoogled-chromium, de la base y de Kiwi. El workflow lo corre siempre antes de compilar, y acepta `version_base` = `ultima`.
- **Puesta al día general:** cada árbol guardado anota qué parches de Kiwi tiene. `kn-actualizar-arbol.sh` cambia solo los parches que cambiaron, sean nuevos, quitados o modificados. Se probó en 6 casos: cambio de nombre, parche agregado, parche quitado, parches que comparten archivos (no toca nada), árbol viejo sin nota (usa `anteriores/`) y árbol desconocido (no toca nada).
- **Parecido con el Kiwi original:** inventario en `docs/KIWI-PARIDAD.md`, sacado de la diferencia entre `src.next` y su Chromium 105. La parte de extensiones ya está casi completa. Del menú y los ajustes de Kiwi faltan unas 20 funciones; se portan una por parche, en el orden de esa tabla.

### 10.9 Extensiones que abren su ventana (20 dic 2026)

- **Problema reportado en el Note 9:** Tamper Dev MV2 (`crx_2.0.9`), Tamper Dev MV3 (2.1.0) y Dot Bypasser 4.6.6 abren una ventana flotante en vez de una pestaña. Con Tamper Dev MV2 además no llegan las peticiones HTTP.
- **Causa en Chromium 158 para Android:**
  - `chrome.windows.create({type: "popup"})` crea una ventana real; en un Samsung se ve como ventana emergente que se mueve.
  - `window.open(url, nombre, "innerWidth=...")` desde un background page llega como popup. En `ChromeExtensionHostDelegate::NavigateBrowser`, Android solo conserva la página original para pestañas; para popups la vuelve a cargar por URL (el propio código dice *"This effectively reloads the URL, which is wrong"*). Por eso Tamper Dev MV2 pierde la conexión con su ventana.
- **Arreglo** (`kiwi-ventanas-de-extension-como-pestanas.patch`, como hacía Kiwi):
  - `window.open` desde páginas de extensión: popup o ventana pasan a pestaña nueva. Así también se conserva la página original y la extensión sigue conectada a ella.
  - `windows.create` tipo popup o panel: abre las URLs como pestañas en la ventana actual.
  - `windows.remove` sobre "su ventana": cierra solo las pestañas de esa extensión (la que lo pide, o todas las suyas), nunca la ventana con las pestañas del usuario. Tamper Dev MV3 hace `windows.getCurrent()` + `windows.remove()` al cerrarse.
  - `windows.update(..., {focused: true})`: trae al frente la pestaña de esa extensión.
  - Interruptor `chrome://flags/#kiwi-extension-popup-windows` para volver a ventanas flotantes. Los popups de acción (`default_popup`, por ejemplo User Agent Switcher) no cambian.
- **Probado aquí:** el parche entra limpio en los archivos reales de la 158 y en la cadena completa (`06-probar-version.sh`). Las variables nuevas no tapan otras con el mismo nombre (Chromium compila con `-Wshadow -Werror`). Las funciones usadas existen en la 158 con esas firmas.
- **Sin probar:** que compile (necesita el árbol completo) y el comportamiento en el teléfono. Dot Bypasser está ofuscado: no pude confirmar en su código qué función usa.
- **Continuar sin empezar de cero:** `kn-actualizar-arbol.sh` ahora reconoce también árboles viejos sin nota, probando las combinaciones de versiones de `anteriores/`. Probado con los árboles reales de tus compilaciones: la del logo (PR #5), la anterior y una con nota (PR #6). Los 3 quedan idénticos a un árbol limpio.

### 10.10 DevTools y simulación de redes lentas (20 dic 2026)

- **DevTools de Kiwi:** el código publicado en `src.next` llama a `AppMenuBridge.openDevTools()` y a `FixDevToolsWindow.Execute()`, pero esos dos archivos no están en el repo (revisados sus 8,313 archivos). Tampoco está `third_party/devtools-frontend`. `kiwibrowser/extensions` solo es un prototipo de tienda de 2019. No hay nada completo que portar.
- **Lemur y Mises:** no encontré código publicado de sus DevTools.
- **Lo que se necesitaba ahora (simular 2G/3G/4G/LTE):** `extensiones/kiwi-velocidad-de-red`, una extensión MV3 que usa `chrome.debugger` con `Network.emulateNetworkConditionsByRule` + `Network.overrideNetworkState`, y cae a `Network.emulateNetworkConditions` en versiones viejas. Las firmas son las de `Network.pdl` de la 158 y los perfiles son los de WebPageTest.
- **Probada** con Playwright sobre Chromium 158.0.8127.88. Con 100 KB: sin límite 4 ms, 2G 3720 ms, 3G lento 2460 ms, 3G rápido 665 ms, 4G 265 ms, LTE 146 ms. Sin conexión, `fetch` falla y `navigator.onLine` es `false`. Al volver a "sin límite", 3 ms. El popup carga sin errores.
- **Pendiente:** DevTools completas dentro del navegador. La 158 ya compila partes de DevTools para "desktop Android" (`windows_api.cc` incluye `devtools_window.h` también en Android); se investiga como función aparte.

### 10.11 Kiwi NXT DevKit, fase 1 (20 dic 2026)

- Reemplaza a "Velocidad de red". Tiene 8 perfiles (sin modificación, 5G, 4G+, 4G, 3G+ HSPA+, 3G UMTS, 2G y modo avión), un menú rápido y una pestaña propia con el panel **Red**: velocidad, recargar, resumen de peticiones, transferido, DOMContentLoaded y carga, y una lista de peticiones filtrable.
- Para quitar la simulación hace lo mismo que DevTools: `emulateNetworkConditionsByRule` sin reglas y `overrideNetworkState` sin límites. Se desconecta de la página cuando no hay perfil ni DevKit abierto.
- **Bug encontrado en las pruebas y corregido:** Chrome borra la insignia de la extensión cada vez que la página navega. Ahora se vuelve a poner en cada carga.
- **Probado** con Playwright en Chromium 158.0.8127.88: 16 de 16 comprobaciones. Con 100 KB: 5G 35 ms, 4G+ 65 ms, 4G 267 ms, 3G+ 665 ms, 3G 2.46 s y 2G 3.73 s. La página de prueba carga en 2.98 s con 3G y en 17 ms sin perfil.
- Antes de empezar se comprobó que `DOMStorage`, `IndexedDB` y `ServiceWorker` del protocolo están bloqueados para extensiones en la 158. La fase 2 los leerá desde la página con `Runtime.evaluate`.
- Plan completo y avance: `docs/PLAN-DEVKIT.md`.

### 10.12 Kiwi NXT DevKit, fase 2: Aplicación (20 dic 2026)

- Panel **Aplicación** con 7 secciones: cookies (también HttpOnly), Local Storage, Session Storage, IndexedDB, Cache Storage, service workers y almacenamiento (uso, cuota y "Borrar datos del sitio").
- Las cookies y Cache Storage usan el protocolo (`Network.*Cookie*`, `CacheStorage`, `Storage`). Lo que el protocolo bloquea para extensiones (`DOMStorage`, `IndexedDB`, `ServiceWorker`) se lee y modifica dentro de la página con `Page.createIsolatedWorld` + `Runtime.evaluate`. Se comprobó que ese mundo aislado ve el almacenamiento pero no las variables de la página.
- Al editar una cookie se conservan sus atributos. A las cookies de un solo host se les pasa `url` y no `domain`, para que no se vuelvan cookies de dominio.
- **Probado** con Playwright en Chromium 158.0.8127.88: 21 de 21 comprobaciones de Aplicación y las 16 de la fase 1 otra vez.
- **Bugs encontrados en las pruebas y corregidos:**
  - Las etiquetas (HttpOnly, Sesión...) salían vacías y el título del DevKit se veía como una píldora en blanco: dos estilos CSS compartían el nombre `marca`.
  - Decía "1 registros".
- **Límite:** solo el marco principal. Los `iframe` de otros sitios no se muestran.

### 10.13 Kiwi NXT DevKit, fase 3: Fuentes (20 dic 2026)

- Panel **Fuentes**: archivos de la página por servidor (`Page.getResourceTree`), scripts en línea y eval (`Debugger.scriptParsed`, solo del mundo de la página, sin los de otras extensiones) y un visor con colores, números de línea, búsqueda, **Formatear**, Copiar y Descargar. Imágenes con medidas y tipografías con muestra.
- Colores y Formatear están hechos a mano, sin librerías (`lexico.js`, `resaltar.js`, `formatear.js`). Todo el texto se escapa antes de mostrarse.
- **Formatear verificado** con acorn y postcss: el árbol sintáctico queda igual en 7 librerías reales, 8 casos difíciles y la hoja de Bootstrap. En HTML se comparó el árbol DOM con parse5.
- **Probado** con Playwright en Chromium 158.0.8127.88: 29 de 29 comprobaciones de Fuentes, y otra vez las 16 de Red y las 21 de Aplicación.
- **Bugs encontrados en las pruebas y corregidos:**
  - Formatear quitaba las líneas vacías dentro de las plantillas `` `...` ``, y eso cambiaba el texto.
  - La primera versión de Formatear tardaba 26 s con D3. Ahora tarda 60 ms.
  - Un HTML con `Cache-Control: no-store` no se podía leer. Ahora se vuelve a pedir (`Network.loadNetworkResource`) y se avisa.
  - Los SVG llegaban en base64 y no se veía su código.
  - Los números de línea tapaban la barra de búsqueda.
- Al cerrar el DevKit con una velocidad activa se manda `Debugger.disable`: la página no sigue con el depurador de scripts encendido.

### 10.14 Kiwi NXT DevKit, fase 4: Rendimiento (20 dic 2026)

- Panel **Rendimiento** con 4 secciones: Métricas (LCP, INP, CLS, FCP y TTFB por navegación, también las suaves de una SPA), Interacciones (espera, código, pintado y script culpable), Memoria (memoria JS, nodos, hilo ocupado, con gráfico) y Grabar traza.
- **Lo que se comprobó en la 158 antes de escribirlo:** todas las entradas de rendimiento traen `navigationId`; después de una navegación suave Chromium ya no da LCP sino `interaction-contentful-paint`; el mundo aislado del DevKit ve todo (también el elemento y los scripts de `long-animation-frame`); `HeapProfiler` y `Memory` están bloqueados para extensiones.
- El medidor vive en el mundo aislado y se instala al inicio de cada página con `Page.addScriptToEvaluateOnNewDocument`. Al cerrar el DevKit con una velocidad activa se quita, y se apagan Performance y Tracing.
- **Traza:** desde una extensión solo trae el proceso de la página y le falta `TracingStartedInBrowser`. Con el motor de trazas de DevTools (`@paulirish/trace_engine`) se comprobó que sin ese evento no encuentra la página; el DevKit lo agrega y así se leen la página, la navegación, FCP y LCP.
- **Probado** con Playwright en Chromium 158.0.8127.88: 18 de 18 de Rendimiento, y otra vez 16 de Red, 21 de Aplicación y 29 de Fuentes.
- **Detalles corregidos en las pruebas:** el gráfico de memoria se apretaba a la izquierda los primeros minutos y la etiqueta de tiempo de cada interacción salía sin su color.

### 10.15 Kiwi NXT DevKit y Tamper Dev incluidas en el navegador, fase 5 (20 dic 2026)

- **Dos parches nuevos:** `kiwi-extensiones-incluidas.patch` (instalador, regla del modo desarrollador e interruptor en flags) y `kiwi-extensiones-incluidas-datos.patch` (los dos `.zip` en base64, generado por `scripts/07-extensiones-incluidas.py`).
- **Instalador:** al terminar de cargar las extensiones instala las que faltan con la misma ruta que un `.zip` de chrome://extensions. Recuerda qué instaló en `<perfil>/Kiwi Extensiones Incluidas/estado.json`: si el usuario quita una, no vuelve; si el navegador trae una versión nueva, actualiza solo las copias que instaló y borra la carpeta vieja. (Cambió en 10.36: una que falta sin que la quitaran vuelve sola.)
- **Modo desarrollador:** en la 158, `IsAllowedByUnpackedDeveloperModePolicy` apaga en cada arranque las extensiones "unpacked" (así se instalan los .zip) si el modo desarrollador está apagado. En Android ya no lo hace; `chrome://flags/#kiwi-unpacked-require-developer-mode` lo devuelve. La exención que Chromium ya tiene (`INSTALLED_VIA_CDP`) no servía: esas extensiones se borran en cada arranque.
- **IDs fijos** con una `key` en el manifest: DevKit `daeaildgcdpanmpafgjopdcddbljnclm`, Tamper Dev `daaabidocimgmoahfgmiekilfmenicke`. Solo se guardó la parte pública de las llaves: para instalar desde .zip no hace falta la privada.
- **Tamper Dev 2.1.0** (tu zip): se le agregan `LICENSE` (Apache 2.0) y `NOTICE`, y se quitan sus 3 archivos `es5` (`nomodule`), que Chromium 158 nunca carga: 542 KB a 304 KB.
- **Verificado:**
  - Los 7 parches de Kiwi entran limpios en la 158 (`06-probar-version.sh`).
  - El código nuevo compila sin errores ni avisos con el clang de Chromium 158, `-Werror` y sus plugins `find-bad-constructs`, `raw-ptr-plugin` y `unsafe-buffers`, contra el `base` real de la 158 (con copias mínimas de 6 clases de extensiones, hechas con sus firmas reales). Un archivo trampa confirmó que los 3 plugins sí reportan (4 de 4).
  - El archivo de datos compila con clang y gcc y devuelve los zips exactos.
  - En Chromium 158: IDs fijos correctos, el DevKit carga y Tamper Dev sin es5 arranca y lista las peticiones de la pestaña (6 de 6). Red 16/16, Aplicación 21/21, Fuentes 29/29 y Rendimiento 18/18 siguen pasando con la `key` nueva del DevKit.
- **El workflow** ahora revisa en el primer trabajo que el parche de datos esté al día (`07-extensiones-incluidas.py --revisar`).
- **Sin probar:** compilar el navegador completo y la instalación en el Note 9.
- **Bug de las pruebas corregido:** dos carreras en la prueba de Rendimiento (leía el LCP de la página antes de que se pintara la imagen, y buscaba la imagen en el documento viejo durante la recarga). El DevKit medía bien.

### 10.16 Menú de una extensión que no está fijada en la barra (20 dic 2026)

- **Bug reportado en el Note 9:** con User-Agent Switcher and Manager 0.7.3 (MV3) y uBlock Origin 1.77.4 (MV2), si la extensión no está fijada en la barra, tocarla en el menú de extensiones no abre nada. Fijada, sí abre.
- **Es de Chromium 158, no de los parches de Kiwi** (ninguno toca ese código). En `ExtensionActionListMediator.java`, para abrir el menú de una extensión sin fijar, Chromium "saca" su botón un momento a la barra y ancla el menú ahí. En un teléfono no hay espacio (`setCanShowPoppedOutAction` lo niega), el botón no aparece y `showPopupOnAnchor` destruye el menú sin avisar. Está pensado para pantallas anchas (tabletas, Android de escritorio).
- **Arreglo** (`kiwi-popups-de-extensiones-sin-fijar.patch`): si el botón de la extensión no existe o no se ve, el menú se ancla al botón ⋮ de la barra, que siempre está; si no se ve, al botón de extensiones. Va primero el ⋮ porque el de extensiones se esconde al cerrarse su menú (si no está fijado), y un menú anclado a un botón que se esconde se cierra solo.
- **Se descartó abrirlo como pestaña:** los dos menús buscan la pestaña activa (`tabs.query` con `active: true`). En una pestaña propia verían su propia página y no el sitio.
- **No cambia:** el menú contextual de una extensión que no puede funcionar en la página. Anclarlo a otro botón le cambiaría el comportamiento a ese botón.
- **Verificado:** el parche entra limpio en la 158 con los otros 7 (`06-probar-version.sh`); el texto exacto de los métodos parchados compila con `javac -Xlint:all -Werror` y se comporta bien en 5 casos (fijada, sin fijar y sin espacio, sin botón ⋮, botón oculto, sin ningún botón visible).
- **Sin probar:** en el teléfono (necesita compilar).

### 10.17 Rebranding a Kiwi NXT y cara pública (20 dic 2026)

- **Nombre:** "Kiwi NXT" en el icono y en el sistema (`KN_NOMBRE`), APK `KiwiNXT-arm64.apk`. Nombre completo del proyecto: "Kiwi NXT Browser: El Navegador enfocado en Extensiones para Android". El paquete `org.kiwinext.browser` no cambia: se instala encima de las versiones anteriores.
- **Logo** (`marca/`): el mismo kiwi, más grande, centrado y con un aro fino y tenue alrededor de la cabeza y el cuello (detrás del kiwi, al 26 %), en referencia al globo terráqueo del logo original de Kiwi Browser. Todo queda dentro de la zona segura de los iconos adaptables: antes una pata llegaba a 35 del centro (la zona segura es 33) y podía cortarse en One UI o MIUI; ahora el kiwi con su aro llega a 32. La capa monocroma (iconos con tema de Android 13+ y One UI 6+) llega a 26. Vista previa en 9 formas y temas, banner y vista para redes con fondo claro, e icono en 512 y 192.
- **Textos del navegador** (`scripts/kn-marca-textos.py`, corre en `build.sh` justo después de los parches): cambia Chrome/Chromium por Kiwi NXT en `chromium_strings`, `components_chromium_strings` y `android_chrome_strings`, en los 81 idiomas. Con `grit` (la herramienta de Chromium) recalcula el ID de cada mensaje cambiado y lo renombra en las traducciones; si solo se cambiara el inglés, los demás idiomas quedarían en inglés.
  - Conserva lo que pide la licencia y lo que es de otros productos: "The Chromium Authors" (copyright), el enlace al proyecto Chromium ("Kiwi NXT es posible gracias al proyecto de código abierto Chromium"), Chrome Web Store, ChromeOS, Chromebook, Chromecast.
  - Probado con los archivos reales de la 158: 852 mensajes y 65,529 traducciones en 2 s. Las traducciones que faltan por idioma son las mismas antes y después (10 idiomas revisados). Correrlo dos veces no cambia nada la segunda vez. Si algo falla, deja los archivos como estaban y la compilación sigue.
  - **Bug encontrado en la prueba y corregido:** el copyright en español salía "Los autores de Kiwi NXT". Ahora solo se tocan las traducciones de mensajes cuyo inglés cambió.
- **Independencia** (`kiwi-nxt-independiente.patch`): los accesos de la pestaña nueva (antes Ungoogled Chromium, freenode, que ya no existe, Chrome Flags y Chrome Version) ahora son Kiwi NXT (el repositorio `KN_REPO`), uBlock Origin, Extensiones y Kiwi NXT Flags. En GitHub Actions `KN_REPO` es el repo donde corre, así cada fork apunta al suyo.
- **Aviso de versión nueva:** la base trae un parche que revisaba `uc.droidware.info` y mandaba a bajar el APK de ungoogled-chromium-android, pero en la 158 lo tiene **desactivado** en su `series`. Un primer intento de redirigirlo a este repo lo detectó `06-probar-version.sh` ("NO ENTRA": el archivo no existe en la compilación real) y se quitó antes de subirlo. Hoy no hay aviso: las versiones nuevas se bajan de Releases.
- `06-probar-version.sh` ahora aplica la sustitución de dominios de ungoogled-chromium antes de los parches, como la compilación real: sin eso, un parche sobre `default_popular_sites.json` parecía no entrar.
- **Repositorio:** README público en tono de lanzamiento, en español y en inglés (`README.en.md`; desde 10.51 el inglés es `README.md`), con galería de capturas reales del DevKit y Tamper Dev a tamaño de teléfono (`docs/capturas.png`); guías en `tutoriales/` (también la guía técnica, antes README), `CONTRIBUTING.md` y licencia **GPL-3.0** (la de ungoogled-chromium-android, cuyo código también se modifica).

### 10.18 Botón para publicar en Releases (20 dic 2026)

- **Qué hace:** el flujo **Publicar en Releases** (`.github/workflows/publicar.yml` y `.github/scripts/kn-publicar.sh`) toma el APK de un run de "Compilar Kiwi NXT" y lo publica como release, sin compilar nada. Se le da el run por su número (`6`), su id o su dirección. Pone la etiqueta `v<versión de Chromium>-r1`, `-r2`... y notas con instrucciones de instalación, base, paquete, certificado, SHA-256 del APK, el run y el commit. El APK se publica siempre como `KiwiNXT-arm64.apk`, el nombre que dice el README.
- **Qué revisa antes:** que el run sea de `compilar.yml` y ya haya terminado; que su APK siga guardado, no sea `-SIN-LLAVE` y coincida con su `sha256.txt`; que pase `apksigner verify`; que su certificado sea el de tu llave (secretos `KEYSTORE_B64` y `KEYSTORE_PASS`) y el mismo de la release anterior; y que ese run no esté publicado ya. Si algo falla, no publica y el Resumen dice por qué.
- **Verificado:** 25 casos con un `gh` simulado y APK reales firmados con 2 llaves de prueba: publicar por número, id o dirección; APK sin llave, de otra llave, dañado o vencido; release anterior con otra firma; run ya publicado, sin terminar, sin APK o de otro flujo; contraseña mala; nombre viejo del artefacto (`KiwiBrowserNXT-arm64`); sin `LEEME.txt` (lee la versión del APK); notas con comillas y `$(...)` (no se ejecutan). Los filtros se probaron también contra la API real de este repo. `actionlint` y `shellcheck` limpios.
- **Primera prueba real (20 dic 2026):** todas las revisiones pasaron (firma de tu llave incluida), pero GitHub respondió `HTTP 403: Resource not accessible by integration` al crear la release. Causa: desde noviembre de 2023 GitHub pide el permiso `workflows` para crear una release sobre un commit que cambió archivos de `.github/workflows` y que ya no tiene rama ni etiqueta propia, y el token de Actions no puede tener ese permiso. El APK salió de un commit así (el merge del PR #8).
- **Arreglo:** primero intenta etiquetar el commit del que salió el APK. Si GitHub responde 403, apunta la etiqueta a `main` y las notas dicen de qué commit salió el APK. También borra borradores que hayan quedado de un intento fallido, y un borrador ya no cuenta como "ya publicado". Si el 403 sigue con `main`, el Resumen dice qué ajuste revisar. Probado con 8 casos más (33 en total).

### 10.19 Barra y ventanas de extensiones que se adaptan a cada pantalla (20 dic 2026)

Probado en Galaxy S10, Redmi Note 13 y Galaxy A15: la barra y las ventanas de extensiones no se veían igual en cada teléfono. En el código de la 158 y de la base hay 2 causas, y las arregla `kiwi-barra-y-ventanas-adaptables.patch`.

- **Ventanas de extensiones** (`extension_action_popup_contents.cc`): Chromium deja que el popup mida hasta 800×600, como en PC. Un teléfono mide de 360 a 412 de ancho, así que el popup se cortaba a la derecha, y se cortaba distinto en cada modelo. Ahora el máximo es el área de la pantalla menos 16 dp a cada lado y la barra arriba (56 dp). Si una extensión pide más ancho, su página se acomoda en ese espacio o se desplaza dentro del popup.
- **Barra del teléfono** (`ToolbarPhone.java`, `ExtensionsToolbarCoordinator*.java`): la base agrega a la barra del teléfono los iconos de extensiones fijadas, pero no los limita: la barra de tableta reserva 200 dp para la dirección y la del teléfono no reservaba nada. Cada icono le quitaba 48 dp a la dirección. Ahora la barra del teléfono muestra solo los iconos que caben dejando la dirección en 160 dp o más (lo mismo que deja Chrome en un teléfono de 360 dp con botón de inicio). Los demás quedan en el menú de extensiones (la pieza). En horizontal caben más.
- **Cuántos iconos caben** (simulado con las medidas de la barra): 360 dp y 384 dp (A15): 1; 392 dp (Redmi Note 13): 1; 411 dp (S10, Note 9): 2; con el botón de inicio, uno menos. En horizontal: 4 o más.
- **Verificado:** el cálculo del popup compila limpio con el clang de Chromium, sus 3 plugins y `-Werror`. Los 3 métodos Java nuevos compilan con `javac -Xlint:all -Werror` tal como quedan en el parche, y una simulación de 5 anchos de pantalla confirma que la dirección queda en 160 dp o más y que la barra se acomoda en una sola pasada. Los 10 parches de Kiwi entran en la 158 (`06-probar-version.sh`).
- **Sin probar:** en los teléfonos (necesita compilar).

### 10.20 Protección sin Google: Quad9 y uBlock Origin incluido (20 dic 2026)

- **Por qué no Safe Browsing:** ungoogled-chromium lo quita de raíz (`safe_browsing_mode=0` en sus `flags.gn`) y la base agrega una docena de parches para que compile sin él. En Android, además, Chrome lo pide a Google Play Services. Volver a ponerlo mandaría datos a Google, que es justo lo que Kiwi NXT evita.
- **Quad9** (`kiwi-quad9-en-dns-seguro.patch`): un DNS seguro de una fundación suiza que bloquea dominios de malware y phishing y no guarda tu IP. Chromium 158 ya lo trae en su lista de proveedores, pero apagado (`kDohProviderQuad9Secure`, `FEATURE_DISABLED_BY_DEFAULT`): Chromium enciende los proveedores nuevos con un experimento remoto y los pasa a encendidos al terminar ([guía de Chromium para agregar proveedores](https://chromium.googlesource.com/chromium/src/+/main/net/docs/adding_doh_providers.md)). La base apaga esos experimentos, así que nunca aparecía. Ahora aparece en Ajustes > Privacidad > **Usar DNS seguro**. No se activa solo: en redes que bloquean el DNS seguro (algunas escuelas u oficinas) ninguna página cargaría. (Desde 10.37 la lista tiene 14 servicios.)
- **uBlock Origin 1.77.4 incluido** (MV2, la versión completa): se instala solo la primera vez, como el DevKit y Tamper Dev. Va sin cambios salvo la `key` del manifest (ID fijo `bncimfmgabhhplnbdohifclfceoimpjo`) y un aviso de esa modificación (GPL-3.0). Sus listas de malware (*Online Malicious URL Blocklist* y *Badware risks*) vienen activas de fábrica. Bloquear anuncios y rastreadores también ahorra datos, batería y memoria en las páginas.
- **No se duplica:** si ya tenías una extensión con el mismo nombre (por ejemplo uBlock Origin instalado desde su `.zip`), se queda la tuya y la incluida no se agrega, ni después. Este cambio está en `kiwi-extensiones-incluidas.patch` y vale para las 3 incluidas.
- **Phishing:** la lista *Phishing URL Blocklist* de uBlock queda apagada, como la deja uBlock, porque es grande y gasta memoria. Para phishing está Quad9; la lista se activa con un toque (ver `extensiones/README.md`).
- **Tamaño:** el APK crece unos 6 MB (el zip de uBlock trae sus listas para funcionar sin red desde el primer momento). El parche de datos pasa de 0.5 MB a 9.5 MB.
- **Verificado:** el instalador con la revisión de nombre compila limpio con el clang de Chromium y sus 3 plugins (las firmas de `GenerateInstalledExtensionsSet()` y `Extension::name()` se copiaron de los encabezados reales de la 158); el archivo de datos de 9.5 MB también compila. uBlock Origin, tal como va empacado, se probó en un Chromium 136 que todavía acepta MV2 (el de PC de la 158 ya no; Kiwi NXT sí, por el parche MV2 de ungoogled): carga con su ID fijo, bloquea un script de anuncios de EasyList y deja pasar lo demás, trae activas sus listas de malware, su panel abre sin errores y cabe en 384 px (Galaxy A15). Los 11 parches de Kiwi entran en la 158.
- **Sin probar:** en los teléfonos (necesita compilar).

### 10.21 Menos memoria: aislamiento de sitios como Chrome (20 dic 2026)

- **Qué hacía la base:** un parche de Vanadium (`0050-enable-strict-site-isolation-by-default-on-Android.patch`) encendía el aislamiento **estricto** en Android: cada sitio en su propio proceso, también cada `iframe` de otro sitio (anuncios, botones de redes, mapas). Y quitaba de `chrome://flags` los 2 interruptores de Chrome para Android.
- **Qué hace Kiwi NXT ahora** (`kiwi-aislamiento-como-chrome.patch`): lo mismo que Chrome en Android. Se aíslan los sitios donde escribes una contraseña o inicias sesión con OAuth (`kSiteIsolationForPasswordSites` y `kSiteIsolationForOAuthSites`, encendidos de fábrica en Android en la 158). Los 2 interruptores vuelven a `chrome://flags`: quien prefiera el estricto lo enciende en `#enable-site-per-process`.
- **Cuánto se ahorra:** según Google, aislar todos los sitios cuesta del 10 al 13 % de memoria con muchas pestañas, y el modo de Chrome en Android del 3 al 5 % ([Site Isolation, chromium.org](https://www.chromium.org/Home/chromium-security/site-isolation)). Son cifras de Google, no medidas en Kiwi NXT. Para medir en un teléfono: `tutoriales/MEDIR-MEMORIA.md`.
- **Lo que se pierde:** en sitios donde no inicias sesión, un sitio malicioso con un ataque tipo Spectre tendría menos barreras para leer datos de otro sitio del mismo proceso. Es el mismo equilibrio que eligió Google para Chrome en teléfonos.
- **Otros ahorros que ya venían de la base:** precarga de páginas apagada (ungoogled-chromium), sincronización en segundo plano apagada y sin servicios de Google en segundo plano.
- **Verificado:** el parche devuelve exactamente el código de Chromium 158 que quitaba el de Vanadium (la entrada de `chrome_features.cc` y las 2 de `about_flags.cc`, que siguen descritas en `flag_descriptions.h` y `flag-metadata.json`). Los 12 parches de Kiwi entran en la 158.
- **Sin probar:** la memoria en los teléfonos (necesita compilar).

### 10.22 README y guías para la versión con uBlock Origin incluido (20 dic 2026)

- **README (español e inglés):** uBlock Origin pasa de "recomendado" a "incluido"; filas nuevas de **Protección sin Google** (listas de malware de uBlock y Quad9) y de pantallas que se adaptan; la sección "Estrénalo con uBlock Origin" ahora es **"Protegido desde el primer día"** (uBlock ya instalado, Quad9 opcional en un minuto y la lista de phishing opcional). Estado: probado en Note 9, S10, Redmi Note 13 y A15, y lo nuevo marcado como "por probar en teléfonos".
- **Guías:** el paso de bajar uBlock a mano ahora es **revisar las extensiones incluidas** (Fase 6 de la guía de GitHub, Fase 7 de la de Hetzner, `COMPILAR.md` y la de OVHcloud). El `LEEME.txt` de cada compilación apunta a ese paso.
- **Guía nueva:** `tutoriales/MEDIR-MEMORIA.md`.
- **Verificado:** 73 enlaces relativos de los `.md`, 0 rotos; sin rayas largas en lo nuevo.

### 10.23 Puesta al día del árbol, archivo por archivo (20 dic 2026)

- **Problema:** el árbol guardado (compilado con los parches de `dfc9937`) no se podía continuar con los parches de las fases 1 a 4. `kn-actualizar-arbol.sh` comparaba parches enteros: `kiwi-extensiones-incluidas` cambió (solo en `kiwi_extensiones_incluidas.cc`, por uBlock) y comparte `ungoogled_flag_entries.h` con `kiwi-ventanas-de-extension-como-pestanas`, que no cambió. Se detenía con "Parches cruzados" y pedía compilar de cero (1 a 2 días).
- **Ahora:** compara cada parche archivo por archivo (`filterdiff`). Solo quita la parte vieja y pone la nueva en los archivos que de verdad cambian; los demás archivos del parche se quedan como están. Frena solo si un archivo que cambia también lo toca otro parche cuya parte ahí no cambia (ahí el orden sí importa). Quita en orden inverso y pone en orden; si una pieza no entra, deshace todo y el árbol queda como estaba. Si falta `filterdiff`, instala `patchutils`.
- **Verificado** con una copia de ese árbol armada desde Chromium 158 (ungoogled-chromium, sustitución de dominios, la base y los parches de Kiwi de `dfc9937`):
  1. Con los parches de hoy: cambian 5 parches en 9 archivos y el árbol queda **idéntico** al de compilar de cero con los parches nuevos; la huella del sello pasa a la nueva. El script anterior, con el mismo árbol, frenaba con "Parches cruzados".
  2. Si de verdad cambia la parte de `ungoogled_flag_entries.h`: frena con "Parches cruzados" y no toca nada. (Desde el 23 dic ya no frena: ver 10.45.)
  3. Si la versión nueva de un parche no entra: lo dice, deshace lo hecho y el árbol queda sin tocar con la huella vieja.
  4. Si no cambió nada: "El arbol ya tiene los parches actuales".
  5. `shellcheck` limpio.
- **Ojo:** al borrar un run en Actions se borra su árbol guardado. Al 20 dic no queda ninguno, así que la próxima compilación es de cero; las siguientes ya pueden continuar.

### 10.24 Nueva cara del repositorio (21 dic 2026)

- **Enfoque:** el README presenta a Kiwi NXT con 3 pilares: extensiones de Chrome completas en Android, liviano y protegido desde el inicio (uBlock Origin incluido y DNS seguro). Texto reescrito en un tono natural, en español mexicano y en inglés, sin emojis ni frases de folleto; cada afirmación corresponde a algo que ya hace el código (MV2 y MV3, sin servicios de Google, sin precarga, aislamiento como Chrome, uBlock incluido, DNS seguro automático de la base y Quad9 a un toque).
- **Imágenes nuevas:**
  - Banner con el lema "Extensiones de Chrome en Android, sin recortes" y su versión en inglés (`marca/kiwi-nxt-banner-en.png`). La vista para redes usa el mismo lema.
  - `docs/pilares.png` y `docs/pilares-en.png`: los 3 pilares en tarjetas, generados por `marca/icono.py` (función `pilares`) con `marca/renderizar.js`.
  - Galería de capturas renovada (`docs/capturas.png` y `docs/capturas-en.png`): suma el panel real de uBlock Origin, en español, con 5 anuncios bloqueados en una página de prueba (Chromium 136 con MV2, igual que en la prueba de la sección 10.20), junto al DevKit y Tamper Dev.
- **Orden del README:** banner, enlaces, distintivos, presentación, pilares, una sección por pilar, galería, qué trae, instalar (con "Para sacarle más"), estado, base técnica plegable, súmate, documentación y créditos. Las tablas largas (paneles del DevKit y base técnica) van plegadas.
- **Verificado:** vista previa con el CSS de GitHub a 830 px (el ancho del README en GitHub) en los 2 idiomas; enlaces relativos revisados; sin rayas largas.

### 10.25 `chrome://extensions` en teléfonos chicos y grandes (21 dic 2026)

- **Qué pasaba:** la base ya adapta esa página al teléfono (viewport, tarjetas al 90 % del ancho, sin márgenes), pero no la barra. Revisada en Chromium 158 a 320, 360, 384, 412 y 800 dp, con los cambios de la base y el botón "+ .crx / .zip" simulados:
  1. Con el modo de desarrollador encendido, los botones (+ .crx / .zip, Cargar descomprimida, Empaquetar extensión, Actualizar) no caben en una fila y bajan a una segunda, pero la barra tiene alto fijo y la segunda fila quedaba cortada. Pasaba en todos los anchos de teléfono.
  2. A 360 dp en español, "Modo Desarrollador" y su interruptor se pasaban 47 px de la pantalla: el interruptor quedaba fuera por completo. Lo mismo en la página de detalles de cada extensión.
- **Arreglo** (`kiwi-pagina-extensiones-adaptable.patch`, solo Android, en `toolbar.css`): la fila de botones se acomoda en varias filas y la barra crece con ella; hasta 480 dp el título se achica y la etiqueta del interruptor usa 2 líneas; hasta 340 dp, un escalón más.
- **Verificado** midiendo cada elemento contra el ancho de la pantalla, en español e inglés: a 360, 384, 412 y 800 dp no se sale nada; a 320 dp en español solo queda fuera el relleno de 2 px a la derecha de la barra (el interruptor y su etiqueta se ven completos). La página de detalles queda igual de bien. Los 13 parches entran en la 158.

### 10.26 uBlock Origin al día sin trabajo manual (21 dic 2026)

- **El navegador no puede actualizar el código de uBlock Origin solo:** va instalado desde un `.zip` (extensión desempaquetada, sin `update_url`), y uBlock Origin no publica un servidor de actualizaciones para Chromium fuera de la Chrome Web Store. Sus **listas de filtros sí** se actualizan solas en el teléfono. El código nuevo llega con cada versión de Kiwi NXT: el instalador de las incluidas actualiza su copia cuando el APK trae una versión más nueva.
- **`scripts/08-actualizar-ublock.py`:** busca la versión estable más nueva con `git ls-remote --tags` (las `rc` no cuentan), baja `uBlock0_<versión>.chromium.zip` de los releases, revisa que sea uBlock Origin, MV2 y la versión pedida, avisa si pide permisos nuevos, lo deja en `extensiones/ublock-origin.zip`, actualiza `incluidas.json` y `extensiones/README.md` y regenera el parche de datos con `07`. `--revisar` solo pregunta.
- **Flujo `Actualizar uBlock Origin`:** cada lunes (y a mano) corre el script; si hay versión nueva, la sube en la rama `ublock-origin-<versión>` y abre un pull request. Si GitHub no deja que Actions abra pull requests, deja el enlace para abrirlo con un toque. No repite una versión que ya propuso.
- **Al compilar:** el primer trabajo avisa si ya salió un uBlock Origin más nuevo que el incluido.
- **Primera corrida:** 1.77.4 a **1.78.0** (mismos permisos y mismas listas activas de fábrica; el zip baja de 6 a 4.3 MB y el parche de datos de 9.5 a 7 MB). Probado en Chromium 136 con MV2: 6 de 6 (ID fijo, bloquea anuncios, listas de malware activas, abre sin errores, cabe en 384 px, licencia y aviso).
- **Verificado:** el script detecta, actualiza y después dice "Esta al dia"; el de proponer probado con un repositorio de prueba en 4 casos (abre el pull request, la rama ya existe, Actions sin permiso para abrirlo, sin cambios); `shellcheck` y `actionlint` limpios.

### 10.27 Guía de UpCloud y la misma llave de GitHub en servidores rentados (21 dic 2026)

- **Guía nueva:** `tutoriales/GUIA-UPCLOUD.md`, con el mismo formato que las de Hetzner y OVHcloud: prepago con PayPal o tarjeta, plan High CPU de 32 núcleos y 64 GB (300 a 400 GB de disco, cerca de 0.92 €/h), Ubuntu 24.04, entrada como `root` con llave SSH, y borrar servidor y disco al final porque UpCloud cobra aunque esté apagado. Los datos de UpCloud salen de su documentación pública (esta sesión no pudo abrir upcloud.com, solo leerla por el buscador): los botones pueden llamarse un poco distinto.
- **La misma llave en todos lados:** antes, el servidor rentado creaba una llave nueva y su APK no se instalaba encima del de GitHub. Ahora `scripts/02-crear-firma.sh` usa la llave de la carpeta `mi-llave/` del proyecto (por ejemplo `kiwi-next-llave.keystore`, la de GitHub) si la hay: pide su contraseña (3 intentos), detecta el alias y, si no es `uc` (el que usa la base para firmar), lo renombra en la copia; la firma no cambia. `windows/1-subir-y-compilar.bat` sube esa carpeta si existe, y `mi-llave/` está en `.gitignore`.
- **Verificado:** 6 casos con llaves de prueba: alias `uc` (el de GitHub) con la misma firma; otro alias, renombrado a `uc` con la misma firma; contraseña mala 3 veces (sale sin tocar nada); mala y luego buena; 2 llaves (lo dice y sale); sin `mi-llave` (crea una nueva como antes). `shellcheck` limpio en los scripts que cambiaron. Los mensajes que decían "Hetzner" ahora dicen "tu proveedor".
- **Sin probar:** en un servidor real de UpCloud, y los `.bat` en Windows (solo se revisó su texto y que conserven los finales de línea de Windows).


### 10.28 `npm` y `rsync` en servidores rentados (21 dic 2026)

- **Qué pasaba:** en el primer servidor de UpCloud, la descarga de Chromium terminó bien y justo después falló con `third_party/node/update_npm_deps: line 59: npm: command not found`. Ese script de Chromium arma los módulos de Node de las páginas internas: usa `npm install`, `npm pack` y `rsync`. Las máquinas de GitHub ya los traen y por eso allá nunca falló; un Ubuntu 24.04 recién creado no los trae. La base reintenta la descarga hasta 10 veces y borra todo en cada intento, así que el error se repetía y gastaba horas de servidor.
- **Arreglo:** `servidor/compilar-todo.sh` y `scripts/03-compilar.sh --instalar-deps` instalan `nodejs npm rsync` junto con lo demás. `03-compilar.sh` ahora revisa `npm` y `rsync` antes de la descarga larga, y `00-revisar-equipo.sh` también los revisa.
- **Para un servidor que ya está en el ciclo de reintentos:** basta instalar los 3 programas desde otra ventana (`apt-get install -y -qq nodejs npm rsync`). El siguiente intento los encuentra; no hace falta detener nada. Quedó como fila de problemas en las guías de UpCloud, OVHcloud y Hetzner.
- **Verificado:** `update_npm_deps` de la 158.0.8127.88, con el arreglo de la base al `package-lock.json`, corre completo con Node 18.19.1 y npm 9.2.0 (las versiones de Ubuntu 24.04): 26 segundos, solo avisos de versión de Node que no lo detienen. `bash -n` y `shellcheck` sin avisos nuevos.
- **Sin probar:** la compilación completa en un servidor nuevo después de este paso.

### 10.29 Script de inicio para servidores nuevos (21 dic 2026)

- **Para qué:** que el servidor llegue a la compilación ya actualizado, con todo instalado y revisado, en vez de descubrir un programa faltante después de una hora de descarga (como pasó con `npm`, sección 10.28).
- **`servidor/preparar-servidor.sh`:** va en el "Initialization script" de UpCloud (basta su dirección en `raw.githubusercontent.com`, UpCloud la baja sola) y corre una vez, en el primer arranque, como root:
  1. Configura apt para esperar hasta 15 minutos si otra instalación tiene el candado, en vez de fallar. Probado: sin eso, `apt-get` sale con error al instante.
  2. `apt-get update` y `full-upgrade`, sin preguntas y sin que needrestart reinicie servicios.
  3. Instala los programas de `compilar-todo.sh` (con `nodejs`, `npm` y `rsync`).
  4. Baja `build/install-build-deps.py` de la misma versión de Chromium que `config.env` y lo corre con las mismas opciones que `compilar-todo.sh` (`--android --no-prompt --unsupported`).
  5. Revisa: programas (incluidos `npm`, `node`, `java`, `keytool`), `install-build-deps --quick-check` y `scripts/00-revisar-equipo.sh` (núcleos, RAM, disco, red). Si algo falta, el estado dice exactamente qué.
  6. Si todo salió bien, reinicia una vez (en 1 minuto). No reinicia si ya subiste el proyecto, y no vuelve a correr después del reinicio.
- **Estado:** `/root/kiwi-servidor/estado.txt` (`preparando`, `listo` o `error: ...`) y el registro completo en `/root/kiwi-servidor/preparacion.txt`.
- **`compilar-todo.sh`:** antes del paso 1 espera el primer arranque (`cloud-init status --wait`, si existe) y al script de inicio (hasta 45 minutos, mostrando cada paso); si el script falló, lo repite una vez en pantalla; si hay un reinicio programado, avisa y sale. Además deja configurada la espera del candado de apt para todo lo que instala, también el instalador de Chromium. `abrir-sesion.sh` y `03-compilar.sh` también esperan el candado.
- **Verificado** en un Ubuntu 24.04.5 limpio de esta sesión: el script completo, bajando todo de GitHub, actualizó Ubuntu, instaló todo y el `--quick-check` de Chromium dio todos los paquetes instalados (3 minutos). La revisión marcó bien lo que esa máquina no tiene (4 núcleos, 15 GB de RAM, 55 GB de disco y 2 servidores de Google bloqueados en esta sesión). Con un revisor de prueba que pasa: queda `listo`, programa el reinicio con `shutdown -r +1`, en pantalla y en el registro sale lo mismo; correrlo otra vez no hace nada; con el proyecto ya subido no reinicia. En `compilar-todo.sh`, 5 casos: sin script de inicio, esperando hasta `listo` (muestra cada paso), error que se arregla al repetir, error que vuelve a fallar, y reinicio programado. `shellcheck` sin avisos nuevos.
- **Sin probar:** en un servidor real de UpCloud (cuándo corre exactamente el script y si UpCloud usa cloud-init). Si no usa cloud-init, la espera del primer arranque se salta y queda la del archivo de estado.

### 10.30 El CSS de `chrome://extensions` frenaba la compilación (21 dic 2026)

- **Qué pasó:** en el servidor de UpCloud la compilación se detuvo en el paso 82252 de 91977 con `ninja: build stopped: subcommand failed`. La causa fue el revisor de estilo de CSS de Chromium (`lint_css`, que usa stylelint con `ui/webui/resources/tools/stylelint.config_base.mjs`). Revisa los CSS de cada página interna y se quejó del que agrega `kiwi-pagina-extensiones-adaptable.patch` (sección 10.25): 3 selectores repetidos (`no-duplicate-selectors`: `#buttonStrip`, `#buttonStrip cr-button` y `#devDrawer[expanded]` ya existen en `toolbar.css`) y 2 reglas sin línea en blanco antes (`rule-empty-line-before`). La prueba de la sección 10.25 midió la página en un navegador, pero no corrió ese revisor.
- **Arreglo:** los 3 selectores llevan `:host` delante. Siguen ganándole a las reglas de arriba, ahora por especificidad y no por repetirse, y se agregaron las líneas en blanco.
- **Al reanudar:** la revisión del servidor pedía 150 GB libres también al reanudar, cuando la descarga y casi toda la compilación ya ocupan el disco. Ahora `compilar-todo.sh` avisa a `00-revisar-equipo.sh` (`KN_REANUDANDO=1`) y al reanudar bastan 40 GB.
- **Verificado:**
  - Con stylelint y `@stylistic/stylelint-plugin` de las versiones de la 158 (las del `package-lock.json` de Chromium) y su configuración, el CSS anterior da exactamente los 5 errores del servidor (el último, `119:1`) y el nuevo da 0. También da 0 sin el bloque de Android, que es como queda el CSS en escritorio.
  - En Chromium, con la misma estructura de la barra en un shadow root, el CSS nuevo da el mismo resultado que el anterior en 50 comparaciones (5 anchos, cajón abierto y cerrado, 5 elementos): 0 diferencias. Como control, contra el archivo sin parche salen 45.
  - Los 13 parches entran en la 158 (`06-probar-version.sh`).

### 10.31 Llave SSH privada dañada (21 dic 2026)

- **Qué pasó:** para usar PuTTY, el archivo de la llave privada SSH (`%USERPROFILE%\.ssh\id_ed25519`) terminó con el texto de la llave pública entre los encabezados de privada. Desde ahí, el servidor respondió `Permission denied (publickey)`. La parte secreta no se puede sacar de la pública, así que ese servidor quedó sin acceso. No hace falta PuTTY: el "Símbolo del sistema" usa la llave privada directamente.
- **`windows/0-crear-llave-ssh.bat`:** antes, si existía la `.pub`, solo la copiaba. Ahora comprueba que la privada abre (`ssh-keygen -y -P ""`). Si no abre, lo explica, pregunta (S/N), guarda las dos aparte (`.no-abre` y `.pub.vieja`, sin borrar nada) y crea una llave nueva. Si la llave tenía contraseña, se responde N y no se toca nada.
- **Verificado:** `ssh-keygen -y -P ""` sale bien solo con una llave sin contraseña que abre; falla con la privada reemplazada por la pública, con una que no existe y con una con contraseña (por eso pregunta). `ssh-keygen -l` no sirve para esto, porque lee la línea pública del archivo dañado y lo da por bueno. El `.bat` conserva los finales de línea de Windows. No se probó en Windows.
- **Guías:** fila nueva en la tabla de problemas de UpCloud, Hetzner y OVHcloud.

### 10.32 Primera compilación completa en UpCloud y por qué su APK pesa menos (21 dic 2026)

- **Tiempos medidos** (registro del servidor, High CPU de 32 núcleos y 64 GB): de 18:28 a 19:38 UTC, **69 minutos**. Clonar la base, bajar Chromium, el paso de `npm`, los parches y `gn gen` tomaron 8 minutos. La compilación de los 91 977 pasos tomó 62 minutos. A eso se suman los 10 a 20 minutos del script de inicio. Con 0.92 €/h, una compilación cuesta 1.5 a 3 €. Las guías decían 4 a 6 horas; ya está corregido en la de UpCloud y en `compilar-todo.sh`.
- **El script de inicio funcionó en UpCloud:** el primer `install-build-deps` de la compilación dijo `No missing packages`. Los paquetes de Chromium ya estaban instalados.
- **Lo demás del registro es normal:** 0 avisos del compilador, 3754 líneas `Skipping non-existent path` y 2 `files could not be pruned`. Estas últimas las imprime ungoogled-chromium al podar archivos que la versión de Android no tiene. Lo único raro fue `ln: ... File exists` de la base, que no afecta.
- **Peso del APK:** el del servidor pesa 192 MB y el de GitHub (release `v158.0.8127.88-r2`) 365 MB. Adentro llevan el mismo navegador, pero empaquetado distinto:
  - `build.sh` de la base compila 2 salidas: el bundle (`chrome_public_bundle`) y el APK (`chrome_public_apk`).
  - En el servidor, como existe `uc_keystore`, `bundle_generate_apk.sh` arma `universal.apk` desde el bundle. Ahí las librerías van **comprimidas**.
  - En GitHub, `build/release.sh` toma `apks/ChromePublic.apk`, donde las librerías van **sin comprimir**.
  - En el APK de GitHub, `lib/arm64-v8a` ocupa 279 MB sin comprimir: `libchrome.so` pesa 260 MB (214 MB de código, sin secciones de depuración). Lo demás suma 86 MB (`assets` 41 MB, `resources.arsc` 32 MB, `dex` 11 MB). Comprimidas, esas librerías bajan a unos 118 MB, y el total queda en unos 204 MB, que cuadra con los 192 del servidor.
- **Qué significa en el teléfono:** Android no puede cargar una librería comprimida. Al instalar el APK chico, la extrae aparte, así que ocupa unos 280 MB más que el archivo. El de GitHub se carga directo del APK y ocupa lo mismo que pesa. El chico es mejor para bajar o compartir, y el grande ocupa menos ya instalado (es como lo distribuye Chrome). Falta decidir si las 2 rutas dan el mismo tipo de APK.
- **Para acelerar GitHub:** las 2 rutas compilan el bundle y el APK, y repiten el paso de R8, dex y recursos aunque solo se use una salida. Quitar la que no se usa ahorraría parte del final de la compilación. No está medido en GitHub. El grueso del tiempo allá son los 4 núcleos del runner, y eso no cambia.
- **Pendiente de confirmar:** la explicación del peso de arriba no cuadra con una prueba con bundletool 1.18.1 real. Con la configuración de bundle de Chromium 158 (`create_app_bundle.py`: `uncompressNativeLibraries` activado, alineación de 16 KB), el `universal.apk` deja la librería **sin comprimir** y con `extractNativeLibs=false`. Si eso pasa también en el APK del servidor, su `libchrome.so` es más chica que la de GitHub, y entonces se baja más rápido y además ocupa menos instalado. Falta ver los tamaños dentro del APK del servidor. Mientras tanto, `scripts/09-empacar-apks.sh` ya arma y firma los 2 formatos (`-smallinstall` desde `chrome_public_apk` y `-smalldownload` desde el bundle). Se probó con bundletool, aapt2 y apksigner reales en una app de prueba en 7 casos: servidor (los 2), GitHub (solo bundle), llave de prueba de Chromium, bundle dañado (sale 2 y deja el otro), contraseña mala, APK que no existe y opción sin valor. Todavía no lo usa ningún script.
- **Confirmado con el APK del servidor:** `lib/arm64-v8a/libchrome.so` mide 269 945 416 bytes y va comprimida a 117 032 476. `classes5.dex` también va comprimido. La explicación del principio de esta sección es correcta: con el bundletool que trae Chromium, el `universal.apk` comprime las librerías. En la prueba con bundletool 1.18.1 no las comprimía por un error de la prueba, no por la versión: su manifiesto decía `extractNativeLibs="false"`, que el bundle de Chromium no pone. Sin ese atributo, el mismo bundletool las comprime (ver 10.35).

### 10.33 Los 2 APK, en el servidor y en GitHub (21 dic 2026)

- **Qué cambia:** las 2 rutas entregan los 2 formatos, con la misma firma:
  - `KiwiNXT-arm64-smalldownload.apk` (unos 190 MB): el `universal.apk` armado del bundle. Se baja más rápido, y ya instalado ocupa más porque Android descomprime sus librerías.
  - `KiwiNXT-arm64-smallinstall.apk` (unos 365 MB): `chrome_public_apk`, con las librerías sin comprimir. Tarda más en bajar, y ya instalado ocupa lo mismo que pesa.

  Cualquiera se instala encima del otro. El usuario propuso "smalldownload" y "lessheavy". Quedó "smallinstall", porque el archivo que ocupa menos instalado es justo el más pesado para bajar, y "lessheavy" se presta a confusión.
- **`scripts/09-empacar-apks.sh`:** arma y firma los 2 y comprueba que cada firma sea la de la llave. Sale con 0 si salen los 2, con 2 si solo falla el de descarga chica y con 1 si falla el otro. Usa solo `--ks-pass` en `apksigner` y bundletool, igual que `bundle_generate_apk.sh` de la base: si `--key-pass` apunta al mismo archivo, `apksigner` espera una segunda línea y falla (lo encontró la prueba con herramientas reales).
- **Servidor (`compilar-todo.sh`, paso 6/6):** arma los 2 en `/root`. Si el bundle falla, usa el universal que ya armó la base. Si solo sale uno, lo deja y avisa. `3-bajar-apk-y-llave.bat` baja los 2 y explica cuál instalar.
- **GitHub (`kn-firmar.sh`):** el `-smallinstall` sale como hasta ahora, de `build/release.sh`. El `-smalldownload` se arma desde el bundle con la misma llave; sin llave, con la llave de prueba de Chromium, como el otro. Si ese falla, avisa y sigue, para que no se pierda el run. El artefacto `KiwiNXT-arm64` trae los 2, junto con `LEEME.txt` y `sha256.txt`.
- **Publicar (`kn-publicar.sh`):** acepta el artefacto nuevo (2 APK) y el de antes (1). Revisa la firma de cada APK: tienen que coincidir entre sí, con tu llave y con la release anterior. Sube los 2, y las notas explican cuál bajar, con su tamaño y su SHA-256.
- **Verificado con bundletool 1.18.1, su aapt2, apksigner y la llave de prueba de Chromium reales**, sobre una app de prueba con una librería nativa:
  - `09-empacar-apks.sh`: 7 casos.
  - Paso 6/6 del servidor: 4 casos (todo bien, bundle roto con y sin el universal de la base, sin nada).
  - `kn-firmar.sh` con el `release.sh` real de la base: 3 casos (con llave, sin llave, sin bundle).
  - `kn-publicar.sh`: las 33 pruebas de antes y 8 nuevas de 2 APK.

  `shellcheck` sin avisos nuevos.
- **Sin probar:** una compilación real de GitHub o del servidor con este cambio, y que Android instale cada APK encima del otro (llevan la misma firma y el mismo paquete).

### 10.34 Servidor contra GitHub: qué aprendimos y qué se optimizó (21 dic 2026)

**Comparación medida** (registro del servidor y registros de la compilación de la r2 en GitHub, bajados con la API):

| | GitHub (r2) | UpCloud (High CPU) |
|---|---|---|
| Máquina | 4 núcleos, 16 GB | 32 núcleos, 64 GB |
| Preparar (descarga, parches, `gn gen`) | 21 min: bajar y parchear 9.6, empacar el árbol 5, subirlo 3 | 8 min |
| Compilar (91 977 pasos de ninja) | 13 h 20 min en 3 tramos: 56 121, 16 238 y 19 618 pasos | 62 min |
| Enlace final de `libchrome.so` | unos 30 min | (sin dato aparte) |
| Pasar el árbol entre tramos | 15 a 20 min por tramo: bajarlo 7 a 9, empacarlo 5 a 7, subirlo 1 a 4 (13.4 GB al empezar, 15.8 GB después del tramo 1) | no aplica |
| Total | 14 h 41 min | 69 min, más 10 a 20 del script de inicio |
| Costo | 0 € | 1.5 a 3 € |
| APK | 365 MB (`chrome_public_apk`) | 191 MB (universal del bundle) |
| Firma | `e1f8e92f...` | `e1f8e92f...`: la misma, se instalan uno encima del otro |

Con 8 veces más núcleos, el servidor fue 13 veces más rápido. El resto se explica por la RAM, el enlace final y el ir y venir del árbol.

**Por dentro de los APK** (mismo paquete, versión `158.0.8127.88`, código 812708804): de los 174 MB de diferencia, 148 MB salen de `libchrome.so` comprimida. Otros 19 MB son las librerías de XR (`libimpress_api_jni.so` y las de ARCore y OpenXR), que el universal deja fuera porque el bundle las trae en el módulo `xr`. Del resto, 5 MB son el `dex` comprimido y 1 MB el `resources.arsc` optimizado. `libchrome.so` también pesa 2.5 MB menos en el servidor: lleva adentro uBlock Origin 1.78.0, que es más chico, y el de GitHub se compiló antes de esa actualización.

**Lecciones** (lo que costó tiempo o dinero y lo que se hizo):
1. **Un servidor recién creado no trae lo que GitHub trae** (`npm`, `rsync`). Se perdió 1 hora porque la base reintenta la descarga 10 veces. Se arregló con las listas de instalación, la revisión antes de descargar y el script de inicio (10.28 y 10.29).
2. **Que un parche entre no basta: también tiene que pasar los revisores de Chromium.** El CSS de 10.25 entraba, pero `lint_css` lo rechazó en el paso 82 252, después de 1 hora de servidor; en GitHub habría sido el tramo 3. Ahora `06-probar-version.sh` tiene un paso 5/5 que pasa los CSS de los parches por el mismo stylelint (con las versiones del `package-lock.json` de Chromium) y su configuración. Probado: con el CSS viejo da los mismos 5 errores y detiene la revisión; con el nuevo pasa. Tarda 5 segundos. Los `.ts` (1 parche toca uno) todavía no tienen revisión previa.
3. **Las estimaciones se adivinaban.** Ahora están medidas (69 min en el servidor, 14 h 41 min en GitHub) y las guías ya las usan.
4. **La llave SSH privada nunca se edita.** Si se daña, se pierde el acceso al servidor (10.31).
5. **Los 2 formatos de APK tienen ventajas distintas** (10.32 y 10.33): ahora salen los 2.

**Optimizaciones aplicadas** (no cambian `args.gn`, así que los árboles guardados siguen sirviendo):
- **ccache apagado donde no sirve** (`CCACHE_DISABLE=1` en los tramos de GitHub y en `compilar-todo.sh`). En GitHub, `/mnt/ccache` no viaja en el árbol (`hosted-export.sh` empaca solo `src`, `depot_tools`, `ungoogled-chromium` y `.cipd`), así que cada tramo empieza con la caché vacía. El servidor se borra al terminar. Medido con un archivo de Kiwi y el clang de Chromium 158, mediana de 12 compilaciones: sin ccache 1.269 s, ccache con caché vacía 1.495 s (18 % más) y ccache apagado 1.310 s (3 % más). En archivos más pesados la proporción debería ser menor, porque pesa más la compilación que el preprocesado. Una estimación del 5 al 15 % menos de compilación sería 40 a 120 min en GitHub y 3 a 9 en el servidor. No está medido en una compilación completa.
- **Revisor de CSS antes de compilar** (lección 2).

**Propuestas que necesitan una decisión** (cambian `args.gn`, así que obligan a compilar desde cero una vez):
- **`symbol_level=0` y `blink_symbol_level=0`** (la base usa 1). Kiwi no usa los símbolos: `kn-firmar.sh` no sube el `symbols.zip` de `release.sh`, y no hay reportes de fallos. Quitarlos deja objetos más chicos, un árbol más liviano entre tramos y un enlace más rápido. No está medido. A cambio, los fallos ya no muestran número de línea.
- **Sin XR** (`enable_arcore=false`, `enable_openxr=false`). **Hecho para la 159 (10.54).** Quita 19 MB del `-smallinstall` y algo de compilación. A cambio, WebXR (realidad aumentada y virtual en páginas web) deja de funcionar. El `-smalldownload` ya sale sin XR.

**Lo que no conviene:** subir el tiempo de cada tramo no baja de 3 tramos (13.3 h de ninja con el límite de 6 h por trabajo de GitHub). Bajaría a 2 solo si la compilación quedara por debajo de unas 11 h. En el servidor, un plan con más núcleos cuesta lo mismo por hora de núcleo y tarda menos. Hay que revisar el precio en UpCloud, que esta sesión no puede abrir.

### 10.35 Revisión general: 5 arreglos y pruebas en cada pull request (21 dic 2026)

Se revisaron los 25 pull requests, las releases, los runs, los 2 APK por dentro y el historial de git (sin llaves ni contraseñas). Salieron 5 cosas por corregir:

1. **El README nombraba APK que ninguna release trae.** Decía que bajaras `-smalldownload` o `-smallinstall`, y la r1 y la r2 traen solo `KiwiNXT-arm64.apk`. Ahora explica los 2 casos sin depender de la fecha.
2. **El enlace "ver commits" de una release podía listar cambios que su APK no trae.** Comparaba etiqueta con etiqueta, y con el plan B (10.18) la etiqueta apunta a la rama principal. En la r2 listaba 7 commits de más, entre ellos uBlock Origin 1.78.0 y el arreglo de `chrome://extensions`. Por dentro, ese APK trae uBlock Origin 1.77.4 y el `toolbar.css` sin arreglar. `kn-publicar.sh` ahora compara el commit del APK anterior con el del nuevo. Si ese commit ya no está en el repositorio, no pone enlace.
3. **El árbol terminado casi nunca se guardaba.** Solo se guardaba si el tramo llevaba menos de 270 minutos. El de la r2 llevaba 274, con 76 libres y unos 11 de trabajo por hacer. Sin ese árbol, `continuar_run` parte del tramo anterior: la compilación siguiente tuvo que repetir el tramo 3. El límite pasa a 320 de 350, en `.github/scripts/kn-guardar-final.sh`.
4. **Las pruebas no estaban en el repositorio** y ningún pull request corría revisiones. Ahora viven en `pruebas/`: 192 comprobaciones en menos de 1 minuto, 90 de ellas las del DevKit y Tamper Dev. El flujo **Revisar cambios** las corre en cada pull request, junto con `shellcheck`, `actionlint`, los enlaces de la documentación, los finales de línea de los `.bat` y `06-probar-version.sh`.
5. **Las guías tenían tiempos y costos adivinados.** GitHub y UpCloud llevan los medidos. Los de Hetzner y OVHcloud se estiman a partir de UpCloud y lo dicen.

**Duda de 10.32 resuelta:** bundletool comprime las librerías del universal cuando el manifiesto no dice `extractNativeLibs="false"`. Probado con la misma app y el mismo bundletool: con el atributo quedan sin comprimir y sin él se comprimen. El bundle de Chromium no lo pone, y `chrome_public_apk` sí.

**Verificado:** las 192 pruebas pasan, y 5 roturas a propósito (el límite viejo, el enlace viejo, la contraseña 2 veces en `apksigner`, el aviso de reinicio y el cambio de alias) hacen fallar la prueba que les toca.

**Sin probar:** que un run real guarde su árbol terminado con el límite nuevo.

### 10.36 Las extensiones .zip desaparecían, y más DNS seguros (21 dic 2026)

**Lo que se veía:** uBlock Origin, Kiwi NXT DevKit y Tamper Dev aparecían al abrir el navegador por primera vez. Después de cerrarlo, o de dejarlo unos minutos en segundo plano, la lista quedaba vacía. Pasaba con el APK de UpCloud y con el de GitHub (`r3`).

**La causa está en Chromium y solo se nota en Android:**

1. A los 30 segundos de abrir, `ExtensionGarbageCollector` borra las carpetas de `UnpackedExtensions` que no pertenecen a una extensión instalada. Ahí viven las que se instalan desde un `.zip`.
2. Para saberlo compara las rutas letra por letra. Chromium guarda la ruta real (`/data/data/org.kiwinext.browser/...`), pero en Android el perfil se abre por un enlace (`/data/user/0/org.kiwinext.browser/...`). Es la misma carpeta con 2 nombres, así que nunca coinciden y las borra todas.
3. La extensión sigue en memoria hasta que Android cierra el proceso. Por eso parecía que se perdían "después de 6 o 7 minutos".
4. **El instalador de Kiwi NXT lo empeoraba:** al ver que faltaba una, suponía que la había quitado el usuario y no la volvía a poner.

**A cuáles afecta:** a todas las instaladas desde un `.zip`, también las que pone el usuario. Las `.crx` y las de la Chrome Web Store no, porque se guardan en otra carpeta y se reconocen por su ID. Hay un segundo caso, que falla incluso sin el enlace: un `.zip` con el `manifest.json` dentro de una carpeta, como el oficial de uBlock Origin.

**Los arreglos** van en los parches, así que entran igual en GitHub y en un servidor:

- **`kiwi-no-borrar-extensiones-zip.patch` (nuevo):** compara las rutas reales, acepta subcarpetas y no toca una carpeta de hace menos de 10 minutos, que puede ser un `.zip` a medio instalar. Las carpetas que de verdad sobran se siguen borrando.
- **`kiwi-extensiones-incluidas.patch`:** apunta en `estado.json` las que quita el usuario. Una que falta y no está apuntada vuelve sola desde el APK. El archivo se guarda de forma atómica, por si Android cierra el proceso a la mitad.
- **Los ajustes no se pierden:** están en otra carpeta (`Local Extension Settings`), que esa limpieza no toca. Al volver con el mismo ID, la extensión los encuentra. Una `.zip` propia sin `key` en el manifest recibe un ID nuevo según su carpeta, así que esa hay que instalarla otra vez a mano.

**Por qué no una carpeta en `Android/data`:** el perfil ya es permanente, solo que algo lo borraba. En `Android/data` el código de las extensiones quedaría en un lugar que se puede modificar desde una PC, y también se borra al desinstalar. Los `.zip` ya viajan dentro del APK, que es la copia más segura.

**DNS seguro:** la lista pasa de 4 a 11 servicios (`kiwi-quad9-en-dns-seguro.patch`), y a 14 en 10.37. Qué hace cada uno: [`DNS-SEGURO.md`](DNS-SEGURO.md). De paso se corrigió el README, que decía que el DNS seguro venía encendido. La base lo deja en automático, pero ungoogled-chromium apaga la lista que usa ese modo (`kDnsOverHttpsUpgrade`), y así no cifra nada hasta que eliges un servicio.

**Verificado:**

- **El error, reproducido en un Chromium 158 de verdad** (de escritorio, con el perfil detrás de un enlace como en Android): la carpeta se borra a los 33 segundos y al reabrir la lista está vacía. Sin el enlace, la extensión se queda. Los ajustes vuelven al reinstalarla con el mismo ID.
- **El enlace** está en el código de Android 10 (`init.rc`) y de 11 a 15 (`isolateAppData` de Zygote).
- **Los 2 APK** traen dentro de `libchrome.so` la misma limpieza y el mismo instalador.
- **El código nuevo** compila sin avisos con el clang de Chromium 158, `-Werror` y sus 3 plugins, contra los encabezados reales.
- **`pruebas/extensiones.sh`:** 37 comprobaciones con las funciones reales de los parches. Como control, la función original de Chromium sí borra la extensión. Con 8 roturas a propósito en los parches, la prueba falla las 8 veces.
- **`continuar_run`:** en una copia de los archivos del árbol de la r3, la puesta al día deja lo mismo que compilar desde cero.
- Los 14 parches entran en la 158.

**Al actualizar:** las 3 incluidas aparecen una vez aunque alguna la hayas quitado antes, porque el `estado.json` viejo no distinguía una quitada de una perdida. Si la vuelves a quitar, ya no regresa.

**Sin probar:** el APK nuevo en un teléfono. La revisión toma 2 minutos y está en la fase 6 de la guía de GitHub.

### 10.37 El arreglo de las extensiones en un Chromium real, y DNS contra anuncios y malware (21 dic 2026)

**¿De verdad se arregló?** En 10.36 las funciones del parche se probaron sueltas. Ahora también dentro de un Chromium 158 de verdad, con el perfil detrás de un enlace como en Android. No se puede cambiar el código de ese Chromium sin compilarlo, así que un interceptor le pregunta a la función del parche antes de que borre cada carpeta. Se instalaron 2 extensiones, se dejó una carpeta sobrante y se abrió 3 veces, 33 segundos cada una:

| | Extensiones al abrir por 1.ª, 2.ª y 3.ª vez | Carpetas a los 33 s | Carpeta sobrante |
|---|---|---|---|
| Sin el arreglo | 2, 0, 0 | 0 de 2 | borrada |
| Con el arreglo | 2, 2, 2 | 2 de 2 | borrada |

El primer intento dio un resultado falso: Chromium vacía las carpetas con rutas relativas y el interceptor solo veía el último paso. Se corrigió y se repitió completo.

También se compararon las funciones de rutas de la prueba con las de `base` de la 158, incluida su rama de Android: se comportan igual. Como ahora las 2 rutas pasan por la misma función (`MakeAbsoluteFilePath`), coinciden aunque una versión de Android acomode los enlaces de otra forma.

**DNS seguro, de 11 a 14 servicios** (`kiwi-quad9-en-dns-seguro.patch`), con el foco en bloquear anuncios y malware a la vez:

- **Nuevos:** DNS4EU y AdGuard Family, que bloquean las 2 cosas, y LibreDNS en su versión `noads`. LibreDNS usa la lista de StevenBlack, que es sobre todo de anuncios, así que en la lista aparece como filtro de anuncios.
- **Orden fijo:** Chromium revuelve la lista al azar cada vez que se abre (`Collections.shuffle` en `SecureDnsProviderPreference.java`). Ahora sigue el orden del archivo, con los que bloquean anuncios y malware primero.
- **Fuera de la lista:** dnsforge.de, porque bloquea 15 minutos a quien pasa de 100 consultas en 10 segundos.
- La guía completa está en [`DNS-SEGURO.md`](DNS-SEGURO.md).

**Verificado:** la lista compila limpia con el clang de Chromium y sus plugins. Las 14 direcciones pasan el validador de Chromium 158, sin nombres repetidos. El cambio de Java da los mismos avisos que el original fuera del árbol, donde faltan las clases de Android. `continuar_run` deja el árbol de la r3 igual que al compilar desde cero.

**Sin probar:** el APK nuevo en un teléfono, y los servicios nuevos en uso real.

### 10.38 Los 4 APK en un Android emulado, y las `.crx` que llegaban apagadas (22 dic 2026)

**Qué se comparó:** los 2 APK del servidor de UpCloud y los 2 de GitHub, todos con los mismos 14 parches.

- **Servidor contra GitHub:** 4145 de 4150 archivos son idénticos. Cambian 3 archivos de firma, el identificador de compilación de `libchrome.so` (20 bytes de 270 MB) y el enlace al repo, que GitHub escribe con mayúsculas. Es el mismo navegador.
- **`-smalldownload` contra `-smallinstall`:** mismo motor, mismas páginas internas y mismos 54 permisos. El segundo lleva las librerías sin comprimir y el código de realidad virtual (unos 20 MB).

**¿Se siguen borrando las extensiones?** No. Se probó en un Android 12 emulado con el perfil de verdad. Antes de cada prueba se atrasó la fecha de las carpetas y se dejaron carpetas sobrantes, para confirmar que la limpieza sí corría:

| APK | Extensiones que quedaron | Carpetas sobrantes |
|---|---|---|
| Uno anterior al arreglo | 2 de 8 (solo las `.crx`) | borradas |
| UpCloud `-smalldownload` | 8 de 8 | borradas |
| GitHub `-smalldownload` | 5 de 5 | borradas |
| UpCloud `-smallinstall` | 6 de 6 | borradas |

Al instalar el APK nuevo encima del anterior, uBlock Origin, Tamper Dev y el DevKit volvieron solos. Las `.zip` que había importado el usuario no: su carpeta ya no existe y hay que importarlas una vez más. uBlock Origin también bloqueó un anuncio de prueba y dejó pasar un script normal.

**Lo que faltaba: las `.crx` llegaban apagadas.** Una `.crx` que pide permisos se instalaba, pero desactivada, con el aviso "requires more permissions". No es un error nuevo: viene de `load-crx.patch`, de la base. Ese parche usa un instalador sin ventana de confirmación (`CrxInstaller::CreateSilent`), y Chromium solo concede los permisos si hay ventana o si se permite la instalación silenciosa. A las `.zip` no les pasa porque cuentan como extensiones descomprimidas.

- **Arreglo:** `installer->set_allow_silent_install(true);` en `StartFileLoad` (`kiwi-instalar-zip-desde-boton.patch`). El botón solo aparece con el modo de desarrollador y la persona elige el archivo, así que se le da el mismo trato que a una `.zip`.
- **Efecto secundario revisado:** esa opción también deja guardar una extensión marcada como malware en vez de rechazarla, pero Chromium nunca la carga. Aquí no cambia nada, porque la base compila sin Safe Browsing y esa lista no existe.
- **Con un APK que todavía no lo trae:** en `chrome://extensions`, enciende el interruptor y toca **Re-enable**. Se queda encendida.

**Verificado:** la función compila limpia con el clang de Chromium y sus plugins. Los 14 parches entran en la 158. `continuar_run` deja el último árbol guardado igual que al compilar desde cero y solo cambia un archivo. En el emulador se hizo el mismo cambio en una copia del APK, y una `.crx` nueva quedó encendida con sus permisos.

**Sin probar:** un APK compilado con este arreglo, y cualquiera de los 4 en un teléfono real. El emulador traduce el código ARM y necesitó adaptaciones que los APK no llevan, entre ellas apagar el aislamiento de procesos (`--no-sandbox`).

### 10.39 DevKit 0.1.5 (preliminar): ver red como el F12 y pasar la sesión a otro teléfono (22 dic 2026)

El DevKit se renumeró a 0.1.5 (versión preliminar: el usuario piensa seguir mejorándolo). Todo lo de antes (perfiles de red, Aplicación, Fuentes, Rendimiento) sigue. Todo usa `chrome.debugger`, así que se prueba sin compilar el APK: se carga `extensiones/kiwi-devkit.zip` en Chrome o en Kiwi con **+ .crx / .zip**.

**Red como la pestaña Network del F12.** Al tocar una petición se abre su detalle:
- **Encabezados** reales de petición y respuesta (incluido el `Cookie` con la `HttpOnly`), con quién la pidió.
- **Cookies** que se mandaron y las que no, con el motivo (ruta, dominio, SameSite…). Vienen de `Network.requestWillBeSentExtraInfo` / `responseReceivedExtraInfo`.
- **Carga** (parámetros de la URL, formulario o JSON), **Respuesta** (texto con colores y { } Formatear, imágenes o descargar) y **Tiempos** con desglose y `Server-Timing`.
- **Copiar cURL** (se corre igual en una PC), **Guardar HAR** (sin cookies ni claves salvo que se pidan), filtros por tipo, `-texto` que excluye, **Sin caché**, **Conservar la lista**, WebSocket y peticiones de los `iframe` de otro sitio (`Target.setAutoAttach`).

**Pasar sesión a otro Kiwi NXT.** En **Aplicación > Pasar sesión** se juntan todas las cookies del sitio (también las `HttpOnly`) y se exportan en **texto plano**, en el formato estándar que elijas: **JSON** (como Cookie-Editor), **cadena de encabezado** (`nombre=valor; …`) o **Netscape** (`cookies.txt`). En el otro teléfono se carga el archivo o se pega el texto (lo acepta también cualquier editor de cookies) y la cuenta queda abierta sin escribir la contraseña. Trae un aviso claro de que **equivale a la contraseña** y advertencias honestas (bancos y sitios que atan la sesión al aparato, localStorage o IndexedDB como WhatsApp Web, y que cerrar sesión en uno la cierra en los dos). _Primero se guardó un blob comprimido en base64; a pedido del usuario se cambió a estos formatos estándar, que es lo que importan otras herramientas._

**Dos detalles finos de Chromium que costó dar con ellos:**
- **Cookies fieles.** `Network.setCookie` con una `url` https fuerza `secure:true`. Para reponer una cookie no-Secure que venía de https se usa `url` http y se manda `sourceScheme: 'Secure'` aparte (sondeado con 6 variantes, A-F).
- **`SameSite=Strict` entre sitios.** Una recarga, o una navegación que inicia la extensión, cuenta como "entre sitios" y deja fuera esas cookies; la navegación final la dispara un script dentro de la propia página (mismo sitio), y así viajan. Se comprobó con dos navegadores (dos teléfonos): la `__Host-csrf` `Strict` llegó y la cuenta abrió.

**Más de Aplicación al estilo F12:** Manifiesto (con instalabilidad), Marcos (también los `iframe` de otro sitio), Atrás/adelante (bfcache), ver el contenido guardado en Cache Storage, saltar el service worker, Copiar todas las cookies o el almacenamiento, y buscar dentro de cada lista. En pantallas anchas (tablet o PC) Red es una tabla con cascada y el detalle al lado, y Aplicación pone su menú en una barra lateral.

**Verificado** en Chromium 158.0.8127.88 (la versión de Kiwi NXT), 160 comprobaciones del DevKit (versión 0.1.5), todas pasan: Red 17, detalle de peticiones 37, Aplicación 21, Aplicación nuevas 12, pasar sesión 20 (con dos navegadores, en los tres formatos), Fuentes 29, Rendimiento 18, incluidas 6. El parche de las incluidas se regeneró (`07-extensiones-incluidas.py`) y quedó al día.

**Que el 0.1.5 reemplace al 1.3.1 ya instalado (23 dic).** Los APK hasta la r4 llevan el DevKit 1.3.1, y el instalador de las incluidas solo cambiaba una copia por una versión mayor. Con la numeración 0.1.x, quien instalara un APK nuevo encima se quedaba con el DevKit viejo. Ahora, si la copia sigue siendo la que puso el navegador, se cambia por la que traiga el APK, aunque el número sea menor. Si el usuario puso otra a mano, solo se cambia por una mayor; y si la quitó, no vuelve. Chromium solo prohíbe bajar de versión a las extensiones que no son `.zip` (`extension_registrar.cc`). Probado con las funciones del parche en 6 casos nuevos (`pruebas/extensiones.sh`) y en Chromium 158 de escritorio: de 1.3.1 a 0.1.5 con el mismo ID y los datos guardados intactos. El archivo compila limpio con el clang de Chromium y sus plugins. Falta verlo en un teléfono.

**La barra "started debugging this browser" (resuelto, ver 10.40):** la pidió el usuario abajo o fuera del medio; se terminó ocultándola por defecto con un parche del navegador, porque descartarla cerraba la extensión.

**Sin probar:** en un teléfono real (Note 9). Pasar sesión depende del sitio: algunos la cierran por aparato, red o navegador.

### 10.40 La advertencia de depuración ya no cierra la extensión en Android (22 dic 2026)

Al usar el DevKit (o Tamper Dev) en el teléfono, Chromium muestra arriba una barra grande: "«Extensión» started debugging this browser", con un botón Cancelar. El problema no es solo que estorba: al **descartarla** (deslizarla o tocar Cancelar) Chromium **desconecta la extensión que está depurando**, así que la sesión del DevKit se corta sola.

De dónde sale: `chrome/browser/extensions/api/debugger/debugger_api.cc`, en `ExtensionDevToolsClientHost::Attach()`. En Android llama a `CreateWarningMessage()` (en escritorio, a `CreateWarningInfobar()`). Esa función solo crea la UI de aviso; el enganche del depurador ya ocurrió antes (`AttachClient`), y es el **descartar** ese aviso lo que dispara la desconexión. Chromium ya sabe saltarse el aviso con el switch `kSilentDebuggerExtensionAPI` y con extensiones de política.

Arreglo (`patches/KiwiNext/kiwi-sin-aviso-depuracion.patch`, 2 archivos):
- En `debugger_api.cc`, la rama de Android solo muestra el aviso si está el switch `kiwi-mostrar-aviso-depuracion`. Por defecto no se muestra: así no hay nada que descartar y la extensión sigue conectada.
- En `chrome/browser/ungoogled_flag_entries.h`, un interruptor **chrome://flags/#kiwi-mostrar-aviso-depuracion** (apagado de fábrica) para volver a verlo, como los demás flags de Kiwi NXT.

Por qué así y no "moverla abajo" o "minimizarla": en Android el aviso lo dibuja el sistema de mensajes del navegador y reubicarlo es un cambio de UI mucho más grande; además, moverlo no quitaría el problema de fondo (que al descartarlo se cierra la extensión). Ocultarlo por defecto es lo más simple y resuelve las dos cosas. Es una decisión de seguridad menor (el aviso avisa que una extensión controla el navegador), aceptable en un navegador personal donde el DevKit y Tamper Dev vienen a propósito, y reversible con el flag.

**Verificado:** los 15 parches de Kiwi NXT entran limpios en Chromium 158.0.8127.88 (`06-probar-version.sh`), este incluido, y el revisor de CSS pasa. El cambio de C++ repite línea por línea el patrón que ya usa el mismo archivo (`base::CommandLine::ForCurrentProcess()->HasSwitch(...)`), así que compila; `base::CommandLine` ya está incluido.

**Sin probar:** en un teléfono real, que necesita compilar el APK. No cambia nada hasta el próximo build.

### 10.41 Las 10 funciones de Kiwi para 2027 (22 dic 2026)

El usuario pidió las 10 de la hoja de ruta en un solo pull request. Son 10 parches de función más uno común (`kiwi-ajustes-propios`: interruptores en **Ajustes > Apariencia** y textos en inglés y español).

**Lo que ya existía.** Al buscar el código de Chromium 158 y de la base aparecieron tres que no había que portar enteras:
- **Borrar datos desde el menú:** ya está en el menú ⋮, pero de fábrica solo borra los últimos 15 minutos (ver la segunda revisión, abajo).
- **Deslizar en los bordes:** ya funciona si el teléfono usa botones de navegación. Faltaba poder apagarlo.
- **Cerrar todas las pestañas al salir:** viene de Cromite, en Privacidad y seguridad, pero con un fallo: `ChromeTabbedActivity` borraba las pestañas cada vez que Android creaba la ventana, también al cambiar de tema sin haber salido. Con el modo noche en el menú se habrían perdido todas con un toque. Ahora solo se borran cuando la ventana se abre de nuevo.

**Lo nuevo, y por qué así:**
- **Modo noche en el menú.** Enciende la función de Chromium `DarkenWebsitesCheckboxInThemesSetting`, que venía apagada. De fábrica esa función oscurece las páginas a todo el que usa tema oscuro; se cambió (`opt_out` en `false`) para que solo pase si se pide.
- **Grises y contraste.** Chromium quitó esas opciones de Blink, pero el interruptor `--dark-mode-settings` seguía llegando a cada proceso sin que nadie lo leyera. El parche lo vuelve a leer. Como cada proceso lo toma al arrancar, hay que volver a abrir el navegador. Los videos no pasan por ahí: siguen a color.
- **Iconos.** Se asignan por elemento en una clase aparte (`KiwiMenuIcons`), sin tocar los sitios donde Chromium arma el menú, para que las versiones nuevas entren mejor.
- **Pestañas en lista.** Chromium 158 ya no tiene modo lista. Es su propia cuadrícula con una columna y tarjetas del alto del título; elegir, cerrar, mover y agrupar sigue siendo código de Chromium. Apagada por defecto: **Ajustes > Apariencia**.

**Verificado:** los 26 parches entran limpios en Chromium 158.0.8127.88 (`06-probar-version.sh`). Los 27 archivos Java tocados se pasaron por `javac` antes y después del cambio: sin las librerías de Android no compila entero, pero la comparación encontró un error de tipos (corregido) y lo que queda son solo librerías ausentes. Los XML son válidos y los 28 textos coinciden con sus traducciones (`es` y `es-419`). La fórmula de grises y contraste se probó suelta.

**Sin probar:** no se ha compilado, ni el C++ de Blink ni el Java completo, y nada se ha visto en un teléfono. Al probar, conviene mirar primero la lista de pestañas (animación al abrir y cerrar, grupos) y el modo noche con "Cerrar todas las pestañas al salir" encendido.

**DevKit 0.1.6, un arreglo que salió al revisar este cambio.** La prueba de peticiones falló en GitHub. No era por las funciones nuevas: con el equipo ocupado, el documento de un `iframe` de otro sitio podía terminar antes de que el DevKit alcanzara a escucharlo, y en **Red** se quedaba "..." para siempre. Ahora, al conectarse al `iframe`, el DevKit le pregunta cuándo terminó. La prueba también esperaba mal al recargar (se conformaba con la página vieja) y se corrigió. Con 6 pruebas a la vez, antes fallaban 11 de 18; ahora pasan 24 de 24. Sube a 0.1.6 porque una copia ya instalada solo se actualiza a una versión mayor.

**Segunda revisión (23 dic 2026).** El usuario pidió comprobar 8 de las 10 contra lo planeado. Cinco estaban completas; tres se quedaban cortas y se completaron:
- **Borrar datos** solo borraba los últimos 15 minutos si no se cambiaba el tiempo. Ahora viene en "todo el tiempo" y así borra también formularios (con direcciones y métodos de pago) y permisos de los sitios. El aviso lo dice antes de confirmar. Con un tiempo más corto borra lo mismo que Chromium. Contraseñas, marcadores y archivos descargados se conservan.
- **Pestañas en lista** se elegía en `chrome://flags`. Ahora es un interruptor en Ajustes > Apariencia. Se lee una vez por arranque, porque un selector ya creado no puede pasar de cuadrícula a lista.
- **Modo noche** tenía 6 combinaciones fijas. Ahora grises, contraste y brillo de las fotos se ajustan por separado, con un botón que reabre el navegador para aplicarlos. Qué sitios se oscurecen se decide con lo que ya trae Chromium: el menú ⋮ de la página y Configuración de sitios.

### 10.42 Buscar actualizaciones desde la app (22 dic 2026)

El usuario pidió poder comprobar si hay una versión nueva desde los ajustes, como en los navegadores de PC, a mano o una vez cada 15 días, y que lleve a Releases para descargarla. Después pidió poder recibir también las pre-releases, con una advertencia. Es el parche `kiwi-buscar-actualizaciones`; los textos y las claves están en `kiwi-ajustes-propios`.

**Qué hay en Ajustes > Acerca de:**
- **Buscar actualizaciones:** pregunta en el momento y dice si estás al día, con la fecha. Si hay una nueva, al tocar se abre Releases.
- **Buscar automáticamente cada 15 días:** encendido de fábrica, se puede apagar. La primera vez que se abre el navegador solo anota la fecha: hay 15 días para apagarlo antes de que pregunte nada. Si falla, reintenta al día siguiente.
- **Incluir versiones de prueba (pre-releases):** apagado de fábrica. Antes de encenderse muestra una advertencia (errores, fallos de seguridad, pérdida de datos, app vibecodeada) que hay que aceptar.
- **Versiones y descargas:** abre Releases siempre.

Si hay una versión nueva, el menú ⋮ muestra un punto y la opción "Actualizar Kiwi NXT". Es el aviso que Chromium ya traía para Google Play, que aquí nunca se encendía. No descarga ni instala nada.

**Cómo sabe qué versión tienes.** r3 y r4 llevan la misma versión de Chromium, y el `-rN` se elige al publicar, después de compilar: el APK no lo conoce. Por eso compara el SHA-256 del APK instalado con el que GitHub da de cada archivo publicado, sin cambiar la compilación. Solo lo calcula si el tamaño coincide con alguno. Con un APK que no está publicado (uno de Actions) se guía por la versión de Chromium y, si es la misma, por la fecha en que se instaló.

**Privacidad:** hace una sola consulta a `api.github.com`, sin cookies ni datos del teléfono; la comparación se hace en el teléfono. Usa la conexión de Android, no el DNS seguro del navegador. Un fork consulta su propio repositorio (`KN_REPO`).

**De paso:** Chromium comparaba mal el dato que apaga el punto del menú (`latestUnsupportedVersion` en vez de `latestVersion`) y no se habría quitado al tocarlo.

**Verificado:** los 27 parches entran limpios en Chromium 158.0.8127.88. La comparación se compila y se corre en 16 casos (`pruebas/actualizaciones.sh`). El Java nuevo se pasó por `javac` con las clases de Chromium y sustitutos de las de Android: sin errores en lo agregado. Los textos coinciden con sus traducciones (`es` y `es-419`).

**Sin probar:** no se ha compilado el APK ni visto en un teléfono. Quien tenga la r4 o una anterior no recibe avisos: esto empieza a servir desde el primer APK que lo traiga.

### 10.43 Icono con los colores de los dos Kiwi y kit de marca (23 dic 2026)

El usuario pidió un kit de marca y, antes de subirlo, que el icono combinara los colores de Kiwi Browser y Kiwi Browser (Dev), porque Kiwi NXT junta lo de ambos: liviano para teléfonos modestos y con herramientas para quien desarrolla y prueba.

- **Degradado nuevo:** azul `#2F7FD6`, turquesa `#38BDB8` y verde `#76DB93`, de arriba a la izquierda a abajo a la derecha. El verde y el azul se midieron en una captura del teléfono con los dos iconos, compensando que la captura salía oscurecida. El usuario pidió ese sentido y un poco más de azul: por eso el turquesa va al 60 % (`centerX` en el XML) y no a la mitad. El turquesa en medio evita el gris que sale al mezclar verde y azul directo.
- **El kiwi no cambia.** Su halo pasa de 26 % a 40 % de opacidad, para que se note en tamaño de icono. Para el usuario significa que Kiwi está canonizado en este proyecto.
- **Dónde se aplicó:** `marca/icono.py`, `kiwi-next-branding.patch` (la versión anterior quedó en `anteriores/kiwi-next-branding.v4.patch`), banner, vista para redes y pilares. El DevKit conserva sus colores.
- **Kit de marca en `marca/kit/`:** manual en PDF de 13 páginas, isotipo, logotipo e imagotipos (a color, en negativo y a una tinta), favicon, piezas para redes, fondos, paleta y Poppins. Se regenera con los scripts de `marca/kit/fuente/`.
- **Pendiente:** el kit trae una silueta para notificaciones (`ic_notificacion.xml`) que el navegador todavía no usa. El icono nuevo no se ha visto en un teléfono: entra con el próximo APK.

### 10.44 Publicar en Releases lo que se compila en un servidor (23 dic 2026)

El usuario preguntó si podía publicar con GitHub Actions los APK compilados en UpCloud, por ejemplo con un ZIP. **Publicar en Releases** solo aceptaba runs de GitHub, y un formulario de Actions no recibe archivos.

- **Cómo queda:** los 2 APK se suben a mano a un borrador de release, que solo ve quien puede escribir en el repositorio. Con `upcloud` en el campo **run**, el flujo los toma de ahí, los revisa, publica la release con su etiqueta `-rN` y borra el borrador. Pasos: Fase 9 de `tutoriales/GUIA-UPCLOUD.md`.
- **Por qué no un ZIP:** la carpeta `resultado` trae la llave de firma con su contraseña. Con los APK sueltos, el flujo se niega a publicar si ve cualquier otro archivo y pide borrarlo.
- **Por qué no desde el servidor:** habría que dejar en una máquina rentada un permiso de escritura del repositorio.
- **Qué revisa:** lo mismo que con un run (firma de Android, tu llave, la release anterior) y además que los APK sean de `org.kiwinext.browser`, de la misma versión, con la suma SHA-256 que da GitHub y sin publicar todavía. La versión sale del propio APK con `aapt2`, porque los del servidor no traen `LEEME.txt`.
- **El commit:** el servidor recibe los archivos sin historial de git y no sabe de qué commit salió el APK. Se puede escribir en el campo **commit**; vacío, usa el último de `main` que cambió `patches`, `flags`, `scripts` o `config.env`, y lo avisa.
- **Buscar actualizaciones (10.42)** funciona igual: compara la etiqueta y el SHA-256, y las dos cosas quedan como en una release hecha desde un run.
- **Verificado:** 13 casos nuevos con un `gh` simulado, y un ensayo sin publicar con los 2 APK reales de la r4 puestos como si fueran un borrador.
- **Sin probar:** el recorrido completo en GitHub, que necesita unir el cambio a `main` y los APK de UpCloud.

### 10.45 Continuar la compilación anterior con los 26 parches de `main` (23 dic 2026)

- **Problema:** con los PR 32 y 33 fusionados, `continuar_run` sobre el último árbol guardado frenaba con "Parches cruzados". `ungoogled_flag_entries.h` guarda los interruptores de `chrome://flags` de varios parches. Unos cambiaron (`kiwi-sin-aviso-depuracion` es nuevo) y otros no, y el script se negaba a tocar solo una parte. Había que compilar de cero, unas 15 horas.
- **Arreglo:** en un archivo compartido, `kn-actualizar-arbol.sh` quita ahora todas las partes de Kiwi, de la última a la primera, y las pone otra vez en el orden nuevo.
- **Verificado** en una copia de los archivos de ese árbol (14 parches) con los 26 que había entonces:
  1. El árbol queda **idéntico** al de compilar de cero.
  2. También si cambia la parte compartida de un parche.
  3. Si un parche no entra, deshace todo y el árbol queda sin tocar.
- **Para qué sirve ahora:** la compilación en marcha va de cero y no lo necesita. Sirve si hay que corregir un parche y continuar desde lo guardado.
- **Sin probar:** en una compilación real.

### 10.46 Correcciones tras probar el primer APK con las 10 funciones (23 dic 2026)

El usuario probó en su Galaxy S10 el primer APK con las 10 funciones y mandó 8 puntos por corregir. Pidió primero un plan y que se comprobara cada error corriendo ese APK en un Android emulado de 64 bits. Se hizo en Android 10 arm64: los errores se reprodujeron y salió un punto más, el 9. Todo va en un solo PR, con un parche por función.

**Confirmado por el usuario en el S10:** funcionan el DevKit, Tamper Dev y el aviso de depuración oculto. Una `.crx` descargada ya abre el aviso para instalarla.

| Punto | Qué pasaba | Cómo queda | Parche |
|---|---|---|---|
| 1. Iconos repetidos | Configuración llevaba el mismo dibujo que "Controles de sitios" | Una tuerca. También se separaron grupos de pestañas, incógnito, ventanas y "Cerrar todas", y el logo azul de Chromium cambió por el de Kiwi NXT | `kiwi-menu-iconos` |
| 2. Tema oscuro contra modo noche | Dos controles: el nuestro y el de Chromium, que solo valía para el sitio abierto. Al desmarcarlo, la página quedaba blanca con la app oscura | Un solo "Tema oscuro" en el menú, con casilla. Mueve el mismo ajuste que Configuración > Tema, así que no pueden contradecirse | `kiwi-menu-modo-noche` |
| 3. Opciones de oscuro | Salían hasta con el tema claro | En Tema, solo si la app está oscura: **Forzar tema oscuro para sitios** (apagado) y **Modo oscuro avanzado** (grises, contraste y fotos) | `kiwi-modo-noche-grises` |
| 4. Cómo ver las pestañas | Un interruptor de lista | Cuadrícula (de fábrica), lista clásica o **buzón de carpetas**: tarjetas encimadas con el título y un trozo de la página | `kiwi-pestanas-en-lista`, `kiwi-ajustes-propios` |
| 5. Extensiones desde las tiendas | Los botones de las tiendas no instalan aquí, y las `.crx` de Opera fallaban sin avisar | Extensión incluida **Kiwi NXT Tienda 0.1.1**, `.crx` en formato CRX2, aviso con el motivo si algo no se instala, y modo desarrollador encendido | `kiwi-crx2`, `kiwi-modo-desarrollador`, `kiwi-extensiones-incluidas` |
| 6. Reinicio | Al salir de esos ajustes no reiniciaba ni avisaba | "Cambiaste la configuración": **Ok** o **Ahora no**. Solo sale al dejar la pantalla de un ajuste que lo necesita, nunca al ir atrás navegando | `kiwi-aviso-reinicio` |
| 7. Contraseñas de Google y Do Not Track | El gestor salía en rojo y no guardaba nada. Do Not Track venía apagado | Se quita de Ajustes, del buscador de Ajustes y del menú. Do Not Track viene encendido | `kiwi-privacidad-de-fabrica` |
| 8. DevKit | Seguía en 0.1.6 | 0.1.7 | datos de las incluidas |
| 9. Decía "Chrome" | Tarjeta "Sugerencias de Chrome" en la nueva pestaña y 100 textos en español | La tarjeta se quita con sus avisos. El script que cambia el nombre revisa 12 archivos de textos en vez de 3 | `kiwi-sin-sugerencias`, `kn-marca-textos.py` |

**CRX2 no es manifest v2.** CRX2 es el formato del archivo y manifest v2 el tipo de extensión que va dentro. Manifest v2 ya entraba en una `.crx` nueva (CRX3). Faltaba leer el formato viejo, que Opera sigue usando. Vale para cualquier tienda o sitio. Se comprueba la firma (RSA con SHA-1, más débil que la de CRX3) y sale el mismo identificador que en Opera. Los componentes del navegador siguen exigiendo CRX3.

**Edge:**
- Su tienda manda a los teléfonos a bajar la app de Edge. Kiwi NXT Tienda pide esa página como computadora, y solo esa.
- Da la descarga por `http://`, que el navegador marca como insegura. El mismo archivo está por `https://` en otro nombre del servidor de Microsoft, y se usa ese.

**crx4chrome** es una copia externa de la tienda de Chrome. El botón sale en Edge y Opera, lo dice, y abre la búsqueda con el nombre escrito. No elige solo: el identificador de Edge y Opera no es el de Chrome y podría bajar otra extensión.

**Verificado:**
1. Los 32 parches entran limpios en Chromium 158.0.8127.88.
2. El Java de los 50 archivos que tocan los parches se pasó por `javac` con las clases de Chromium y androidx: en las líneas de Kiwi solo faltan clases que genera la compilación.
3. Las tres vistas de pestañas, con el código real de los parches dentro de una app mínima, en Android 10 emulado, en claro y en oscuro: recorrer la lista, tocar una pestaña y cerrarla.
4. El lector de CRX2 se compiló aparte con un sustituto de las funciones de cifrado de Chromium: acepta Bitwarden bajado de Opera y rechaza un ZIP, una firma o una llave alterados y un archivo cortado.
5. Kiwi NXT Tienda contra las tiendas reales en Chromium de escritorio con tamaño de teléfono: uBlock Origin de Opera y de Edge, y uBlock Origin Lite de Chrome. Más 22 comprobaciones automáticas con tiendas simuladas.
6. El cambio de nombre sobre los textos de Chromium 158: 1442 mensajes y ninguna traducción perdida. De los textos en español que decían Chrome quedan solo los que nombran otra cosa (Chrome Web Store, ChromeOS, créditos).

**Qué mirar en el próximo APK** (nada de esto se ha compilado):
1. El buzón de carpetas: arrastrar para ordenar o agrupar, deslizar para cerrar y TalkBack.
2. "Tema oscuro" en el menú, con el teléfono en claro y en oscuro, y después de cerrar y abrir.
3. El aviso de reinicio, en Modo oscuro avanzado y en Cómo mostrar las pestañas.
4. Una extensión desde cada tienda. En Edge, que la descarga no pida confirmar.
5. El aviso cuando una extensión no se puede instalar.
6. La búsqueda de crx4chrome: su lista de resultados la carga un servicio de Google que no se pudo ver desde el entorno de trabajo.
7. La página de nueva pestaña sin la tarjeta.

**Al actualizar:**
- Los sitios que quedaron blancos por el error del punto 2 tienen una excepción guardada. Se quitan en Configuración de sitios. No se borran solas, porque alguna pudo ponerse a propósito.
- Quien tenía la lista de pestañas encendida conserva la lista clásica. Quien ya movió el modo desarrollador o Do Not Track conserva lo suyo.

### 10.47 Continuar desde la compilación anterior con las correcciones de 10.46 (23 dic 2026)

El usuario preguntó si las correcciones se pueden compilar encima de la anterior o hay que empezar de cero. Se probó la puesta al día sobre una copia de los archivos de su árbol (los 1217 que tocan los parches o que llevan textos): pasar de sus 27 parches a los 32 de ahora funciona. Salieron dos problemas de `kn-actualizar-arbol.sh`, ya corregidos:

- **El cambio de nombre no corría al continuar.** `build.sh` solo lo hace al aplicar los parches de cero, así que los 9 archivos de textos que se agregaron en 10.46 habrían seguido diciendo Chrome, sin ningún error. Ahora lo corre la puesta al día. Si los textos ya tienen el nombre, no escribe nada.
- **Archivos iguales con fecha nueva.** Un parche cuyo formato cambió se quita y se pone, aunque el código quede igual. Ninja decide por la fecha, y uno de los 11 casos era `graphics_context.h`, del que depende gran parte de Blink: habría recompilado de más. Ahora esos archivos recuperan su fecha.

**Verificado:** después de la puesta al día, los archivos quedan **idénticos** a los de compilar de cero, y una segunda pasada no toca ninguno.

**Comprobado en una compilación real:** terminó bien en 45 minutos (desde cero son unas 15 horas) y corrió el cambio de nombre. El APK salió con la misma firma y es la r6.

### 10.48 Imagen del repositorio con la marca actual (23 dic 2026)

El usuario pidió poner al día el README, el banner social, los iconos y las capturas de las funciones con el kit de marca.

- **Banner y pilares** nuevos, con el kiwi grande, el halo y Poppins, en español e inglés y en versión clara y oscura: GitHub muestra la que toca según el tema de quien lo ve. En `.webp` al doble de resolución. La vista social sigue en PNG, porque GitHub la pide así.
- **Iconos** del menú del navegador sobre el degradado de la marca en las tablas de los dos README (`docs/iconos/`).
- **Capturas reales** en teléfonos con el fondo de la marca (`docs/capturas/`): uBlock Origin, extensiones, menú y pestañas, con el APK público de la r5 en Android 10 emulado; y el DevKit 0.1.7 y Tamper Dev en Chromium. También las 6 imágenes de la guía del DevKit en `extensiones/README.md`, que eran de versiones viejas.
- **Kit al día con el menú de 10.46:** tenía los iconos de antes (sin la tuerca de Configuración, Tema oscuro ni los de incógnito y grupos) y `generar.py` habría fallado al regenerarlo. Ahora son 38, los mismos del menú, y la hoja del manual también.
- **Generadores:** `marca/repositorio.js` hace todas estas imágenes a partir del kit y `marca/capturar.js` toma las del DevKit y Tamper Dev. `icono.py` y `renderizar.js` quedan solo para el icono. Cómo cambiarlas: `marca/README.md`.
- **README corregido:** el error de la r3 decía "llega con la siguiente versión", y ya está resuelto desde la r4. Se sumaron las funciones de Kiwi que trae la r5 y lo que confirmó el usuario en el Galaxy S10.

Después de verlo, el usuario pidió 2 cambios: que el README diga que las funciones nuevas ya están disponibles (en la r6, publicada como versión de prueba) y otro icono para el DNS seguro, que ahora es un globo con candado.

Con la r6 publicada se tomaron las capturas de la Tienda, el DNS seguro, el "Tema oscuro" y el buzón de carpetas, y la galería pasó a 3 filas. Se instaló encima de la r5 en el emulador y conservó sus pestañas.

**Pendiente:** la vista social se sube a mano en Settings > General > Social preview.

### 10.49 Notas de las releases sin datos de la compilación (23 dic 2026)

El usuario pidió que las releases no digan el número de la compilación.

- **Notas:** se quitó la fila "Compilado en" de lo que escribe "Publicar en Releases", tanto para los APK de Actions como para los de un servidor. Se quedan el commit y el enlace a los cambios, como en la r1 a la r5, donde el usuario ya había quitado esa fila a mano.
- **Ya publicado:** el flujo buscaba el número en las notas viejas para no publicar 2 veces lo mismo, así que al quitarlo a mano esa revisión dejó de servir. Ahora compara el SHA-256 de cada APK con los que ya están en Releases.
- **Verificado:** `pruebas/publicar.sh`, 71 comprobaciones. Con el script anterior fallan 5.

### 10.50 Ventanas de extensiones a la medida (23 dic 2026)

Con la r6 en un Galaxy S10, el usuario vio que User-Agent Switcher and Manager se abre en una tira de 170 dp de ancho, pegada a la derecha y con los botones de abajo cortados. Pidió que el tamaño dependa de la pantalla, de la extensión y de cómo se despliega su contenido.

**Causa:** Chromium mide la ventana desde 25 px y la agranda hasta donde el contenido ya no se puede apretar más. En una PC funciona porque casi todas las extensiones ponen un ancho fijo. Pero varias lo quitan a propósito cuando detectan Android, porque ahí esperan el ancho del teléfono: User-Agent Switcher pasa de 600 px a "sin ancho" y Ghostery de 375 px a "automático". Medidas desde 25 px, quedan en una tira.

**Arreglo** (`kiwi-popups-de-extensiones-a-la-medida.patch`):

| Página de la extensión | Cómo queda |
|---|---|
| Se estira (sin ancho propio) | Ocupa el ancho del teléfono menos 8 dp por lado, hasta 400 dp en tabletas |
| Con ancho propio que cabe | Conserva su ancho, sin espacio en blanco al lado |
| Más ancha que la pantalla | Se achica hasta caber, como al alejar el zoom, con un mínimo de 60 %. Si aún no cabe, se desplaza |

- **El espacio disponible** sale de la ventana real del navegador y del botón del que cuelga el menú. Antes salía de la pantalla completa con medidas fijas. Vale también en horizontal, en pantalla dividida, en ventanas flotantes y con la barra de direcciones abajo.
- **El alto** en teléfonos llega hasta donde alcance la pantalla, sin el tope de 600 de escritorio. En tabletas ese tope sigue.
- **El zoom** es el temporal que Chromium ya usa en los popups: no cambia el de las demás páginas de la extensión.
- La parte de ventanas que estaba en `kiwi-barra-y-ventanas-adaptables` pasó a este parche. Ese se queda solo con la barra.

**Resultados** en una pantalla de 411 dp, como la del S10 (ancho de la ventana en dp):

| Extensión | r6 | Ahora |
|---|---|---|
| User-Agent Switcher and Manager | 170, cortada abajo | 395, completa |
| Ghostery | 172 | 395 |
| Bitwarden | 379 de 480, cortada | 395, al 82 % |
| Wappalyzer | 379 de 496, cortada | 395, al 80 % |
| Google Translate | 379 de 420, cortada | 395, al 94 % |
| Privacy Badger | 379 de 430, cortada | 395, al 92 % |
| Image Downloader | 379 de 640, cortada | 395, al 62 % |
| Tampermonkey | 316 | 395 |
| Kiwi NXT DevKit y Kiwi NXT Tienda | 280 | 395 |
| Dark Reader, AdGuard, Violentmonkey, Stylus, SponsorBlock | su ancho propio | igual |

**Verificado:**
1. Los 33 parches entran limpios en Chromium 158.0.8127.88.
2. El fallo se reprodujo en Chromium de escritorio con puntero táctil e identificación de Android. La medida simulada de la r6 (170×600) es la misma de la captura del S10.
3. Las medidas de "Ahora" salen de aplicar la regla nueva a las extensiones reales, con el motor de Chromium acomodando cada página. Es una simulación de la regla, no el navegador compilado.
4. Los archivos de C++ y Java del parche compilan enteros contra versiones mínimas de las clases de Chromium. Con ellas, el cálculo del zoom pasó 1254 combinaciones de pantalla, densidad y ancho, y la medida de la página 18 casos.

**Sin probar:** en el navegador compilado. Qué mirar en el próximo APK:
1. User-Agent Switcher, Ghostery y Bitwarden en vertical y en horizontal.
2. Una extensión ancha que cambie de página dentro de su ventana (Bitwarden al iniciar sesión).
3. Escribir en un campo de la ventana con el teclado abierto.
4. En pantalla dividida.

### 10.51 El repositorio, en inglés (24 dic 2026)

El usuario quiere que quien busca un reemplazo de Kiwi Browser encuentre el proyecto, y pidió que el idioma principal del repositorio sea el inglés.

- **README:** `README.md` ahora está en inglés y el español pasó a `README.es.md`, con un enlace entre los dos arriba. `README.en.md` ya no existe.
- **Primera frase:** los dos empiezan diciendo que Kiwi NXT es la continuación no oficial de Kiwi Browser, con enlace directo a [`kiwibrowser/src.next`](https://github.com/kiwibrowser/src.next). El enlace también quedó en los créditos.
- **Cómo aportar:** `CONTRIBUTING.md` en inglés y `CONTRIBUTING.es.md` en español.
- **Siguen en español:** `docs/`, `tutoriales/` y los scripts. Las notas de las releases y la vista social cambiaron después (10.52).

### 10.52 Notas de las releases en 2 idiomas, vista social en inglés y README con la r7 (24 dic 2026)

El usuario pidió las notas de las releases primero en inglés y luego en español, la vista social en inglés y el README al día con la r7, que ya es la versión estable.

- **Notas:** "Publicar en Releases" escribe las dos partes completas y pide el texto de qué cambió en 2 casillas, una por idioma. Si falta una, publica igual, avisa y esa parte manda a leer la otra. El título va en inglés ("test version" en las de prueba).
- **No tocar:** la fila "Certificado SHA-256" de la parte en español. Con ella el flujo encuentra la firma de la release anterior y reconoce sus propios borradores.
- **Vista social:** `social()` en `marca/repositorio.js` usa los textos en inglés. Se sube a mano en Settings > General > Social preview.
- **README:** en los dos idiomas ya no separa lo de la r6 como versión de prueba. Todo está en la r7.
- **Verificado:** `pruebas/publicar.sh`, 85 comprobaciones; entre las nuevas, que las notas en 2 idiomas sirvan de release anterior en la siguiente publicación.

### 10.53 Paso a Chromium 159 sin esperar a la base (24 dic 2026)

Google publicó en diciembre cientos de arreglos de seguridad que la 158.0.8127.88 no tiene, y ungoogled-chromium-android todavía no saca su versión 159. El usuario aprobó un plan (`docs/PLAN-CHROMIUM-159.md`) para pasar el código por nuestra cuenta. Este apartado cubre sus etapas 1 a 3. **Aún no hay APK de la 159.**

**Cómo funciona:**
1. `config.env` separa 2 cosas que antes eran una: la versión de la base (`UCA_TAG`) y la de Chromium (`KN_CHROMIUM` y `KN_UGC`).
2. `patches/adelanto/158.0.8127.88-1/` guarda los parches de la base adaptados a la 159, con los mismos nombres. `quitar.list` dice cuáles ya no hacen falta.
3. `scripts/01-preparar.sh` los pone en lugar de los originales y anota en `.build_config` de qué base salieron. El LEEME del APK y las notas de la release dicen las 2 versiones.
4. Todo eso va atado a esa versión de la base. Cuando publiquen otra y se cambie `UCA_TAG`, se apaga solo.

**Parches:** de los 18 que chocaban, 17 se adaptaron y 1 se quitó, porque ungoogled-chromium 159 ya lo trae. Otros 9 entraban con ajuste automático: se revisaron uno por uno y se volvieron a generar.

**Fallas encontradas antes de compilar**, al generar los archivos de compilación con el código real de la 159:

| Falla | Arreglo |
|---|---|
| `build.sh` crea un archivo vacío en una carpeta que la 159 ya no trae, y ahí se detenía | Solo lo crea si existe la carpeta |
| La 159 quitó el argumento `android_override_version_name` y `build.sh` lo seguía pasando | Solo lo pasa si existe. La versión del APK sale del código de Chromium |

**Proxy de las extensiones** (`kiwi-proxy-de-extensiones`): el parche de `chrome://proxy` de la base hacía que el navegador leyera el proxy del estado local, y `chrome.proxy` lo guarda en el perfil. Lo que pedía una extensión de proxy o VPN no tenía efecto. Ahora manda la extensión y, si no hay, lo que pongas en `chrome://proxy`. La solución está adaptada de Kromite (GPL-2.0-or-later), con el crédito en el parche.

**Kiwi NXT Tienda 0.2.0:** botón **Buscar actualizaciones**. De Helium se descartó que el navegador actualice las extensiones solo: el usuario prefiere que nada consulte a las tiendas sin que lo pida. El botón le pregunta a cada tienda por las extensiones que vinieron de ella, sin decirle la versión instalada, y abre la ficha para actualizar. Opera no contesta por ID en su dirección de actualizaciones (da 404), así que se pasa por su ficha: `/extensions/details/app_id/<id>/` lleva a la que toca.

**Líneas de versiones:** el usuario notó que uBlock Origin salía como 2026.1220.78.0 en Edge y 1.78.0 en Opera. Es la misma: el paquete de Edge trae la fecha en `version` y "1.78.0" en `version_name`. Ahora la Tienda compara dentro de la misma línea y enseña la versión de siempre. La lee de la ficha de Edge (6 KB), solo cuando el número va por fecha. Si no hay forma de saberla, avisa y manda a la ficha en vez de ofrecer la actualización. Y si es otra copia de una extensión incluida, prevalece la que ya trae Kiwi NXT si es igual o más nueva (hoy, uBlock Origin 1.78.2, de GitHub).

**Política de seguridad:** `SECURITY.md`, en inglés y español. Falta que el usuario active los reportes privados en Settings > Security.

**Verificado:**
1. `scripts/06-probar-version.sh`: los parches de la base (94) y de Kiwi NXT (34) entran en la 159.0.8154.112, y 6 CSS pasan el revisor de Chromium.
2. Con el código real de la 159 y todos los parches puestos: se generan los archivos de compilación (92,259 objetivos) y no falta ninguno de los que pide el APK.
3. **Todo el Java de la app compila** con los parches puestos: los 865 módulos con código fuente que entran al APK, sin errores.
4. **R8 no encuentra clases faltantes.** Es el paso que revisa la app completa y donde se nota si algo todavía usa los servicios de Google. Se corrió obligándolo a mirar todo el código. Solo echó de menos lo que se genera al final (recursos y conexión con C++), que no se construyó aquí, y una clase interna de Android que Chromium no usa en el navegador.
5. **Los 207 archivos de C++ que tocan los parches compilan** para arm64, sin errores ni avisos. Entre ellos, los del proxy.
6. `pruebas/correr.sh` completo: 208 comprobaciones de las extensiones y las de los scripts. **Buscar actualizaciones** también se probó contra las 3 tiendas reales.

**Sin probar:** el resto del C++ (no lo cambiamos, pero parte de él usa archivos que sí), la unión final de todo y el navegador en un teléfono. Qué mirar en el próximo APK: la lista de la sección 8 del plan y, en Kiwi NXT Tienda, actualizar una extensión de cada tienda.

### 10.54 Perfil de velocidad y sin realidad virtual ni aumentada (24 dic 2026)

Dos cambios que el usuario aprobó antes de compilar la 159, porque agregarlos después obligaría a compilar casi todo otra vez.

**Perfil de velocidad de Google (solo arm64).** ungoogled-chromium apaga la optimización guiada por uso real (PGO) y con ella el orden de funciones. `flags/kiwi-next-arm64.gn` las enciende con los archivos que ya vienen en la descarga de Chromium. El perfil es un archivo de datos: se usa al compilar, no va dentro del APK y no agrega conexiones. `06-probar-version.sh` ahora avisa si una versión nueva de Chromium lo cambia de lugar.

**Sin realidad virtual ni aumentada.** El usuario pidió dejar fuera estas librerías por depender de Google. Son 2 partes:

1. `flags/kiwi-next.gn` apaga `enable_vr`, `enable_arcore` y `enable_openxr`.
2. El parche `kiwi-sin-realidad-aumentada` quita el módulo de Android XR. Chromium lo incluye siempre, sin mirar esas opciones, y con él llegan 5 librerías ya compiladas de ARCore, Impress y OpenXR (20 MB en el `-smallinstall`). Con solo las opciones apagadas, seguían entrando.

Las páginas que pregunten por un visor reciben que no hay ninguno. En un visor Android XR, el navegador se abre como en cualquier pantalla. Para devolver la realidad virtual basta con borrar las 3 líneas de `flags/kiwi-next.gn`.

**Verificado con el código real de la 159:**

| Qué | Antes | Ahora |
|---|---|---|
| Clases de ARCore y Android XR dentro del APK | 462 | 0 |
| Librerías ya compiladas de AR y VR | 5 | 0 |
| Permisos distintos | 52 | 50 (salen `HAND_TRACKING` y `SCENE_UNDERSTANDING_FINE`) |
| Código Java final | 11.2 MB | 10.9 MB |

1. Todo el Java, los recursos y los manifiestos se construyen sin fallas, y R8 pasa en el APK y en el bundle, sin clases faltantes.
2. 49 archivos de C++ compilan sin errores ni avisos con los 2 cambios juntos: los que dependen de la realidad virtual y los que tocan los parches de Kiwi NXT.
3. El orden de funciones llega a las opciones de enlace de `libchrome.so`.
4. Al usar el perfil, Chromium separa las piezas de WebView en un grupo propio. Se revisó que el APK no use ninguna, así que no se compila nada dos veces: son 177 archivos menos que antes.
5. `06-probar-version.sh` y `pruebas/correr.sh` pasan.

Queda el código de WebXR que vive dentro del motor (Blink). Es código abierto de Chromium, no usa servicios de Google y sin las librerías no tiene con qué conectarse.

**Sin probar:** la unión final con el orden de funciones, el APK y la velocidad en un teléfono.

### 10.55 Confianza de la compilación 159 (24 dic 2026)

El usuario pidió, antes de abrir el pull request, saber cómo se aplican los parches, qué tenemos y qué no frente a otros navegadores, y qué tan probable es que la 159 compile. La respuesta completa está en `docs/PLAN-CHROMIUM-159.md`, sección 12. Aquí queda cómo se midió.

**Compilar más C++ con la configuración final.** 1,707 de los 39,324 archivos de Kiwi NXT, sin una sola falla. Se eligieron por riesgo:

1. Los 445 que toca cualquier parche, contando los de ungoogled-chromium y los de la base.
2. Los 207 archivos nuevos de la 159.
3. Los 69 que usan el código de realidad virtual, ahora apagado.
4. Los 489 que mencionan funciones definidas en archivos que no entran a la compilación.
5. Todo lo de empresas y Safe Browsing, y una muestra al azar.

**Buscar funciones que falten en la unión final.** No hay disco para unir `libchrome.so` aquí, así que se cruzó lo que pide cada archivo compilado con lo que está definido. De 34,883 funciones pedidas, 23 parecían definidas solo en archivos que no entran. Se revisaron todas: o el buscador se equivocó, o nadie las llama y se eliminan. Otras 1,429 no se encontraron por su nombre: son sobre todo archivos que se generan al compilar, y ninguna apunta a código que quede fuera. Los registros de la compilación 14 confirman que los mismos archivos estaban en la 158, que sí se unió.

**El perfil de velocidad cambia qué se elimina.** Se hizo una unión de prueba con 4 archivos y las opciones reales, con perfil y sin él. Sin perfil, `ContentAnalysisDelegate` (análisis de archivos para empresas) desaparece, porque la base lo apaga con un `return false`. Con el perfil se queda, porque el enlazador ya no copia esa función a los lugares que se usan poco. No agrega conexiones: sigue apagado. Todo lo que necesita está definido en la compilación.

**La preparación en GitHub.** Se corrieron aquí los pasos que cambian con la versión: `update_npm_deps` con las dependencias de la 159 termina bien, y los perfiles que se descargan aparte existen.

**Un dato corregido.** La base trae 2 parches para la pila de llamadas separada (*shadow call stack*), pero la opción está apagada. Lo que sí recibe el compilador es `-fstack-protector-strong`, `-ftrivial-auto-var-init=zero`, `-fstack-clash-protection` y `-mbranch-protection=standard`.

**Sin probar:** la unión completa, el resto del C++ y el APK en un teléfono.

### 10.56 Un arreglo no llegaba al servidor (24 dic 2026)

El usuario pidió compilar la 159 en UpCloud, que tarda unas 2 horas, y mandar los errores que salgan. Al revisar ese camino aparecieron 3 fallas que lo impedían.

**Qué pasaba**

1. `compilar-todo.sh` reanudaba el código anterior aunque subieras un proyecto corregido. GitHub sí cambia los parches al continuar; el servidor nunca lo hizo.
2. Si la compilación fallaba, la pantalla de `tmux` quedaba abierta esperando un Enter. `1-subir-y-compilar.bat` la tomaba por una compilación en marcha y no subía nada.
3. Con los APK ya hechos, decía LISTO sin compilar, aunque el proyecto fuera otro.

**Qué cambió**

- **`scripts/kn-actualizar-arbol.sh`** (antes en `.github/scripts/`) lo usan ahora GitHub y el servidor. Antes solo cambiaba parches de Kiwi. Ahora también los de la base y las flags (corrige `args.gn`). Si no puede, deja cada archivo como estaba y pide empezar de cero. En el servidor eso pasa solo.
- **Todos los errores en una vuelta:** en el servidor, `ninja` no se detiene en la primera falla. Sigue hasta juntar 200 (`KN_NINJA_K`). En GitHub no cambia, porque ahí cada tramo tiene un límite de tiempo.
- **`servidor/errores.py`** arma `kiwi-next-errores.txt`: en qué parte se detuvo, cuánto llevaba, los errores agrupados y qué parche toca cada archivo. En la unión final busca qué parche nombra la función que falta. Quita la contraseña de la llave. `windows/4-bajar-errores.bat` lo baja con doble clic.
- **`1-subir-y-compilar.bat`** comprueba si de verdad se está compilando. Si la pantalla quedó abierta pero ya terminó, la cierra y sube el proyecto.
- **Los APK de antes** pasan a `/root/apk-anteriores` al compilar otra vez.

**Cómo se probó**

- Con los archivos reales de la 159 que tocan los parches (1,570). Se alteró cada uno de los 129 parches de la base y de Kiwi, se puso el cambio sobre el árbol y se deshizo. En 14 no había nada que alterar. De los otros 115, 103 entraron y al deshacerlos el árbol quedó idéntico. Con un cambio en un solo archivo de los 12 restantes, entraron 64 de 68.
- Los que no entran son de 2 clases: otro parche depende de la línea que cambió, o la base le cambió un dominio de Google al archivo después de poner los parches.
- `build.sh --resume` de la base aceptó el árbol antes del arreglo y después, con 2 parches y una flag distintos.
- El informe, con fallas del `ninja` que trae Chromium.
- La detección de la pantalla, con `tmux` real.
- 74 comprobaciones nuevas en `pruebas/` (`arbol`, `errores` y `servidor`).

**Corregido después de fusionar el pull request 47:** la corrida 15 de GitHub empezó con los scripts anteriores. Al continuarla con los nuevos, el script pedía empezar de cero, porque `build.sh` cambió al agregar `KN_NINJA_K`. Esa opción solo cambia cómo se llama a `ninja`, así que ahora también reconoce esos árboles. Se probó con una copia preparada igual que la corrida 15 y un parche de Kiwi alterado: sigue desde lo compilado.

**Sin probar:** los `.bat` en Windows, un servidor real con la 159 y que `ninja` recompile solo lo necesario después de un arreglo.

### 10.57 DevKit 0.2.0: tema oscuro, interfaz formal y tamaños por pantalla (25 dic 2026)

El modo oscuro y la interfaz formal del DevKit estaban pendientes. La extensión se preparó en otra sesión (Claude Duet). Osmin la probó en su teléfono y pidió el pull request.

**Qué cambió**

- Tema Sistema, Claro u Oscuro, desde el menú y desde la pestaña del DevKit. La elección se conserva y la comparten los dos.
- Colores y medidas juntos en `tema.css`, cabecera nueva con versión y ajustes, y vistas para pantallas chicas, plegables, teléfono acostado y tablet.
- Los permisos y el código de los paneles no cambian. El detalle está en `docs/PLAN-DEVKIT-0.2.0.md`.

**Cómo llegó al repositorio**

El diff de la otra sesión no llegó. Se usó el `.zip` 0.2.0 que mandó Osmin, sin cambiarle nada (sha256 `481c571b4a64356eec695ed8c293c2fe5fb6cf141c064770e09780668e5fff3b`). El `.zip` no trae pruebas ni documentos, así que `pruebas/devkit/tema.js`, `docs/PLAN-DEVKIT-0.2.0.md` y esta nota se escribieron después, a partir del código.

**Cómo se probó**

- `pruebas/correr.sh devkit` en Chromium 159.0.8154.112 de escritorio: 228 comprobaciones, 20 de ellas nuevas. Las nuevas revisan que el tema se comparta y se conserve, el contraste de los textos y que ningún panel se salga a lo ancho en 5 tamaños.
- `scripts/06-probar-version.sh`: todos los parches entran en Chromium 159.0.8154.112.

**Un ajuste a la prueba en el PR 54**

En GitHub (Chromium 153) falló el tamaño de los botones del tema: medían 40 px y se piden 44. La extensión estaba bien. Hasta Chromium 158, la pantalla táctil que simula Playwright se pierde al abrir una página de extensión, y se medía como en una PC. En la 159 ya no pasa, por eso aquí no se vio. `tema.js` ahora vuelve a pedir la pantalla táctil y comprueba que esté puesta: 229 comprobaciones en total. Con una copia del DevKit sin los botones grandes, la prueba falla como debe.

**Sin probar:** la 0.2.0 incluida dentro de un APK. Falta compilarlo.

### 10.58 DevKit 0.2.1: paneles rediseñados (25 dic 2026)

Osmin esperaba de la 0.2.0 una interfaz más limpia. Al compararla con la 0.1.7 se vio que solo habían cambiado los colores y el encabezado, que además ocupaba más lugar. Los paneles eran los mismos. Pidió el rediseño.

**Qué cambió**

- Encabezado y secciones en un solo bloque. En 412 x 915, la primera petición de Red pasó de estar a 516 px de arriba a 239 px.
- Red: una barra con recargar, limpiar, filtro, velocidad y opciones. Los menús se abren encima de la lista.
- Aplicación: cookies y almacenamiento en filas que se abren al tocarlas, con un botón nuevo para copiar el valor.
- Fuentes y Rendimiento: menos renglones de botones y menos cajas.
- Los permisos no cambian. El detalle está en `docs/PLAN-DEVKIT-0.2.1.md`.

**Qué se encontró de paso**

En el tema claro, los comentarios y los números del código tenían un contraste de 4.44 y 4.25. El mínimo para leer bien es 4.5. Se oscurecieron esos dos y el de atributos y propiedades, que estaba en 4.48. También el texto de la pestaña elegida, en 4.2.

**Cómo se probó**

- `pruebas/devkit/diseno.js`, 27 comprobaciones nuevas: dónde empieza la lista, los menús, los avisos, las filas, el tamaño de los botones con el dedo y el contraste de cada texto visible en los dos temas.
- Con 4 copias dañadas a propósito (menús que no se cierran, botones chicos, filas que se cierran al guardar y el botón de confirmar cortado), la prueba falla en las 4.
- Las pruebas de antes se ajustaron solo en los pasos: abrir el menú de opciones o la fila antes de tocar lo que ahora está adentro. Comprueban lo mismo.
- `pruebas/correr.sh`: 534 comprobaciones, 256 de ellas del DevKit, en Chromium 158.0.8127.88 de escritorio.
- `scripts/06-probar-version.sh`: todos los parches entran en Chromium 159.0.8154.112.
- Revisión a ojo en 320 x 640, 412 x 915, 915 x 412 y 1280 x 800, claro y oscuro.

**Un ajuste en el PR 55**

En GitHub falló el ancho de la pestaña "JS": 36 px con la letra de ese equipo, que es más angosta que la de aquí. La letra de cada teléfono también cambia, así que las pestañas chicas ahora tienen un ancho mínimo de 44 px. La prueba pide ese ancho en todos los botones, y se corrió con dos letras distintas.

**Sin probar:** la 0.2.1 en un teléfono y dentro de un APK. La corrida 16 de la 159 lleva la 0.1.7, porque empezó antes.

### 10.59 Extensiones sin fijar y dos textos más claros (25 dic 2026)

Osmin instaló Kiwi NXT desde cero y todas las extensiones venían fijadas en la barra. Al apagar "Fijar en la barra de herramientas", en lugar del icono de extensiones salía la primera extensión fijada (el DevKit, luego la Tienda). Había que desfijarlas una por una. Pidió que vengan sin fijar y, si se podía, quitar esa opción en Android. Aprobó el plan antes de escribir el código.

**Causa**

Chromium trae encendida la función `ExtensionsPinnedByDefault`, igual en la 158 y en la 159: cada extensión que se instala queda fijada. El interruptor del menú de extensiones es otra cosa, solo muestra u oculta el icono de ese menú.

**Qué cambió**

- `kiwi-sin-fijar-extensiones.patch` (4 archivos): en Android ninguna extensión queda fijada, ni al instalarla ni a mano, en teléfonos y en tabletas. Quita "Fijar" del menú de cada extensión y su interruptor de `chrome://extensions`. Quien ya tenía extensiones fijadas también las ve sin fijar: la lista guardada se ignora, no se borra.
- El interruptor del icono del menú de extensiones se queda, encendido de fábrica.
- Dos textos nuevos, en la lista `TEXTOS` de `scripts/kn-marca-textos.py`:

| Antes | Español | Inglés |
|---|---|---|
| Fijar en la barra de herramientas | Mostrar el icono de extensiones en la barra | Show extensions icon in toolbar |
| No se permiten las extensiones en chrome-native://ne... | No se permiten las extensiones en esta página | Extensions are not allowed on this page |

- `kiwi-textos-del-menu-de-extensiones.patch`: el texto del interruptor puede usar 2 líneas. La frase en español no cabe en una en teléfonos angostos y se cortaba con puntos.

**Qué se aprendió de las traducciones**

Chromium no traduce solo. Cada texto trae sus 81 traducciones guardadas, ligadas a una huella de la frase en inglés. Si un parche cambia la frase en inglés, los demás idiomas pierden la suya y muestran inglés. Por eso el cambio va en el script, que calcula la huella nueva. Los demás idiomas conservan su traducción en el primer texto, y en el segundo usan otra que Chromium ya trae, "en este sitio". El inglés de Android usa muchas veces la variante `en-GB`, así que también se cambió.

**Cómo se probó**

- El error se reprodujo en Chromium 159.0.8154.112 de escritorio: una extensión recién instalada queda fijada sola, y con la función apagada no.
- El script, con los 2 archivos de textos y los 162 de traducciones reales de la 159: ningún idioma pierde textos, la segunda pasada no cambia nada, y el resultado es idéntico si el árbol ya tenía puesto el nombre Kiwi NXT (el caso de continuar una compilación). `grit`, la herramienta de Chromium que arma los textos, los lee sin errores.
- `scripts/06-probar-version.sh`: todos los parches entran en Chromium 159.0.8154.112.
- `pruebas/correr.sh`, las 10 pruebas de los scripts: todas pasan. Las del DevKit no se corrieron, porque no se tocó.

**Efecto secundario:** una extensión que pregunte si está fijada (`chrome.action.getUserSettings()`) siempre recibe que no.

**Sin probar:** compilar el código nuevo y verlo en un APK. La corrida 16 empezó antes y no lo lleva. Al publicar un APK con este cambio, rehacer `docs/capturas/nav-extensiones.webp`, que muestra los alfileres, y quitar de los README "aunque no esté fijada en la barra".

### 10.60 La corrida 16 falló en la unión de `libchrome.so` (25 dic 2026)

La primera compilación de la 159 (`51672916583`) se detuvo en el paso 19,609 de 19,619 del tramo 3, después de compilar todo el C++, el Java y los recursos. Osmin pidió el parche.

**El error**

`undefined symbol: HandleOnPerformingDrop`, llamado desde `chrome_web_contents_view_delegate_android.cc`. Fue el único símbolo que faltó.

**Causa**

`HandleOnPerformingDrop` se usa al soltar texto, enlaces o archivos arrastrados sobre una página: los revisa con Safe Browsing para empresas y los entrega. ungoogled-chromium saca de la compilación el archivo que la define (`chrome_web_contents_view_handle_drop.cc`) y corrige las llamadas de Windows, Linux y Mac. En la 158 Android no la usaba. La 159 agregó la llamada en Android, y ungoogled-chromium 159 no la corrige porque no compila para Android.

Los parches entraban y el archivo compilaba sin errores, porque la función sí está declarada. Solo la unión final descubre que no está su código.

**Qué cambió**

- `kiwi-soltar-sin-safe-browsing.patch` (1 archivo, 1 línea de código): Android entrega a la página lo que se suelta, sin revisión. Es lo mismo que hace ungoogled-chromium en Windows, Linux y Mac, lo que hacía la 158 en Android y lo que hace el código original cuando no hay revisión para empresas.
- No se regresó el archivo a la compilación porque trae dependencias de Gemini en Chrome (`glic`) y de Safe Browsing.

**Cómo se probó**

- `scripts/06-probar-version.sh`: todos los parches entran en Chromium 159.0.8154.112.
- La línea nueva es igual a la de `content/public/browser/web_contents_view_delegate.cc`, que ya compiló en esa misma corrida.
- `kn-actualizar-arbol.sh` sobre una copia de los 718 archivos que tocan los parches, armada con los de la corrida 16 (`07cefea`): acepta el árbol, cambia 7 archivos y queda idéntico a hacerlo de cero.
- `pruebas/correr.sh arbol errores servidor tramo`: todas pasan.

**Sin probar:** la unión final. No cabe aquí, así que solo la confirma la compilación.

**Cómo se continúa:** **Run workflow** en `claude/aportes`, con `51672916583` en `continuar_run`. El avance guardado vence el 28 de diciembre a las 5:33 de la mañana, hora de El Salvador. En un servidor rentado, el `main` anterior a este parche da el mismo error.

**Un ajuste a una prueba en el PR 57**

En GitHub falló una comprobación de `pruebas/devkit/diseno.js`, que este cambio no toca: en 320 x 640 la primera petición estaba a 272 px y se piden 250 o menos. La prueba dependía de la velocidad de la máquina. Si la página de prueba tarda 100 ms o más, los tiempos "DOM" y "Carga" tienen 3 cifras y, con la letra ancha de ese equipo (DejaVu Sans), el resumen pasa a 2 renglones. Se reprodujo aquí con esa letra y una página 200 ms más lenta: daba los mismos 272 px. Ahora la prueba fija esos 2 tiempos antes de medir, y pasa también en ese caso. El DevKit no cambió. En un teléfono de 320 px con una letra así de ancha, el resumen puede ocupar 2 renglones.

### 10.61 Tres cambios tomados de Helium y el zip de la Tienda (25 dic 2026)

**La 159 ya compiló.** La corrida 17 (`51829720599`) continuó la 16 con el parche de la sección 10.60 y terminó bien en 40 minutos. Entregó `KiwiNXT-arm64`, que falta probar en un teléfono. No lleva los cambios de esta sección.

Osmin pidió los tres parches de [Helium](https://github.com/imputnet/helium) que más convienen en Android, revisados antes de subirlos.

| Parche | Qué cambia | De dónde viene |
|---|---|---|
| `kiwi-depurar-pagina-cerrada` | `Page.enable` revisa si la página todavía existe. Antes el navegador se cerraba | Chromium, cambio 8901102 |
| `kiwi-guardar-sin-contar-espacio` | Una extensión con espacio ilimitado guarda sin que se lea antes todo lo que tenía. Las que tienen límite se revisan igual | Chromium, cambio 8880196, escrito por el equipo de Helium |
| `kiwi-eventos-sin-tarea-de-estadistica` | Ya no se programa una tarea a 5 minutos por cada evento. Solo anotaba estadísticas que aquí no se envían | Helium |

**Qué esperar**

- El primero es un caso raro. El DevKit usa ese comando, pero solo en pestañas y marcos abiertos. Es la parte de `Page.enable`: el arreglo original de Chromium protege también otros comandos.
- El segundo es el más útil. Helium midió unos 200 ms menos en un bloqueador con unos 30 MB guardados, en computadora. No se ha medido en un teléfono.
- El tercero ahorra poco. Los avisos de bloqueo de uBlock Origin van por otro camino y nunca programaron esa tarea.

**Cuándo se quitan:** los dos primeros entraron a Chromium después de que se separó la 160, así que vienen incluidos desde la 161. Al pasar a esa versión hay que borrar sus parches.

**El zip de la Tienda:** `extensiones/kiwi-tienda.zip` seguía en la 0.1.1, aunque la carpeta y el navegador ya tenían la 0.2.0. Solo afectaba a quien bajara el zip a mano. Se rehízo desde la carpeta y el comando quedó en `extensiones/README.md`.

**Cómo se probó**

- `scripts/06-probar-version.sh`: todos los parches entran en Chromium 159.0.8154.112, los tres nuevos sin ajustes.
- Los 4 archivos de C++ que cambian compilan para arm64 con las opciones de Kiwi NXT, sin errores ni avisos. Los originales también se compilaron, como control.
- `pruebas/correr.sh`, las 10 pruebas de los scripts: todas pasan. Las del DevKit no se corrieron, porque no se tocó.
- El zip de la Tienda es igual a su carpeta y abre en Chromium como 0.2.0, sin errores.

**Sin probar:** la compilación completa y el efecto en un teléfono.

**Cómo se compila sin empezar de cero:** **Run workflow** en `claude/aportes`, con `51829720599` en `continuar_run`. El árbol terminado vence el 28 de diciembre a la 1:10 de la tarde, hora de El Salvador.

### 10.62 Interfaz limpia, etapa 1, y menos consumo (25 dic 2026)

Osmin pidió una interfaz más sencilla, con ideas de [Helium](https://github.com/imputnet/helium), y aprobó un plan de 3 etapas (`docs/PLAN-CHROMIUM-159.md`, sección 9.2). Esta es la primera.

**Helium no trae interfaz para Android.** Sus 122 parches de interfaz cambian la versión de computadora, que usa otro código. De ahí se toman las ideas. Chromium 159 ya trae para Android una barra inferior de botones, apagada, y con eso se armó la interfaz limpia.

| Parche | Qué cambia | De dónde viene |
|---|---|---|
| `kiwi-interfaz-limpia` | Interruptor **Interfaz limpia** en Ajustes > Apariencia, **apagado de fábrica**. Arriba queda solo el nombre del sitio, y los botones de inicio, nueva pestaña, pestañas y menú bajan a una barra inferior. Las extensiones se quedan arriba | Barra inferior de Chromium 159 |
| `kiwi-ahorro-de-memoria` | Con la memoria casi llena, descarga hasta 2 pestañas de fondo, las que llevan más tiempo sin usarse. Siguen en la lista y se recargan al abrirlas | Función de Chromium 159, apagada de fábrica |
| `kiwi-sin-medidor-interno` | Ya no se mide el rendimiento interno del navegador para Google | Helium |
| `kiwi-sin-pagos-web` | Los sitios ya no pueden abrir la ventana de pago del navegador ni registrar aplicaciones de pago | Helium |
| `kiwi-sin-accesos-especiales` | Los sitios ya no pueden pedir el código que llega por SMS, un correo verificado ni una identificación digital | Helium |

**Lo que se pierde, para que no sorprenda**

- El pago integrado del navegador. Los sitios muestran su formulario normal, y el autocompletado de tarjetas sigue.
- El código del SMS se escribe a mano.

**Qué esperar del ahorro**

- **Memoria:** es el cambio más útil en teléfonos de 3 a 6 GB. Solo actúa cuando a Android ya casi no le queda memoria de intercambio ni caché. No toca la pestaña abierta ni las que tienen sonido, un formulario a medio llenar, un PDF, un video flotante o la cámara. Conserva por lo menos 2 pestañas cargadas.
- **Medidor:** ahorra poco. Chromium cree que una compilación sin la marca de Google es de prueba y lo enciende siempre en los teléfonos de 64 bits: 30 segundos cada 25 minutos.

**Decisiones**

- Con el interruptor apagado, la barra de arriba, el menú y los ajustes quedan como estaban. Se revisó cada lugar del código que lee la función: todos pasan por el interruptor.
- Se quitaron los avisos con los que Chromium presenta la barra, y los ajustes de barra de direcciones y página principal no cambian de lugar.
- La barra solo existe en teléfonos. En tabletas de 600 dp o más el interruptor no aparece.

**Cómo se probó**

- `scripts/06-probar-version.sh`: todos los parches entran en Chromium 159.0.8154.112, los 5 nuevos sin ajustes.
- Los 5 archivos de C++ que cambian, y el de la barra que usa uno de ellos, compilan para arm64 con las opciones de Kiwi NXT, sin errores ni avisos. Como control, un error puesto a propósito sí detiene la compilación.
- La clase de Java que cambia compila con las revisiones de Google, y dentro del resultado se leyeron los valores nuevos.
- Los textos se generaron con la herramienta de Chromium: "Interfaz limpia" sale en español y "Clean interface" en inglés.
- La lista de funciones del motor de páginas se generó de nuevo: solo cambian las 2 de identificación digital, y el archivo que lee el resto del motor queda idéntico. Por eso no hay que recompilar el motor entero.
- `scripts/kn-actualizar-arbol.sh` sobre un árbol con parches anteriores: lo acepta, y los archivos de estos 5 parches quedan como al aplicarlos de cero.
- `pruebas/correr.sh`: 534 pruebas, todas pasan. `shellcheck` sin avisos y 150 enlaces sin fallas.

**Sin probar:** la compilación completa y cómo se ve la barra en un teléfono. Se intentó con un Android 10 emulado, pero va tan lento en esta máquina que el propio Android se reinicia antes de terminar de arrancar.

**Cómo ver la barra antes de compilar:** la `v159.0.8154.112-r1` ya trae la barra de Chromium.

1. Abre `chrome://flags/#android-bottom-bar`.
2. Elige **Enabled - 1A with show domain only**.
3. Cierra y abre el navegador 2 veces, porque el cambio se lee al segundo arranque.
4. Fija una extensión y revisa que su icono, el nombre del sitio y los botones de abajo no se encimen.
5. Para quitarla, regresa la opción a **Default**.

**Cómo se compila sin empezar de cero:** igual que en la sección 10.61, con `51829720599` en `continuar_run` antes del 28 de diciembre a la 1:10 de la tarde, hora de El Salvador.

### 10.63 Interfaz limpia, etapa 2: botones, pastilla y negro puro (25 dic 2026)

Osmin aprobó la etapa 2 del plan (`docs/PLAN-CHROMIUM-159.md`, sección 9.2) y fijó una regla: el navegador arranca con la interfaz clásica de Kiwi, y todo lo nuevo se enciende en Ajustes. Los 3 cambios vienen apagados de fábrica.

| Parche | Dónde se enciende | Qué hace |
|---|---|---|
| `kiwi-personalizar-barra` | Apariencia > **Botones de la barra inferior**. Aparece al encender la interfaz limpia | Oculta la página de inicio o la pestaña nueva y agrega un botón extra: marcadores, historial, descargas, compartir, buscar en la página, incógnito o recargar. Las pestañas y el menú siempre se quedan. Cambia al momento, sin reiniciar |
| `kiwi-pildora-al-leer` | Apariencia > **Nombre del sitio al leer** | Cuando las barras se esconden al bajar, deja abajo una pastilla con el candado y el nombre del sitio. Al tocarla vuelven las barras. Sirve con la interfaz clásica y con la limpia |
| `kiwi-tema-negro` | Apariencia > Tema > **Negro puro**. Solo con el tema oscuro | Negro en vez de gris en la barra, el selector de pestañas y los ajustes. Los menús quedan en un gris casi negro, para que se distingan |

**De dónde sale el código:** es propio, sobre piezas que Chromium 159 ya trae. De Bare y de Helium no hay código en las etapas 1 y 2 de la interfaz. Chromium anuncia una barra mínima propia (`ClankOmniboxMinimization`), pero solo está el nombre, sin nada detrás.

**Límites**

- El negro puro no cambia las páginas web, las páginas `chrome://` ni las pestañas de incógnito.
- La pastilla tapa un pedazo de la página, abajo y al centro. Se esconde en videos a pantalla completa, con el teclado abierto y en el selector de pestañas. Con "Mostrar siempre la barra de direcciones" encendido no aparece, porque las barras nunca se esconden.
- El botón extra ocupa el lugar que Chromium reserva para Gemini, que aquí no existe. Por eso solo cabe uno.

**Cómo se probó**

- El Java de los 6 módulos que cambian compila: 25 pasos, 0 fallas. Pasa también las revisiones estrictas de Google (errorprone y NullAway) sin avisos en lo nuevo.
- Los recursos de la app completa enlazan, y dentro del resultado se leyeron los colores del tema negro. Los textos salen en español y en inglés.
- `scripts/06-probar-version.sh`: todos los parches entran en Chromium 159.0.8154.112, y el código que dejan es el mismo que se compiló.
- Ensayo de continuar la corrida 17: sobre su código, `kn-actualizar-arbol.sh` acepta los cambios de 10.61, 10.62 y 10.63 juntos, y el resultado es idéntico a aplicarlos de cero.
- `pruebas/correr.sh`: 534 pruebas, todas pasan. `shellcheck` sin avisos y los enlaces sin fallas.

**Sin probar:** la compilación completa y cómo se ve en un teléfono.

**Qué revisar en el teléfono**

1. Recién instalado, todo se ve como antes.
2. Con **Interfaz limpia**, oculta un botón, agrega uno extra y vuelve a la página: el cambio ya está.
3. Con **Nombre del sitio al leer**, baja por una página larga: aparece la pastilla. Tócala y vuelven las barras.
4. Pon un video a pantalla completa: la pastilla no debe verse.
5. Con el tema oscuro, enciende **Negro puro** y revisa la barra, el selector de pestañas y los ajustes.

**Lo que se aprendió:** Bare usa la misma versión de Chromium que nosotros y su licencia permite tomar código con crédito. Su panel lateral de pestañas es la mejor base para la etapa 3.

### 10.64 Interfaz limpia, etapa 3: panel lateral de pestañas (26 dic 2026)

Osmin aprobó la etapa 3 del plan (`docs/PLAN-CHROMIUM-159.md`, sección 9.2) y recordó la regla: es opcional y no viene encendida. Es un parche, `kiwi-tira-lateral-de-pestanas`.

**Dónde se enciende:** Ajustes > Apariencia > **Panel lateral de pestañas**. Se elige **Desactivado** (de fábrica), **A la izquierda** o **A la derecha**. No hay que reiniciar, y sirve con la interfaz clásica y con la limpia.

**Qué hace**

- El botón de pestañas abre un panel que se desliza sobre la página, en vez del selector completo.
- Tocar una pestaña la abre. La X, o deslizarla hacia adentro, la cierra con el botón **Deshacer** de siempre.
- El panel se esconde al tocar fuera, con el gesto de atrás o al arrastrarlo hacia su borde.
- Si la barra de direcciones está abajo, o con la interfaz limpia, la lista empieza abajo, cerca del dedo.
- El menú de tres puntos muestra las páginas en miniatura, abre el selector completo (grupos, búsqueda e incógnito) o cierra todas las pestañas.

**De dónde sale el código:** se adaptó `BareVerticalTabsDrawer.java`, de Bare Browser 2.3.0, con licencia BSD de 3 cláusulas. El aviso de derechos y la licencia van dentro del archivo, y el crédito está en el parche y en los README. Se revisó que ese archivo no viniera de Titanium ni de Palladium, que son GPL-2.0.

**Qué cambia respecto a Bare**

- **Colores:** usa los del tema del teléfono, incluidos incógnito y el negro puro. Bare trae colores fijos.
- **Memoria:** el panel se crea al abrirlo y se borra al cerrarlo. Apagado no crea nada.
- **Se quitó** su ventana de vidrio borroso, que gasta gráficos y dejaría capturar las pestañas de incógnito, además de su logo y sus vibraciones.
- **Incógnito con huella:** si las pestañas están bloqueadas se abre el selector completo, que es el que pide la huella.
- **Iconos:** las pestañas que no se han cargado también muestran el de su sitio, o su primera letra.

**El nombre del sitio centrado ya estaba.** Chromium 159 centra el candado y el nombre cuando la interfaz limpia está encendida y no se está escribiendo. No hizo falta tomar los parches de Bare para eso, que eran la parte más delicada del plan.

**Cómo se probó**

- El Java de los 2 módulos que cambian compila sin fallas. Pasa las revisiones estrictas de Google (errorprone y NullAway) sin avisos en lo nuevo, y los recursos de la app completa enlazan.
- El panel se usó en un Android 15 simulado (Robolectric), con el código compilado y los recursos reales de la app: 33 pruebas, todas pasan. Se tocó, deslizó y arrastró con toques simulados en los dos lados, en lista y en miniaturas, con tema claro y oscuro, en incógnito, en un teléfono chico y acostado. También se revisó que al cerrarse no deje nada en la pantalla.
- En esas imágenes se vieron y corrigieron 2 detalles: el sitio salía repetido en páginas sin título, y el título se cortaba mucho en las miniaturas.
- `scripts/06-probar-version.sh`: todos los parches entran en Chromium 159.0.8154.112, y el código que dejan es el mismo que se compiló.
- Ensayo de continuar la corrida 17: sobre su código, `kn-actualizar-arbol.sh` acepta juntos los cambios de 10.61 a 10.64, y el resultado es el mismo que aplicarlos de cero.
- `pruebas/correr.sh`: 534 pruebas, todas pasan. `shellcheck` sin avisos y los enlaces sin fallas.
- En GitHub falló la prueba `actualizaciones` sin que el parche tuviera que ver: Maven Central rechazó la descarga de `org.json` (error 429), y la dirección de respaldo era del mismo servicio. Ahora hay una tercera, de otra copia, con la misma huella comprobada. Con Maven bloqueado a propósito pasan las 18.

**Sin probar:** la compilación completa, y el panel dentro del navegador real. En la prueba simulada las pestañas eran de mentira, y la conexión con el botón de pestañas solo está compilada.

**Qué revisar en el teléfono**

1. Recién instalado, el botón de pestañas abre el selector de siempre.
2. Enciende el panel **A la izquierda**, vuelve a una página y toca el botón de pestañas.
3. Cierra una pestaña deslizándola y toca **Deshacer**.
4. Cierra la última pestaña: debe quedar una pestaña nueva, no salirse del navegador.
5. Abre el panel en incógnito y con **Negro puro**.

**Lo que se aprendió:** Robolectric corre sobre lo ya compilado con las bibliotecas de Maven y la imagen de Android que publica Chromium. Sirve para probar una pantalla nueva en 20 segundos, antes de gastar horas en compilar.

### 10.65 Etapa 4: privacidad, descargas y sonido (26 dic 2026)

Osmin pidió revisar el código de Bare más allá de la interfaz, reducir la telemetría, poder usar un gestor de descargas externo y oír videos con la pantalla apagada. Puso una regla: lo que gaste más memoria, procesador o gráficos es opcional y viene apagado. El plan completo está en `docs/PLAN-LIGERO-Y-EXTRAS.md`. Son 3 parches.

**1. `kiwi-sin-estadisticas-locales`: menos telemetría**

- Las estadísticas de Google ya no salían del teléfono, pero 2 sistemas seguían trabajando adentro sin que nadie los usara. El parche apaga los dos.
- Los archivos `BrowserMetrics`: Chromium 159 los enciende siempre en Android, aunque el interruptor de fábrica diga lo contrario. Se apagan donde arrancan.
- La plataforma de segmentación: mira cómo usas el navegador para decidir qué promociones de Google mostrarte.
- También borra lo que guardaron las versiones anteriores.
- **No afecta al DevKit.** El panel Rendimiento mide con el protocolo de depuración. Sus pruebas ahora corren con esas estadísticas apagadas, y pasan.

**2. `kiwi-usar-otra-app-para-descargar`: gestor de descargas externo**

Está en Ajustes > Descargas > **Descargar con otra app**, apagado de fábrica. Eliges una app instalada, o que pregunte cada vez. Está adaptado de Bare 2.3.0 (BSD de 3 cláusulas), con su licencia dentro de los archivos. Para cuidar la seguridad y la privacidad:

- Solo pasan archivos `http` y `https` que tú pediste. Una página no puede abrir la otra app por su cuenta.
- Lo de Incógnito, las extensiones y lo que Chromium marca como inseguro se baja siempre aquí.
- Las cookies del sitio tienen su propio interruptor, también apagado. Solo van a una app fija, y se apaga al cambiar de app.
- Si la app falla o ya no está, el archivo se baja aquí.

**3. `kiwi-video-suena-con-pantalla-apagada`: seguir oyendo**

Está en Ajustes > **Video y audio**, apagado de fábrica. Se aplica al volver a abrir el navegador, y la pantalla ofrece hacerlo. Un video que está sonando sigue al bloquear el teléfono, al abrir otra app o al cambiar de pestaña.

- Muchos sitios se pausan solos cuando la página deja de verse. Con el interruptor encendido, la página no se entera.
- El motor sí lo sabe: la imagen se detiene a los 10 segundos, así que solo se gasta en el sonido.
- La idea es de Bare y el código es propio. Bare solo lo hace en una lista de sitios escrita en su código. Aquí funciona en cualquier página que esté sonando.

**Cómo se probó**

- Los 16 archivos de C++ que cambian compilan con las órdenes exactas de la compilación. Los 3 módulos de Java también, y pasan las revisiones estrictas de Google sin avisos nuevos.
- 13 pruebas en un Android 15 simulado, con el código compilado y las pantallas reales: todas pasan. Cubren lo que viene apagado, la lista de apps, las cookies, la app que falla y las 2 pantallas de Ajustes.
- `scripts/06-probar-version.sh`: todos los parches entran en Chromium 159.0.8154.112.
- Ensayo de continuar la corrida `51912095574`: sobre su código, `kn-actualizar-arbol.sh` acepta los 3 parches y el resultado es idéntico al de aplicarlos de cero.
- `pruebas/correr.sh`: 534 pruebas, todas pasan. `shellcheck` sin avisos y los enlaces sin fallas.

**Sin probar:** la compilación completa, una descarga real hacia otra app y el sonido en un teléfono. Tampoco se midió cuánta memoria o batería ahorra apagar las estadísticas.

**Qué falló en el camino**

- Apagar los archivos de estadísticas con su interruptor no servía: en Android el código lo ignora. Hubo que buscar dónde arrancan.
- Un nombre de Blink chocaba con otro de Chromium en el reproductor, y faltaba una declaración en el gestor de descargas. Los dos salieron al compilar archivo por archivo.

**Qué revisar en el teléfono**

1. Recién instalado: una descarga normal se baja en Kiwi NXT, y un video se pausa al apagar la pantalla.
2. Enciende **Descargar con otra app**, elige tu gestor y baja un archivo grande.
3. Repite la descarga en Incógnito: debe bajarse en Kiwi NXT.
4. Enciende **Seguir sonando con la pantalla apagada**, acepta volver a abrir y pon un video. Bloquea el teléfono 1 minuto y pausa desde la notificación.
5. Abre el panel Rendimiento del DevKit y mide una página.

**Lo que se aprendió:** un interruptor apagado en el código de Chromium no garantiza que la función esté apagada en Android. Hay que seguirla hasta donde arranca.

### 10.66 Protección contra el rastreo y límite de cuadros, de Helium (26 dic 2026)

Osmin pidió agregar todo lo que sirva de Helium sobre protección: el ruido, los rastreadores disfrazados, la dirección local oculta en llamadas, el límite de cuadros y lo demás. Son 9 parches: `proteccion-1` a `proteccion-7` y `rendimiento-1` y `rendimiento-2`. Los motores son de Helium (GPL-3.0, revisión `1e76334`), con su crédito en cada parche. Sus ajustes son páginas de computadora, así que las pantallas de Android son propias.

**Lo que viene encendido**

| Función | Qué hace | Dónde se cambia |
|---|---|---|
| **Ruido contra el rastreo** | Hay sitios que reconocen un teléfono sin cookies: le piden dibujar una imagen escondida o tocar un sonido mudo y miran el resultado. Ahora el resultado cambia en cada sitio y en cada sesión. Lo que se ve y se oye no cambia | Ajustes > Configuración de sitios, para todos o para un solo sitio |
| **Rastreadores disfrazados** | uBlock Origin pregunta a qué nombre lleva de verdad una dirección. Así bloquea a `metricas.ejemplo.com` cuando en realidad es de una empresa de anuncios | Ajustes de uBlock Origin |
| **Dirección local oculta en llamadas** | Un sitio con llamadas o voz ve la dirección con la que sales a internet, no la del teléfono en tu red | Ajustes > Privacidad y seguridad > **Protección contra el rastreo** |
| **Menos servicios de Google** | Apaga la conexión anticipada al buscador, el modo IA de la barra, la ubicación en las búsquedas y varias APIs que solo funcionan con sus servidores. Los sitios ya no abren por su cuenta el aviso de entrar con otra cuenta; sus botones siguen sirviendo | En las banderas y en el permiso de cada sitio |
| **Parecerse a los demás** | El navegador se presenta como "Google Chrome", como casi todos. "Chromium" señala a muy pocos | Fijo |
| **uBlock Origin más ligero** | El motor le avisa qué nombres nuevos aparecieron en la página, y ya no la revisa completa en cada cambio | Fijo |

**Lo que viene apagado**

| Función | Qué hace | Dónde se enciende |
|---|---|---|
| **Solicitud de exclusión** (Global Privacy Control) | Pide a los sitios no vender ni compartir tus datos. Chromium 159 la trae escondida | Ajustes > Privacidad y seguridad |
| **Partir el inicio de las conexiones seguras** | Puede abrir sitios en redes que los bloquean por su nombre. No esconde qué sitios visitas | **Protección contra el rastreo**. Se aplica al volver a abrir |
| **Límite de cuadros por segundo** | 60, 30, o 30 solo con el ahorro de batería del teléfono | Ajustes > **Rendimiento y batería** |

**Un cambio que se nota: las llamadas.** ungoogled-chromium traía el modo más estricto, que corta las llamadas directas entre dos personas. El modo de Helium esconde la dirección local y las deja pasar. El estricto sigue disponible en la misma pantalla.

**uBlock Origin ya no va igual al de su autor.** Los cambios están en `extensiones/cambios/`, son 2 y se ponen solos al armar el parche. Si una versión nueva de uBlock no los acepta, el script se detiene y dice cuál, en vez de armar una versión a medias. Detalle en `extensiones/README.md`.

**Cómo se probó**

- Los 70 archivos de C++ que cambian y se usan en Android compilan con las órdenes exactas de la compilación. También se revisó que cada función nueva que usan esté definida en algo que sí se enlaza, porque la unión final ya falló una vez por eso (10.60). El Java pasa las revisiones estrictas de Google sin avisos en lo nuevo, y los recursos de la app completa enlazan.
- 12 pruebas en un Android 15 simulado con las pantallas reales: todas pasan. Revisan que lo opcional venga apagado, que el límite siga al ahorro de batería y que cada opción guarde lo que dice.
- uBlock Origin con sus cambios, en un Chrome 138 de verdad (el último que acepta MV2): 13 comprobaciones. Bloquea al disfrazado, no estorba a los del mismo sitio y sigue escondiendo anuncios. La prueba quedó en el repositorio: `pruebas/ublock-navegador.sh`. El navegador que le contesta a uBlock ahí es una imitación, porque el Chrome 138 no trae nuestro parche.
- `scripts/06-probar-version.sh`: los 94 parches de la base y los 62 de Kiwi NXT entran exactos en Chromium 159.0.8154.112.
- Ensayo de continuar la corrida `51912095574`: el código queda idéntico al de aplicar todo de cero, también con el nombre "Kiwi NXT" ya puesto en los textos.
- `pruebas/correr.sh`: 552 pruebas, todas pasan. `shellcheck` sin avisos y los enlaces sin fallas.

**Sin probar:** la compilación completa y todo en un teléfono. Tampoco se midió cuánta batería ahorra el límite ni cuánto se nota el uBlock más ligero.

**Al continuar la compilación** se va a recompilar mucho: el ruido toca archivos que usa casi todo el motor.

**Qué falló en el camino**

- El probador de versiones no sabía bajar archivos de BoringSSL, que vive en su propio repositorio. Ahora `scripts/kn-de-otro-repo.py` lee en `DEPS` de dónde viene cada archivo y lo baja en su versión exacta.
- Copiar tal cual el apagado de Helium para la ubicación habría encendido en Android un camino viejo que también la manda. Se apagó en el punto por donde pasan los dos.
- El límite de cuadros se perdía cuando Android cierra el proceso de gráficos, algo común en teléfonos. Ahora se vuelve a poner al arrancar ese proceso.

**Qué se dejó fuera de Helium, y por qué**

- **Ya resuelto aquí:** apagar la precarga de páginas y congelar pestañas de fondo.
- **Solo sirve en computadora:** restaurar pestañas poco a poco, ahorro de memoria, subtítulos en vivo, voces de Google y las excepciones de compatibilidad.
- **No aplica en Android o pide a Google:** el formato compacto de certificados revocados necesita el actualizador que ya se quitó, y Android ya cifra lo que guarda la app.
- **Más espacio en Incógnito:** en un teléfono, lo de Incógnito vive en la memoria. Está en las banderas para quien lo quiera.
- **Borrar datos al salir:** Android puede cerrar el navegador sin avisarle, así que copiar el parche dejaría datos sin borrar. Necesita un diseño propio.
- **Quitar páginas internas del APK:** es la actividad 6.2 del plan. Se hace después de medir el tamaño.

**Qué revisar en el teléfono**

1. Entra a `browserleaks.com/canvas` y anota la firma. Cierra el navegador, vuelve a abrirlo y entra otra vez: la firma debe cambiar.
2. Haz una llamada o entra a un canal de voz desde un sitio: debe conectar.
3. Entra a `browserleaks.com/webrtc`: no debe salir una dirección que empiece con `192.168`.
4. Pon el límite en 30 y desliza una página larga: debe verse menos fluido. Quítalo y debe volver.
5. Juega o mira un video 5 minutos y confirma que nada se ve mal por el ruido.

**Lo que se aprendió:** un parche de computadora no se copia, se traduce. De los 9, 3 necesitaron un cambio propio en el motor para servir en Android.

### 10.67 Etapa 5: reproductor con gestos, opcional (26 dic 2026)

Parche `reproductor-con-gestos`. Es el reproductor de Bare Browser 2.3.0 (BSD de 3 cláusulas, con su licencia dentro de cada archivo), adaptado a Kiwi NXT. **Viene apagado.** Se enciende en Ajustes > **Video y audio** > "Reproductor con gestos" y se aplica al instante.

**Qué hace.** Al poner un video a pantalla completa, los controles de Kiwi NXT ocupan el lugar de los del sitio.

| Gesto o botón | Resultado |
|---|---|
| Deslizar a los lados | Moverse por el video. Salta al soltar |
| Deslizar arriba o abajo, en el tercio izquierdo | Brillo. Regresa al del teléfono al salir |
| Deslizar arriba o abajo, en el tercio derecho | Volumen |
| Deslizar hacia abajo, en el centro | Cerrar |
| Dos toques | A los lados salta 10 segundos. En el centro pausa |
| Mantener el dedo | Va al doble de velocidad hasta que lo sueltas |
| Pellizcar | Acercar |
| Botones | Reproductor del sitio, ventana flotante, subtítulos, velocidad, llenar la pantalla, girar y bloquear los toques |

**Cuándo no aparece.** En juegos, presentaciones y páginas donde el video es solo una parte de la pantalla. Si la página no suelta el video en 1.6 segundos, o lo vuelve a tomar, se queda con su propio reproductor.

**Qué gasta.** Apagado no corre nada en las páginas: solo mira el ajuste al entrar a pantalla completa. Encendido pregunta el avance del video 2 veces por segundo con los controles a la vista y una vez cada 2 segundos sin ellos.

**Diferencias con Bare**

- **Quedó fuera a propósito:** descargar videos y bajar la calidad cambiando la red. También su copia de los subtítulos del sitio y sus animaciones, por peso.
- **No quita la protección de ningún video.** Usa el mismo elemento de la página, con sus mismas reglas.
- Corre en un espacio aparte del de la página, así que el sitio no puede leer ni cambiar el código del reproductor. En Bare ese espacio era el mismo del traductor.
- Al cambiar de pestaña o salir por otro camino, el teléfono ya no se queda acostado ni con el brillo cambiado.

**Límites conocidos**

- Lo que el sitio dibuja encima del video, como el botón de saltar anuncio o sus propios subtítulos, no se ve. El botón **Usar el reproductor del sitio** lo regresa.
- Si la página borra el video y pone otro, Chromium sale de la pantalla completa.
- Funciona en las pestañas normales y de Incógnito, no en las ventanas que abren otras apps.

**Cómo se probó**

- Los guiones que corren en la página, en un Chromium 158 de verdad: 11 casos. Incluyen un video dentro de un marco de otro sitio, uno dentro de un componente web (shadow root), un anuncio que termina y da paso al video, y un sitio que esconde la ventana flotante. Al salir, la página queda como estaba.
- Los controles y los gestos, en un Android 15 simulado: 24 pruebas, en horizontal y en un teléfono chico en vertical.
- El C++ y el Java compilan con las órdenes exactas de la compilación. El Java pasa las revisiones estrictas de Google sin errores y los recursos de la app completa enlazan.
- `scripts/06-probar-version.sh`: los 94 parches de la base y los 63 de Kiwi NXT entran en Chromium 159.0.8154.112.
- Ensayo de continuar la corrida `51912095574` con todo lo nuevo (10.65 a 10.67): el código queda idéntico al de aplicar todo de cero.
- `pruebas/correr.sh`: 552 pruebas, todas pasan. `shellcheck` sin avisos y los enlaces sin fallas.

**Sin probar:** la compilación completa y todo en un teléfono, incluidos YouTube y otros sitios reales.

**Qué falló en el camino**

- Si una página cambiaba de video sin parar, el reproductor lo buscaba sin descanso y gastaba procesador. Ahora espera entre un intento y otro, y se rinde.
- Un gesto que empezaba encima de un botón no hacía nada. Ahora mueve el video y no toca el botón.

**Qué revisar en el teléfono**

1. Enciende el ajuste, abre un video de YouTube a pantalla completa y prueba cada gesto de la tabla.
2. Toca **Usar el reproductor del sitio**: deben volver los controles de YouTube sin salir de la pantalla completa.
3. Gira con el botón y sal con el gesto de atrás: el teléfono debe volver a su posición y brillo normales.
4. Toca la ventana flotante: el video debe seguir en chico y la página salir de pantalla completa.
5. Apaga el ajuste y repite: debe verse el reproductor de siempre.

**Lo que se aprendió:** las pruebas de gestos deben empezar también encima de los botones. Ahí es donde cae el dedo.

### 10.68 Etapas 6 y 7 completas, y las funciones que faltaban por elegir (26 dic 2026)

Osmin pidió terminar todas las etapas y agregar lo que quedaba en la lista. Son 7 parches. **Todo lo que cambia la vista o agrega algo viene apagado.** De fábrica solo cambian dos cosas: el modo ligero y las páginas internas que ya no van.

| Parche | Dónde se ve | De fábrica |
|---|---|---|
| `velocidad-ligero-o-completo` | Ajustes > **Rendimiento y batería** > "Uso del teléfono" | Ligero |
| `velocidad-apk-sin-paginas-de-sobra` | No se ve. El navegador abre con menos trabajo | Siempre |
| `salir-borra-los-datos` | Ajustes > Privacidad y seguridad > **Borrar datos al salir** | Todo apagado |
| `sin-rastreo-al-compartir` | Ajustes > Privacidad y seguridad > Protección contra el rastreo > **Limpiar los enlaces que copias o compartes** | Apagado |
| `ui-menu-desde-abajo` | Ajustes > Apariencia > **Menú desde abajo** | Apagado |
| `ui-deslizar-barra-de-abajo` | Ajustes > Apariencia > Botones de la barra inferior > **Deslizar la barra para cambiar de pestaña** | Apagado |
| `ui-todo-limpio-de-un-toque` | Ajustes > Apariencia > **Estilo de la interfaz** | Clásico |

**Ligero o Completo**

| | Ligero | Completo |
|---|---|---|
| Páginas por pestaña listas para volver al instante | 2 | 6, lo que trae Chromium |
| Límite de cuadros, si no elegiste uno | 30 con el ahorro de batería del teléfono encendido | Sin límite |
| Proceso listo para la siguiente página | No | Sí, hasta 60 segundos, y nunca en teléfonos con 1 GB de RAM o menos |
| Aislamiento de sitios y demás protección | Igual | Igual |

**Borrar datos al salir.** Se elige qué borrar: historial, cookies y datos de sitios, caché, formularios y permisos de los sitios. Se borra al tocar **Salir** en el menú y al cerrar el navegador desde las aplicaciones recientes. Android puede cerrar el navegador sin avisar, así que se borra también al volver a abrirlo, antes de cargar cualquier página. Si el borrado se atora, a los 10 segundos el navegador abre de todos modos. Contraseñas, marcadores y descargas no se tocan.

**Limpiar enlaces.** Quita de la dirección los códigos que solo dicen quién la compartió, como `utm_source`, `fbclid`, `igsh` o el `si` de YouTube, y deja lo demás igual (el minuto `t=30` se queda). Funciona al compartir, al copiar un enlace, desde la barra de direcciones y desde la página de inicio. La mayoría de los nombres sale de la lista "Privacy" de uBlock Origin (GPL-3.0).

**Menú desde abajo.** Es el mismo menú, con las mismas opciones. Abre al 60 % de la pantalla, crece al deslizarlo hacia arriba y se cierra hacia abajo o tocando la página. En teléfonos de poca memoria sale sin animación. Adaptado de Bare Browser (BSD de 3 cláusulas, con su aviso dentro del archivo).

**Estilo de la interfaz.** Las opciones de la interfaz limpia habían quedado en 3 lugares. Con **Limpio** se encienden juntas: la interfaz limpia, el menú desde abajo, el nombre del sitio al leer, deslizar la barra y el panel lateral de pestañas. **Clásico** las apaga. Cada una conserva su interruptor, y si las mezclas dice "A tu gusto". Hace las veces de la barra adaptable de Bare, que quedó fuera: son unas 6000 líneas y habría que rehacerlas con cada Chromium.

**Páginas internas que ya no van.** Chromium 159 carga en Android, cada vez que abre, una extensión interna llamada "Gemini in Chrome", aunque nadie la use. Ya no se carga, ni otras 3 de inteligencia artificial de Google. También salen del APK 10 páginas que en un teléfono no se abren, como la página de inicio de computadora. Medido en el APK publicado, eso ocupa unos 2.1 MB de 324 MB (menos del 1 %): **la ventaja está al abrir, no en el tamaño.** Se quedan `chrome://extensions`, `chrome://flags` y las herramientas para desarrolladores, que ocupan 4.6 MB y las usa el DevKit.

**Lo que no hizo falta programar**

- **Bloquear Incógnito con huella:** Chromium 159 ya lo trae, en Ajustes > Privacidad y seguridad. Necesita Android 11 y bloqueo de pantalla.
- **Medir la memoria en el teléfono (6.1):** la guía ya existía, `tutoriales/MEDIR-MEMORIA.md`. Se le agregó cómo comparar Ligero con Completo y cuánto tarda en abrir.

**Siguen para más adelante**, como lo decidió Osmin en la paridad: el botón "mano" y aceptar solo los avisos de cookies. Lo primero ya casi no hace falta con la barra y el menú abajo. Lo segundo lo cubren las listas "Cookie notices" de uBlock Origin, que vienen apagadas.

**Cómo se probó**

- En un Android 15 simulado: 36 pruebas, todas pasan. 15 del menú, 4 de la barra, 7 del borrado y 10 de las pantallas de ajustes, incluidas una tableta y un teléfono acostado.
- La limpieza de enlaces, con 24 direcciones reales.
- El C++ y el Java compilan con las órdenes exactas de la compilación. El Java pasa las revisiones estrictas de Google sin errores y los recursos de la app completa enlazan.
- `scripts/06-probar-version.sh`: los 94 parches de la base y los 70 de Kiwi NXT entran en Chromium 159.0.8154.112.
- Ensayo de continuar la corrida `51912095574` con todo lo nuevo (10.65 a 10.68): el código queda idéntico al de aplicar todo de cero.
- `pruebas/correr.sh`: 552 pruebas, todas pasan. `shellcheck` sin avisos y los enlaces sin fallas.

**Sin probar:** la compilación completa y todo en un teléfono. El ahorro de memoria y de tiempo al abrir **no está medido**: hay que compararlo en el mismo teléfono.

**Qué revisar en el teléfono**

1. Ajustes > Apariencia > **Estilo de la interfaz** > Limpio. Abre el menú, súbelo, bájalo y desliza la barra de abajo. Regresa a Clásico: debe quedar como antes.
2. Enciende solo **Historial** en Borrar datos al salir, visita 2 páginas y toca **Salir** en el menú. Al volver, el historial debe estar vacío y tu sesión en los sitios igual.
3. Repite cerrando desde las aplicaciones recientes.
4. Enciende **Limpiar los enlaces**, comparte un video de YouTube desde el menú y revisa que la dirección no lleve `si=`.
5. Cambia **Uso del teléfono** a Completo, reinicia, y compara con la guía de memoria.

**Lo que se aprendió:** antes de prometer un APK más chico hay que medir qué ocupa cada parte. Lo que parecía ahorro de espacio resultó ser ahorro de trabajo al abrir.

### 10.69 El README, las imágenes y la documentación, con el APK real de la r2 (27 dic 2026)

Osmin pidió renovar la cara del repositorio: README, imágenes, funciones nuevas y opciones de interfaz, con capturas de un Android 10 de 64 bits hechas con el APK `KiwiNXT-arm64-smallinstall` de la `v159.0.8154.112-r2`. Pidió también que Arc y Helium se mencionen solo dentro de las imágenes.

**Qué cambió**

- **README en inglés y en español**, escritos de nuevo: interfaz a tu gusto, protección, extensiones, funciones opcionales con el lugar exacto de cada ajuste, instalación y estado. Los dos dicen lo mismo.
- **2 imágenes nuevas**, cada una en 2 idiomas y en claro y oscuro: `interfaz` (clásica, limpia, panel lateral y negro puro) y `proteccion` (las 6 protecciones, con cuáles vienen encendidas). El banner, los pilares y la vista para compartir se rehicieron con la interfaz de la 159.
- **Capturas nuevas del navegador**, en español y en inglés, tomadas del APK publicado. Se usaron páginas de prueba propias (`marca/capturar.js sitio`), así no sale ningún sitio real.
- **`CREDITS.md`**, nuevo: junta los créditos y licencias de los proyectos de los que se toma código. Es el único texto público que nombra a Helium y a Bare, porque la GPL-3.0 y la BSD de 3 cláusulas piden conservar el crédito. Este informe y los planes también los nombran, como registro de dónde sale cada parche.
- **`docs/README.md`**, nuevo: índice de la documentación.

**Qué se comprobó en el APK real**

- Abre en Android 10, y uBlock Origin, el DevKit, la Tienda y Tamper Dev aparecen en el menú de extensiones. uBlock Origin bloqueó 6 peticiones de la página de prueba.
- **Estilo de la interfaz > Limpio** enciende todo con un toque.
- El reproductor con gestos toma el control del video a pantalla completa.
- El menú sube desde abajo, la lista de pestañas abre como panel, y el nombre del sitio queda en su pastilla al leer. En un Android sin barra de navegación, como los de botones físicos, el menú abre como ventana normal: `ui-menu-desde-abajo.patch` lo deja así a propósito.
- Las pantallas Rendimiento y batería, Protección contra el rastreo, Borrar datos al salir, Video y audio y DNS seguro abren bien.

**2 detalles por corregir en la interfaz limpia** (corregidos en 10.71; se verán en la próxima compilación)

1. **La barra muestra la dirección completa, no solo el nombre del sitio.** Un parche de ungoogled-chromium (`disable-formatting-in-omnibox`) enciende la opción de no recortar direcciones y anula el recorte que pide la interfaz limpia. Arreglo propuesto: en `LocationBarModelImpl::GetFormattedURL`, conservar el recorte cuando la interfaz limpia lo pide.
2. **El icono de extensiones queda unos 8 dp más arriba de lo debido.** Sin los botones de pestañas y menú, su contenedor pierde altura. Arreglo propuesto: darle el alto de la barra y centrarlo.

**Nombre de un ajuste:** con el teléfono en español de Latinoamérica, la pantalla que aquí llamamos Apariencia aparece como **Diseño** (así la traduce Chromium). El README en español usa ese nombre.

**Límites de la prueba:** el Android 10 corre emulado, sin aceleración y con un solo núcleo. Sirve para ver que todo abre y cómo se ve, no para medir velocidad, batería ni memoria.

**Lo que se aprendió:** "la última versión" de GitHub no incluye las versiones de prueba. Mientras la r2 esté marcada así, el enlace `releases/latest` lleva a la r8 de Chromium 158, que no tiene nada de lo nuevo. Por eso el README enlaza la r2 directamente.

### 10.70 Una compilación continuada se detenía después del tramo 1 (27 dic 2026)

La corrida `52003202512` se lanzó con `continuar_run`. Compiló 4.5 horas, guardó su avance y ahí terminó: GitHub omitió los tramos 2 al 10 y el Resumen quedó en rojo con `estado: detenido`. No hubo ningún error de código.

- **Causa:** al continuar, el trabajo **Preparar** se omite. GitHub omite también todo lo que depende de un trabajo omitido, aunque sea de forma indirecta, salvo que la condición diga lo contrario. El tramo 1 ya lo decía (`!cancelled()`) y los tramos 2 al 10 no.
- **Por qué no se había visto:** las 2 continuaciones anteriores (`51436140794` y `51829720599`) terminaron dentro del tramo 1.
- **Arreglo:** los tramos 2 al 10 llevan `!cancelled()` y piden que el tramo anterior haya terminado bien. `pruebas/tramo.sh` lo revisa.
- **Qué falta comprobar:** `actionlint` lo acepta, pero solo una corrida continuada real confirma que el tramo 2 arranca.
- El avance de esa corrida está guardado hasta el 30 dic 2026. Su código es el mismo de la r2 publicada, así que no hace falta continuarla.

### 10.71 Los 2 detalles de la interfaz limpia, corregidos (27 dic 2026)

Osmin pidió corregir los 2 detalles que salieron con el APK de la r2 (10.69). Los 2 cambios van en `kiwi-interfaz-limpia.patch` y solo se notan con la interfaz limpia encendida.

**1. La barra ya muestra solo el nombre del sitio.** El cambio está en `LocationBarModelImpl::GetFormattedURL`. ungoogled-chromium pide no recortar ninguna dirección, y esa orden borraba también el recorte de la interfaz limpia. Ahora se conserva cuando la interfaz limpia lo pide.

| Página | Interfaz limpia | Al tocar la barra |
|---|---|---|
| `https://www.cafe.example/menu?x=1` | `cafe.example` | La dirección completa |
| `https://es.cafe.example:8443/menu` | `es.cafe.example:8443` | La dirección completa |
| `http://viejo.example/pagina` | `http://viejo.example` | La dirección completa |

En las páginas sin cifrar se deja `http://` a la vista a propósito, para distinguirlas. La interfaz clásica sigue mostrando la dirección completa, como pide ungoogled.

**2. El icono de extensiones ya queda centrado.** El cambio es de una línea en `toolbar_phone.xml`: el espacio de las extensiones tomaba su alto de los botones de pestañas y menú, y en la interfaz limpia esos botones no están. Ahora tiene el alto fijo de un botón (56 dp).

**Cómo se probó**

- La función real que arma el texto, compilada aparte con un formateador sencillo de direcciones: con el código anterior fallan los 4 casos de la interfaz limpia, con el nuevo pasan, y la clásica no cambia.
- La barra real del teléfono en Android 15 simulado (Robolectric), con los recursos de antes y los de ahora: el centro del icono pasa de 20 a 28 dp, igual que en la clásica. También acostado y con 2 extensiones fijadas.
- Los 2 archivos de C++ que intervienen compilan para arm64, y el paquete de recursos se arma con el diseño nuevo.
- `scripts/06-probar-version.sh`: todos los parches de la base y de Kiwi NXT entran en Chromium 159.0.8154.112.
- Ensayo de continuar una compilación hecha con el código de la r2: los 2 archivos quedan idénticos a los de empezar de cero.

**Sin probar:** la compilación completa y verlo en un teléfono. Las capturas de la interfaz limpia del README son de la r2 y todavía muestran los 2 detalles: hay que repetirlas con el próximo APK (`marca/README.md`).

### 10.72 La r2 se cerraba al mostrar la página de inicio (27 dic 2026)

Osmin probó la r2 en Android 10, 11 y 12 y la app dejaba de abrir: después de elegir el negro puro, el estilo Limpio u otros ajustes nuevos, y siempre al actualizar desde la 158. Solo se recuperaba desinstalando, con pérdida de datos.

**Causa:** `kiwi-sin-estadisticas-locales.patch` (etapa 4, 10.65) apaga la plataforma de segmentación. La página de inicio de Chromium 159 le pide a esa plataforma el orden de sus tarjetas, en `home_modules_ranking_helper.cc`, y nunca comprueba si existe. Sin ella usa un puntero nulo y Android cierra la app (`SIGSEGV`).

**Por qué parecía culpa de los ajustes o de la actualización:**

- En una instalación limpia, la primera página de inicio no pide las tarjetas. Por eso abre bien la primera vez.
- Cualquier otra página de inicio sí las pide: la que se restaura al reabrir, la que llega guardada desde la 158 y la del botón `+`.
- La pestaña queda guardada, así que la app se vuelve a cerrar en cada arranque. Cambiar un ajuste solo llevaba a reabrirla.

**Arreglo:** en ese mismo parche, las 3 funciones de `home_modules_ranking_helper.cc` comprueban si la plataforma existe. Si no existe, las tarjetas salen en el orden fijo que Chromium usa cuando no puede calcularlo. Las estadísticas siguen apagadas.

**Cómo se comprobó la causa** (Android 10 emulado, APK de la r2)

| Situación | r2 | r2 con esa petición apagada por comando |
|---|---|---|
| Reabrir una instalación limpia con la página de inicio | Se cierra | |
| Tocar `+` | Se cierra | |
| Actualizar desde la 158 r8 con la página de inicio abierta | Se cierra | Abre |
| Tema oscuro con negro puro, cerrar y reabrir | | Abre |
| Estilo Limpio con negro puro, cerrar y reabrir | | Abre |
| Reabrir con una página web y varios ajustes nuevos encendidos | Abre | |

**Cómo se comprobó el arreglo**

- La función original y la corregida, compiladas aparte con sustitutos de lo demás de Chromium. Sin la plataforma, la original se cae y la corregida entrega las 4 tarjetas. Con la plataforma, las 2 hacen lo mismo.
- Ensayo de continuar una compilación hecha con el código de la r2: el archivo queda idéntico al de empezar de cero.

**Rescate sin desinstalar:** instalar encima la `v159.0.8154.112-r1`, que no trae ese parche. En la prueba abrió con las mismas pestañas que la r2 no podía abrir.

**Sin probar:** el arreglo dentro de un APK compilado, un teléfono real, y Android 11 y 12.

**Lo que se aprendió:** antes de publicar hay que cerrar la app y volver a abrirla con la página de inicio a la vista, también después de actualizar y de cambiar cada ajuste. Quedó en `docs/PLAN-CHROMIUM-159.md`, sección 8.

**Se dejó fuera a propósito:** al venir de la 158, **Estilo de la interfaz** no aparece en Apariencia hasta la segunda vez que se abre la app. La 158 guardó que la barra de abajo no estaba disponible, pero también que, si lo estuviera, vendría encendida. Forzarla en la primera apertura le pondría la barra de abajo a quien nunca la pidió. En la segunda apertura se corrige solo.

### 10.73 Sin cuenta de Google y con página de inicio propia (27 dic 2026)

Osmin pidió 2 cosas más: quitar todo lo que muestra la cuenta de Google, y que la pestaña nueva no se vea vacía. Iban a salir en una r4, después de una r3 solo con el arreglo de los cierres (10.72). Al final decidió compilar todo junto, así que las 2 van en la r3.

**1. `kiwi-sin-cuenta-de-google.patch`**

- La 159 tiene 2 botones de cuenta, uno nuevo (`SigninButtonCoordinator`) y otro viejo (`IdentityDiscController`). Los 2 dejan de salir.
- `SigninManagerImpl.isSigninSupported()` responde que no, igual que en un teléfono sin servicios de Google Play. Con eso desaparecen la fila para iniciar sesión en Configuración y las invitaciones en marcadores, pestañas recientes y el primer arranque.
- Se quita la sección **Tú y Google** con **Servicios de Google**. Ahí vivían 2 ajustes que sí sirven, así que pasan a **Privacidad y seguridad**: las sugerencias de búsqueda y **Tocar para buscar**.

**2. `kiwi-pagina-de-inicio.patch`**

Osmin eligió entre 3 dibujos el que lleva una fila de botones. La página queda así, de arriba a abajo:

1. El logo de Kiwi, con cualquier buscador. El logo del buscador ya no se pide a internet.
2. El buscador. Con el buscador de fábrica ya no dice "Search No Search or type URL": dice solo que busques o escribas una dirección.
3. Tus accesos directos, con el botón para agregar.
4. Una fila con **Marcadores**, **Historial**, **Descargas** y **Extensiones**. Las 3 primeras abren lo mismo que el menú; la última abre `chrome://extensions` en esa pestaña.

Las tarjetas de Chromium ya no salen (seguir con una pestaña, promociones, revisión de seguridad). Por eso cambian 2 cosas más:

- **Personalizar** la pestaña nueva ya no ofrece el interruptor de las tarjetas.
- Después de 4 horas sin usarla, la 159 abría una pestaña nueva con una tarjeta para volver a la última página. Sin tarjeta no habría cómo volver, así que ahora la app abre siempre en la última página.

**Cómo se comprobó**

- Los 72 parches entran en Chromium 159.0.8154.112, salvo `proteccion-5-saludo-partido.patch`, que este entorno no puede bajar. Ese lo revisa GitHub en el pull request.
- El compilador de Java, con los archivos de antes y los de después: no aparece ningún error nuevo aparte de los de no tener el resto de Chromium.
- El logo y la fila, con los mismos archivos del parche dentro de una app mínima, en Android 10 emulado: se dibujan igual que en el dibujo aprobado.

**Sin probar:** la compilación completa, la página dentro de Kiwi NXT, los toques en los 4 botones y todo en un teléfono real. Al probar el APK, mirar primero:

1. Tocar `+`: salen el logo, el buscador, los accesos y la fila. Cada botón abre lo suyo.
2. Cerrar la app y volver a abrirla con esa página a la vista, en tema claro y con negro puro.
3. Que no haya ningún botón de cuenta, y que Configuración ya no tenga **Tú y Google**.
4. En **Privacidad y seguridad**: las sugerencias de búsqueda y **Tocar para buscar** se encienden y se apagan.
5. Girar el teléfono con la página de inicio a la vista.

### 10.74 La r3 es la versión estable: README, imágenes y documentos al día (27 dic 2026)

Osmin publicó la `v159.0.8154.112-r3` como versión estable (código `146f3f7`) y pidió actualizar el README y la vista del repositorio, que todavía hablaban de la r2.

**Qué cambió**

- **README en inglés y en español.** La versión estable es la r3. La descarga y la insignia apuntan a `releases/latest`, así no se quedan viejas con cada versión. La sección Estado dice qué trae, qué pasa al venir de una versión anterior y qué sigue: mantenimiento y después Chromium 160.
- **Página de inicio y cuenta de Google.** El README ya cuenta las 2 novedades de la r3 (10.73).
- **Capturas nuevas con el APK publicado de la r3**, en los 2 idiomas, de lo que cambió a la vista: página de inicio, interfaz limpia, menú desde abajo, panel lateral, lectura y negro puro. La interfaz limpia ya sale con el nombre del sitio solo y el icono centrado (10.71). Las demás capturas siguen siendo de la r2, porque esas pantallas no cambiaron, y el README lo aclara. El banner y la vista para compartir estrenan la página de inicio.
- **Documentos.** `PROYECTO-KIWI-NXT.md` (secciones 1, 3 y 8), el plan de la 159, el del modo ligero y la tabla de paridad ya no dicen que falta compilar o publicar.

**Qué se comprobó con el APK de la r3** (Android 10 emulado, arm64; el SHA-256 es el publicado)

- **Ya no se cierra.** Con la página de inicio a la vista se abrió, se cerró a la fuerza y se volvió a abrir 2 veces: el navegador siguió vivo y sin errores fatales en el registro. Es el caso exacto en que la r2 se cerraba.
- **Tocar `+`** abre la página de inicio con sus accesos directos. En la r2 también cerraba la app.
- **Extensiones:** las 4 incluidas están instaladas y uBlock Origin 1.78.2 bloqueó 6 peticiones en la página de prueba.
- **uBlock Origin se repone solo.** En la prueba se cerró la app antes de que terminara de descomprimirse, y en las 2 aperturas siguientes Android cortó ese proceso por tardar más de 10 segundos en arrancar (el emulador es lento). A la siguiente, ya con menos carga en el emulador, se instaló sola. Es lo que promete `kiwi-extensiones-incluidas`, y aquí se vio funcionar en el APK. En un teléfono puede pasar algo parecido si alguien cierra la app en los primeros segundos: basta con volver a abrirla.

**Lo que se aprendió del teléfono emulado**

- Con el servicio de sensores pausado, Android terminó por reiniciar su sistema a los pocos minutos, y desde ahí quedó tan lento que las páginas ya no se pintaban. Es mejor bajarle la prioridad y, si el sistema se reinicia, apagar el emulador y arrancarlo de nuevo.
- `screencap -p` arma el PNG dentro del teléfono y tardaba hasta 60 segundos. Pedir la imagen sin comprimir, con prioridad alta, y armar el PNG en la computadora la baja a unos 8.

**Pruebas del repositorio:** las del DevKit, la Tienda y Tamper Dev (256), las de scripts y publicación (243), las del árbol y uBlock Origin (41) y la de uBlock Origin en un navegador (13) pasan, y los 192 enlaces locales funcionan. No se corrió `06-probar-version.sh` porque no cambió ningún parche.

**Límites de la prueba:** los mismos de 10.69. El teléfono emulado no tiene aceleración y no sirve para medir velocidad, batería ni memoria. Falta pasar la lista completa en teléfonos reales.

### 10.75 El repositorio, más fácil de encontrar, y la base con su commit fijo (28 dic 2026)

Osmin pidió una revisión de cómo se encuentra el repositorio en las búsquedas y de su seguridad, y después los arreglos que se hacen con archivos.

**Qué se encontró**

- Buscar "kiwi nxt" en GitHub no daba ningún resultado. El nombre no estaba en la descripción, en los temas ni en el nombre del repositorio. Eso se corrige en la página del repositorio, no con archivos.
- El README no tenía título de texto, solo el banner, y el primer párrafo era largo para un resultado de búsqueda.
- En todo el historial no hay llaves ni contraseñas. Lo que marcó el buscador de secretos (gitleaks) son las llaves públicas de las extensiones y sus datos en base64.
- La base y ungoogled-chromium se bajaban por su etiqueta, y una etiqueta se puede mover a otro código. Sus programas corren en la misma máquina que después firma el APK.

**Qué cambió**

- **README en los 2 idiomas:** tienen título, y el primer párrafo dice qué es, con las palabras que la gente busca (Android, extensiones de Chrome, Manifest V2, uBlock Origin), en menos de 300 caracteres.
- **Commits fijos:** `config.env` anota el commit exacto de la base (`UCA_COMMIT`) y de ungoogled-chromium (`UGC_COMMIT`). `01-preparar.sh` revisa el primero al bajarlo y le agrega a `build.sh` la revisión del segundo. Si no coinciden, la compilación se detiene antes de usar nada. Con `version_base` = `ultima` no hay commit anotado: solo avisa. `06-probar-version.sh --aplicar` lo anota al cambiar de versión.
- **Árboles guardados:** esa revisión agrega una línea a `build.sh`, y `kn-actualizar-arbol.sh` rechaza un árbol si cambió la preparación. Por eso ahora no cuenta esa línea: una compilación a medias se puede continuar.
- **Formularios para reportar** (`.github/ISSUE_TEMPLATE/`), en inglés y español: uno para errores y otro para extensiones que no funcionan. También llevan al reporte privado de seguridad.
- **Dependabot** (`.github/dependabot.yml`): un solo pull request al mes con las acciones de GitHub que tengan versión nueva. No toca las pruebas del DevKit, porque su Playwright fija el Chromium con el que se prueba.
- **Prueba nueva `base`**, con repositorios de mentira a los que se les mueve la etiqueta, y un caso más en `arbol`.

**Qué se comprobó**

- `pruebas/correr.sh`: pasan todas las que se corrieron, incluidas las 256 del DevKit. `ublock-navegador` no se corrió, porque no cambió nada de uBlock Origin.
- `shellcheck`, `actionlint` y los 192 enlaces locales, sin errores.
- `06-probar-version.sh`: los commits de verdad son los anotados y los parches entran en Chromium 159.0.8154.112, salvo `proteccion-5-saludo-partido.patch`, que este entorno no puede bajar (10.73). Ese lo revisa GitHub en el pull request.
- Las 2 acciones que usan los flujos son las oficiales: `checkout` v5.1.0 y `upload-artifact` v4.6.2.

**Sin probar:** una compilación completa con los commits fijos, y continuar con ellos un árbol de verdad. Los formularios se ven en GitHub cuando estos cambios lleguen a `main`.

### 10.76 Una prueba del DevKit que fallaba por el reloj (28 dic 2026)

El primer pull request de Dependabot (#75) salió en rojo por una prueba que no tiene que ver con sus cambios: `"Más lentas" pone primero /lento`.

- **Qué pasó:** la prueba suponía que `/lento`, que tarda 250 ms a propósito, siempre es la petición más lenta. Si otra tarda más, el DevKit la pone primero, que es lo correcto, y la prueba fallaba. Al retrasar otra petición a propósito salió ese mismo fallo y ningún otro. El registro de GitHub no dice cuál fue la lenta esa vez.
- **Qué cambió:** la prueba compara el orden de la lista con lo que tardó de verdad cada petición, y revisa que sea distinto del orden de llegada. Si falla, dice los tiempos.
- **Qué se comprobó:** pasa normal y con otra petición más lenta. Falla si se le quita el orden al DevKit o si se pone al revés. El DevKit no cambió.

### 10.77 Tinydroid y zeroemu para probar APK: qué sirvió y qué no (29 dic 2026)

Osmin pidió sumar dos herramientas para probar APK y parches: [Tinydroid](https://github.com/zhinea/tinydroid) (Windows y Linux) y [zeroemu](https://github.com/zeroemu/zeroemu) (Mac con Apple Silicon). Antes de escribir nada se probó si Kiwi NXT abre en Tinydroid.

**Con qué se probó**

| | |
|---|---|
| Herramienta | Tinydroid 0.11.4 para Linux, con `--no-stats` y un usuario sin privilegios |
| Versión de Android | 11 (API 30), arm64-v8a, pantalla de 720 x 1280 |
| APK | `KiwiNXT-arm64-smalldownload.apk` de la `v159.0.8154.112-r3` |
| SHA-256 del APK | `f6fa81640a6fdfbc66594808dcb418efb8ccdf9d13878d35426f866db7485271` (el publicado) |
| SHA-256 de Tinydroid | `728fbaa6ff1b8fdf5a82bddf26ec57c9b6358e8214aa1d19075c7893212dd1b7` (el de su `SHA256SUMS`) |

**Kiwi NXT no abre en Tinydroid.** Se instala bien, pero se cierra en cerca de 1 segundo, antes de mostrar nada. Pasó en los 11 arranques que se revisaron en el registro de Tinydroid, con 2 errores según cómo se abra:

- **Desde el icono (5 de 5):** `IllegalStateException: Trying to change the LibraryProcessType from 1 to 2`, al arrancar `SandboxedProcessService0`. Chromium carga cada página en un proceso aparte. Tinydroid tiene un solo proceso, así que arranca ese servicio dentro del navegador, y Chromium no lo permite.
- **Con una dirección web (6 de 6):** llega un poco más lejos y se detiene dentro de `libchrome.so` (`SIGTRAP`), justo después de `SharedMemoryRegionGetProtectionFlags failed`. Lo más probable es que Tinydroid no conteste los permisos de la memoria compartida que Chromium usa entre procesos. No se confirmó.

Los 2 errores apuntan a límites de Tinydroid, no a una falla del APK: el mismo archivo abrió en Android 10 emulado (10.74). Por eso no se pudieron revisar la página de inicio, una página web, las extensiones ni uBlock Origin. No se cambió el APK ni se usó `--no-sandbox` u otra opción parecida.

**Una app mínima con código real sí funciona.** Se armó una app "debuggable" con `KiwiPlayerView.java` y los dibujos de `reproductor-con-gestos.patch`, sin cambios, y un video de mentira. Por adb respondieron pausa, saltar 10 segundos, deslizar para moverse, brillo, volumen, menú de velocidad, bloqueo, mantener para ir más rápido y doble toque. `uiautomator` leyó todos los botones. El doble toque necesita una pausa corta entre los 2 toques (`sleep 0.1`).

**Qué quedó**

- **`scripts/11-probar-apk.sh`:** instala un APK encima en el equipo que adb tenga conectado, lo abre, lo cierra y lo reabre 2 veces, busca cierres y guarda capturas, logcat e informe fuera del repositorio. Nunca desinstala ni borra datos.
- **`pruebas/probar-apk.sh`:** 33 comprobaciones con un adb simulado. Corre en cada pull request.
- **`tutoriales/PROBAR-APK.md`:** cómo usar cada herramienta y qué no demuestra.
- **`AGENTS.md`, sección 5:** el orden para probar un parche o un APK.

**Qué se comprobó del script**

- En un Android 10 emulado (x86_64, emulador 37.4.5) con apps mínimas: una sana sale bien, y detecta un cierre de Java, uno nativo y uno que solo pasa al reabrir. Una app que no responde se comprobó con el registro de otra app del mismo Android, no con la nuestra.
- En Tinydroid: la app sana sale bien, y la que se cierra y Kiwi NXT salen con error.
- Con el bash 3.2 que traen las Mac, en Linux. No se corrió en una Mac.

**Lo que se aprendió**

- Tinydroid no manda a `adb logcat` los cierres de las apps, ni siquiera de las "debuggable". Solo salen en su propio registro. Un script que solo busque `FATAL EXCEPTION` diría que todo va bien, así que este también revisa que el proceso siga vivo y sea el mismo.
- Tinydroid dejó de contestar varias veces después de cerrar Kiwi NXT por adb. Cada orden de adb lleva límite de tiempo.
- adb encuentra solo a Tinydroid como `emulator-5554`. Si además se corre `adb connect localhost:5555`, el mismo equipo sale 2 veces.

**Pruebas del repositorio:** las 604 de `pruebas/correr.sh` pasan, y los 194 enlaces locales funcionan. No se corrió `06-probar-version.sh` porque no cambió ningún parche.

**Sin probar:** zeroemu, porque necesita una Mac con Apple Silicon. Tinydroid en Windows. El script con Kiwi NXT en un Android completo o en un teléfono.

### 10.78 winedroid no sirve para probar Kiwi NXT, y qué otras opciones hay (29 dic 2026)

Osmin propuso probar [winedroid](https://github.com/sohzm/winedroid), preguntó por [WSABuilds](https://github.com/MustardChef/WSABuilds) para Windows, y pidió buscar algo liviano para Linux que sí soporte varios procesos.

**Con qué se probó winedroid**

| | |
|---|---|
| Herramienta | winedroid 0.1.0, commit `c19b383cee2dc1686d8c929bc717cbb88441f7dc` (10 dic 2026). No publica versiones listas, así que se armó desde su código, sin sonido ni gráficos por GPU |
| Cómo se corrió | En Linux x86_64, sin red y con un usuario sin privilegios |
| Versión de Android | Ninguna: imita las funciones de Android una por una, no trae un Android |
| APK | `KiwiNXT-arm64-smalldownload.apk` de la `v159.0.8154.112-r3` |
| SHA-256 del APK | `f6fa81640a6fdfbc66594808dcb418efb8ccdf9d13878d35426f866db7485271` (el publicado) |

**Kiwi NXT no abre en winedroid.** Se detiene en unos 2 segundos con `DEX method onCreate was not found in class ChromeTabbedActivity`. Aunque pasara de ahí, winedroid todavía no corre código nativo: su propio análisis del APK dice `unsupported until native code is reached`, y Kiwi NXT es casi todo `libchrome.so`. En su código, esa respuesta es la misma para cualquier app con código nativo, en Linux y en Mac.

**La app mínima tampoco sirve ahí.** La del reproductor con gestos (10.77) no se cierra, pero la pantalla queda en blanco, con ventana y sin ella. Para saber por qué se armaron 2 apps de control con un texto y un botón:

- Con la pantalla escrita en XML: se ve, y el botón responde.
- Con la misma pantalla creada desde Java: en blanco. Los controles del reproductor se crean así.

winedroid no tiene adb, así que `scripts/11-probar-apk.sh` no lo puede usar. Su autor dice que está en una etapa muy temprana. **No se agrega como herramienta.** Vale la pena volver a mirarlo cuando corra código nativo.

**Opciones livianas para Linux con varios procesos.** Se encontraron 2 que no piden máquina virtual, y las 2 traducen apps de ARM64 en una PC común. En Ubuntu, AHL pide la contraseña de administrador una vez. Osmin autorizó correrlas. **Ninguna llegó a abrir Kiwi NXT, por la máquina de la nube y no por el APK:** su núcleo de Linux viene recortado y no deja agregar módulos.

| Opción | Cómo separa los procesos | Qué pasó en la nube |
|---|---|---|
| [AHL](https://github.com/Jimbambuli/ahl) 1.0 Beta 1 | Android 16 de código abierto, con cada app en su propio espacio aislado y procesos `isolatedProcess` | No arranca: `no window can show: /dev/udmabuf is missing` |
| [apklayer](https://github.com/erfanoabdi/apklayer) 0.5.28 | Servicios de Android sueltos, con las apps sobre la máquina de Java de la computadora. Firefox está en su lista de apps que funcionan | No arranca: `no render node for the host graphics HAL`. Pide una tarjeta gráfica, aunque sea simulada |

- La firma del AppImage de AHL coincide con la clave que publica su repositorio, y los 2 archivos de apklayer con su `SHA256SUMS`. Se corrieron sin red, fuera del repositorio y con un usuario sin privilegios.
- En una PC con Ubuntu 24.04 normal sí están esas piezas. AHL es la que más se acerca a lo que pide Chromium. apklayer le quita el aislamiento a su propio visor web, así que probaría menos.

**Otras opciones, leídas y sin correr**

| Opción | Dónde corre | Qué la frena |
|---|---|---|
| [redroid](https://github.com/remote-android/redroid-doc) y [Waydroid](https://github.com/waydroid/waydroid) | Linux con `binder` en el núcleo. Son un Android completo, con todos sus procesos | La máquina de la nube no tiene `binder`. Una PC con Ubuntu sí |
| [WSABuilds](https://github.com/MustardChef/WSABuilds) 2407.40000.4.0 | Windows 10 22H2 y Windows 11. Es un Android 13 completo en una máquina virtual | La nube es Linux. Pide virtualización, 8 GB de memoria y 10 GB libres. Microsoft dejó de darle soporte el 5 de marzo de 2025 |

- De WSABuilds, su autor avisa que las versiones con servicios de Google se cierran en Windows 11 desde junio de 2025. Si se prueba, conviene la que dice `NoGApps`: Kiwi NXT no necesita esos servicios.
- **Cuidado con las que traducen ARM64.** En el Android 12 emulado de 10.38, que también traducía, hubo que apagar el aislamiento de procesos para que Kiwi NXT abriera. Puede pasar lo mismo con AHL, apklayer y WSABuilds. Una falla ahí no significa que el APK esté mal.

**redroid en una máquina ARM64 de GitHub** era la opción más prometedora: Kiwi NXT corre ahí sin traducir nada, en un Android completo. Se probó el mismo día: con Android 11 se cierra (10.79) y con Android 15 abre (10.80).

**Mientras tanto**, lo que ya funciona en la nube con varios procesos es el emulador oficial con Android 10 de ARM64: la r3 abrió ahí (10.74). Es lento, pero es un Android completo.

**Sin probar:** Kiwi NXT en AHL, apklayer, Waydroid y WSABuilds. No cambió ningún parche ni script.

### 10.79 redroid en GitHub: Android 11 arranca en 14 segundos, pero Kiwi NXT se cierra (29 dic 2026)

**Se resolvió el mismo día usando Android 15 (10.80).** Con Android 11, 12 o 13 volvería a fallar igual.

**Qué se probó.** Osmin autorizó una sola corrida en GitHub Actions y eligió Android 11. El flujo fue temporal: corrió una vez y se borró. No usó llaves, no compiló y no publicó nada.

| Dato | Valor |
|---|---|
| Máquina | `ubuntu-24.04-arm` de GitHub, 4 núcleos ARM64 y 16 GB |
| Imagen | `redroid/redroid:11.0.0-latest`, `sha256:60b0810684be4578733a847be3314c50b70f73bc92405b5a627ebe9b633ebb5e` |
| Android | 11 (API 30), arm64-v8a, páginas de memoria de 4 KB, SELinux apagado |
| APK | `KiwiNXT-arm64-smalldownload.apk` de la r3 publicada, sin cambios |
| SHA-256 del APK | `f6fa81640a6fdfbc66594808dcb418efb8ccdf9d13878d35426f866db7485271` |
| Script | `scripts/11-probar-apk.sh`, con 45 segundos por apertura |

**Qué pasó**

- Android arrancó en 14 segundos. La corrida completa tardó 5 minutos y 12 segundos, casi todo en esperas puestas a propósito.
- Kiwi NXT se instaló bien, pero **se cerró sola en las 3 aperturas**, menos de medio segundo después de empezar a cargar: `Fatal signal 5 (SIGTRAP)` dentro de `libchrome.so`.
- Como no quedó abierta, no se pudo revisar la página de inicio, las páginas web, las extensiones, uBlock Origin, el menú ni los ajustes.

**Por qué se cierra.** Es una diferencia de ese Android con el núcleo de GitHub, no una falla del APK:

1. En las 3 aperturas, la última línea de Chromium antes del cierre es `SharedMemoryRegionGetProtectionFlags failed`.
2. Chromium comparte memoria entre sus procesos. En un teléfono con Android 11 usa `/dev/ashmem`. El núcleo de GitHub ya no lo trae, así que redroid usa el reemplazo, `memfd`.
3. Chromium 159 acepta `memfd` solo si viene sellado para que nadie le cambie el tamaño (`IsMemfdFd`, en `base/android/linker/ashmem.cc`).
4. El Android de esa imagen no lo sella. Se revisó su `libcutils.so`: no tiene esa parte.

En el código de Android, el sello no está en 11, 12, 13 ni en la primera 14, y sí en 15 y 16. **Las imágenes de redroid con Android 15 y 16 ya lo traen**: se bajaron y se revisó su `libcutils.so`, sin correrlas. Eso quita esta causa. No asegura que no aparezca otra.

El cierre de Tinydroid con una dirección web (10.77) muestra el mismo mensaje, y también imita Android 11. Puede ser la misma causa, pero no se confirmó.

**Para sacar capturas de las funciones**

- Cada captura de 1080 x 2280 tarda unos 0.4 segundos y sale nítida. Las de esta corrida solo muestran el inicio de Android, porque Kiwi NXT ya se había cerrado.
- Desde la nube no se pueden bajar los archivos adjuntos de Actions, pero sí el registro. Las capturas llegaron completas dentro del registro, y su SHA-256 coincidió.
- Faltaba lo principal: que Kiwi NXT se quedara abierta. Eso se logró en 10.80.

**No sirve para aprobar** memoria, batería, velocidad ni aislamiento de procesos: esta imagen corre con SELinux apagado.

No cambió ningún parche ni script.

### 10.80 Kiwi NXT abre en redroid con Android 15, en una máquina de GitHub (29 dic 2026)

**Lo que ya se puede usar:** `redroid/redroid:15.0.0-latest` en una máquina `ubuntu-24.04-arm` de GitHub. Es un Android completo, sin traducir el procesador, y sirve para revisar un APK y sacar capturas. Cada corrida necesita el permiso de Osmin.

**Qué se probó.** Osmin autorizó una segunda corrida: Android 16 y, si no abría, Android 15 en la misma. El flujo fue temporal, corrió una vez y se borró. No usó llaves, no compiló y no publicó nada. El APK es el mismo de 10.79 (r3 publicada, SHA-256 `f6fa8164…`), sin cambios ni opciones como `--no-sandbox`.

| Android | Imagen | Resultado |
|---|---|---|
| 16 | `redroid/redroid:16.0.0-latest` | **No arranca**, con 2 formas de darle `binder` |
| 15 (API 35) | `redroid/redroid:15.0.0-latest`, `sha256:81889852444606824d33eb0232fa5813bce3f0993afe871785120af0d7c991ad` | **Arranca en 16 segundos y Kiwi NXT abre** |

**Android 16.** Falla antes de llegar a la app: el programa que dibuja la pantalla (`surfaceflinger`) se cierra una y otra vez con `output buffer not gpu writeable`. Esa máquina no tiene tarjeta gráfica y dibuja con el procesador.

**Kiwi NXT en Android 15**

- **Abre y sigue viva.** `scripts/11-probar-apk.sh` terminó bien: se instaló, abrió, se cerró y se reabrió 2 veces, sin cierres. Confirma la causa de 10.79: con la memoria sellada ya no se cierra.
- **Páginas web.** Cargó la página de prueba 3 veces y `example.com`.
- **Extensiones.** Están las 4 incluidas: uBlock Origin 1.78.2, Kiwi NXT DevKit 0.2.1, Kiwi NXT Tienda 0.2.0 y Tamper Dev 2.1.0.
- **uBlock Origin bloquea.** Cortó Criteo y AdNexus en las 3 cargas, y la máquina sí llega a esas direcciones por fuera del navegador. DoubleClick, Google Analytics y AdSense salieron como "pasa". En las listas incluidas, los 2 primeros tienen reglas que cambian esa petición por un archivo inofensivo, y la página no puede notar la diferencia. De AdSense no se confirmó.
- **Procesos.** Hubo 6 procesos aislados a la vez, cada uno con su propio usuario y con el filtro `Seccomp` activo. SELinux está apagado en esa imagen, así que esto no aprueba el aislamiento.
- Los únicos cierres del registro son del Bluetooth de Android, que en esa máquina no existe.

**Capturas**

- Cada una tarda unos 0.2 segundos, a 1080 x 2280 y nítida. En el emulador de la nube tardaban de 8 a 60 (10.74).
- La app se pasó a español con `cmd locale set-app-locales`, sin tocar el resto del sistema.
- Salieron bien el menú de extensiones en español y las páginas. El tema oscuro salió con un aviso encima. **Faltaron la página de inicio, el menú principal y los ajustes.** Fue un error de la prueba: buscaba `menu_button` y tocó `extensions_menu_button`. La próxima tiene que buscar el nombre completo, `:id/menu_button`.
- En Android 13 o más nuevo tapan la pantalla 2 avisos: el de notificaciones al abrir y, más tarde, el de elegir navegador predeterminado. Hay que quitarlos antes de cada captura.
- La corrida completa tardó 10 minutos. De ahí, 4 se fueron esperando a Android 16. Empezando con Android 15 serían unos 5.

**Un detalle que apareció, sin arreglar.** En español de Latinoamérica, los lectores de pantalla leen el botón del menú como "Personalizar y controlar Google Kiwi NXT". Sobra "Google". El texto original trae un espacio especial (U+00A0) entre "Google" y "Chrome", y `scripts/kn-marca-textos.py` solo reconoce el espacio normal. Puede pasar en otros textos.

**Sin probar:** el menú principal, los ajustes, las descargas, los videos y las extensiones de la Chrome Web Store en este Android. Nada de esto aprueba memoria, batería ni velocidad: eso sigue siendo del teléfono real. No cambió ningún parche ni script.

### 10.81 Un flujo con botón para sacar capturas en GitHub (29 dic 2026)

**Estado:** unido a `main` el 28 de diciembre en la noche (PR 78). El botón ya sale en GitHub.

Osmin pidió dejar fijo lo de 10.80. Se lanza desde **Actions > Capturas**, y la guía es `tutoriales/CAPTURAS.md`.

| Pieza | Qué hace |
|---|---|
| `.github/workflows/capturas.yml` | El botón, con 3 campos: qué APK, en qué idioma y qué pantallas extra |
| `.github/scripts/kn-bajar-apk.sh` | Baja el APK de la última versión estable, de una etiqueta o de un run de Compilar sin publicar |
| `.github/scripts/kn-redroid.sh` | Arranca Android 15 con la imagen fija por su `sha256` |
| `scripts/12-capturas.py` | Recorre 8 pantallas y las rutas que se le pidan. Funciona con cualquier equipo conectado por adb |
| `.github/scripts/kn-juntar-capturas.sh` | Junta todo en un archivo para bajar, y lo deja también en el registro para un agente en la nube |

**Decisiones**

- **Solo lo lanza una persona.** No corre con cada cambio ni por horario. No compila, no publica y solo tiene permiso de lectura.
- **Las rutas se escriben como se ven en la app**, por ejemplo `Ajustes > Apariencia`. Así sirve para funciones nuevas sin tocar el script.
- **Un mismo ajuste cambia de nombre con el idioma.** Lo que aquí llamamos Apariencia se lee "Diseño" en español de Latinoamérica y "Aspecto" en el de España. El script acepta cualquiera de los nombres.
- **La página de fondo es la de prueba del proyecto** (`marca/capturar.js sitio`), igual que en las capturas del README.
- Corrige lo que falló en 10.80: busca los botones por su nombre completo, y quita el aviso de notificaciones y el de navegador predeterminado.

**Qué se probó**

- **Completo en GitHub, una vez**, con la r3 publicada y permiso de Osmin. Tardó 6 minutos y 11 segundos y salieron las 15 capturas: página, inicio, menú, extensiones, administrar extensiones, pestañas, ajustes, tema oscuro, Apariencia y Rendimiento y batería. Llegaron también por el registro.
- `pruebas/capturas.sh`: 24 comprobaciones con un Android simulado. Al volver a poner el error de 10.80 a propósito, fallan 8.
- Contra un Android 10 emulado, con sus propios ajustes: encontró un texto bajando por la lista y sacó la captura larga en 3 partes, hasta el final.
- `kn-bajar-apk.sh` bajó la r3 de verdad y su SHA-256 coincide. Las capturas de 10.80 pasaron por `kn-juntar-capturas.sh` y salieron iguales del registro.
- `shellcheck`, `actionlint` y los enlaces, sin errores.

**Qué se corrigió después de esa corrida**

- En la página de prueba y en la de inicio, Chromium puso encima el aviso "El Tema oscuro está disponible para los sitios". Ahora el script lo quita con el dedo.
- **Administrar extensiones** salió en blanco, a medio cargar. Ahora espera a que se vaya la barra de avance y a que la pantalla deje de cambiar.

**Sin probar:** estas 2 correcciones en GitHub (solo pasaron con el Android simulado), bajar el APK de un run de Compilar y los otros 2 idiomas. No cambió ningún parche.

### 10.82 Las capturas también salen con la interfaz limpia, el tema oscuro y Negro puro (29 dic 2026)

**Lo siguiente:** el pull request, cuando Osmin lo pida. Ya funcionó completo en GitHub.

Osmin quiere usar el flujo para mostrar cada función nueva y para renovar el README, con todos los aspectos de la app.

- **Estilos nuevos en `scripts/12-capturas.py`:** `limpia` (página, nombre del sitio al leer, inicio, menú desde abajo y panel de pestañas), `limpia-oscura` y `limpia-negra` (página e inicio). `oscuro` ya existía.
- **Se ponen con toques, como lo haría una persona:** Ajustes > Apariencia > Estilo de la interfaz > Limpio, y Tema > Negro puro. Al terminar todo queda como estaba, aunque algo falle a medias.
- **No da por buena una captura que no lo es.** Si la barra de abajo no aparece, si Negro puro no se enciende o si la página es muy corta para bajar, lo dice y sale con error.
- **No toca un estilo hecho a mano.** Si el ajuste dice "A tu gusto", regresar a Clásico borraría esa mezcla. Lo avisa y sigue con lo demás.
- **Casilla nueva en el botón:** toma las pantallas extra también en cada estilo. Va apagada, porque agrega unos 6 minutos.

**Qué se probó**

- **En GitHub, lanzado por Osmin** desde `claude/aportes`, con la r3 publicada y la casilla marcada: 38 capturas en 18 minutos y medio, sin faltar ninguna. Se revisaron una por una.
- **Otra corrida de Osmin**, ya con las correcciones de abajo y sin la casilla: 26 capturas en 13 minutos, sin faltar ninguna. En todas las de la página de prueba están las fotos, y la barra dice `cafe.example`, con su candado en la captura del nombre del sitio al leer.
- Ahí también se confirmaron las 2 correcciones de 10.81: la página de inicio sale sin el aviso encima, y Administrar extensiones, completa.
- `pruebas/capturas.sh`: 36 comprobaciones, todas pasan. Se rompieron a propósito 6 partes del script y en los 6 casos falló la comprobación que tocaba.
- `actionlint`, `shellcheck` y los enlaces, sin errores.

**Qué se corrigió después de la primera corrida**

- **Fotos que faltaban.** En 2 de las 38 capturas la página de prueba salió sin las fotos de los productos, y en la corrida de 10.81 pasó en 1 de 15. Ahora las fotos van dentro de la página y no hay que pedirlas. Lo que ven las capturas del DevKit no cambió.
- **La dirección.** La barra decía `http://localhost:8099`. Ahora la página abre como `https://cafe.example/`, igual que en las capturas del README. `.github/scripts/kn-sitio.sh` le da ese nombre al Android de la corrida y le instala un certificado que se hace ahí mismo. Si Kiwi NXT no logra abrirla así, avisa y usa la dirección anterior.

**Sin explicar:** por qué faltaron esas fotos. En Chrome 138 de escritorio con nuestro uBlock Origin no pasó en 6 arranques. Puede ser la conexión con el Android de GitHub, que la captura se tomó antes de tiempo, o Kiwi NXT al abrir una página recién arrancado. Vale la pena fijarse en un teléfono: con Kiwi NXT cerrado, abrir un enlace desde otra app y ver si salen todas las imágenes.

**Sin probar:** los idiomas `es` y `en-US`, y bajar el APK de un run de Compilar. No cambió ningún parche.

### 10.83 Los 471 parches de Helium, revisados, y un segundo perfil para el ruido (29 dic 2026)

**Lo siguiente:** compilar el APK, cuando Osmin quiera, y probarlo en un teléfono con la lista de `docs/PARCHES-HELIUM.md`, sección 7. También decidir los 6 de su tabla "Los decide Osmin".

Osmin pidió 2 cosas: pasar a Kiwi NXT todos los parches de Helium que sirvan en Android, organizados por carpetas, y agregar el ruido completo con un perfil más estricto para quien compara precios o navega con proxy o VPN. La lista completa, con el porqué de cada uno, está en `docs/PARCHES-HELIUM.md`.

**Qué se hizo**

- **12 parches nuevos** en `patches/KiwiNext/helium/` y `patches/KiwiNext/upstream-fixes/`, con las mismas carpetas que usa Helium. 6 vienen de Helium (3 de ellos son arreglos de Chromium que todavía no llegan a la 159), 3 son versiones adaptadas a Android y 3 son propios.
- **El ruido de Helium ya estaba completo** en `proteccion-1`. Encima va el perfil **Privacidad Kiwi**, que además esconde el modelo del teléfono y de los gráficos, la memoria, la conexión, las voces, los otros idiomas y las medidas exactas, y no deja que una llamada pregunte la dirección real detrás de un proxy. Viene apagado.
- **Zona horaria que ven los sitios**, en la misma pantalla. Viene en la del teléfono.
- **Las subcarpetas tienen su orden** en `patches/KiwiNext/series`. `scripts/01-preparar.sh` se detiene si falta un parche en esa lista o si sobra. Los sueltos no se movieron.

**Qué se aprendió**

- **Copiar a Helium tal cual no siempre protege.** Helium apaga `kPlatformAgnosticXGeo` para que las búsquedas no lleven la ubicación. En Android, apagarlo vuelve a encender el código viejo en Java, que sí la manda. Por eso `kiwi-buscar-sin-ubicacion` es propio.
- **Borrar los datos de un solo sitio no le cambiaba el ruido**, solo borrar los de todos. Corregido en los 2 perfiles.
- **WebGL era un hueco:** una página podía leer el mismo dibujo con `readPixels`, sin el ruido que sí lleva `toDataURL`. Privacidad Kiwi lo tapa cuando es una imagen, y deja en paz los cálculos y los juegos.
- **Se puede compilar una parte de Chromium sin GitHub.** El compilador, Rust y el sistema base de Linux se bajan de `commondatastorage.googleapis.com`. Con `target_os="linux"` y los archivos que cambian como objetivo, son unos 20 minutos en una máquina de 4 núcleos. No reemplaza a la compilación de Android, pero encuentra los errores de C++ antes de gastar horas.

**Qué se probó**

- `scripts/06-probar-version.sh`: los 12 entran limpios en Chromium 159.0.8154.112. El único que marcó fue `proteccion-5`, que no cambió: esa red no dejaba bajar los archivos de BoringSSL. En una copia completa del código sí entra.
- **44 de los 46 archivos de C++ que cambian compilan**, sin errores ni avisos, con el compilador de Chromium 159. También el código que conecta `navigator.deviceMemory` con las páginas. Faltan `website_preference_bridge.cc` y `qr_code_generator_android.cc`, que solo existen en Android.
- El cambio del modelo de gráficos, con 17 nombres (Adreno, Mali, Xclipse, PowerVR y algunos mal escritos): siempre da uno de la misma generación, y lo que no conoce lo deja igual.
- La lista de zonas horarias, con los datos de Android 15: las 29 ciudades salen con su nombre en español y en inglés, y con su diferencia horaria.
- Los textos nuevos salen en español de España, de Latinoamérica y en inglés.
- `pruebas/correr.sh` de `base`, `arbol`, `servidor`, `errores`, `tramo`, `ublock`, `actualizaciones` y `extensiones`: 189 comprobaciones, todas pasan. Hay 7 nuevas para las subcarpetas.

**Sin probar:** el APK completo, el Java de los ajustes (solo se revisó que esté bien escrito, no que compile con lo demás) y todo lo que se ve en un teléfono.

### 10.84 Aviso de la wifi que pide iniciar sesión, y ECH opcional (29 dic 2026)

**Lo siguiente:** compilar el APK, cuando Osmin quiera, y probar los puntos 9 a 11 de `docs/PARCHES-HELIUM.md`, sección 7.

Osmin decidió sobre los parches de Helium que quedaban en duda: sí a `connectivity-check`, sí al traductor solo si Helium ya traía su servidor puesto, y `disable-ech-flag` como algo opcional y avanzado, para cuando una red o un sitio no carga y el navegador lo detecte.

**Qué se hizo**

- **`helium/core/kiwi-wifi-con-inicio-de-sesion`.** Cuando una página no carga y Android dice que la red pide iniciar sesión, sale un aviso con un botón que abre la página de esa red. Antes, en Android, Chromium solo lo sabía si fallaba el certificado. Si el DNS seguro no tiene alternativa, el botón abre los ajustes de wifi de Android, porque esas redes bloquean ese DNS hasta que entras.
- **`helium/core/network/kiwi-ech-opcional`.** En **Protección contra el rastreo > Avanzado** hay un ajuste con 3 opciones: encendido y preguntar si algo no carga (así viene), siempre encendido y siempre apagado. Si una página con HTTPS falla con un error que puede ser de ECH, ofrece probar sin él, una vez por sitio. Si así carga, queda apagado hasta abrir otra vez el navegador. Si tampoco carga, lo vuelve a encender y lo dice.
- **El traductor no entra.** Los 4 parches de Helium son el hueco para enchufar un traductor: no traen servidor, ni API, ni traductor, y vienen apagados. Nadie llama a la función que registraría uno.
- **`web-push-service` y `add-cache-encryption-flag` quedan fuera.** Lo decidió Osmin: el primero gasta batería y depende de un servidor ajeno, y el segundo da más trabajo al procesador en cada página.

**Qué se aprendió**

- **La prueba de conexión no necesita servidor en Android.** El de Helium pregunta a `heliumconnectivitycheck.com`. Android ya hace esa prueba al conectarse, y se le puede preguntar el resultado sin salir a internet.
- **Quedaba una dirección de Google:** el aviso de certificado de Chromium abría `connectivitycheck.gstatic.com` para llegar a la página de la red. Ahora los 2 avisos abren `neverssl.com`, que existe para eso, y solo cuando tocas el botón.
- **Apagar ECH no cambia el ruido, pero sí cómo se ve la conexión.** Chrome manda esa parte del mensaje siempre, hasta en sitios que no la usan. Sin ella, el teléfono se distingue más. Por eso no se apaga solo, y el ajuste lo explica.
- **Chromium ya tenía el ajuste de ECH por dentro** (`ssl.ech_enabled`), y se aplica al momento, también en HTTP/3. No hizo falta tocar el código de red.
- **Se pueden comprobar los tipos del Java sin el SDK de Android completo.** `javac` con el código de Chromium, las constantes generadas por sus propios scripts y unas piezas simuladas de androidx encuentra los errores en segundos. Encontró uno de verdad: una clase del DNS seguro que no se puede usar desde fuera de su paquete.

**Qué se probó**

- `scripts/06-probar-version.sh`: los 2 entran limpios en Chromium 159.0.8154.112. Sigue marcando `proteccion-5`, por lo mismo de 10.83: esta red no deja bajar los archivos de BoringSSL.
- **Cuándo avisa y cuándo no:** las 2 clases nuevas, sin cambios en su lógica, con una red y un navegador simulados. 51 comprobaciones: un corte suelto no avisa, dos seguidos sí, los errores ajenos a ECH no, sin red no, una recarga cancelada no confunde, y las redes con inicio de sesión tienen prioridad.
- Los tipos de todo el Java de los 14 parches, contra el código de Chromium. En 10.83 solo se había revisado que estuviera bien escrito.
- Los textos nuevos, en español de España, de Latinoamérica y en inglés.
- `pruebas/correr.sh` de `base`, `arbol`, `servidor`, `errores`, `tramo`, `ublock`, `actualizaciones` y `extensiones`: 189 comprobaciones, todas pasan. También `shellcheck` y los enlaces.

**Sin probar:** el APK completo, y los 2 avisos en un teléfono con una red de verdad que pida iniciar sesión o que bloquee ECH.

### 10.85 Kiwi NXT Proxy 0.0.1, y proxies que Chromium no aceptaba (29 dic 2026)

**Lo siguiente:** compilar el APK, cuando Osmin quiera, y pasar la lista del final en un teléfono, con proxies de verdad. Ya está en `main` ([pull request 81](https://github.com/TheOsminShow/Kiwi-Next-VbCd/pull/81)).

Osmin pidió que las extensiones de proxy y VPN funcionen bien, una extensión propia con perfiles de proxies HTTP, HTTPS, SOCKS4 y SOCKS5, y una forma de usarlos en redes que los bloquean (operadores, universidades, Venezuela). Usa proxies comprados, como NaProxy y Novada, en formato `ip:puerto@usuario:contraseña`.

**Qué se hizo**

- **Extensión Kiwi NXT Proxy 0.0.1**, incluida y apagada hasta que se usa. Va aparte del DevKit para que cada una pida solo sus permisos. Cómo se usa: `extensiones/README.md`.
- **`kiwi-socks5-con-clave`.** Chromium solo acepta SOCKS5 sin contraseña, y casi todos los de pago la piden. Ahora se la pide a la extensión, igual que con un proxy HTTP. Sirve para cualquier extensión.
- **`kiwi-encadenar-proxies`.** Entrar por un servidor HTTPS y salir por el proxy comprado, sea HTTP, HTTPS o SOCKS5. Es lo que Clash y mihomo llaman `dialer-proxy`.
- **`helium/core/network/kiwi-pedido-partido-al-proxy`.** La opción de partir el inicio de las conexiones seguras sirve también con proxies HTTP. Viene apagada.
- **Kiwi NXT Tienda** reconoce a la nueva como incluida. No cambia de versión.

**Qué se decidió y por qué**

- **"Smart Routing" de Proton no pasa bloqueos.** Da IP de un país con servidores que están en otro ([su explicación](https://protonvpn.com/support/how-smart-routing-works)). Lo que pasa bloqueos es disfrazar la conexión. Por eso la **Conexión inteligente** de la extensión hace otra cosa: prueba servidores, puertos y entradas, y usa lo que conecte.
- **Un proxy HTTP o SOCKS comprado no se puede disfrazar solo desde el teléfono.** Hay que llegar a él por dentro de otra cosa: la VPN que ya funciona, un servidor HTTPS propio en el 443 o una app con VLESS + Reality.
- **No se metió mihomo en el navegador.** clash-verge-rev usa mihomo, no el Clash original, y los dos son GPL-3.0, así que la licencia lo permite. Pero son decenas de MB y otro programa encendido, con su gasto de memoria y batería. Quien lo quiera usa FlClash o v2rayNG, y la extensión se conecta a ellos. No se copió código de ninguno.
- **NaProxy usa el puerto 1000 y Novada el 7777**, 2 de los que Osmin dijo que bloquean. **Mi red** lo comprueba.

**Qué se aprendió**

- **Chromium se cerraba con una cadena si el primer proxy pedía contraseña.** El parche lo corrige.
- **Los nombres `.localhost` nunca van por un proxy.** Las guías de Caddy usan uno como nombre secreto, y con un navegador Chromium no despierta al servidor. La extensión lo avisa.
- **Cambiar de usuario en el mismo servidor no bastaba con cambiar la contraseña:** Chromium guarda la anterior y las conexiones abiertas. Se limpian las de ese proxy con `browsingData`, sin tocar los demás sitios.
- **Una contraseña mala llega como página 407**, no como error de red.
- **Una prueba puede pasar aquí y fallar en GitHub por la versión de Chromium.** La de los 44 px falló en su Chrome 153: ahí una página de extensión no se cree táctil, y si se activa a mano lo olvida al recargar. La prueba lo activa justo antes de medir. Para repetir una falla así, se baja esa versión de `storage.googleapis.com/chrome-for-testing-public` y se pone su ruta en `CHROMIUM`.

**Qué se probó**

- `scripts/06-probar-version.sh`: los 3 entran limpios en Chromium 159.0.8154.112. Sigue marcando `proteccion-5`, por lo mismo de 10.83.
- **El código de red de Chromium 159 con los 3 parches, compilado en Linux** y usado contra proxies de verdad en la misma máquina: SOCKS5 con contraseña buena, mala y sin ella, con respuestas de byte en byte y con cortes; cadenas de HTTPS a HTTP, HTTPS y SOCKS5 con contraseña en los dos; y el pedido partido, visto en las llamadas al sistema. También con un Caddy real con `forwardproxy`, por HTTP/2.
- **Las pruebas propias de Chromium para esa parte:** de 1,395 fallan 2, las dos esperadas. `ProxyChainTest.IsValid` exige que no se pueda terminar en SOCKS5, que es justo lo que cambia el parche. `SOCKS5ClientSocketTest.PartialReadWrites` falla por ungoogled-chromium, que cambia los nombres de Google en los textos.
- La extensión en un Chromium de verdad, con proxies de los 4 tipos: 54 comprobaciones nuevas. En total, 310 de las extensiones y 189 de los scripts, todas pasan. También `shellcheck` y los enlaces.

**Sin probar:** el APK, un teléfono, los proxies de NaProxy y Novada, y una red que bloquee de verdad. El `Caddyfile` se probó con un certificado propio, no con un dominio real.

**Qué probar en el teléfono**

1. Pegar una lista en Kiwi NXT Proxy, tocar **Conectar** y ver la IP del proxy en una página que la muestre.
2. Lo mismo con un SOCKS5 con contraseña.
3. Poner mal la contraseña: tiene que decirlo, sin salir con la IP propia.
4. En la red que bloquea, **Mi red** > **Revisar**: anotar qué dice del servidor y de los puertos 1000, 7777, 8810 y 9919.
5. En esa red, encender la VPN del teléfono y volver a conectar.
6. Quitarle el proxy y ver que todo cargue como antes.

### 10.86 Kiwi NXT Proxy 0.0.5, y tema claro y oscuro en las 3 extensiones (29 y 30 dic 2026)

**Lo siguiente:** compilar el APK, cuando Osmin quiera, y pasar la lista del final en un teléfono. Ya está en `main` ([pull request 83](https://github.com/TheOsminShow/Kiwi-Next-VbCd/pull/83)).

Osmin entregó 2 investigaciones sobre cómo llegar a un proxy en redes que bloquean puertos, VPN o proxies (universidades, gobiernos, operadores). Pidió usarlas en Kiwi NXT Proxy: una prueba que diga qué bloquea, opciones avanzadas, guías para un VPS propio y ruido en la conexión. También un interruptor de tema en las 3 extensiones. El plan, con lo que se puede y lo que no: `docs/PLAN-PROXY-0.0.5.md`.

**Qué se hizo**

- **Interruptor de tema claro y oscuro** en DevKit 0.2.5, Tienda 0.2.5 y Proxy 0.0.5. Sin tocarlo, siguen al navegador o al teléfono.
- **Mi red > Revisar mi red.** Dice el tipo de bloqueo (portal, reloj, certificado cambiado, DNS, nombre, IP, puertos, proxy reconocido, UDP, descargas cortadas) y qué sirve, qué quizá y qué no en esa red. No necesita un servidor.
- **Mi red > Buscar un camino.** Prueba un servidor en otros puertos y con otros tipos.
- **Más > Contra bloqueos.** Usar el camino más rápido, primero los cifrados o solo los cifrados.
- **Más > Ruido en la conexión.** Visitas de relleno por el proxy, con tamaños y tiempos al azar y un tope por día. Viene apagado.
- **Guías.** Rentar un VPS sin saber Linux, VPN con disfraz para quien no quiere rentar, y qué hacer si algo falla. Dos asistentes hacen el guion que se pega al crear el VPS: el **puente HTTPS** para el proxy comprado (Caddy) y **VLESS + REALITY** (Xray).
- IPRoyal y parecidos: el país y la sesión también se cambian cuando van en la contraseña.

**Qué se decidió y por qué**

- **El puente es HTTPS y no SOCKS5.** Chromium solo acepta HTTPS como primer salto, y SOCKS5 viaja sin cifrar.
- **El ruido no pasa bloqueos, y la pantalla lo dice.** No cambia el puerto, la dirección ni el saludo. No se agregan cabeceras ni datos raros: harían a la persona más fácil de reconocer.
- **La extensión no habla VLESS ni REALITY.** Una extensión no puede abrir conexiones propias. Eso lo hace la app, y la extensión se conecta a ella o va por dentro de su VPN.
- **El guion baja Xray de sus releases y revisa su suma.** Para Caddy tiene 3 caminos, porque el que ya viene hecho solo existe para procesadores Intel y AMD.
- **Nada de la investigación se copió como código.** Los guiones y las configuraciones se escribieron desde cero.

**Qué se aprendió**

- **Xray rechaza desde noviembre de 2026 a quien no ofrece `X25519MLKEM768`.** v2rayNG lo ofrece siempre. mihomo (FlClash) solo con `support-x25519mlkem768: true`, en el archivo o en el enlace. Sin eso, el teléfono ve el certificado del sitio que se imita y no conecta.
- **Xray va a quitar `blackhole`.** Se usa `freedom` con una regla `firewall` que corta todo.
- **El `Caddyfile` del README de la 0.0.1 estaba mal.** Sin `:443,` delante del dominio, Caddy contesta 200 a todo y no hace de proxy. Corregido.
- **Un archivo PAC con una letra acentuada, aunque sea en un comentario, lo rechaza `chrome.proxy`** y deja de funcionar todo.
- **El dominio gratis (sslip.io) comparte un límite de certificados por semana** entre todos los que lo usan. Let's Encrypt se lo ha subido muchas veces, según su autor, pero se puede llenar. Por eso la guía sugiere uno propio.

- **La medida de los 44 px volvió a fallar en el Chrome 153 de GitHub,** por lo mismo de 10.85, en 2 pruebas nuevas. Ahora `conElDedo`, en `pruebas/devkit/util.js`, activa el modo táctil y confirma que quedó puesto. De paso se vio que `red-bloqueada` buscaba los botones en un lugar que no existe y pasaba sin medir nada: ahora también cuenta cuántos midió.

**Qué se probó**

- 812 comprobaciones: 421 de las extensiones, en un Chromium 159 de escritorio, y 391 de los scripts. Las nuevas son `tema-cambio`, `red-bloqueada`, `disfraz` y `vps`.
- **Los guiones completos, en un Ubuntu 24.04 aislado,** con el cortafuegos y `systemctl` simulados. El de Caddy sacó su certificado de Pebble, el Let's Encrypt de prueba, y quedó publicado en unos 20 segundos, con el Caddy ya hecho y con el oficial.
- **`vps-real.js`, 27 comprobaciones con Caddy 2.11.9, Xray 26.12.22 y mihomo de verdad:** el navegador sale por el puente con lo que pone la guía; un proxy HTTP y un SOCKS5 con contraseña funcionan por dentro; nadie entra a la red interna del VPS; sin la clave no se nota que es un proxy; y REALITY conecta con el archivo de FlClash y con el enlace.
- `scripts/06-probar-version.sh` con la 159.0.8154.112: todos entran, menos `proteccion-5`, que aquí no se puede revisar por lo mismo de 10.83. Esta vez no se cambió ningún parche de Chromium, solo el que lleva las extensiones.
- `shellcheck` en `pruebas/` y en los guiones, y los enlaces de los documentos.

**Sin probar:** el APK, un teléfono, un VPS rentado de verdad, los proxies de Osmin y una red que bloquee. El navegador de las pruebas no lleva el parche de las cadenas, así que el proxy por dentro del puente se probó hablando con Caddy igual que lo hace el navegador, no con el navegador. Tampoco se alcanzan desde aquí sslip.io, caddyserver.com ni los sitios que se imitan, y no se probó en un servidor ARM ni con Debian.

**Qué probar en el teléfono**

1. El interruptor de tema en las 3 extensiones, y que sigan al teléfono si no se tocan.
2. En la red que bloquea: **Mi red > Revisar mi red**, y anotar qué tipo de bloqueo dice.
3. **Mi red > Buscar un camino** con un proxy comprado.
4. **Guías > VPS de puente**, de principio a fin, con un proxy comprado HTTP y uno SOCKS5.
5. Con el puente puesto, ver en una página que la IP sea la del proxy comprado y no la del VPS.
6. Encender el ruido un rato y ver que el gasto del día no pase del tope.

### 10.87 La corrida 23 no pudo continuar, por un dominio que el árbol ya tenía cambiado (30 dic 2026)

**Lo siguiente:** fusionar este arreglo y, con el permiso de Osmin, **Run workflow** en `main`, con `52351964199` en `continuar_run`. Osmin prefirió pasarlo antes a `main`: así el Release apunta a un commit de esa rama. Ese árbol vence el 31 de diciembre a las 12:23 de la tarde, hora de El Salvador. Después de esa hora solo queda compilar de cero, unas 13 horas.

Osmin pidió compilar el APK con lo nuevo de 10.83 a 10.86. La corrida `52651530057` salió de `main`, continuando la `52351964199`, y se detuvo a los 17 minutos, antes de compilar: "La versión nueva de `kiwi-wifi-con-inicio-de-sesion.patch` no aplica en `CaptivePortalHelper.java`". El árbol guardado no se dañó y sirve igual.

**Por qué falló**

- Al compilar de cero, `build.sh` cambia los dominios de Google después de poner los parches, en los archivos de `domain_sub_2.list`. En el árbol guardado, `gstatic.com` ya dice `95tat1c.qjz9zk`.
- Ese parche quita una línea que dice `gstatic.com`. Al compilar de cero entra bien. Al continuar, esa línea ya no está así. Es el primer parche al que le pasa.
- **El ensayo de antes de lanzarla dijo que todo entraba, y estaba mal.** Esa lista escribe las rutas con `./` delante. El ensayo no las reconoció, se saltó la segunda sustitución y no avisó.

**Qué se corrigió:** `scripts/kn-actualizar-arbol.sh` cambia los dominios en la parte del parche que toca uno de esos archivos, con las mismas reglas de ungoogled-chromium que van dentro del árbol. Si faltan las reglas, pide empezar de cero sin tocar nada.

**Qué se aprendió**

- Un ensayo solo vale si también repite la falla. Este ya lo hace: con el guion anterior se detiene en el mismo archivo y con el mismo mensaje que GitHub.
- `scripts/06-probar-version.sh` tiene el mismo descuido con `./` en su aviso "OJO: pasa por la segunda sustitución de dominios", que por eso nunca ha salido. No afecta el resultado de esa prueba y no se tocó.

**Qué se probó**

- El ensayo, con los archivos de Chromium 159.0.8154.112 que tocan los parches y todos los textos: el guion corregido deja 0 diferencias con el árbol hecho de cero, y la misma huella. La huella del árbol de partida es la de la corrida 22.
- `pruebas/arbol.sh`: 44 comprobaciones, 7 nuevas. Con el guion anterior fallan 5 de esas 7. También `servidor`, `base`, `tramo` y `errores`, y `shellcheck`.

**Sin probar:** el árbol real de 20 GB, que no se puede bajar desde aquí, y la compilación de los 17 parches nuevos.

### 10.88 La Consola del DevKit, del fork de duchuAz (30 dic 2026)

**Lo siguiente:** ya está en `main` (PR 85). El DevKit quedó con el número 0.2.5b y con más correcciones: 10.89.

Osmin pidió comparar el [fork de duchuAz](https://github.com/duchuAz/Kiwi-Next-VbCd) con este repositorio y ver si convenía traer algo. El fork es nuestro `main` (`65d6fa6`) más 4 commits, con 3 cambios. Osmin aprobó traer uno.

| Cambio del fork | Decisión | Por qué |
|---|---|---|
| Pestaña **Consola** en el DevKit (0.3.0) | Entra, con 4 correcciones | El DevKit no tenía nada así |
| `kiwi-tienda-en-tienda-chrome` | No entra | Quita un bloqueo que aquí no existe |
| `zzz-siempre-activo-en-segundo-plano` | No entra como está | Gasta batería de fábrica y Android puede cerrar la app |

**Qué se hizo.** Los 2 commits de la Consola entraron con su autor. Encima van estas correcciones:

1. **Se borraba sola.** Si un `iframe` de otro sitio se recargaba o llamaba a `console.clear()`, se vaciaba toda la lista. Ahora solo la vacía la página.
2. **Los objetos de esos `iframe` no se desplegaban.** Se le pedían a la página, y cada `iframe` guarda los suyos.
3. **Estaba siempre encendida.** Ahora se enciende al abrir su pestaña y se apaga al cerrar el DevKit, también si queda una velocidad activa. No se pierde nada: Chromium guarda los registros y los manda al encenderla. Los objetos de antes salen como `Object`, sin resumen, y al tocarlos se ven completos.
4. **Al abrir el DevKit se veían 2 paneles a la vez,** Red y Consola.

**Por qué no entró el parche de la Tienda.** Chromium no deja que las extensiones escriban en su tienda, y para eso compara la dirección con las 2 que lleva escritas en `extension_urls.cc`. Ese archivo está en la lista de dominios que ungoogled-chromium cambia: `chromewebstore.google.com` pasa a `chromewebstore.9oo91e.qjz9zk`, y el bloqueo ya no reconoce la tienda real. Se comprobó en Chromium 159.0.8154.112 con una tienda simulada en esta máquina: con la dirección original la barra no sale, y con la cambiada sí. Si en un teléfono no sale, la causa es otra.

**Por qué no entró el de segundo plano,** leyendo su código y el de Chromium:

- No deja dormir al procesador desde que se abre el navegador, sin límite, y viene encendido.
- Usa un servicio `dataSync`. Desde Android 15, el sistema lo limita a 6 horas al día y cierra la app si no se detiene cuando se lo piden. El parche no atiende ese aviso.
- Tampoco congela las páginas guardadas para volver atrás. Chromium descarta la que siga ejecutando código, así que volver atrás recargaría más.
- 2 de sus 5 traducciones llevan un número que no corresponde, y saldrían en inglés.

La idea sirve si se hace de nuevo: apagada de fábrica, solo para las pestañas que se elijan y con un límite de tiempo.

**Qué se aprendió**

- Se dijo que un sitio podía notar la Consola encendida. En Chromium 159, 5 trucos conocidos para notarla no la notan. Lo que sí se midió es el costo: una página que escribe muchos registros tarda de 3 a 4 veces más en hacerlo con la Consola encendida. Con el DevKit en Red no cambia.
- Antes de quitar un bloqueo de Chromium que habla de un dominio de Google, conviene ver si el archivo está en `domain_substitution.list`.

**Qué se probó**

- `pruebas/correr.sh devkit` en Chromium 159.0.8154.112: 462 comprobaciones. Son 41 nuevas: 27 de `consola.js`, de duchuAz, y 14 de `consola2.js`, que revisan las 4 correcciones.
- El parche de las extensiones incluidas del fork salió igual al regenerarlo desde su código: no traía nada escondido. Se regeneró con las correcciones, y también `kiwi-devkit.zip`.
- `scripts/06-probar-version.sh`: todos entran, menos `proteccion-5`, que aquí no se puede revisar por lo mismo de 10.83. `shellcheck` y los enlaces de los documentos.

**Sin probar:** el APK y un teléfono. Tampoco se corrió `consola2.js` contra el código original del fork, para ver que ahí falla. De la corrección 4 sí se vio la falla antes de arreglarla.

### 10.89 La Consola sin fallas, y seguir activo en segundo plano (30 dic 2026)

**Lo siguiente:** ya está en `main` (PR 86) y compilado: 10.91. Falta probar las 2 cosas en un teléfono.

Osmin pidió 3 cosas: que la Consola no tenga errores, un **Seguir activo en segundo plano** en los ajustes avanzados del reproductor y apagado de fábrica, y saber cómo se comprobó que el bloqueo de la Tienda no existe. Después pidió que el DevKit se llame 0.2.5b.

#### La Consola

Se buscaron fallas a propósito en la versión que ya estaba en `main`, y se arreglaron 13:

| Qué pasaba | Cómo quedó |
|---|---|
| Una promesa que nunca termina trababa **Ejecutar** | Se puede seguir ejecutando. Avisa qué está esperando, y si terminó o se perdió al recargar |
| `Map` y `Set` se veían sin contenido | Se ve en el resumen y al desplegar |
| La sangría de `console.group` de un `iframe` movía los registros de la página | Cada uno lleva la suya |
| Al filtrar, la lista saltaba a lo más viejo | Se queda donde estaba |
| `throw 'texto'` y `Promise.reject('motivo')` no decían el motivo | Lo dicen, también si es un objeto o tiene varias líneas |
| Un `Error` mostraba su pila 2 veces | Una |
| La sangría seguía después de navegar con Conservar | Vuelve a cero |
| Al volver a conectar se repetían los registros | No se repiten |
| Lo borrado con Limpiar volvía al abrir otra vez | Se borra también en Chromium |
| Una promesa atendida después seguía como error | Se quita |
| Desplegar una lista de 50 000 pintaba 50 001 filas, en 2463 ms | De 100 en 100, con **Ver más**: 64 ms |
| Al abrir el teclado, lo nuevo quedaba tapado | La lista sigue al final |
| 4000 registros seguidos tardaban más de 45 s con un procesador 4 veces más lento | 2.3 s: se pinta una vez por cuadro |

Además, `console.clear()` con Conservar puesto ya no borra: avisa, como en DevTools.

**El número.** Chromium solo acepta números en `version`. El DevKit lleva `version` 0.2.5.1 y `version_name` 0.2.5b, y todas sus pantallas muestran esta última. Por dentro no puede decir 0.2.5: la corrida 52659334730 ya lleva esa, y el navegador solo cambia una extensión incluida si el número es otro. Quien instalara ese APK se quedaría sin la Consola.

#### Seguir activo en segundo plano

Parche nuevo: `video-seguir-activo-en-segundo-plano.patch`. La opción está en **Configuración > Video y audio > Ajustes avanzados del reproductor**, apagada de fábrica. Se aplica al volver a abrir el navegador.

**El problema.** Mientras algo suena, Chromium y Android no duermen la página. Cuando la canción se acaba, Chromium quita la notificación de reproducción: a los 500 ms, o al instante si el teléfono está bloqueado. Sin ella, Android puede dormir el navegador antes de que la página ponga la siguiente, y la lista se corta. Por su lado, la página se frena a los 30 segundos de silencio.

**Lo que hace.** Si algo termina por sí solo con el navegador fuera de la vista, conserva hasta 5 minutos 3 cosas: la notificación que ya estaba, la prioridad del proceso de la página y el procesador despierto. Se suelta todo al empezar lo siguiente, al quitar la notificación, al volver a la página o a los 5 minutos.

**En qué se diferencia del de duchuAz.** La idea es suya y el código es propio. No usa un servicio nuevo, así que no le toca el límite de 6 horas de Android 15. No agrega notificaciones ni permisos. No mantiene el procesador despierto si nada sonó, y viene apagado.

**Lo que no cubre**

- Una canción que se corta a la mitad porque se fue la red.
- Los sitios que se pausan solos al dejar de verse. Para eso está **Seguir sonando con la pantalla apagada**, y para los videos hacen falta las 2.
- Los teléfonos que cierran apps para ahorrar batería, aunque tengan notificación.

#### Cómo se sabe que el bloqueo de la Tienda no existe

Se comprobó de 3 formas:

1. **En el código.** `ChromeExtensionsClient::IsScriptableURL` le pregunta a `extension_urls::IsWebstoreDomain`, que compara con las direcciones de `extension_urls.cc`. Ese archivo está en `domain_substitution.list`.
2. **En el APK publicado.** El `libchrome.so` de la r3 (SHA-256 `f6fa8164…5271`, el mismo del Release) trae `https://chromewebstore.9oo91e.qjz9zk/` y `chrome.9oo91e.qjz9zk/webstore`. Queda una dirección real, `https://chromewebstore.google.com`, pero la puso la base y solo sirve para pedir el sitio de escritorio.
3. **En Chromium 159, con una tienda simulada:** con la dirección original la barra no sale, y con la cambiada sí (10.88).

Falta verlo en un teléfono: basta abrir la ficha de una extensión en `chromewebstore.google.com` con la r3.

**Qué falló en el camino**

- El parche nuevo no entraba. Se había escrito sobre el árbol ya terminado, y los de `helium/` van después de los sueltos y tocan los mismos renglones. Se rehízo en su lugar, sin tocar los renglones que ellos buscan.
- El texto de la opción decía que al pausar no hacía nada. No era exacto: la página también espera 5 minutos para dormirse, aunque el teléfono sí puede dormir. Se quitó.
- Se había dicho que Chromium espera 5 segundos después del último sonido. Son 30.

**Qué se aprendió**

- Al acabarse algo, Chromium avisa "no se puede controlar y en pausa" de un solo golpe. Si una persona pausa, avisa primero "en pausa" y sigue siendo controlable. Con eso se distinguen los 2 casos.
- Un parche suelto se escribe sobre el árbol que hay en su turno, no sobre el final.
- `MediaSessionHelper.java` corre en Java normal con unas piezas simuladas de Android. Así se probó en 5 segundos lo que en un teléfono pide esperar 5 minutos por caso.

**Qué se probó**

- `pruebas/devkit/consola3.js`: 27 comprobaciones nuevas. Con el código que estaba en `main` fallan 10 y se detiene.
- `pruebas/segundo-plano.sh`: 25 comprobaciones nuevas, con el archivo real de Chromium. Con 5 errores puestos a propósito, falla en los 5.
- `MediaSessionHelper.java` compila con las clases reales de Android 15. Los 2 archivos de ajustes compilan con piezas simuladas, y el interruptor sale apagado de fábrica.
- `pruebas/correr.sh` completo: 915 comprobaciones. También `shellcheck` y los enlaces de los documentos.
- `scripts/06-probar-version.sh`: todos entran, menos `proteccion-5`, que aquí no se puede revisar por lo mismo de 10.83. En GitHub sí se revisa.

**Sin probar:** el C++ de los 2 archivos que cambian no se compiló, porque aquí no se puede bajar todo lo que pide. Tampoco hay APK, ni prueba en un teléfono, ni medida de la batería.

### 10.90 La corrida 24 terminó: primer APK con lo de 10.83 a 10.86 (30 dic 2026)

**Lo siguiente:** probar la corrida 25, que trae todo esto y más (10.91 y 10.92). Esta pasó Capturas completa, sin cierres. No está en Releases.

Con el permiso de Osmin, la corrida `52659334730` salió de `main` (commit `65d6fa6`) y continuó la `52351964199`. Terminó bien en 5 horas y 46 minutos.

| Dato | Valor |
|---|---|
| Chromium | 159.0.8154.112, solo arm64 |
| Tramo 1 | 4 h 59 min. Se le acabó el tiempo en el paso 12,172 de 12,178, durante la unión final |
| Tramo 2 | 45 min: unión de `libchrome.so`, APK, firma y árbol guardado |
| Archivos | `KiwiNXT-arm64-smalldownload.apk` (183 MB) y `KiwiNXT-arm64-smallinstall.apk` (306 MB), casi lo mismo que la r3 |
| Firma | `e1f8e92f...`, la misma de siempre: se instala encima de la r3 sin borrar datos |
| SHA-256 del zip | `1091ce91139a4b0da27e1036da1bd8dd83b66551b326eb603620a10c31f05197`. El de cada APK va adentro, en `sha256.txt` |
| Extensiones incluidas | DevKit 0.2.5, Tienda 0.2.5, Proxy 0.0.5, Tamper Dev 2.1.0 y uBlock Origin 1.78.2 |

**Lo que no trae:** la Consola del DevKit 0.2.5b ni **Seguir activo en segundo plano** (10.88 y 10.89). Llegaron a `main` con los pull requests 85 y 86, cuando esta corrida ya había empezado.

**Qué se aprendió**

- **El arreglo de 10.87 funciona con el árbol real.** Los parches se pusieron al día en 24 segundos, con la huella que dio el ensayo.
- **Los 17 parches nuevos compilan,** los de C++ y los de Java. En los registros de los 2 tramos no hay ningún error.
- **Continuar no siempre es rápido.** Estos parches tocan archivos que usa mucho código, y hubo que rehacer unos 20,500 pasos de los 91,800 de una compilación de cero. El cálculo de 3 a 6 horas se cumplió por poco.
- **Un tramo lleno dura cerca de 5 horas, no 4 y media.** Las 4.5 son solo para compilar: aparte van bajar y guardar el árbol.

**Qué se revisó:** los registros completos de los 2 tramos, la firma, los tamaños y que el parche de las extensiones esté al día.

**Sin probar:** que abra. El APK no se pudo bajar en esta sesión, porque su red no permite el servidor donde GitHub guarda los archivos de las corridas. Por eso tampoco se miró por dentro. Las versiones de las extensiones salen del parche que se compiló.

El árbol terminado quedó guardado en esa corrida hasta el 2 de enero a la 1:45 de la mañana, hora de El Salvador. Hasta entonces, un arreglo se puede compilar con `52659334730` en `continuar_run`.

### 10.91 La corrida 25: el APK con la Consola y el segundo plano (30 dic 2026)

**Lo siguiente:** probar este APK en un teléfono, y decidir si se publica. Cómo salió en Capturas está en 10.92.

Con el permiso de Osmin, la corrida `52734248623` salió de `main` (commit `792410e`) y siguió desde el árbol terminado de la 24, con `continuar_run`. Terminó bien en 1 tramo de 62 minutos.

- **Qué agrega a la 24:** el DevKit 0.2.5b con la Consola, y **Seguir activo en segundo plano** (10.88 y 10.89).
- **El árbol guardado aceptó los cambios:** `kn-actualizar-arbol.sh` cambió solo los 2 parches distintos, y `ninja` hizo 1030 pasos.
- **El C++ del segundo plano compiló a la primera:** `page_scheduler_impl.cc` y `render_process_host_impl.cc`.
- **La firma es la de siempre** (`e1f8e92f...`): se instala encima de la r3 y de la 24.
- **Hasta cuándo sirven:** los 2 APK, hasta el 29 de enero. El árbol, para compilar un arreglo con `52734248623` en `continuar_run`, hasta el 2 de enero a las 5:50 de la mañana, hora de El Salvador.

**Qué se aprendió:** si se fusiona algo mientras una corrida va en marcha, no hace falta cancelarla. Al terminar deja el árbol completo, y sumar un parche chico desde ahí toma cerca de una hora.

**Cómo salió en Capturas:** 10.92. Aquí tampoco se pudo bajar, por lo mismo de 10.90. Lo de arriba sale del registro de la corrida.

### 10.92 La falla de Capturas con la 25: lo más probable es que se cayó el Android de la prueba (30 dic 2026)

**Lo siguiente:** probar el APK de la 25 en un teléfono, con las listas de 10.85, 10.86, 10.88, 10.89 y `docs/PARCHES-HELIUM.md`, sección 7. No hay pruebas de que la app se cierre.

Con el permiso de Osmin se lanzó **Capturas** varias veces. Todas con la misma imagen de Android 15 (`redroid/redroid:15.0.0-latest`, la de 10.80) y la misma página de prueba.

| Corrida de Capturas | APK | Resultado |
|---|---|---|
| `52812166978` | 25 | La primera vez abrió la página bien. Después falló en los 14 intentos siguientes |
| `52819420870` | 25, el mismo archivo | 27 capturas, ningún cierre |
| `52819442215` | 24 | 27 capturas, ningún cierre |
| `52823506430` | 25, el mismo archivo | **Buscar un cierre:** 20 vueltas como recién instalada, 120 aperturas, ningún cierre |
| `52824302463` | r3 | **Buscar un cierre**, para comparar: 20 vueltas, 120 aperturas, ningún cierre |

El APK de la 25 es `KiwiNXT-arm64-smalldownload.apk`, con SHA-256 `496d5fe2040e14672cc3f73ffa06feca7e06bf2d0353c9275d44b588c94a7feb`. El de la 24, con el mismo nombre, `68e2dcd26019af549f05b560e18ba475aca885419c4391c45ad10e2527fedc5c`.

**Por qué parece culpa del Android de la prueba y no de la app**

- El script dijo "la app se cerro" porque no encontró su proceso. Pero tampoco le funcionaba lo demás.
- Los 14 intentos duraron casi lo mismo, entre 118.2 y 118.9 segundos. Las esperas fijas del script suman 101 segundos solo si Android nunca le pudo leer la pantalla. Con la app cerrada y Android sano, cada lectura tarda poco más de 2 segundos y el intento habría durado unos 70.
- La orden que cambia el tema de Android, que no pasa por la app, contestó en 41 milésimas de segundo. En las corridas buenas tarda entre 66 y 68.
- Repetida 120 veces, la 25 salió igual que la r3: ningún cierre en ninguna de las 2.

**Lo que no se sabe:** es una deducción por los tiempos, porque esa corrida no guardó el registro. Tampoco se sabe por qué se cayó Android, ni si la app tuvo algo que ver. Y 20 vueltas sin cierres no descartan una falla muy rara: si saliera en 1 de cada 7 instalaciones, se habría visto casi seguro; si sale en 1 de cada 50, pudo no verse.

**Lo que se dijo mal.** Aquí se escribió primero que el APK se cerraba siempre al volver a abrir una página, y después que a veces se quedaba cerrándose. Las dos cosas salieron de creerle al mensaje del script sin revisar los tiempos.

**Lo que sí quedó visto en el APK de la 25:** las 5 extensiones incluidas están, con el DevKit en 0.2.5b y el Proxy en 0.0.5. **Seguir activo en segundo plano** sale en **Video y audio**, en los ajustes avanzados del reproductor, apagado de fábrica. La interfaz limpia, el tema oscuro y Negro puro se ven bien.

**Qué cambió en Capturas**

- **Distingue quién se cayó.** Si fue Android, lo dice, no culpa a la app y no sigue. Lo sabe por `system_server`, el proceso central de Android.
- **Guarda el motivo.** `capturas.txt` lo dice y `cierre.txt` trae lo que anotó Android, con la memoria y el espacio libres. Salen también en el registro de la corrida.
- **No insiste.** A los 3 cierres seguidos ya no intenta las demás pantallas. La corrida que falló gastó 2 minutos en cada una y llegó al límite de 30.
- **Buscar un cierre** es una opción nueva. En cada vuelta deja la app como recién instalada, la abre 6 veces y la cierra a la fuerza en momentos distintos. Si se queda cerrándose, quita un archivo guardado a la vez hasta dar con el que lo causa. Lo hace `.github/scripts/kn-reabrir.sh`, y solo corre en redroid, porque borra los datos de la app. 20 vueltas tardan unos 17 minutos.

**La corrida 26 de Compilar** (`52816520465`) la lanzó Osmin desde el árbol de la 25, con el mismo código, y terminó bien. No trae cambios. Su árbol guardado sirve hasta el 2 de enero a la 1:24 de la tarde, hora de El Salvador.

**Qué se aprendió:** antes de culpar al APK hay que ver si el Android de la prueba seguía sano. Y una sola pasada no alcanza, ni para condenar un APK ni para aprobarlo.

**Qué se probó:** `pruebas/correr.sh capturas probar-apk reabrir`, 87 comprobaciones, 18 de ellas nuevas. También `shellcheck` y los enlaces. **Buscar un cierre** ya corrió completo en un Android 15 de verdad, pero sin encontrar ninguno: la parte que busca el archivo culpable solo se probó simulada. No cambió ningún parche, así que no se corrió `06-probar-version.sh`.

### 10.93 Ajuste para que Claude Security pueda escanear el repositorio (30 dic 2026)

**Lo siguiente:** hacer el escaneo, que todavía no se ha corrido. Para que las sesiones nuevas también lo puedan hacer, falta fusionar este cambio en `main`.

Osmin pidió un escaneo de seguridad del repositorio y de los commits de los últimos días. No se hizo: Claude Security trabaja con la herramienta Workflow, y esa sesión en la nube no la tenía.

- **Qué se agregó:** `.claude/settings.json`, con `enableWorkflows` en `true`. Es un ajuste de Claude Code. No cambia el navegador, los parches ni las compilaciones.
- **Funcionó en la misma sesión:** la herramienta apareció poco después de crear el archivo, sin abrir otra. Falta ver que también salga en una sesión nueva.

**Qué se probó:** que el archivo es JSON válido, que esta versión de Claude Code (2.1.358) conoce la opción, y los enlaces. No cambió ningún parche, así que no se corrió `06-probar-version.sh`.

### 10.94 Atajos `!yt` y ruido en WebGL y WebGPU (30 dic 2026)

**Lo siguiente:** que Osmin decida el pull request y la compilación. Después, abrir `pruebas/ruido-graficos.html` en el teléfono y probar `gatos !yt` en la barra de direcciones.

Osmin pidió atajos como `!yt`, `!fb`, `!gm`, `!peya` y `!ub`, y ruido en WebGPU y WebGL para los 2 perfiles, sin apagar WebGPU. Vio el plan y dio luz verde a todo. Prefirió la búsqueda en sitios que ya trae Chromium, con más sitios famosos.

**1. `helium/core/kiwi-atajos-de-busqueda`**

| Escribes | Pasa |
|---|---|
| `!yt` | Abre YouTube |
| `!yt gatos` o `gatos !yt` | Busca gatos en YouTube |
| `!` | Muestra 12 atajos, primero los que más usas |
| `!y` | Muestra los que empiezan así |

- Son 72 sitios. Salen en **Ajustes > Motor de búsqueda > Búsqueda en sitios**, donde también se pueden agregar otros, editarlos o borrarlos.
- Cada uno se agrega una sola vez. Lo que se borre o se edite queda así, también al actualizar.
- El interruptor **Sitios famosos con !** los quita todos. Deja los que haya agregado la persona, y el que esté puesto como buscador predeterminado.
- `!gm` es Google Maps y `!gmail` es Gmail.
- La lista va dentro de la app. Mientras se escribe un atajo no se consulta nada por internet.
- De los atajos con `@` se quitaron `@gemini`, `@page` y `@aimode`, porque dependen de Google.

**Solo abren su portada**, porque no tienen una dirección pública para buscar: Disney+, Prime Video, HBO Max, Kick, WhatsApp Web, Telegram Web, Discord, PedidosYa, Uber, Uber Eats, Mercado Libre, SHEIN y Outlook.

**Direcciones de búsqueda sin confirmar**, porque desde aquí no se pueden abrir esos sitios: TikTok, Temu, Threads, Instagram, ChatGPT, Claude, Chrome Web Store, Waze, Walmart, Twitch, WordReference y Wayback Machine. Si una falla, se edita en Ajustes sin esperar otra versión.

**2. `helium/core/noise/kiwi-ruido-graficos`**

Antes, sacar un lienzo como imagen ya llevaba ruido, pero una página podía leer el mismo dibujo por otros caminos y verlo exacto. Con WebGPU pasaba en los 2 perfiles.

| Qué lee la página | Predeterminado (Helium) | Privacidad Kiwi |
|---|---|---|
| Un lienzo de WebGL o WebGPU, por cualquier camino | Con ruido | Con ruido |
| Dibujos escondidos de WebGPU | Con ruido | Con ruido |
| Dibujos escondidos de WebGL | Exactos | Con ruido |
| Resultados de cálculo de WebGPU | Exactos | Exactos |

- Cambia como mucho 2 de 255 en cada color. En la misma página siempre sale igual, y en otra sale distinto.
- **Se corrigió una falla nuestra:** en Privacidad Kiwi, una Mali-G76 podía decir que era una G77 o una G78, que son de otra familia. Como WebGPU sigue diciendo la familia verdadera, la contradicción delataba al teléfono. Ahora el modelo sale siempre de la misma familia.
- En Privacidad Kiwi, WebGPU ya no ofrece el reloj de la tarjeta gráfica (`timestamp-query`).

**Lo que no cubre, y por qué**

- Los resultados de cálculo de WebGPU salen exactos. Con ruido fallarían juegos y programas de inteligencia artificial, así que una página todavía puede medir algo por ahí.
- En Privacidad Kiwi, una página que calcule dibujando con WebGL y guarde los resultados como colores puede dar números un poco distintos. Se quita el ruido en ese sitio y listo.
- Leer dibujos grandes cuesta tiempo: en esta máquina, 6 milésimas de segundo uno de 300 por 150 y 108 uno de 1080 por 1080. Esas medidas llevan las revisiones internas de Chromium encendidas, que lo hacen más lento que un APK.

**Decidido y no hecho:** el modo de una mano no se agrega, porque la barra de direcciones ya se puede poner abajo y el menú también puede salir desde abajo. Tampoco se quita más código de Google por ahora: una parte (`kOptimizationHints`) la usan las extensiones para abrir pestañas, y la compatibilidad con MV2 y `.crx2` va primero.

**Qué se probó**

- `06-probar-version.sh`: los 2 parches nuevos entran limpios. De los 186, 185 entran. `proteccion-5-saludo-partido` no se pudo revisar con el script, porque esta red bloquea `boringssl.googlesource.com`, igual que en 10.83. Se revisó aparte con el código completo de Chromium 159 y entra. `omnibox-suggestions`, que ya estaba, entra con un ajuste automático en las traducciones: se miró y cae en su lugar.
- Los archivos de C++ que cambian compilan sin errores ni avisos, en una compilación parcial para Linux.
- La barra de direcciones, con las piezas de verdad del navegador y su base de datos en memoria: 7 pruebas. Entre ellas, que lo borrado siga borrado al volver a abrir, que el interruptor respete lo de la persona y que un texto normal con `!` no se tome como atajo.
- La lista de sitios y las cuentas del ruido: 15 pruebas.
- El ruido con el código compilado del navegador: 5 pruebas. En un dibujo de 4,096 puntos cambiaron 3,845.
- `ruido-graficos.html` en un Chromium 159 normal: lee los 16 caminos, y todos salen exactos. Ese es el antes.
- `pruebas/correr.sh`: 933 comprobaciones, 0 fallan. También los enlaces.
- Del Java de Ajustes solo se comparó con `javac` que no aparezcan errores nuevos, aparte de las piezas de Android que aquí no están.

**Qué no se probó:** nada de esto en un APK ni en un teléfono. La página de prueba nunca se ha visto diciendo **Bien** con los parches puestos. Las pruebas de C++ no quedaron en el repositorio, porque necesitan el árbol completo de Chromium.

### 10.95 Revisión de seguridad con Claude Security (31 dic 2026)

**Lo siguiente:** que Osmin elija qué fallas se corrigen para la próxima actualización, que él anunció solo para corregir errores.

Osmin pidió escanear todo el repositorio y, aparte, los commits desde el 28 de diciembre. Los dos escaneos leyeron el código hasta `26d2dde`, en nivel `medium` y con 10 documentos del repositorio como guía.

| Revisión | Resultado |
|---|---|
| Todo el repositorio | 31 fallas confirmadas: 0 críticas, 0 altas, 10 medias y 21 bajas |
| 18 candidatas que quedaron sin veredicto | 14 válidas y 4 que no se confirmaron |
| Los 68 commits desde el 28 de diciembre | 4 fallas medias, que son 2 problemas distintos. Los 2 ya habían salido en las revisiones de arriba |

**Aquí no se dice cuáles son.** Este archivo es público, y las que viven en el navegador o en sus extensiones ya están en una versión publicada. Osmin tiene los reportes completos. El detalle se anota aquí cuando cada una esté corregida y publicada.

**El escaneo de todo el repositorio no quedó completo.** El límite de uso lo cortó 2 veces, y volvieron 29 de los 98 investigadores.

- **Sin leer:** la preparación de la compilación, los scripts de la llave, el servidor rentado y Windows, uBlock Origin y Tamper Dev, las pruebas, los scripts de la marca y los documentos. Los commits recientes sí se leyeron todos, también los que tocan esas partes.
- **Tampoco se escaneó** lo que entró después de `26d2dde`: los atajos con `!` y el ruido en los gráficos (10.94).

**Qué se aprendió:** un escaneo completo no cabe en una ventana de 5 horas de uso. La próxima vez conviene escanear por carpetas.

**Qué se probó:** los enlaces. Las fallas salen de leer el código: ninguna se reprodujo en un teléfono. No cambió ningún parche ni script, así que no se corrió `06-probar-version.sh`.

### 10.96 Primeras 5 correcciones de la revisión de seguridad (31 dic 2026)

**Lo siguiente:** que Osmin decida cuándo se compila y se publica.

Osmin pidió parches para 7 de las fallas medias de 10.95. Un agente hizo cada arreglo y otros 2 lo revisaron: uno corrió las pruebas y el otro buscó cómo saltárselo. Quedaron 5.

| Dónde | Qué cambia |
|---|---|
| Kiwi NXT Proxy 0.0.5.1 | **Buscar un camino** ya no prueba tipos sin cifrar con un servidor que tiene usuario y que se usa solo cifrado. **Detectar el tipo** prueba primero solo HTTPS, y avisa antes de mandar la contraseña sin cifrar |
| Kiwi NXT Tienda 0.2.6 | Las extensiones de Edge se bajan siempre por `https`. Si el servidor no contesta así, sale un error con **Reintentar** |
| `kn-publicar.sh` | Lee todas las huellas de la firma del APK y no publica si hay más de una distinta |
| `kn-publicar.sh`, `kn-revisar.sh` y `compilar.yml` | Solo se publica o se continúa una corrida lanzada con **Run workflow** en este repositorio. Las 14 corridas de Compilar que hay cumplen la regla |
| `10-revisar-css.sh` | Instala stylelint con las versiones y las huellas que fija Chromium, y sin correr programas de instalación |

**2 quedaron sin parche** porque ninguno de sus 2 intentos pasó la revisión. Las 2 se corrigieron después: 10.97 y 10.98. Las demás de 10.95 siguen sin corregir.

**Qué se aprendió:** si se corrige una extensión incluida hay que subirle la versión. El navegador cambia la copia instalada solo cuando cambia ese número, así que sin eso el arreglo no llega a quien ya la tiene.

**Qué se probó:**

- **`06-probar-version.sh`:** los 94 parches de la base y los 92 de Kiwi NXT entran en Chromium 159.0.8154.112, y sus 9 CSS pasan el revisor de estilo.
- **`publicar`:** 104 comprobaciones, con `apksigner` y `aapt2` reales. Con los scripts de antes, los casos nuevos fallan, así que sí detectan los 2 problemas.
- **Las demás pruebas:** `devkit` (499), `arbol`, `tramo`, `firma`, `base`, `errores`, `servidor`, `extensiones` y los enlaces.
- **`10-revisar-css.sh`:** instalado desde cero, acepta un CSS bueno y rechaza uno malo.

**Un detalle de esa máquina:** su red no deja entrar a `boringssl.googlesource.com`, y por eso `06-probar-version.sh` decía que `proteccion-5-saludo-partido` no entra. Se corrió en una copia temporal que baja los mismos 8 archivos, del mismo commit, de `github.com/google/boringssl`. El script del repositorio no cambió.

**Qué no se probó:** `apks` (falta `android.jar`), `shellcheck`, un APK compilado, un teléfono y las tiendas reales.

### 10.97 Copiar cURL ya no obedece lo que pone la página: DevKit 0.2.6 (31 dic 2026)

**Lo siguiente:** entra en la próxima compilación, junto con lo de 10.96. Osmin decide cuándo.

Es una de las 2 fallas de 10.95 que se quedaron sin parche en 10.96. Osmin pidió corregirla aparte.

**El problema.** El DevKit arma un comando `curl` con datos que escribe la página. Las comillas estaban bien para bash, pero una terminal obedece los caracteres de control al pegarlos, antes de que bash las mire. Una página maliciosa podía lograr que se corriera un comando suyo si alguien copiaba el cURL de una petición y lo pegaba en una terminal.

**El arreglo.** Si un valor lleva algo que no sea ASCII visible, o un `!`, sale como `$'...'` y con eso escrito en octal. Lo demás sale igual que antes. El cambio está en `extensiones/kiwi-devkit/red.js`.

**El número.** El DevKit pasa de 0.2.5b a **0.2.6**, igual que la Tienda. Sin número nuevo, el navegador no cambia la copia que ya está instalada: por eso se rechazó el intento anterior.

**Qué se probó:**

- **En una terminal bash 5.2 de verdad**, pegando 8 comandos de 4 formas distintas. Con el código de antes, 2 de los 8 hacían correr lo que puso la página, también con el pegado protegido de bash. Con el de ahora, ninguno.
- **1500 valores al azar:** bash recibe los mismos bytes.
- **`devkit`:** 501 comprobaciones, 2 de ellas nuevas. La que mira los caracteres del comando falla con el código de antes.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96), `extensiones` y los enlaces.

**Límites:**

- El comando es para bash. En el símbolo del sistema de Windows no sirve, ni servía antes. La guía ahora lo dice.
- Un carácter nulo corta el valor en ese punto, porque bash no los admite.
- No se probó en zsh, en un APK compilado ni en un teléfono.

### 10.98 La llave de firma ya no entra donde corren programas de la base (31 dic 2026)

**Lo siguiente:** probar la r6 en el teléfono. Ya trae las 7 correcciones.

Es la otra falla de 10.95 que se quedó sin parche en 10.96. Osmin pidió intentarla otra vez.

**El problema.** `config.env` anota los commits exactos de la base, para no compilar otro código si una etiqueta se mueve. Pero con una versión sin anotar, como la que sale con `version_base` = `ultima`, los scripts solo avisaban y seguían. Los programas de esa versión corrían en los mismos trabajos de GitHub que recibían la llave de firma.

**El arreglo:**

| Dónde | Qué cambia |
|---|---|
| `01-preparar.sh` | Sin los 2 commits anotados no baja nada y se detiene. Vale en GitHub, en tu PC y en el servidor rentado |
| `13-anotar-base.sh` (nuevo) | Busca los commits de una versión, da 2 enlaces con lo que cambia y los agrega a `config.env`. Lee la versión como texto, sin correr nada de ella |
| `06-probar-version.sh` | Ya no anota commits: pide que estén antes de empezar |
| `compilar.yml` | La llave entra solo en 2 trabajos: `revisar`, que comprueba que abra, y `firmar`, que es nuevo. Ninguno corre programas de la base. Los tramos arman los APK con la llave de prueba de Chromium |
| `kn-poner-llave.sh` (nuevo) | Les cambia esa firma por la tuya, en `firmar` |
| `kn-revisar.sh` | Con tu llave no acepta una base sin anotar, ni continuar un árbol hecho con una |

Compilar sin tu llave una versión sin anotar sigue permitido, porque ahí no hay nada que robar.

**Por qué no pasaron los 2 intentos anteriores.** El primero solo obligaba a anotar los commits, y la llave seguía en los tramos. El segundo la sacó de ahí, pero pedía correr antes `06-probar-version.sh` en la PC, y ese script corre programas de la versión nueva antes de que alguien la mire.

**Qué se probó:**

- **Con los scripts de antes, 24 de las comprobaciones nuevas fallan.** Una usa una versión de mentira que intenta correr un programa suyo: antes lo lograba y ahora no.
- **Los 2 APK reales de la r5**, firmados con una llave de prueba por el camino nuevo: mismos archivos, mismo contenido, mismo tipo de firma y las 3 librerías del smallinstall en múltiplos de 16 KB.
- **Los commits de la 158**, anotados desde cero: sale la misma línea que ya estaba en `config.env`.
- **Las condiciones nuevas de los trabajos**, con el evaluador de expresiones que publica GitHub: 15 casos.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96), también con `--aplicar`: todos los parches entran.
- **Pruebas:** `base` (44), `tramo` (34), `apks` (27), `publicar` (104) y las demás de `pruebas/`, menos `devkit` y `ublock-navegador`, que no tocan nada de esto. También `shellcheck`, `actionlint` y los enlaces.

**Comprobado en GitHub:** Osmin fusionó el pull request 89 y se lanzó la corrida 53035583468 desde `main`, continuando el árbol de la 52891645492. Terminó en 44 minutos. Solo cambió el parche de las extensiones incluidas, **Firmar con tu llave** tardó menos de 1 minuto y los tramos no recibieron la llave.

**Publicado:** con el permiso de Osmin salió como `v159.0.8154.112-r6`. Se bajaron los 2 APK del Release y se revisaron: llevan el mismo certificado que la r5, sus huellas cuadran y las 3 librerías del smallinstall siguen en múltiplos de 16 KB. El smallinstall trae completos los datos de Proxy 0.0.5.1, Tienda 0.2.6 y DevKit 0.2.6, y nada de las versiones anteriores.

**Qué se aprendió:** la primera revisión del pull request 89 falló en una prueba de `base`. `06-probar-version.sh` instalaba `filterdiff` antes de mirar si la versión está anotada, y en GitHub chocó con la prueba `arbol`, que lo instala a la vez. La versión sin anotar se rechazaba igual, pero sin decir cómo anotarla. Ahora mira primero la versión.

**Límites:**

- Nadie ha probado todavía la r6 en un teléfono.
- Anotar una versión es confiar en ella. Si trae algo malo y nadie lo ve en los enlaces, puede cambiar el navegador que se compila. En GitHub no alcanza la llave, pero en el servidor rentado y en la PC sí podría, porque ahí la llave está en la misma máquina.
- Los árboles guardados de antes de este cambio no llevan la marca de base sin anotar. Los 4 que quedan salieron de la base anotada, y duran 3 días.

### 10.99 Kiwi NXT Proxy 0.0.5.2: las 2 fallas bajas del Proxy (1 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`, y qué grupo de fallas sigue.

Osmin pidió corregir las fallas bajas de 10.95 por grupos. Este es el primero. Las 2 existían en el código. Él vio el plan y aprobó corregir las 2.

| Dónde | Qué cambia |
|---|---|
| `fondo.js` | Al abrir el navegador se pone siempre el proxy del perfil activo, o se quita si estaba apagado. Antes se confiaba en el que hubiera quedado, que podía ser el de una revisión a medias |
| `fondo.js` | Si Android cierra la extensión durante una revisión, eso se arregla antes de atender otra cosa |
| `pac.js` | Las reglas de prueba caducan solas al minuto |
| `vps.js` | En el guion de VLESS + REALITY con un proxy comprado, las búsquedas de nombres por UDP van siempre a `1.1.1.1`. Nada más sale directo del VPS |

**Lo que se pierde:** en ese VPS ya no se puede usar otro DNS por UDP, y Cloudflare ve esas búsquedas.

**Un VPS que ya está hecho no cambia solo.** Hay que copiar el guion otra vez y correrlo ahí. Quedó anotado en `extensiones/README.md`. El puente HTTPS no cambia.

**Qué se probó:**

- **`proxy-a-medias` (nueva) y `vps`:** con el código de antes fallan 6 comprobaciones. Con el de ahora pasan todas.
- **`devkit`:** 509 comprobaciones, en Chromium 159.0.8154.112 de escritorio. También `extensiones`.
- **La configuración del VPS** con Xray 26.12.31 y 26.12.22 de verdad, en una red aislada: los nombres se encuentran, también si la app pide otro DNS, y a los demás destinos por UDP, también por nombre o IPv6, no les llega nada.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96), `shellcheck` y los enlaces.

**Qué se aprendió:** Chromium guarda en el disco el proxy que pone una extensión, también si es uno de prueba. En cambio, lo de `storage.session` se pierde al cerrar. Una marca de "esto quedó a medias" guardada ahí no sirve si se cierra todo el navegador.

**Límites:**

- El cierre del navegador se imitó: Chromium de escritorio borra la extensión de prueba al reabrir. Falta hacerlo en un teléfono.
- Si el navegador se cierra a media revisión y se abre antes de un minuto, una pestaña podría cargar con las reglas de prueba en el instante antes de que despierte la extensión.
- No se probó un VPS rentado, v2rayNG ni un APK compilado. `vps-real.js` no se corrió completo, porque aquí no se pudo bajar mihomo.

### 10.100 Kiwi NXT DevKit 0.2.7: las 4 fallas bajas del DevKit (1 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`, y qué grupo de fallas sigue.

Es el segundo grupo de las fallas bajas de 10.95. Las 4 existían en el código y se reprodujeron antes de tocarlo. Osmin vio el plan y lo aprobó. Entre las 2 formas de limpiar el HAR se usó la estricta, que era la recomendada.

| Dónde | Qué cambia |
|---|---|
| `cookies.js`, `sesion.js`, `pasar-sesion.js` | **Pasar sesión** solo carga las cookies del sitio abierto. Si el archivo trae de otros sitios, dice cuáles y no las toca |
| `sesion.js` | La limpieza de antes de cargar tampoco sale del sitio abierto. En un dominio compartido, como `github.io`, no toca los de otras personas |
| `pagina.js`, `aplicacion.js` | Los datos guardados, IndexedDB, los service workers y **Borrar datos del sitio** quedan atados al sitio de la lista. Si la pestaña ya está en otro, no cambian nada y avisan |
| `red.js` | El HAR sin claves ya no lleva los valores de las direcciones, lo que va después de `#`, el título ni encabezados fuera de una lista de inofensivos |

**Lo que se pierde:** un archivo con varios sitios se carga sitio por sitio. El HAR sin claves sirve menos para depurar. Con la casilla puesta sale completo, como antes.

**Qué se probó:**

- **`datos-ajenos` (nueva), 28 comprobaciones:** con el código de antes fallan 24. Con el de ahora pasan todas. Desregistrar un service worker ya estaba a salvo: ahí solo cambia el aviso.
- **`devkit`:** 537 comprobaciones, en Chromium 159.0.8154.112 de escritorio. También `extensiones`.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96), `shellcheck` y los enlaces.

**Qué se aprendió:** una lista de encabezados con claves nunca se completa, porque cada sitio inventa el suyo. Es más seguro listar los inofensivos. Y el sitio se revisa dentro de la página, en el mismo paso que el cambio, para que no quede un hueco entre mirar y hacer.

**Límites:**

- Si la clave es parte de la ruta, o del nombre de un parámetro con valor, sigue en el HAR. El mensaje al guardar pide revisar las rutas.
- No se probó en un teléfono ni en un APK compilado.

### 10.101 `chrome://proxy`: las 4 fallas bajas de la página de proxy (1 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`, y qué grupo de fallas sigue. Este arreglo es del navegador: llega con un APK nuevo.

Es el tercer grupo de las fallas bajas de 10.95. Las 4 existían en el código. Osmin vio el plan y pidió aceptar también los proxies escritos como `socks5://1.2.3.4:1080`.

Todo va en un parche nuevo, `kiwi-proxy-pagina-sin-errores-callados`. El de la base no se tocó.

| Antes | Ahora |
|---|---|
| Una lista que no se entendía se guardaba como conexión directa | No se guarda nada, sigue lo que había, y la página marca la casilla y dice cómo escribirlo |
| Una dirección PAC inválida también, aunque estuviera marcado que no se conectara directo | Igual: se rechaza. Solo se aceptan `https`, `http` y `data`, las que Chromium sabe abrir |
| De una cadena de proxies solo quedaba el primero | Se guarda y se enseña completa |
| Un proxy HTTP en **Fallback** se guardaba como SOCKS4 | Cada proxy se guarda con su tipo |

**Lo que se pierde:** una lista con una parte mala se rechaza entera. Antes se guardaba lo que se entendiera.

**Lo que ya se guardó mal no se corrige solo.** Hay que escribirlo otra vez en `chrome://proxy` y tocar **Apply**.

**Qué se probó:**

- **`pagina-proxy` (nueva), 63 comprobaciones:** compila las funciones reales de Chromium 159 y de los parches con piezas simuladas, y abre la página real en Chromium. Sin el parche fallan 40. Con el parche pasan todas, también compilada con clang.
- **En Chromium 159.0.8154.112 de escritorio**, con un proxy y un sitio de mentira: una lista que no se entiende sale directo al sitio, `socks=` sin tipo habla SOCKS4, y con `http://` delante llega bien al proxy.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 93 de Kiwi NXT entran en la 159. También `shellcheck`, los enlaces y las pruebas `base`, `errores`, `arbol`, `tramo`, `extensiones` y `segundo-plano`.

**Qué se aprendió:** guardar la cadena completa sin nada más habría cerrado el navegador al abrir `chrome://proxy`. `ProxyList::ToPacString()` se detiene si encuentra una cadena, así que la página la escribe por su cuenta.

**Límites:**

- No se compiló el navegador ni se probó en un teléfono. Las piezas simuladas leen los nombres y las direcciones de forma más simple que Chromium.
- Una casilla vacía en el modo por tipo sigue saliendo por **Fallback**, o directo si **Fallback** también está vacía. Así funciona Chromium.
- `publicar` no se corrió: aquí falta `apksigner`, y este cambio no lo toca.

**Qué probar en el teléfono:** escribir en `chrome://proxy` una lista mala y ver el error, poner `socks5://` con un proxy de verdad, y poner una cadena, cerrar la página y volver a abrirla.

### 10.102 Descargar con otra app: el proxy, las cookies y lo que va sin cifrar (1 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`, y qué grupo de fallas sigue. Es un cambio del navegador: llega con un APK nuevo.

Es el cuarto grupo de las fallas bajas de 10.95. Las 3 existían en el código, y la de los archivos sin cifrar era más amplia de lo que decía el informe. Solo afectan a quien enciende la opción, que viene apagada.

| Antes | Ahora |
|---|---|
| El archivo iba a la otra app aunque hubiera un proxy en el navegador, y esa app no lo usa | Con un proxy puesto, por una extensión o en `chrome://proxy`, se baja en Kiwi NXT |
| Las cookies iban a cualquier app con el nombre de la elegida | Solo si la firma es la misma que tenía al encender las cookies. Si cambia, se apagan |
| Solo se quedaba un archivo `http` si lo pedía una página `https` | Se queda todo lo que va sin cifrar en algún paso, y lo que pide una página `http` |

**Interruptor nuevo, pedido por Osmin:** Ajustes > Descargas > **Preguntar si hay un proxy encendido**, apagado de fábrica. Su texto dice que el proxy del navegador no protege la IP en la app de descargas. Encendido, cada archivo muestra un aviso con 2 botones, **Descargar aquí** y **Enviar a la app**. El aviso sale también después de elegir la app en la lista.

**Lo que se pierde:**

- Con un proxy puesto, aunque sea solo para algunos sitios, la otra app no recibe archivos sin ese interruptor.
- Los archivos de sitios `http`, o de un servidor de casa sin `https`, se bajan siempre en Kiwi NXT.
- Quien ya mandaba cookies tiene que encenderlo otra vez, porque no había firma guardada. También si la app cambia de llave de firma, que es raro.

**Lo que no cambia:** una VPN del teléfono y el proxy del wifi de Android no cuentan como proxy del navegador.

**Qué se probó:**

- **`otra-app` (nueva), 62 comprobaciones:** compila el código real del parche, el de C++ y el de Java, con piezas simuladas. Con el parche de antes fallan 29. Con el nuevo pasan todas.
- El Java también compila contra las clases reales de Android 14. Las funciones de Chromium que usa se compararon con las de la 159.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 93 de Kiwi NXT entran en la 159. También pasan `shellcheck` sin avisos, los enlaces y las pruebas `base`, `errores`, `arbol`, `tramo`, `segundo-plano`, `extensiones` y `pagina-proxy`.

**Qué falló en el camino:** los textos y las claves nuevas quedaron junto a líneas que otros parches usan para ubicarse, y 18 dejaron de entrar. Se movieron. Las 2 claves nuevas están lejos de las demás de Kiwi en `ChromePreferenceKeys.java` por eso.

**Límites:** no se compiló el navegador, no se vio la pantalla de Ajustes dibujada y no se pasó un archivo a una app de verdad. `publicar` no se corrió, porque aquí falta `apksigner`.

**Qué probar en el teléfono:**

1. Con el Proxy conectado, bajar un archivo: debe bajarse en Kiwi NXT.
2. Encender **Preguntar si hay un proxy encendido** y repetir: debe salir el aviso. Probar los 2 botones.
3. Apagar el Proxy y repetir: debe ir a la app, sin preguntar.
4. Encender las cookies, salir de Ajustes y volver: deben seguir encendidas.

### 10.103 Borrar datos y cerrar pestañas al salir (1 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`, y qué grupo de fallas sigue. Es un cambio del navegador: llega con un APK nuevo.

Es el quinto grupo de las fallas bajas de 10.95. Las 3 existían en el código. Solo afectan a quien enciende estas opciones, que vienen apagadas.

| Antes | Ahora |
|---|---|
| El historial se borraba al abrir, pero cada pestaña que volvía recordaba sus páginas anteriores | Si elegiste borrar el historial, cada pestaña que vuelve olvida las páginas de atrás y de adelante. Se queda en la que muestra |
| Si Android dejaba vivo el proceso, por ejemplo por una descarga o un sonido, al volver a abrir no siempre se borraba | Se borra cada vez que empieza una sesión, antes de cargar páginas |
| En ese mismo caso, **Cerrar todas las pestañas al salir** quitaba las pestañas pero dejaba los grupos guardados | Los grupos se van junto con las pestañas |

**Qué cuenta como sesión nueva:** la ventana que se abre es nueva, y no hay otra de Kiwi NXT abierta ni en la lista de aplicaciones recientes. Cambiar de tema, abrir otra ventana, o un enlace de otra app con tu ventana aún en recientes, no borran nada.

**Decisión de Osmin:** las pestañas se quedan abiertas en su página. Para cerrarlas está la otra opción. La pantalla **Borrar datos al salir** ahora lo explica.

**Además:**

- Las pestañas que Chromium archiva por llevar mucho tiempo sin usarse vuelven más tarde que las demás. También olvidan lo anterior.
- Si lo último abierto era Ajustes u otra pantalla, al deslizar el navegador también se borra.
- Cerrar una ventana que abrió otra app ya no borra si la tuya sigue en recientes.

**Qué se probó:**

- **`al-salir` (nueva), 39 comprobaciones:** compila el código real de los 2 parches con piezas simuladas. Con los parches de antes fallan 15. Con los nuevos pasan todas.
- El Java también compila contra las clases reales de Android 14. Las funciones de Chromium se compararon con las de la 159.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 93 de Kiwi NXT entran en la 159. También pasan `shellcheck` sin avisos, los enlaces y las pruebas `base`, `errores`, `arbol`, `tramo`, `segundo-plano`, `extensiones`, `pagina-proxy` y `otra-app`.

**Qué falló en el camino:** al cambiar el texto de la pantalla, 6 parches que lo usan para ubicarse dejaron de entrar. El texto nuevo va aparte, en su propio párrafo.

**Límites:**

- No se compiló el navegador ni se probó en un teléfono. La lista de recientes de la prueba es simulada.
- La página que muestra cada pestaña se queda guardada, porque así se decidió.
- Las pestañas de una ventana que no se vuelve a abrir olvidan lo anterior cuando se abra esa ventana, no antes.
- `publicar` no se corrió: aquí falta `apksigner`, y este cambio no lo toca.

**Qué probar en el teléfono:**

1. Elegir borrar el historial, visitar 3 páginas en una pestaña, cerrar desde recientes y volver a abrir: la pestaña sigue ahí, y el botón de atrás ya no lleva a las anteriores.
2. Elegir cookies, entrar a un sitio, empezar una descarga larga, cerrar desde recientes y volver a abrir: el sitio pide entrar otra vez.
3. Encender **Cerrar todas las pestañas al salir**, hacer un grupo y repetir el paso 2: no vuelven ni las pestañas ni el grupo.
4. Con todo encendido, cambiar al tema oscuro y abrir otra ventana: no se pierde nada.
5. Abrir un enlace desde otra app con Kiwi NXT cerrado: la página carga bien y la dirección se ve en la barra.

### 10.104 Instalar y manejar extensiones (1 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`, y qué grupo de fallas sigue. Es un cambio del navegador: llega con un APK nuevo. También pidió que uBlock Origin se pueda actualizar desde GitHub: falta que apruebe el plan.

Es el sexto grupo de las fallas bajas de 10.95. De las 7, se corrigieron 6.

| Antes | Ahora |
|---|---|
| Un archivo elegido con **+ .crx / .zip** se instalaba y encendía al momento | Sale lo que podrá hacer, y se puede cancelar. Al aceptar queda encendida, como antes. También al arrastrar un `.zip` |
| Una extensión ajena con la identidad de una incluida ocupaba su lugar sin decir nada, y podía leer lo que tenía guardado (eran 2 fallas con la misma causa) | El aviso dice "Cuidado: esto reemplaza a..." y explica el riesgo |
| El aviso de que una extensión está depurando se escondía con todas | Se esconde solo con Kiwi NXT DevKit y Tamper Dev |
| En Almacenamiento (ajustes de Android), el botón de borrar los datos de extensiones no hacía nada | Ese botón ya no está. El de borrar todos los datos sigue y sí funciona |
| Las ventanas de las extensiones decían "Thorium" a los sitios | Dicen lo mismo que Chrome en Android |

**Cómo decide la advertencia:** compara todos los archivos con los de la extensión incluida. Si son los mismos, el aviso es el normal: sirve para recuperar una que quitaste. Si cambia algo, aunque sea un archivo, sale la advertencia. Al cargar una carpeta siempre sale, porque su contenido puede cambiar después.

**Decisiones de Osmin:** esconder el aviso de depuración fue pedido suyo (10.40). Aceptó mostrarlo con las demás extensiones. Reemplazar una incluida se advierte pero no se prohíbe, para poder probar a mano un DevKit nuevo.

**No se corrigió:** una regla de red muy nueva que la consulta de nombres de uBlock no respeta. Casi ningún sitio la usa, y el arreglo toca el camino por el que pasan todas las peticiones. Solo se puede comprobar compilando.

**Archivos:** `kiwi-preguntar-al-instalar`, `kiwi-sin-boton-que-no-borra` y `kiwi-ventanas-de-extension-sin-marca` son nuevos. Cambió `kiwi-sin-aviso-depuracion`.

**Qué se probó:**

- **`instalar-extensiones` (nueva), 54 comprobaciones:** compila el código real con piezas simuladas y usa el contenido real de las 5 extensiones incluidas. Con los parches de antes fallan 38. Con los nuevos pasan todas.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 96 de Kiwi NXT entran en la 159.
- También pasan `shellcheck` sin avisos, los enlaces y las pruebas `base`, `errores`, `arbol`, `tramo`, `segundo-plano`, `extensiones`, `ublock`, `pagina-proxy`, `otra-app` y `al-salir`: 446 comprobaciones con las de `instalar-extensiones`.
- No se corrieron `publicar` (aquí falta `apksigner`) ni las del DevKit: este cambio no las toca.

**Límites:**

- No se compiló el navegador ni se probó en un teléfono. Los avisos y el instalador de la prueba son simulados.
- Si alguien acepta la advertencia, la extensión que entra sí puede leer lo que guardó la otra.
- Cargar una carpeta cualquiera sigue sin preguntar, como en Chromium. Es para quien programa extensiones. Desde INFORME 10.111 sí avisa si reemplaza a una que ya tienes.

**Qué probar en el teléfono:**

1. Instalar una `.crx` y un `.zip` con **+ .crx / .zip**: sale el aviso. Cancelar no instala nada. Aceptar la deja encendida.
2. Quitar Kiwi NXT Proxy e instalar `kiwi-proxy.zip` de la misma versión: aviso normal.
3. Instalar un DevKit de otra versión: sale la advertencia, y al aceptar funciona.
4. Abrir el DevKit y Tamper Dev: no sale el aviso de depuración.
5. Ajustes de Android > Aplicaciones > Kiwi NXT > Almacenamiento > administrar espacio: no está el botón de extensiones, y la pantalla abre bien.
6. Abrir la ventana de varias extensiones: se ven igual que antes.

### 10.105 uBlock Origin desde GitHub, con preliminares (1 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`. Va en Kiwi NXT Tienda 0.2.7 y llega con un APK nuevo.

Osmin pidió poder actualizar uBlock Origin desde su GitHub, y bajar las versiones preliminares con una advertencia. Antes la Tienda solo decía que viene con el navegador.

**Cómo quedó:** **Buscar actualizaciones** mira el GitHub de su autor. Si hay una estable más nueva, sale **Actualizar**. Las preliminares están apagadas, y al marcarlas se lee que son de prueba y pueden fallar. La Tienda baja el `.zip`, lo prepara y lo guarda. Se instala con **+ .crx / .zip**. Los pasos están en `extensiones/README.md`.

**Por qué hay que prepararlo:** el `.zip` de GitHub entra como otra extensión, sin los filtros de la persona ni las 2 mejoras de Kiwi NXT. La Tienda le pone la identidad del incluido, las 2 mejoras, su permiso y el aviso de licencia.

**Decisiones:**

- **No se instala sola.** El navegador pregunta siempre (10.104), y esa advertencia de reemplazo es normal con este archivo. La Tienda lo explica.
- **Si una mejora no entra** en la versión nueva, avisa antes de guardar. uBlock funciona sin ella.
- **Revisa la huella** SHA-256 que publica GitHub, el nombre y la versión. Si algo no coincide, no guarda nada.
- **Se agregó volver a la estable**, para quien pruebe una preliminar y no le guste.
- **Permisos nuevos de la Tienda:** `github.com`, `api.github.com` y `release-assets.githubusercontent.com`, que es donde GitHub guarda los archivos. Solo los usa al tocar los botones.

**Qué se probó:**

- **`devkit/tienda-ublock.js` (nueva), 26 comprobaciones**, con un GitHub simulado y el `.zip` de verdad. Con la versión incluida salen los mismos 671 archivos que arma el navegador. El manifest lleva lo mismo, con unas líneas en otro orden.
- **Contra el GitHub real**, en Chromium de escritorio: leyó las versiones (estable 1.78.2 y preliminar 1.78.3b5), bajó la preliminar y rechazó una huella equivocada.
- **La 1.78.3b5 real, ya preparada**, pasa las 13 comprobaciones de `ublock-navegador` en Chrome 138. Las 2 mejoras entran.
- También pasan `devkit` completo, `ublock`, `ublock-navegador`, `extensiones` e `instalar-extensiones` (686 comprobaciones), `shellcheck`, los enlaces y `06-probar-version.sh` con el rodeo de 10.96.
- `publicar` no se corrió (falta `apksigner`): este cambio no la toca.

**Qué falló en el camino:** `tienda.js` esperaba la lista sin GitHub y se puso al día.

**Límites:** no se probó en Kiwi NXT ni en un teléfono. GitHub limita cuántas veces se le pregunta por hora desde una misma red: si se pasa, la Tienda dice que no contestó.

**Qué probar en el teléfono:**

1. Marcar **Ver versiones preliminares**, bajar una e instalarla con **+ .crx / .zip**: sale la advertencia, y al aceptar siguen tus filtros.
2. Cerrar y abrir el navegador: sigue la preliminar.
3. Quitar la marca, **Volver a la** estable e instalarla.
4. Que **Abrir Extensiones** abra la página.

### 10.106 El ruido contra el rastreo (1 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`, y si sigue el octavo y último grupo. Es un cambio del navegador: llega con un APK nuevo.

Es el séptimo grupo de las fallas bajas de 10.95. De las 4, se corrigieron 2. Las otras 2 quedan como límite conocido, por decisión de Osmin.

| Antes | Ahora |
|---|---|
| Con Privacidad Kiwi, si apagabas el ruido y lo volvías a encender, las pestañas abiertas seguían con la regla normal de las llamadas (WebRTC) | Se enteran al momento, y las llamadas nuevas van solo a través de servidores |
| Al ir de un sitio a otro, el ruido del segundo le llegaba un momento antes a la página que dejabas | Solo lo recibe la página nueva, cuando entra |

**Cómo quedó:** la vista de la página nueva guarda su ruido y lo usa cuando esa página entra. Las demás vistas de la pestaña, que son de marcos de otros sitios, lo reciben después, cuando la página vieja ya salió. Helium tiene hoy el mismo aviso adelantado.

**Páginas guardadas para el botón Atrás:** no reciben los avisos de ajustes. Por eso se descartan cuando cambia la regla de las llamadas. Lo único que se nota es que esa vez Atrás vuelve a cargar la página.

**No se corrigió:** el ruido del sonido y el de las medidas. Sirven contra rastreadores comunes, pero no frenan a un sitio que se proponga quitarlos. Hacerlos más fuertes podía romper páginas, y el mismo dato sale por otros caminos del navegador. Está explicado en `docs/PARCHES-HELIUM.md`, sección 3.

**Archivos:** `kiwi-perfil-al-volver-a-encender` y `kiwi-ruido-solo-al-destino`, nuevos, en `helium/core/noise/`.

**Qué se probó:**

- **`ruido` (nueva), 40 comprobaciones:** compila el código real con piezas simuladas. Con los parches de antes fallan 19. Con los nuevos pasan todas.
- **Otros caminos que se intentaron:** que las 2 páginas compartan vista, que el destino no lleve ruido, un documento que la página vieja hace ella misma, los marcos de otros sitios, otra navegación que empieza antes de que termine la primera, y volver con Atrás.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 98 de Kiwi NXT entran en la 159.
- También pasan `shellcheck` sin avisos, los enlaces y las pruebas `base`, `errores`, `arbol`, `tramo`, `segundo-plano`, `extensiones`, `ublock`, `pagina-proxy`, `otra-app`, `al-salir` e `instalar-extensiones`: 486 comprobaciones con las de `ruido`.
- No se corrieron `publicar` (aquí falta `apksigner`) ni las del DevKit: este cambio no las toca.

**Qué falló en el camino:** la primera idea era mandar el ruido solo a la vista de la página nueva. No alcanzaba cuando las 2 páginas comparten vista, así que ahora se guarda hasta que la nueva entra.

**Límites:**

- No se compiló el navegador ni se probó en un teléfono. El orden de los avisos se revisó leyendo el código de Chromium, y la prueba lo simula.
- Una llamada que ya está en curso no cambia al encender el ruido: hay que colgar y volver a llamar.

**Qué probar en el teléfono:**

1. Con un proxy y Privacidad Kiwi, abrir una página que muestre la dirección de WebRTC. Apagar el ruido, encenderlo y repetir la medida sin recargar: no sale tu dirección real.
2. En una página que mida la huella del canvas, entrar, ir a otro sitio y volver con Atrás: la huella de cada sitio se mantiene.
3. Abrir una página con marcos de otros sitios, como un video de YouTube dentro de un blog: todo carga igual.

### 10.107 Actualizaciones, reproductor, panel lateral y píldora de lectura (1 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`. Es un cambio del navegador: llega con un APK nuevo. Este es el octavo y último grupo de las fallas bajas de 10.95. Las medias siguen aparte.

| Antes | Ahora |
|---|---|
| Buscar actualizaciones usaba la conexión de Android, que no pasa por el proxy del navegador | Usa la red del navegador, con su proxy y su DNS seguro. Si el proxy falla, dice que no pudo y no pregunta por otro lado |
| El reproductor con gestos, al tomar el video solo, le decía a la página que la habían tocado | Le da un permiso que solo sirve para la pantalla completa y que se acaba con esa orden |
| En el panel lateral, un nombre de sitio muy largo perdía el final, que es la parte que dice de quién es | Se corta por el principio, también cuando ocupa el lugar del título |
| **Nombre del sitio al leer** no salía en páginas `blob:` ni `about:blank` | Sale, sin candado. En `blob:` dice qué sitio la hizo. El panel lateral dice lo mismo |

**Cómo quedó:**

- **Actualizaciones:** la búsqueda automática cada 15 días sigue igual (10.42). Cambia lo que decía 10.42 de su privacidad: ya no usa la conexión de Android. GitHub ve el mismo nombre de navegador que cualquier página, y no uno que diga Kiwi NXT. Siguen sin ir cookies.
- **Reproductor:** los botones que sí tocas, como pausa o la ventana flotante, siguen contando como toque.
- **Píldora:** en las páginas `data:`, `file:` y parecidas dice solo el tipo de dirección, porque el resto lo puede escribir la página. No sale en las páginas del navegador, de las extensiones ni de las herramientas de desarrollo.

**Archivos:** `kiwi-buscar-actualizaciones`, `reproductor-con-gestos`, `kiwi-tira-lateral-de-pestanas` y `kiwi-pildora-al-leer`.

**Qué se probó:**

- **`interfaz` (nueva), 38 comprobaciones:** compila el código real de los 4 parches con piezas simuladas. Con los parches de antes fallan 19. Con los nuevos pasan todas.
- **El permiso de pantalla completa,** en Chromium de escritorio con una página de prueba: el video entra, y la página no queda como tocada, ni siquiera cuando impide que el video entre. Ahí se usó la forma en que Chromium ya presta ese permiso entre páginas, no nuestro código.
- **Otros caminos que se intentaron:** que la página cambie de video muchas veces, que se vaya a la mitad, buscar desde Incógnito, sin perfil o con el proxy caído, una respuesta que no es la lista, y nombres falsos dentro de direcciones `blob:`, `about:` y `data:`.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 98 de Kiwi NXT entran en la 159.
- También pasan `shellcheck` sin avisos, los enlaces y las pruebas `actualizaciones`, `ruido`, `al-salir`, `base`, `errores`, `arbol`, `tramo`, `segundo-plano`, `extensiones`, `ublock`, `pagina-proxy`, `otra-app` e `instalar-extensiones`: 542 comprobaciones con las de `interfaz`.
- No se corrieron `publicar` (aquí falta `apksigner`) ni las del DevKit: este cambio no las toca.

**Qué falló en el camino:** la primera idea para el reproductor era no avisar de un toque solo cuando el video ya estaba en pantalla completa. No aguantaba, porque la página puede impedir que el video entre. Por eso el permiso aparte, que obliga a tocar 8 archivos más de Chromium.

**Límites:**

- No se compiló el navegador ni se probó en un teléfono. Lo que más puede fallar al compilar es el reproductor y la consulta de actualizaciones, que ahora tienen partes nuevas en C++.
- Si el proxy pide contraseña y el navegador todavía no la tiene, la búsqueda de actualizaciones puede fallar. Se puede repetir después de abrir una página.
- El panel con miniaturas muestra solo el título, como antes, y el título lo escribe la página.

**Qué probar en el teléfono:**

1. **Ajustes > Acerca de > Buscar actualizaciones**, sin proxy y con uno puesto. Con el proxy apagado en el otro extremo, tiene que decir que no pudo.
2. El reproductor con gestos en YouTube y en otro sitio de videos: que tome el video solo, que salgan sus controles, y que pausa y ventana flotante respondan. También al pasar al siguiente video de una lista y con anuncios.
3. El panel lateral con sitios de nombre corto y largo, y una pestaña de Ajustes.
4. **Nombre del sitio al leer** en una página normal, en una `blob:` y en una `about:blank` con contenido largo.

### 10.108 Las llamadas con un proxy, y Kiwi NXT Proxy 0.0.6 (1 ene 2027)

Tres fallas medias de la revisión de 10.95. Las tres existían en el código y están en la r6. Con estas hay 39 de 45 corregidas.

| Parte | Qué cambia |
|---|---|
| Llamadas de los sitios (WebRTC) | Si hay un proxy de `chrome://proxy` o de una extensión, solo pasan por servidores. Antes podían mostrar la dirección de verdad aunque el proxy estuviera puesto |
| Kiwi NXT Proxy, al revisar la red o un servidor | Mientras dura la revisión, los sitios que se visitan sin proxy solo los puede pedir la extensión. En otra pestaña no abren |
| Kiwi NXT Proxy, guion del VPS | El puente se instala con una configuración más cerrada |

**Lo que decidió Osmin:**

- **Un interruptor para las llamadas:** en **Protección contra el rastreo > Avanzado** está **Proteger las llamadas cuando hay un proxy**, encendido de fábrica. Quien no logre conectar sus llamadas lo puede apagar, y ahí dice el riesgo que asume. Apagado, vale lo elegido en **Lo que ven las llamadas**, aunque una extensión pida otra cosa: si no, con Kiwi NXT Proxy conectado el interruptor no serviría. Con el perfil **Privacidad Kiwi** las llamadas se protegen siempre, y el interruptor sale encendido y sin poderse tocar.
- **La versión 0.0.6:** tiene tres números, como la Tienda y el DevKit. El tema de colores, las letras y los tamaños ya eran el mismo archivo en las tres.

**Quien ya tiene un VPS de puente** tiene que copiar otra vez el guion y correrlo ahí, porque la extensión no puede cambiar un servidor que ya está hecho. Lo dicen sus **Guías** y `extensiones/README.md`.

**Archivos:** `helium/core/network/kiwi-llamadas-con-proxy` (nuevo) y `extensiones/kiwi-proxy/`. La extensión pide un permiso nuevo, `declarativeNetRequest`. No muestra un aviso distinto, porque ya tenía acceso a todos los sitios.

**Qué se probó:**

- **`llamadas` (nueva), 22 comprobaciones:** compila el código real del parche con piezas simuladas. Con los parches de antes fallan 15. Con los nuevos pasan todas.
- **`devkit/solo-la-extension` (nueva), 16 comprobaciones** en un Chromium de verdad: una página intenta llegar a un sitio que se está revisando, con pedidos, imágenes, marcos, ventanas, enlaces, WebSocket y trabajadores. Con la extensión de antes llegaba. Ahora no, ni con un perfil conectado ni con otro proxy en el navegador. Si la revisión se corta a la mitad, no queda nada bloqueado.
- **`devkit/vps-real`** con Caddy 2.11.9 y su módulo de proxy, compilados aquí: el puente conecta, no deja entrar a su red interna y su panel está apagado. Xray y mihomo no se probaron.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 99 de Kiwi NXT entran en la 159.
- **Resto:** `shellcheck` sin avisos, 208 enlaces sin rotos, 620 comprobaciones de `pruebas/` y 325 del Proxy, la Tienda y el tema en `devkit`, sin fallas.
- No se corrieron `publicar` (aquí falta `apksigner`), `apks`, `servidor`, `capturas`, `ublock-navegador` ni las pruebas propias del DevKit: este cambio no las toca.

**Qué falló en el camino:**

- La primera versión dejaba abrir en una pestaña los sitios que se están revisando. Una página podía aprovecharlo abriendo ella la ventana, así que ahora tampoco abren.
- El parche de las llamadas pedía los ajustes de una forma que Chromium no permite en ese archivo. `06-probar-version.sh` no ve eso, porque solo revisa que el parche entre. Se vio leyendo el código original.
- La prueba de UDP de **Revisar mi red** habría dicho que la red bloquea el UDP cuando lo que lo frena es la protección nueva. Con otro proxy puesto ahora dice que no se puede saber.

**Límites:**

- No se compiló el navegador ni se probó en un teléfono.
- El proxy de la red Wi-Fi de Android y las VPN no encienden la protección de las llamadas: el navegador no los ve en ese ajuste.
- Con un proxy puesto, las llamadas directas entre dos personas pueden no conectar. Para eso está el interruptor.
- **En Incógnito, el proxy de una extensión no se usa** si no se le da permiso. Así es Chromium y no cambió, pero no estaba escrito en ningún lado. Ya lo dice `extensiones/README.md`.

**Qué probar en el teléfono:**

1. Con Kiwi NXT Proxy conectado, una página de fugas de WebRTC: no tiene que salir tu dirección. Repetir con un proxy de `chrome://proxy` y sin la extensión.
2. Con la misma página abierta, conectar y desconectar el proxy, y recargarla cada vez.
3. Apagar **Proteger las llamadas cuando hay un proxy** y hacer una llamada en un sitio, con el proxy puesto. Después volver a encenderlo.
4. Elegir el perfil **Privacidad Kiwi**: el interruptor tiene que verse encendido y gris.
5. **Revisar mi red** con el proxy conectado, mientras otra pestaña carga páginas. Al terminar, todo tiene que abrir normal.
6. Que al actualizar el APK, Kiwi NXT Proxy siga encendida, en la versión 0.0.6 y con tus servidores.

### 10.109 El script que prueba los APK no confía en los nombres que trae el APK (1 ene 2027)

Las 2 fallas medias de `scripts/11-probar-apk.sh` de la revisión de 10.95. Con estas hay 41 de 45 corregidas.

**Qué pasaba:** el script lee del APK el nombre del paquete y el de su pantalla principal, y los usa en órdenes de `adb shell`. Un APK preparado por otra persona podía traer ahí una orden escondida, y el equipo conectado la ejecutaba. Afectaba a quien probara con el script un APK ajeno, no a quien usa el navegador.

**Qué cambia:**

- Si el nombre del paquete no es válido, el script se detiene con código 2 antes de hablar con el equipo. De paso, ese nombre ya no puede poner un SHA-256 falso en el informe.
- Todo lo que se manda por `adb shell` va entre comillas, así que el equipo lo lee como texto. De paso, abre bien las pantallas con `$` en el nombre, que es válido.

**Qué se probó:** `probar-apk`, 45 comprobaciones, 12 de ellas nuevas. El equipo simulado ahora junta las palabras y las pasa por un `sh`, como el de verdad. Se intentó con `;`, `$( )`, comillas, saltos de línea, espacios, un guion al principio y un nombre vacío. Con el script de antes fallan 10 y con el nuevo pasan todas. `shellcheck` y los enlaces también pasan. No se corrió con un teléfono ni con un emulador real.

**Otros sitios revisados:** `scripts/12-capturas.py` y los scripts de **Capturas** usan el nombre de paquete fijo de Kiwi NXT o el que escribe la persona, no uno que venga del APK. No se cambiaron.

### 10.110 Dibujos con ruido fuerte, pantalla común y texto que se ajusta al zoom (1 ene 2027)

La última falla media de la revisión de 10.95 (con esta hay 42 de 45 corregidas) y 2 mejoras que pidió Osmin. Quedan 3 bajas que se dejaron a propósito.

**Qué cambió**

- **Dibujos (`helium/core/noise/kiwi-dibujos-reforzados`).** Se suma un ruido propio al de Helium, que queda sin tocar por si ellos lo mejoran. Con el perfil **Helium** solo actúa en Incógnito. Con **Privacidad Kiwi** actúa en Incógnito y en las pestañas normales. Ningún color cambia más de 4 de 255 en total. Vale también para lo que se lee de WebGL y WebGPU donde ya había ruido.
- **Pantalla (`helium/core/noise/kiwi-pantalla-comun`).** Solo con Privacidad Kiwi. El ancho queda igual y el largo sube a una medida común, elegida por sitio: 360 × 740 se ve como 360 × 780, 360 × 800 o 360 × 804. Nunca baja. En pantalla completa se ve la real, para no cortar los videos. No se usó 16:9, porque habría que decir una pantalla menor que la parte visible de la página, y esa contradicción delata más.
- **Texto al zoom (`helium/ui/kiwi-texto-al-zoom`).** Ajustes > Accesibilidad > **Ajustar el texto al hacer zoom**, apagado de fábrica. Al soltar los dedos, los párrafos, los botones y las cajas de texto se angostan a lo que se ve. Al alejar, la página vuelve a como estaba. No toca barras fijas, tablas ni código. La idea es de Kiwi Browser (`text_rewrap`), y el código es nuevo: el original, probado en Chromium, perdía el lugar de la lectura y escondía las barras fijas.

**Qué se corrió**

- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 102 de Kiwi NXT entran en la 159.
- **`dibujos` (nueva), 35 comprobaciones** con el código real de los parches. Sin este parche fallan 9. Las pestañas normales con Helium dan exactamente los mismos puntos que antes.
- **`pantalla` (nueva), 18 comprobaciones**, con más de 47,000 combinaciones de pantalla, densidad y sitio.
- **`devkit/texto-al-zoom` (nueva), 52 comprobaciones** en un Chromium de verdad con 2 dedos simulados y 6 tipos de página. Se corrió 3 veces seguidas sin fallas.
- La clase de Java nueva compila con piezas simuladas, no corre con el ajuste apagado ni en páginas internas, y entrega el mismo script que se probó.

**Qué falta comprobar**

- Nada de esto se compiló con Chromium completo ni se probó en un teléfono. Ahí hay que ver el interruptor, un zoom en páginas largas, un video en pantalla completa con Privacidad Kiwi y un editor de fotos.

**Límites**

- El ruido de los dibujos no es un candado. Frena a los rastreadores comunes y a los que repiten o agrandan el dibujo, pero un sitio que se lo proponga puede notarlo y también quitarlo (corregido el 1 ene 2027: antes esta línea solo decía que podía notarlo, INFORME 10.111).
- El texto al zoom cambia la página, así que un sitio puede notarlo. Por eso viene apagado. Si el sitio se redibuja mientras hay zoom, el ajuste vuelve con el siguiente gesto.
- Si un sitio no deja hacer zoom, hay que encender también **Forzar habilitación de zoom**.

**Qué se aprendió**

- Medir la página justo después de soltar los dedos engaña: puede seguir deslizándose. El ajuste y la prueba esperan a que pare.

### 10.111 Segunda revisión: 2 huecos pequeños más (1 ene 2027)

Mientras corría la compilación 29, Osmin pidió volver a revisar los 19 parches y las extensiones que cambiaron desde la r6, buscando cómo saltarse los arreglos. No salió nada grave. Sí 2 huecos pequeños que ya estaban en la r6, y una explicación del ruido de los dibujos que se quedaba corta. Osmin vio el plan y pidió corregir los 2.

| Antes | Ahora |
|---|---|
| Un `.zip` o una carpeta con la identidad de una extensión que ya tienes ocupaba su lugar, y podía leer lo que tenía guardado. Solo se advertía con las 5 incluidas | El aviso dice "Cuidado: esto reemplaza a..." con cualquiera que ya tengas |
| En `chrome://proxy`, una regla de sitios mal escrita se ignoraba sin decirlo. Con **Reverse the meaning of bypass rules** marcado, ese sitio salía sin proxy | No se guarda nada, sigue lo que había, y la página marca la casilla y dice cómo escribirla |
| Con esa casilla marcada y ninguna regla, nada usaba el proxy | Pide escribir al menos una |

**Detalles de las extensiones (`kiwi-preguntar-al-instalar`):**

- El aviso también sale cuando actualizas a mano con un `.zip` bueno. Por eso dice que es normal si el archivo es de su autor.
- Volver a cargar la misma carpeta no pregunta, como en Chromium: lo hace todo el tiempo quien programa extensiones.
- Las `.crx` siguen igual: su identidad sale de una firma que no se puede copiar.

**Detalles del proxy (`kiwi-proxy-pagina-sin-errores-callados`):**

- Las reglas también se pueden escribir una por línea.
- La página explica que `example.com` no incluye `www.example.com`. Para eso hay que agregar `*.example.com`.
- Kiwi NXT Proxy no tenía este problema: su lista de sitios ya avisaba de lo que no entiende.

**El ruido de los dibujos no cambió.** Se corrigió el límite escrito en 10.110. Para cerrarlo del todo habría que impedir que las páginas lean sus dibujos, y eso rompe editores de fotos y algunas verificaciones.

**Qué se corrió**

- **`instalar-extensiones`, 65 comprobaciones**, 11 nuevas. Con el parche de antes fallan 5.
- **`pagina-proxy`, 193 comprobaciones**, 130 nuevas. Con el parche de antes fallan 53. Ahora usa también el código real de Chromium que lee las reglas.
- **En Chromium 159.0.8154.112 de escritorio:** 23 reglas, una por una. Las 10 que el parche acepta sirven, y las 13 que rechaza no hacían nada. Ahí también se vio el hueco de las extensiones: la segunda reemplazó a la primera y leyó su dato.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 102 de Kiwi NXT entran en la 159.
- Las otras 21 pruebas de scripts, `shellcheck` sin avisos y los enlaces: con las 2 de arriba son 906 comprobaciones. No se corrieron `publicar` ni `apks`, porque aquí falta `apksigner`, ni las del DevKit, que este cambio no toca.

**Qué falta comprobar**

- No se compiló el navegador ni se probó en un teléfono. **La compilación 29 empezó antes de este cambio, así que su APK no lo trae.**
- El reemplazo de una extensión instalada desde una tienda se leyó en el código de Chromium. Lo que se probó fue con extensiones cargadas desde carpeta.

**Límites**

- El aviso informa, no impide: quien lo acepta deja entrar a la otra extensión.
- **Cargar descomprimida** sigue siendo para quien programa extensiones. El navegador solo mira la carpeta al cargarla, como Chromium, así que no conviene cargar carpetas de desconocidos.

**Qué probar en el teléfono**

1. Instalar una extensión desde una tienda y después un `.zip` de la misma: sale la advertencia. Cancelar deja la que había.
2. En `chrome://proxy`, escribir `https://example.com/` en **Bypass rules** y tocar **Apply**: marca la casilla y no guarda nada. Sin la barra final, sí guarda.

**Qué se aprendió**

- Un arreglo que cubre solo los casos que nombró la revisión puede dejar fuera al vecino. Aquí, la misma falla seguía en las demás extensiones y en la última casilla de la página.

### 10.112 Las 9 correcciones que faltaba volver a revisar: 4 huecos pequeños (1 ene 2027)

La segunda revisión (10.111) no miró 9 correcciones: 3 de extensiones, 3 de los scripts de GitHub, la de la llave de firma y 2 de `scripts/11-probar-apk.sh`. Osmin pidió revisarlas igual, leyendo el código y probando cómo saltárselas. Las 9 corrigen su falla. Alrededor salieron 4 huecos pequeños. Osmin vio el plan y pidió corregir los 4.

| Dónde | Antes | Ahora |
|---|---|---|
| Kiwi NXT Proxy | Con **Solo los cifrados**, **Probar**, **Probar todos** y **Mi red > Revisar** mandaban el usuario y la contraseña sin cifrar si el servidor era HTTP o SOCKS5 | No se prueba por ahí, y dice por qué |
| Kiwi NXT DevKit, Copiar cURL | Una dirección con `[ ]` o `{ }` daba error, o hacía muchas peticiones. Una cookie sin `=`, o que empieza con `@`, se leía como el nombre de un archivo | Hace una sola petición, igual a la del navegador, y no lee archivos |
| `11-probar-apk.sh` | La versión que trae un APK, o el nombre de su archivo, podían tapar en la terminal el SHA-256 verdadero | Lo invisible se cambia por `?`, y cada dato ocupa un solo renglón |
| `kn-bajar-apk.sh` (**Capturas**) y `kn-revisar.sh` (**continuar_run**) | Capturas aceptaba la corrida de un pull request. Continuar no miraba que la corrida fuera de Compilar | Solo corridas de Compilar lanzadas con **Run workflow** en este repositorio |

**Detalles del Proxy:**

- Si el servidor tiene un servidor de entrada, se prueba solo por dentro de él, que es lo que usaría al conectar.
- **Revisar** sigue mirando el nombre y el puerto, porque para eso no hace falta la contraseña.
- Con los otros 2 modos no cambia nada. Un servidor sin usuario también se prueba como antes.

**Lo que se revisó y aguanta:** la llave de firma entra solo en los pasos que la revisan, firman o publican, y ninguno corre programas de la base. `kn-publicar.sh` rechaza corridas ajenas y firmas distintas. Las acciones de GitHub están fijas en el commit de su etiqueta oficial. Los 314 paquetes del revisor de CSS llevan huella. La Tienda baja de Edge solo por `https`.

**Versiones:** Kiwi NXT Proxy sigue en 0.0.6 y Kiwi NXT DevKit en 0.2.7, porque ningún APK los ha llevado todavía. Se regeneraron su parche y sus `.zip`.

**Qué se corrió**

- **Las pruebas nuevas se escribieron antes que los arreglos,** y con el código de antes fallan. Quedan en `disfraz` (41), `peticiones` (41), `probar-apk` (56), `tramo` (39) y `capturas` (46).
- **Las 25 pruebas de las extensiones**, en Chromium 159.0.8154.112 de escritorio: 642 comprobaciones.
- **También `publicar` (104)**, que en 10.111 no se había podido correr, `base`, `firma`, `extensiones`, `actualizaciones` y `ublock`. `apks` (27) se corrió durante la revisión, antes de los arreglos, que no tocan lo que prueba.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 102 de Kiwi NXT entran en la 159. `shellcheck` sin avisos y los enlaces bien.

**Qué falta comprobar**

- No se compiló el navegador ni se probó en un teléfono. **La compilación 29 se canceló a la media hora**, sin APK y sin avance guardado.
- El camino de SOCKS5 con contraseña solo existe en Kiwi NXT, no en Chromium de escritorio. Ahí se vio que la extensión ya no lo prueba, pero no la contraseña saliendo antes del arreglo.

**Qué probar en el teléfono**

1. En Kiwi NXT Proxy, elegir **Más > Qué caminos usar > Solo los cifrados** y tocar **Probar** en un servidor HTTP con contraseña: dice que no se probó. Con **El más rápido que conecte**, lo prueba.

**Qué se aprendió**

- Cuando una opción protege algo, hay que buscar todos los botones que hacen lo mismo. Conectar y Buscar un camino ya la respetaban, y Probar y Revisar no.

### 10.113 Las 31 fallas bajas, revisadas otra vez, y Kiwi NXT Proxy 0.0.7 (2 ene 2027)

**Lo siguiente:** que Osmin decida cuándo entra a `main`. Llega a los teléfonos con un APK nuevo.

Osmin pidió comprobar si los arreglos de los 8 grupos de fallas bajas de 10.95 están en el código y si aguantan. De las 31:

- **27 están bien corregidas.**
- **3 siguen como estaban, por decisión suya:** las mismas de 10.104 y 10.106.
- **1 había quedado a medias:** la de las reglas de prueba de Kiwi NXT Proxy (10.99). Osmin vio el plan y pidió completarla.

| Antes | Ahora |
|---|---|
| Con Kiwi NXT Proxy apagada y otro proxy en el navegador, durante una revisión de red algunas conexiones de otras páginas, a cualquier sitio, podían salir sin ese proxy | Lo que no se está revisando no tiene salida directa |
| Si el navegador se cerraba a media revisión, al reabrirlo una pestaña podía cargar sin ese proxy hasta que la extensión despertara | No carga hasta que la extensión despierta. Después vuelve a mandar el proxy de la persona |

**Lo que se pierde:** nada en el uso normal. En ese caso las demás páginas ya no cargaban durante la revisión.

**Archivos:** `extensiones/kiwi-proxy/fondo.js`, su parche y su `.zip`. La versión sube a 0.0.7 porque la r7 ya lleva la 0.0.6. El guion del VPS no cambia: no hay que volver a correrlo.

**La r7 ya salió** (2 de enero, hora UTC). Se bajó su APK `smallinstall`: su SHA-256 es el de la ficha y trae las 5 extensiones iguales a las del código `78db406`. `PROYECTO-KIWI-NXT.md` ya lo dice. Esta corrección **no** va en la r7.

**Qué se corrió**

- **`devkit/solo-la-extension`, 18 comprobaciones, 2 nuevas.** Se escribieron antes que el arreglo: con el código de antes fallan las 2. Con el nuevo pasaron las 7 veces que se corrió.
- **Otros caminos que se intentaron** en Chromium 159.0.8154.112 de escritorio, con un proxy fijo y con uno por archivo PAC: varias formas de conectarse desde una página a un sitio que no se está revisando. Con el código de antes llegaban 7 conexiones. Ahora ninguna.
- **Los resultados de las revisiones** (puertos, servidores, caminos y red) son iguales con el código de antes y con el nuevo.
- **`pruebas/correr.sh` completo.** Fallaron 2 comprobaciones. Una avisó de que faltaba regenerar `kiwi-proxy.zip`, y ya pasa. La otra, en `devkit/proxy2`, no volvió a fallar en 4 repeticiones: ese rato la computadora corría también `06-probar-version.sh`.
- **En GitHub**, el grupo del DevKit falló 2 veces por la prueba de velocidad de la Consola: pide menos de 12 segundos y tardó 12.3 y 12.7. Corría junto con más de 20 pruebas. `devkit/consola3` pasó al grupo que mide tiempos, que corre al final y de una en una. El límite no cambió.
- **`06-probar-version.sh`** (con el mismo rodeo de 10.96): los 94 parches de la base y los 102 de Kiwi NXT entran en la 159.
- **`shellcheck`** sin errores ni advertencias, solo notas de estilo que ya estaban, y 208 enlaces sin rotos.

**Qué falta comprobar**

- No se compiló el navegador ni se probó en un teléfono. El cierre del navegador se imitó, como en 10.99.
- Los grupos de `chrome://proxy`, otra app, borrar al salir, extensiones, ruido e interfaz se revisaron leyendo el código y con las pruebas de piezas simuladas.

**Límites**

- Mientras dura una revisión, con un perfil o con otro proxy, queda un caso raro en que otra página abierta puede llegar sin proxy a los sitios que se están revisando, y solo a esos. No se encontró un arreglo sin romper otra cosa. Para más cuidado, hay que cerrar las demás pestañas antes de revisar. Fuera de una revisión no pasa. Si el navegador se cierra a la mitad, sigue valiendo para esos sitios lo que dice 10.99 del primer minuto.
- El proxy de la red Wi-Fi de Android no cuenta aquí como otro proxy: el navegador no se lo dice a la extensión.

**Qué probar en el teléfono**

1. Apagar Kiwi NXT Proxy, poner un proxy en `chrome://proxy` y tocar **Mi red > Revisar mi red**. El resultado tiene que salir completo, y al terminar las páginas abren otra vez por ese proxy.
2. Repetirlo, cerrar el navegador a la mitad y abrirlo enseguida: las páginas vuelven a cargar en unos segundos, con la IP del proxy.

**Qué se aprendió**

- Cortar los pedidos de las páginas no corta todas sus conexiones. Lo seguro es que tampoco haya una salida directa.

### 10.114 Publicada la r8, con el resumen de lo corregido desde la r6 (2 ene 2027)

**Lo siguiente:** probar la r8 en un teléfono. No hay constancia de que se haya hecho antes de publicarla.

Osmin lanzó la corrida 31 (`53320296504`) desde `main`, sobre el árbol de la r7. Solo cambió el parche con los datos de las extensiones incluidas, y tardó 32 minutos. Después pidió publicarla con un changelog de la r6 a la r8. Salió como `v159.0.8154.112-r8`, hecha con `ef61a91`.

**Antes de publicar,** Osmin pidió revisar otra vez las 31 fallas bajas de 10.95. Se releyó el código de los 8 grupos y no salió nada nuevo: 28 corregidas y 3 que siguen como estaban, por decisión suya (10.104 y 10.106).

**Qué se corrió**

- **`pruebas/correr.sh` completo**, sobre `ef61a91`: 1701 comprobaciones, sin fallas.
- **El APK publicado**, ya bajado de Releases: las huellas SHA-256 de los 2 archivos son las de la ficha. El `smallinstall` trae completos los datos de las 5 extensiones incluidas, con Kiwi NXT Proxy 0.0.7, y nada de la 0.0.6.
- **La firma** la revisó el flujo **Publicar en Releases**: es la llave de Osmin y la misma de la r7.

**Las notas de la r8** dicen también qué tiene que hacer quien viene de la r6 o de una anterior: correr otra vez el guion de su VPS, revisar `chrome://proxy` y volver a encender las cookies para la app de descargas.
