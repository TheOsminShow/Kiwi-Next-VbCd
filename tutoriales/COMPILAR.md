# Compilar Kiwi NXT

Guía técnica para compilar tu propio Kiwi NXT, probar cambios o mantener un fork. Para **usar** el navegador no hace falta: baja el APK de [Releases](../../../releases). Los comandos se corren desde la carpeta principal del repositorio.

## Elige cómo compilar

| Ruta | Costo | Tiempo hasta el APK | Guía |
|---|---|---|---|
| **GitHub Actions** (recomendada) | 0 | unas 15 horas, solo | [`GUIA-GITHUB-GRATIS.md`](GUIA-GITHUB-GRATIS.md) |
| Servidor rentado en Hetzner | 2 a 4 € | 1.5 a 3 h | [`GUIA-PASO-A-PASO.md`](GUIA-PASO-A-PASO.md) |
| Servidor rentado en UpCloud | 1.5 a 3 € | 1.5 a 2.5 h | [`GUIA-UPCLOUD.md`](GUIA-UPCLOUD.md) |
| Servidor rentado en OVHcloud | 2 a 4 US$ (0 con su crédito de prueba) | 1.5 a 4 h | [`GUIA-OVHCLOUD.md`](GUIA-OVHCLOUD.md) |
| Tu PC Linux potente | 0 | 4 a 15 h | sección **Pasos (PC Linux propia)** de abajo |

Todas usan los mismos parches y dan el mismo navegador.

## Nombre, logo y versiones nuevas

- **Nombre:** `KN_NOMBRE` en `config.env` (hoy "Kiwi NXT"). Salen 2 APK del mismo navegador: `KN_APK-arm64-smalldownload.apk` y `KN_APK-arm64-smallinstall.apk` (hoy `KiwiNXT-arm64-...`). El primero se baja más rápido y el segundo ocupa menos ya instalado (`scripts/09-empacar-apks.sh`). El paquete no cambia, así que cada versión se instala encima de la anterior. Ese nombre reemplaza a "Chrome" y "Chromium" en los textos del navegador, en todos los idiomas (`scripts/kn-marca-textos.py`, corre solo al compilar).
- **Logo:** el kiwi de [`marca/`](../marca/) va en `patches/KiwiNext/kiwi-next-branding.patch`, así que toda compilación lo lleva.
- **Repositorio:** `KN_REPO` en `config.env` (en GitHub Actions, el repo donde corre; un fork apunta a sí mismo). El acceso "Kiwi NXT" de la pestaña nueva lleva ahí.
- **Chromium más nuevo:** cuando ungoogled-chromium-android publique una versión, primero anótala con `./scripts/13-anotar-base.sh ultima --anotar` y mira los 2 enlaces que te da. Después, `./scripts/06-probar-version.sh ultima` dice si los parches de Kiwi entran. En GitHub, **Run workflow** con `version_base` = `ultima` hace esa prueba antes de compilar.
- **Chromium más nuevo que el de la base:** `config.env` dice qué Chromium usar con cada versión de la base (`KN_CHROMIUM` y `KN_UGC`), y `patches/adelanto/<versión de la base>/` trae los parches de la base que se tuvieron que adaptar. Con otra versión de la base no se usan: se apagan solos.
- **Commits fijos:** `config.env` anota también el commit exacto de la base y de ungoogled-chromium (`UCA_COMMIT` y `UGC_COMMIT`). Si una etiqueta se movió a otro código, la compilación se detiene antes de usarlo. Una versión sin sus commits anotados tampoco se usa. `13-anotar-base.sh <versión> --anotar` los agrega sin correr nada de ella. La única excepción es **Compilar sin mi llave** en GitHub, porque ahí no entra tu llave.
- **Parecido con el Kiwi original:** ver [`docs/KIWI-PARIDAD.md`](../docs/KIWI-PARIDAD.md) (qué ya está y en qué orden se porta lo que falta).

Kiwi NXT continúa el legado de Kiwi Browser: extensiones de Chrome en Android, **Manifest V2 activo** y MV3 también.

- Base: [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) `158.0.8127.88-1` (parches ungoogled + extensiones en Android), pasada a **Chromium 159.0.8154.112** con `patches/adelanto/`.
- Capa propia: `patches/KiwiNext/` (nombre + 3 comportamientos de extensiones tomados de Kiwi) y `flags/kiwi-next.gn`.
- Por qué esta base y no otra: ver `docs/INFORME.md`.

## El teléfono

- Arquitectura: `arm64` (ya es la de `config.env`): teléfonos de 64 bits (ARMv8 / arm64-v8a), casi todos los de 2017 en adelante. Probado en un Galaxy Note 9 (SM-N960U1).
- **Necesita Android 10 o más nuevo.** Chromium 159 no instala en Android 9 o anterior. Revísalo en Ajustes > Acerca del teléfono > Información de software.
- Un APK `x64` es para PC o emuladores x86_64: no instala en un teléfono.

## Requisitos de la PC (estimados)

| | Mínimo | Recomendado |
|---|---|---|
| Sistema | Linux x86_64 o WSL2 en Windows | Ubuntu 24.04 |
| CPU | 8 núcleos | 16 o más |
| RAM | 16 GB + 16 GB swap | 32 a 64 GB |
| Disco libre (SSD) | 150 GB | 250 GB |

## Pasos (PC Linux propia)

Primero corre `./scripts/00-revisar-equipo.sh`: te dice en 1 minuto si tu máquina alcanza.

| # | Comando | Qué hace | Tiempo aprox. |
|---|---|---|---|
| 1 | `./scripts/00-revisar-equipo.sh` | Revisa CPU, RAM, disco, red y programas | 1 min |
| 2 | editar `config.env` | Solo si quieres otro nombre de paquete o arquitectura | 2 min |
| 3 | `./scripts/01-preparar.sh` | Baja la base y le agrega la capa Kiwi NXT | 2 min |
| 4 | `./scripts/02-crear-firma.sh` | Crea tu llave de firma (una sola vez) | 3 min |
| 5 | `./scripts/03-compilar.sh --instalar-deps` | Baja Chromium, aplica parches y compila. Pide tu contraseña de sudo al inicio y otra vez tras la descarga | 10 min a 3 h de descarga, según tu internet, y 3 a 12 h de compilación (1 h con 32 núcleos) |
| 6 | `./scripts/04-instalar-en-telefono.sh` | Revisa el Note 9 (Android 10, arm64) e instala el APK por USB | 2 min |

El APK sale en `~/kiwi-next-work/uca/apk_out/`.

Si la compilación se corta: `./scripts/03-compilar.sh --reanudar` (no vuelve a descargar).
Si te quedas sin RAM: `NINJA_JOBS=4 ./scripts/03-compilar.sh --reanudar`.

## Respaldo obligatorio

Copia `~/kiwi-next-work/uc_keystore/` fuera de la máquina. Sin esa carpeta no podrás instalar actualizaciones encima de tu Kiwi NXT.

## Probar MV2 después de instalar

1. Abre Kiwi NXT, espera unos segundos y abre `chrome://extensions`.
2. Deben estar Kiwi NXT DevKit, Kiwi NXT Tienda, Kiwi NXT Proxy, Tamper Dev y uBlock Origin (MV2, ya incluido).
3. Si uBlock Origin carga sin el aviso de "ya no es compatible", MV2 funciona.
4. Otras extensiones: **"+ .crx / .zip"** y elige el `.zip` (no hace falta descomprimirlo). El Modo de desarrollador viene encendido; si lo apagas, las extensiones .zip siguen funcionando (como en Kiwi).

## Qué contiene

```
config.env                         versiones, paquete, arquitectura
flags/kiwi-next.gn                 flags GN propios (nombre del paquete, sin realidad virtual ni aumentada)
flags/kiwi-next-arm64.gn           perfil de velocidad de Google (PGO y orden de funciones); solo se usa en arm64
patches/KiwiNext/                  parches propios:
  kiwi-next-branding                 nombre (KN_NOMBRE en config.env, hoy "Kiwi NXT") e icono propio (vector, Android 10+, con tema en 13+)
  kiwi-instalar-zip-desde-boton      el botón de chrome://extensions acepta .crx y .zip, y las .crx quedan encendidas
  kiwi-zip-con-subcarpeta            .zip con manifest.json dentro de una carpeta (como en Kiwi)
  kiwi-reiniciar-extensiones         si Android mata una extensión, vuelve sola (máx. 3 veces)
  kiwi-extensiones-incluidas         trae Kiwi NXT DevKit, Kiwi NXT Tienda, Kiwi NXT Proxy, Tamper Dev y uBlock Origin instaladas; las .zip funcionan sin modo desarrollador
  kiwi-extensiones-incluidas-datos   los .zip de esas cinco (lo genera scripts/07)
  kiwi-ventanas-de-extension-...     las ventanas emergentes de extensiones se abren como pestaña nueva (como en Kiwi)
  kiwi-popups-de-extensiones-sin-fijar  el menú de una extensión (uBlock, User-Agent Switcher) abre aunque no esté fijada en la barra
  kiwi-aislamiento-como-chrome       aislamiento de sitios como Chrome en Android (menos memoria); el estricto queda en chrome://flags
  kiwi-barra-y-ventanas-adaptables   la ventana de una extensión cabe en la pantalla; la barra del teléfono solo muestra los iconos que caben
  kiwi-quad9-en-dns-seguro           14 servicios en Ajustes > Privacidad > Usar DNS seguro, primero los de anuncios y malware (ninguno se activa solo)
  kiwi-no-borrar-extensiones-zip     las extensiones instaladas desde un .zip ya no desaparecen al reabrir
  kiwi-nxt-independiente             accesos propios en la pestaña nueva (proyecto, uBlock Origin, extensiones, flags)
  kiwi-pagina-extensiones-adaptable  chrome://extensions en teléfonos chicos y grandes: botones en varias filas y el interruptor siempre visible
  kiwi-crx2                          acepta las .crx en formato CRX2 (Opera, paquetes viejos) y avisa si una extensión no se pudo instalar
  kiwi-modo-desarrollador            el Modo de desarrollador de chrome://extensions viene encendido
  kiwi-privacidad-de-fabrica         sin el gestor de contraseñas de Google (aquí no guarda nada) y con Do Not Track encendido
  kiwi-sin-sugerencias               quita la tarjeta "Sugerencias de Chrome" de la página de nueva pestaña y sus avisos
  kiwi-ajustes-propios               ajustes propios en Ajustes > Apariencia y textos (en y es) de las funciones de abajo
  kiwi-aviso-reinicio                "Cambiaste la configuración": al salir de un ajuste que lo necesita, pregunta si reiniciar (Ok / Ahora no)
  kiwi-menu-extensiones-primero      opción: extensiones arriba del menú
  kiwi-menu-iconos                   iconos propios del menú en vector (salen de marca/iconos_menu.py)
  kiwi-menu-modo-noche               un solo "Tema oscuro" en el menú, con casilla: el mismo ajuste que Configuración > Tema
  kiwi-modo-noche-grises             en Tema: "Forzar tema oscuro para sitios" y "Modo oscuro avanzado" (grises, contraste y brillo de fotos)
  kiwi-bordes-atras-adelante         interruptor para deslizar en los bordes (atrás y adelante)
  kiwi-barra-siempre-visible         opción: la barra no se esconde al bajar por la página
  kiwi-borrar-todo                   "Borrar datos" del menú: todo y desde siempre, si no se elige menos
  kiwi-direccion-sin-borrar          opción: al tocar la barra se queda la dirección
  kiwi-cerrar-pestanas-al-salir      corrige la opción de la base: ya no borra las pestañas al cambiar de tema
  kiwi-sin-realidad-aumentada        deja fuera el módulo de Android XR, que trae las librerías de realidad aumentada de Google ya compiladas
  kiwi-proxy-de-extensiones          las extensiones de proxy y VPN funcionan; chrome://proxy avisa si una lo controla
  kiwi-socks5-con-clave              proxies SOCKS5 con usuario y contraseña, para cualquier extensión
  kiwi-encadenar-proxies             entrar por un proxy HTTPS y salir por otro HTTP, HTTPS o SOCKS5
  kiwi-pestanas-en-lista             pestañas en lista clásica o en buzón de carpetas (Apariencia; de fábrica, la cuadrícula)
patches/adelanto/158.0.8127.88-1/  parches de la base adaptados a Chromium 159, mientras la base no lo publique (KN_CHROMIUM en config.env)
scripts/00..04                     revisar, preparar, firmar, compilar, instalar
scripts/05-llave-para-github.sh    crea tu llave para la ruta de GitHub (en Codespaces)
scripts/06-probar-version.sh       prueba si los parches de Kiwi entran en otra versión de la base y si sus CSS pasan el revisor de Chromium
scripts/07-extensiones-incluidas.py  regenera el parche de las extensiones incluidas (después de cambiarlas)
scripts/08-actualizar-ublock.py    pone al día el uBlock Origin incluido con su última versión estable
scripts/09-empacar-apks.sh         arma y firma los 2 APK (-smalldownload y -smallinstall)
scripts/10-revisar-css.sh          pasa los CSS de los parches por el revisor de estilo de Chromium (lo usa 06)
scripts/11-probar-apk.sh           instala un APK en el equipo conectado, lo abre 3 veces y busca cierres (PROBAR-APK.md)
scripts/12-capturas.py             recorre las pantallas de la app instalada y guarda una captura de cada una (CAPTURAS.md)
scripts/13-anotar-base.sh         anota en config.env los commits de una versión de la base, sin correr nada de ella
.github/workflows/compilar.yml     compilación gratis en GitHub Actions, por tramos de 4.5 h
pruebas/                           pruebas de los scripts y del DevKit (./pruebas/correr.sh)
.github/workflows/revisar-cambios.yml  corre esas pruebas y revisa los parches en cada pull request
.github/workflows/publicar.yml     publica en Releases el APK de una compilación que te gustó
.github/workflows/capturas.yml     abre un APK en un Android 15 de GitHub y toma capturas; lo lanzas tú
.github/workflows/actualizar-ublock.yml  cada lunes revisa si hay uBlock Origin nuevo y abre un pull request
.github/actions/tramo/             un tramo: recupera, compila, guarda o firma
.github/scripts/kn-*.sh            revisión previa, firma, empaque, puesta al día del árbol y publicación
servidor/                          todo en uno para el servidor rentado (lo usan los .bat)
windows/                           5 archivos de doble clic: llave SSH, subir y compilar, ver progreso, bajar APK, bajar errores
patches/KiwiNext/helium/, upstream-fixes/   los que vienen de Helium, en sus mismas carpetas; la lista está en docs/PARCHES-HELIUM.md
patches/KiwiNext/series            el orden de los que están en esas carpetas
scripts/kn-marca-textos.py         cambia Chrome/Chromium por el nombre en los textos, al compilar
tutoriales/                        esta guía y las guías para principiantes (GitHub gratis, Hetzner, OVHcloud)
marca/                             logo: generador (icono.py), PNG, SVG, banner y vista previa
docs/INFORME.md                    análisis de los repos y del plan
docs/KIWI-PARIDAD.md               funciones del Kiwi original y su estado en NXT
extensiones/                       Kiwi NXT DevKit, Kiwi NXT Tienda, Kiwi NXT Proxy, Tamper Dev MV3 y la lista de las que vienen incluidas (incluidas.json)
docs/PLAN-DEVKIT.md                plan y avance del DevKit y de las extensiones incluidas
docs/SERVIDOR.md                   compilar sin PC: GitHub Actions o servidor rentado
```

## Créditos

Basado en Chromium, ungoogled-chromium, ungoogled-chromium-android y en las ideas de Kiwi Browser (Arnaud Granal y comunidad). Ver el [README en español](../README.es.md#créditos-y-licencias).
