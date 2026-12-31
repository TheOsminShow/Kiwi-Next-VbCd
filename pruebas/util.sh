#!/usr/bin/env bash
# shellcheck disable=SC2034
# Lo que comparten las pruebas: contador, carpeta temporal y herramientas de Android.
# Cada prueba hace: source "$(dirname "$0")/util.sh"
set -u
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS   # Java imprime un aviso por cada una y ensucia las salidas
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATOS="$RAIZ/pruebas/datos"
CACHE_PRUEBAS="${KN_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/kiwi-next}/pruebas"
T="$(mktemp -d "${TMPDIR:-/tmp}/kn-prueba.XXXXXX")"
trap 'rm -rf "$T"' EXIT
BIEN=0
MAL=0

ok() {  # descripcion, comando...: pasa si el comando sale con 0
  local que="$1"; shift
  if "$@" >/dev/null 2>&1; then BIEN=$((BIEN+1)); echo "PASA  $que"
  else MAL=$((MAL+1)); echo "FALLA $que"; fi
}
tiene() { grep -qF -- "$2" "$1"; }          # archivo, texto
no_tiene() { ! grep -qF -- "$2" "$1"; }
fin() {
  echo "== $(basename "$0" .sh): $BIEN pasan, $MAL fallan =="
  (( MAL == 0 && BIEN > 0 ))
}

# apksigner, aapt2 y android.jar: del SDK de Android (los runners de GitHub lo traen)
# o de los paquetes de Ubuntu (apksigner, android-sdk-platform-23).
buscar_android() {
  local sdk
  for sdk in "${ANDROID_HOME:-}" "${ANDROID_SDK_ROOT:-}" /usr/local/lib/android/sdk /usr/lib/android-sdk; do
    [[ -n "$sdk" && -d "$sdk" ]] || continue
    [[ -n "${APKSIGNER:-}" ]] || APKSIGNER="$(find "$sdk/build-tools" -maxdepth 2 -name apksigner 2>/dev/null | sort -V | tail -n 1)"
    # El estable mas viejo: las pruebas usan atributos basicos, y el aapt2 de bundletool no
    # lee los nuevos (los runners de GitHub traen betas, como android-38.0-beta1).
    [[ -n "${ANDROID_JAR:-}" ]] || ANDROID_JAR="$(find "$sdk/platforms" -maxdepth 2 -name android.jar 2>/dev/null | grep -E '/android-[0-9]+/android\.jar$' | sort -V | head -n 1)"
  done
  [[ -n "${APKSIGNER:-}" ]] || APKSIGNER="$(command -v apksigner || true)"
  [[ -n "$APKSIGNER" ]] || { echo "Falta apksigner (sudo apt install apksigner)"; exit 1; }
  export APKSIGNER ANDROID_JAR
}
llave() {  # archivo, alias, contrasena, nombre (DN) opcional: crea una llave de prueba
  keytool -genkeypair -keystore "$1" -storetype PKCS12 -alias "$2" -keyalg RSA -keysize 2048 \
    -validity 100 -storepass "$3" -keypass "$3" -dname "${4:-CN=Prueba $2}" >/dev/null 2>&1
}
cert_llave() {  # archivo, contrasena -> SHA-256 en minusculas y sin ":"
  LC_ALL=C keytool -list -v -keystore "$1" -storepass "$2" 2>/dev/null \
    | awk '$1 == "SHA256:" {gsub(":", "", $2); print tolower($2); exit}'
}
cert_apk() {
  "$APKSIGNER" verify --print-certs "$1" 2>/dev/null | awk '/certificate SHA-256 digest/ {print tolower($NF); exit}'
}
