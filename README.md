# Kiwi Next (build personal)

**¿Primera vez y sin saber programar?** Abre [`GUIA-PASO-A-PASO.md`](GUIA-PASO-A-PASO.md): compilas en un servidor rentado con 4 archivos de doble clic (Windows).

**¿Tienes PC Linux potente?** Corre `./scripts/00-revisar-equipo.sh`. Te dice en 1 minuto si tu máquina puede compilar esto.

Navegador personal para Android con el espíritu de Kiwi Browser Next: extensiones de Chrome, **Manifest V2 activo** y MV3 también.

- Base: [ungoogled-chromium-android](https://github.com/ungoogled-software/ungoogled-chromium-android) `158.0.8127.88-1` (Chromium 158 + parches ungoogled + extensiones en Android).
- Capa propia: `patches/KiwiNext/` (nombre + 3 comportamientos de extensiones tomados de Kiwi) y `flags/kiwi-next.gn`.
- Por qué esta base y no otra: ver `docs/INFORME.md`.

## Tu teléfono (Galaxy Note 9 SM-N960U1)

- Arquitectura: `arm64` (ya es la de `config.env`).
- **Necesita Android 10.** Chromium 158 no instala en Android 9 o anterior. Revísalo en Ajustes > Acerca del teléfono > Información de software.
- El APK de Kiwi 137 que tienes (`...-x64-...apk`) es para PC/emulador x86_64: **no instala en el Note 9**. Para comparar, baja el `arm64` de la misma release.

## ¿Sin PC Linux potente?

- Servidor rentado, para principiantes: [`GUIA-PASO-A-PASO.md`](GUIA-PASO-A-PASO.md).
- Gratis con GitHub Actions (más lento, más pasos): `docs/SERVIDOR.md`, ruta A.

## Requisitos de la PC (estimados)

| | Mínimo | Recomendado |
|---|---|---|
| Sistema | Linux x86_64 o WSL2 en Windows | Ubuntu 24.04 |
| CPU | 8 núcleos | 16 o más |
| RAM | 16 GB + 16 GB swap | 32 a 64 GB |
| Disco libre (SSD) | 150 GB | 250 GB |

## Pasos

| # | Comando | Qué hace | Tiempo aprox. |
|---|---|---|---|
| 1 | `./scripts/00-revisar-equipo.sh` | Revisa CPU, RAM, disco, red y programas | 1 min |
| 2 | editar `config.env` | Solo si quieres otro nombre de paquete o arquitectura | 2 min |
| 3 | `./scripts/01-preparar.sh` | Baja la base y le agrega la capa Kiwi Next | 2 min |
| 4 | `./scripts/02-crear-firma.sh` | Crea tu llave de firma (una sola vez) | 3 min |
| 5 | `./scripts/03-compilar.sh --instalar-deps` | Baja Chromium, aplica parches y compila. Pide tu contraseña de sudo al inicio y otra vez tras la descarga | 1 a 3 h de descarga + 3 a 12 h de compilación |
| 6 | `./scripts/04-instalar-en-telefono.sh` | Revisa el Note 9 (Android 10, arm64) e instala el APK por USB | 2 min |

El APK sale en `~/kiwi-next-work/uca/apk_out/`.

Si la compilación se corta: `./scripts/03-compilar.sh --reanudar` (no vuelve a descargar).
Si te quedas sin RAM: `NINJA_JOBS=4 ./scripts/03-compilar.sh --reanudar`.

## Respaldo obligatorio

Copia `~/kiwi-next-work/uc_keystore/` fuera de la máquina. Sin esa carpeta no podrás instalar actualizaciones encima de tu Kiwi Next.

## Probar MV2 después de instalar

1. Baja el `.zip` de uBlock Origin para Chromium desde sus releases de GitHub (versión MV2, no "Lite").
2. Abre `chrome://extensions` y activa "Modo de desarrollador".
3. Toca **"+ .crx / .zip"** y elige el `.zip`. No hace falta descomprimirlo.
4. Si carga sin el aviso de "ya no es compatible", MV2 funciona.

## Qué contiene

```
config.env                         versiones, paquete, arquitectura
flags/kiwi-next.gn                 flags GN propios (nombre del paquete)
patches/KiwiNext/                  parches propios:
  kiwi-next-branding                 nombre "Kiwi Next"
  kiwi-instalar-zip-desde-boton      el botón de chrome://extensions acepta .crx y .zip
  kiwi-zip-con-subcarpeta            .zip con manifest.json dentro de una carpeta (como en Kiwi)
  kiwi-reiniciar-extensiones         si Android mata una extensión, vuelve sola (máx. 3 veces)
scripts/00..04                     revisar, preparar, firmar, compilar, instalar
scripts/05-preparar-fork-github   ruta gratis: deja tu fork de GitHub listo para compilar
servidor/                          todo en uno para el servidor rentado (lo usan los .bat)
windows/                           4 archivos de doble clic: llave SSH, subir y compilar, ver progreso, bajar APK
GUIA-PASO-A-PASO.md                guía para principiantes (servidor rentado)
docs/INFORME.md                    análisis de los repos y del plan
docs/SERVIDOR.md                   compilar sin PC: GitHub Actions o servidor rentado
```

## Créditos

Basado en Chromium, ungoogled-chromium, ungoogled-chromium-android y en las ideas de Kiwi Browser (Arnaud Granal y comunidad). Uso personal.
