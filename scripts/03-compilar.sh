#!/usr/bin/env bash
# Descarga Chromium (la version de config.env), aplica parches (ungoogled + Android + Kiwi Next) y compila el APK.
#
# Uso:
#   ./scripts/03-compilar.sh --instalar-deps   # primera vez (pide tu contrasena de sudo 2 veces)
#   ./scripts/03-compilar.sh                   # compilacion completa desde cero (deps ya instaladas)
#   ./scripts/03-compilar.sh --solo-preparar   # descarga + parches + gn gen, sin compilar
#   ./scripts/03-compilar.sh --reanudar        # sigue una compilacion cortada (no vuelve a descargar)
#
# Variables utiles:
#   NINJA_JOBS=4 ./scripts/03-compilar.sh --reanudar   # menos trabajos en paralelo (si te quedas sin RAM)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$ROOT/config.env"
UCA_DIR="$KN_WORKDIR/uca"

[[ -x "$UCA_DIR/build.sh" ]] || { echo "Primero corre ./scripts/01-preparar.sh"; exit 1; }
if [[ ! -f "$KN_WORKDIR/uc_keystore/keystore.gn" ]]; then
  echo "Aviso: no hay llave propia (./scripts/02-crear-firma.sh). El APK saldra con la llave de depuracion."
fi

MODO="completo"
for a in "$@"; do
  case "$a" in
    --instalar-deps) MODO="instalar-deps" ;;
    --solo-preparar) MODO="solo-preparar" ;;
    --reanudar)      MODO="reanudar" ;;
    *) echo "Opcion desconocida: $a"; exit 1 ;;
  esac
done

BASE_ARGS=(-a "$KN_ARCH" -t chrome_modern_target)
# Herramientas que build.sh exige DESPUES de la descarga larga. Se revisan antes
# para no perder horas de descarga por un programa faltante.
# npm y rsync: Chromium los usa justo al terminar la descarga, en
# third_party/node/update_npm_deps. GitHub ya los trae; un servidor nuevo no.
NECESARIAS=(git python3 curl patch ccache zip unzip getopt npm rsync)

faltantes() {
  local t out=()
  for t in "${NECESARIAS[@]}"; do command -v "$t" >/dev/null 2>&1 || out+=("$t"); done
  echo "${out[*]}"
}

# En un servidor rentado sueles entrar como root: ahi no hace falta sudo.
SUDO=""
(( EUID == 0 )) || SUDO="sudo"

if [[ "$MODO" == "instalar-deps" ]]; then
  command -v apt-get >/dev/null 2>&1 || { echo "--instalar-deps solo funciona en Ubuntu/Debian (apt)."; exit 1; }
  echo "== 1/4 Herramientas basicas${SUDO:+ (pide tu contrasena de sudo)}"
  $SUDO apt-get -o DPkg::Lock::Timeout=900 update -qq
  $SUDO apt-get -o DPkg::Lock::Timeout=900 install -y git python3 curl patch ccache zip unzip util-linux lsb-release file openjdk-17-jdk-headless nodejs npm rsync
fi

FALTAN="$(faltantes)"
if [[ -n "$FALTAN" ]]; then
  echo "Faltan programas: $FALTAN"
  echo "Instalalos con: sudo apt install $FALTAN   (o corre este script con --instalar-deps)"
  exit 1
fi

cd "$UCA_DIR"
start=$(date +%s)

case "$MODO" in
  instalar-deps)
    # build.sh -i necesita sudo sin contrasena y lo pide DESPUES de descargar.
    # Aqui se hace en 3 pasos para que eso no te haga perder la descarga.
    echo "== 2/4 Descarga de Chromium + parches + gn gen (10 min a 3 h, segun tu internet)"
    ./build.sh "${BASE_ARGS[@]}" -p
    echo "== 3/4 Dependencias de compilacion de Chromium${SUDO:+ (vuelve a pedir tu contrasena de sudo)}"
    ( cd src && ./build/install-build-deps.sh --no-prompt --android --unsupported )
    echo "== 4/4 Compilacion (1 h con 32 nucleos, 3 a 12 h en una PC)"
    ./build.sh "${BASE_ARGS[@]}" -r
    ;;
  completo)      ./build.sh "${BASE_ARGS[@]}" ;;
  solo-preparar) ./build.sh "${BASE_ARGS[@]}" -p ;;
  reanudar)      ./build.sh "${BASE_ARGS[@]}" -r ;;
esac

mins=$(( ($(date +%s) - start) / 60 ))
echo
echo "Tiempo total: ${mins} min"
if ls "$UCA_DIR"/apk_out/*.apk >/dev/null 2>&1; then
  echo "APK(s) listos en: $UCA_DIR/apk_out/"
  ls -lh "$UCA_DIR"/apk_out/*.apk
  [[ -n "${KN_TODO_EN_UNO:-}" ]] || echo "Siguiente paso: conecta el telefono por USB y corre ./scripts/04-instalar-en-telefono.sh"
fi
