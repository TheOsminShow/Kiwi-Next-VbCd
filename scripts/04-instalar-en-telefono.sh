#!/usr/bin/env bash
# Revisa que el telefono sirva para Kiwi Next e instala el APK por USB.
#
# Antes, en el telefono (Galaxy Note 9 u otro):
#   1. Ajustes > Acerca del telefono > Informacion de software > toca 7 veces "Numero de compilacion"
#   2. Ajustes > Opciones de desarrollador > activa "Depuracion USB"
#   3. Conecta el cable y acepta el aviso "Permitir depuracion USB"
#
# Uso:
#   ./scripts/04-instalar-en-telefono.sh                 # instala el APK compilado
#   ./scripts/04-instalar-en-telefono.sh ruta/otro.apk   # instala otro APK
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$ROOT/config.env"
UCA_DIR="$KN_WORKDIR/uca"

ADB="$UCA_DIR/src/third_party/android_sdk/public/platform-tools/adb"
[[ -x "$ADB" ]] || ADB="$(command -v adb || true)"
[[ -n "$ADB" ]] || { echo "No encuentro adb. Instalalo con: sudo apt install adb"; exit 1; }

APK="${1:-}"
if [[ -z "$APK" ]]; then
  APK="$(ls -t "$UCA_DIR"/apk_out/ChromePublic.apk 2>/dev/null | head -1 || true)"
  [[ -n "$APK" ]] || APK="$(ls -t "$UCA_DIR"/apk_out/*.apk 2>/dev/null | head -1 || true)"
fi
[[ -n "$APK" && -f "$APK" ]] || { echo "No hay APK. Compila primero (./scripts/03-compilar.sh) o pasa la ruta del APK."; exit 1; }

"$ADB" start-server >/dev/null 2>&1 || true
if [[ "$("$ADB" get-state 2>/dev/null || true)" != "device" ]]; then
  echo "No veo el telefono. Revisa el cable, la Depuracion USB y el aviso en pantalla."
  "$ADB" devices
  exit 1
fi

prop() { "$ADB" shell getprop "$1" | tr -d '\r'; }
MODEL="$(prop ro.product.model)"
REL="$(prop ro.build.version.release)"
SDK="$(prop ro.build.version.sdk)"; SDK="${SDK:-0}"
ABIS="$(prop ro.product.cpu.abilist)"
RAM_MB="$("$ADB" shell cat /proc/meminfo | awk '/MemTotal/ {printf "%d", $2/1024}')"
echo "Telefono: $MODEL | Android $REL (API $SDK) | ABIs: $ABIS | RAM: ${RAM_MB} MB"

if (( SDK < 29 )); then
  echo "Chromium 158 pide Android 10 o mas nuevo y este telefono tiene Android $REL."
  echo "El Galaxy Note 9 (SM-N960U1) recibe Android 10 oficial: Ajustes > Actualizacion de software."
  exit 1
fi

case "$KN_ARCH" in
  arm64) NEED="arm64-v8a" ;;
  arm)   NEED="armeabi-v7a" ;;
  x86)   NEED="x86" ;;
  x64)   NEED="x86_64" ;;
  *)     NEED="?" ;;
esac
if [[ ",$ABIS," != *",$NEED,"* ]]; then
  echo "El APK es $KN_ARCH ($NEED) y este telefono acepta: $ABIS."
  echo "Cambia KN_ARCH en config.env y vuelve a compilar."
  exit 1
fi

echo "Instalando $APK ..."
if ! "$ADB" install -r "$APK"; then
  echo
  echo "Fallo la instalacion. Si dice INSTALL_FAILED_UPDATE_INCOMPATIBLE, ya hay un Kiwi Next con otra firma:"
  echo "  $ADB uninstall $KN_PACKAGE    (borra sus datos y extensiones)"
  exit 1
fi
"$ADB" shell monkey -p "$KN_PACKAGE" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1 || true
echo "Listo: Kiwi Next instalado y abierto en el telefono."
