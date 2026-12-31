#!/usr/bin/env bash
# Arma los 2 APK de Kiwi NXT con lo que compila la base (build.sh compila los
# 2 formatos) y los firma con tu llave:
#
#   <nombre>-smallinstall.apk   sale de out/Default/apks/ChromePublic.apk
#       (chrome_public_apk). Es el que da GitHub hoy: unos 365 MB.
#   <nombre>-smalldownload.apk  universal.apk armado del bundle (ChromePublic.aab),
#       como bundle_generate_apk.sh de la base. Es el que dio el servidor: unos 192 MB.
#
# Misma firma: cualquiera se instala encima del otro. Por que pesan distinto y
# cuanto ocupa cada uno ya instalado esta sin confirmar (docs/INFORME.md 10.32).
#
# Uso:
#   scripts/09-empacar-apks.sh --src DIR --ks LLAVE --alias ALIAS --passfile ARCHIVO \
#       --destino DIR --nombre KiwiNXT-arm64 [--apk ChromePublic.apk] [--aab ChromePublic.aab]
#
# Sale con 0 si armo todo lo pedido, 2 si solo fallo el smalldownload y 1 si
# fallo el smallinstall o faltan datos. Lo usan servidor/compilar-todo.sh (los 2),
# .github/scripts/kn-firmar.sh (solo el smalldownload: el otro lo firma
# build/release.sh de la base) y kn-poner-llave.sh (firma con --apk los que ya estan armados).
#
# Usa las herramientas de Chromium dentro de --src. Para probarlo fuera de un
# arbol de Chromium se pueden cambiar con APKSIGNER, KEYTOOL, AAPT2 y BUNDLETOOL
# (el comando completo, por ejemplo "java -jar bundletool.jar").
set -uo pipefail

SRC="" KS="" ALIAS="" PASSFILE="" DESTINO="" NOMBRE="" APK="" AAB=""
while (( $# )); do
  [[ $# -ge 2 ]] || { echo "Falta el valor de $1"; exit 1; }
  case "$1" in
    --src) SRC="$2" ;;
    --ks) KS="$2" ;;
    --alias) ALIAS="$2" ;;
    --passfile) PASSFILE="$2" ;;
    --destino) DESTINO="$2" ;;
    --nombre) NOMBRE="$2" ;;
    --apk) APK="$2" ;;
    --aab) AAB="$2" ;;
    *) echo "Opcion desconocida: $1"; exit 1 ;;
  esac
  shift 2
done
for v in SRC KS ALIAS PASSFILE DESTINO NOMBRE; do
  [[ -n "${!v}" ]] || { echo "Falta --${v,,}"; exit 1; }
done
[[ -n "$APK$AAB" ]] || { echo "Pasa --apk, --aab o los 2."; exit 1; }
[[ -f "$KS" ]] || { echo "No existe la llave $KS"; exit 1; }
[[ -f "$PASSFILE" ]] || { echo "No existe el archivo de contrasena $PASSFILE"; exit 1; }
mkdir -p "$DESTINO" || exit 1

# --- Herramientas -------------------------------------------------------------
if [[ -x "$SRC/third_party/jdk/current/bin/java" ]]; then
  JAVA_HOME="$(cd "$SRC/third_party/jdk/current" && pwd)"
  export JAVA_HOME
  export PATH="$JAVA_HOME/bin:$PATH"
fi
if [[ -z "${APKSIGNER:-}" ]]; then
  APKSIGNER="$(find "$SRC/third_party/android_sdk/public/build-tools" -maxdepth 2 -name apksigner -type f 2>/dev/null | sort -V | tail -n 1)"
  [[ -n "$APKSIGNER" ]] || APKSIGNER="$(command -v apksigner || true)"
fi
[[ -n "${KEYTOOL:-}" ]] || KEYTOOL="$(command -v keytool || true)"
[[ -n "${AAPT2:-}" ]] || AAPT2="$SRC/third_party/android_build_tools/aapt2/cipd/aapt2"
read -ra BT <<< "${BUNDLETOOL:-python3 $SRC/build/android/gyp/bundletool.py}"
[[ -n "$APKSIGNER" ]] || { echo "No encuentro apksigner."; exit 1; }
[[ -n "$KEYTOOL" ]] || { echo "No encuentro keytool."; exit 1; }

# Certificado de la llave, en minusculas y sin ":" (como lo da apksigner).
CERT_LLAVE="$(LC_ALL=C "$KEYTOOL" -list -v -keystore "$KS" -alias "$ALIAS" -storepass:file "$PASSFILE" 2>/dev/null \
  | awk '$1 == "SHA256:" {gsub(":", "", $2); print tolower($2); exit}')"
[[ "$CERT_LLAVE" =~ ^[0-9a-f]{64}$ ]] || { echo "La contrasena no abre la llave $KS (alias $ALIAS)."; exit 1; }

cert_de() {  # apk -> certificado
  "$APKSIGNER" verify --print-certs "$1" 2>/dev/null \
    | awk '/certificate SHA-256 digest/ {print tolower($NF); exit}'
}
firmar() {  # entrada salida
  # Solo --ks-pass, como bundle_generate_apk.sh de la base: si --key-pass apunta al
  # mismo archivo, apksigner espera una segunda linea y falla. La llave usa la misma.
  "$APKSIGNER" sign --ks "$KS" --ks-key-alias "$ALIAS" \
    --ks-pass "file:$PASSFILE" --in "$1" --out "$2" || return 1
  rm -f "$2.idsig"   # firma v4 aparte: no hace falta para instalar
  [[ "$(cert_de "$2")" == "$CERT_LLAVE" ]] || { echo "La firma de $(basename "$2") no es la de la llave."; return 1; }
}

RC=0
# --- smallinstall: el APK tal cual lo compila Chromium ------------------------
if [[ -n "$APK" ]]; then
  SALIDA="$DESTINO/$NOMBRE-smallinstall.apk"
  if [[ -s "$APK" ]] && firmar "$APK" "$SALIDA"; then
    echo "Listo $NOMBRE-smallinstall.apk ($(du -h "$SALIDA" | cut -f1))"
  else
    rm -f "$SALIDA"
    echo "No pude armar $NOMBRE-smallinstall.apk desde $APK"
    RC=1
  fi
fi

# --- smalldownload: universal.apk armado del bundle --------------------------
if [[ -n "$AAB" ]]; then
  SALIDA="$DESTINO/$NOMBRE-smalldownload.apk"
  TMP="$(mktemp -d)"
  args=(build-apks --bundle "$AAB" --output "$TMP/u.apks" --mode=universal
        --ks "$KS" --ks-key-alias "$ALIAS" --ks-pass "file:$PASSFILE")
  [[ -x "$AAPT2" ]] && args+=(--aapt2 "$AAPT2")
  if [[ -s "$AAB" ]] && "${BT[@]}" "${args[@]}" \
     && unzip -p "$TMP/u.apks" universal.apk > "$TMP/universal.apk" && [[ -s "$TMP/universal.apk" ]] \
     && firmar "$TMP/universal.apk" "$SALIDA"; then
    echo "Listo $NOMBRE-smalldownload.apk ($(du -h "$SALIDA" | cut -f1))"
  else
    rm -f "$SALIDA"
    echo "No pude armar $NOMBRE-smalldownload.apk desde $AAB"
    (( RC == 0 )) && RC=2
  fi
  rm -rf "$TMP"
fi

echo "Certificado SHA-256: $CERT_LLAVE"
exit "$RC"
