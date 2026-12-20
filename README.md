# Kiwi Browser NXT (build personal)

## Elige cómo compilar

| Ruta | Costo | Tiempo hasta el APK | Guía |
|---|---|---|---|
| **GitHub Actions** (recomendada) | 0 | 1 a 2 días, solo | [`GUIA-GITHUB-GRATIS.md`](GUIA-GITHUB-GRATIS.md) |
| Servidor rentado en Hetzner | 5 a 8 € | 4 a 6 h | [`GUIA-PASO-A-PASO.md`](GUIA-PASO-A-PASO.md) |
| Servidor rentado en OVHcloud | 3 a 6 US$ (0 con su crédito de prueba) | 4 a 8 h | [`GUIA-OVHCLOUD.md`](GUIA-OVHCLOUD.md) |
| Tu PC Linux potente | 0 | 4 a 15 h | sección **Pasos** de abajo |

Todas usan los mismos parches y dan el mismo navegador.

## Nombre, logo y versiones nuevas

- **Nombre:** `KN_NOMBRE` en `config.env` (hoy "Kiwi Browser NXT"). El APK sale como `KN_APK-arm64.apk` (hoy `KiwiBrowserNXT-arm64.apk`). El paquete no cambia, así que cada versión se instala encima de la anterior.
- **Logo:** el kiwi en vector de `docs/icono/` va en `patches/KiwiNext/kiwi-next-branding.patch`, así que toda compilación lo lleva.
- **Chromium más nuevo:** cuando ungoogled-chromium-android publique una versión, `./scripts/06-probar-version.sh ultima` dice en segundos si los parches de Kiwi entran. En GitHub, **Run workflow** con `version_base` = `ultima` hace esa prueba antes de compilar.
- **Parecido con el Kiwi original:** ver [`docs/KIWI-PARIDAD.md`](docs/KIWI-PARIDAD.md) (qué ya está y en qué orden se porta lo que falta).

Navegador personal para Android que continúa el legado de Kiwi Browser: extensiones de Chrome, **Manifest V2 activo** y MV3 también.

- Base: [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) `158.0.8127.88-1` (Chromium 158 + parches ungoogled + extensiones en Android).
- Capa propia: `patches/KiwiNext/` (nombre + 3 comportamientos de extensiones tomados de Kiwi) y `flags/kiwi-next.gn`.
- Por qué esta base y no otra: ver `docs/INFORME.md`.

## Tu teléfono (Galaxy Note 9 SM-N960U1)

- Arquitectura: `arm64` (ya es la de `config.env`).
- **Necesita Android 10.** Chromium 158 no instala en Android 9 o anterior. Revísalo en Ajustes > Acerca del teléfono > Información de software.
- El APK de Kiwi 137 que tienes (`...-x64-...apk`) es para PC/emulador x86_64: **no instala en el Note 9**. Para comparar, baja el `arm64` de la misma release.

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
| 3 | `./scripts/01-preparar.sh` | Baja la base y le agrega la capa Kiwi Browser NXT | 2 min |
| 4 | `./scripts/02-crear-firma.sh` | Crea tu llave de firma (una sola vez) | 3 min |
| 5 | `./scripts/03-compilar.sh --instalar-deps` | Baja Chromium, aplica parches y compila. Pide tu contraseña de sudo al inicio y otra vez tras la descarga | 1 a 3 h de descarga + 3 a 12 h de compilación |
| 6 | `./scripts/04-instalar-en-telefono.sh` | Revisa el Note 9 (Android 10, arm64) e instala el APK por USB | 2 min |

El APK sale en `~/kiwi-next-work/uca/apk_out/`.

Si la compilación se corta: `./scripts/03-compilar.sh --reanudar` (no vuelve a descargar).
Si te quedas sin RAM: `NINJA_JOBS=4 ./scripts/03-compilar.sh --reanudar`.

## Respaldo obligatorio

Copia `~/kiwi-next-work/uc_keystore/` fuera de la máquina. Sin esa carpeta no podrás instalar actualizaciones encima de tu Kiwi Browser NXT.

## Probar MV2 después de instalar

1. Baja el `.zip` de uBlock Origin para Chromium desde sus releases de GitHub (versión MV2, no "Lite").
2. Abre `chrome://extensions` y activa "Modo de desarrollador".
3. Toca **"+ .crx / .zip"** y elige el `.zip`. No hace falta descomprimirlo.
4. Si carga sin el aviso de "ya no es compatible", MV2 funciona.
5. Después puedes apagar el Modo de desarrollador: las extensiones .zip siguen funcionando (como en Kiwi). Kiwi NXT DevKit y Tamper Dev ya vienen instaladas.

## Qué contiene

```
config.env                         versiones, paquete, arquitectura
flags/kiwi-next.gn                 flags GN propios (nombre del paquete)
patches/KiwiNext/                  parches propios:
  kiwi-next-branding                 nombre (KN_NOMBRE en config.env, hoy "Kiwi Browser NXT") e icono propio (vector, Android 10+, con tema en 13+)
  kiwi-instalar-zip-desde-boton      el botón de chrome://extensions acepta .crx y .zip
  kiwi-zip-con-subcarpeta            .zip con manifest.json dentro de una carpeta (como en Kiwi)
  kiwi-reiniciar-extensiones         si Android mata una extensión, vuelve sola (máx. 3 veces)
  kiwi-extensiones-incluidas         trae Kiwi NXT DevKit y Tamper Dev instaladas; las .zip funcionan sin modo desarrollador
  kiwi-extensiones-incluidas-datos   los .zip de esas dos (lo genera scripts/07)
  kiwi-ventanas-de-extension-...     las ventanas emergentes de extensiones se abren como pestaña nueva (como en Kiwi)
  kiwi-popups-de-extensiones-sin-fijar  el menú de una extensión (uBlock, User-Agent Switcher) abre aunque no esté fijada en la barra
scripts/00..04                     revisar, preparar, firmar, compilar, instalar
scripts/05-llave-para-github.sh    crea tu llave para la ruta de GitHub (en Codespaces)
scripts/06-probar-version.sh       prueba si los parches de Kiwi entran en otra versión de la base
scripts/07-extensiones-incluidas.py  regenera el parche de las extensiones incluidas (después de cambiarlas)
.github/workflows/compilar.yml     compilación gratis en GitHub Actions, por tramos de 4.5 h
.github/actions/tramo/             un tramo: recupera, compila, guarda o firma
.github/scripts/kn-*.sh            revisión previa, firma, empaque y puesta al día del árbol
servidor/                          todo en uno para el servidor rentado (lo usan los .bat)
windows/                           4 archivos de doble clic: llave SSH, subir y compilar, ver progreso, bajar APK
GUIA-GITHUB-GRATIS.md              guía para principiantes (GitHub, gratis)
GUIA-PASO-A-PASO.md                guía para principiantes (servidor rentado en Hetzner)
GUIA-OVHCLOUD.md                   guía para principiantes (servidor rentado en OVHcloud)
docs/INFORME.md                    análisis de los repos y del plan
docs/icono/                        dibujo del icono (icono.py) y vista previa
docs/KIWI-PARIDAD.md               funciones del Kiwi original y su estado en NXT
extensiones/                       Kiwi NXT DevKit, Tamper Dev MV3 y la lista de las que vienen incluidas (incluidas.json)
docs/PLAN-DEVKIT.md                plan y avance del DevKit y de las extensiones incluidas
docs/SERVIDOR.md                   compilar sin PC: GitHub Actions o servidor rentado
```

## Créditos

Basado en Chromium, ungoogled-chromium, ungoogled-chromium-android y en las ideas de Kiwi Browser (Arnaud Granal y comunidad). Uso personal.
