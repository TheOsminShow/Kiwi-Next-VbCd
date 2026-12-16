#!/usr/bin/env bash
# Crea TU llave de firma para los APK. Se hace una sola vez.
# Guarda la carpeta uc_keystore en un lugar seguro: sin ella no podras
# instalar actualizaciones encima de tu Kiwi Next (Android exige la misma firma).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$ROOT/config.env"

KS_DIR="$KN_WORKDIR/uc_keystore"      # ruta que espera ungoogled-chromium-android
KS_FILE="$KS_DIR/uc-release-key.keystore"
ALIAS="uc"                            # alias fijo que usa bundle_generate_apk.sh

if [[ -e "$KS_FILE" ]]; then
  echo "Ya tienes una llave en $KS_FILE. No la toco."
  exit 0
fi
command -v keytool >/dev/null 2>&1 || { echo "Falta keytool: sudo apt install openjdk-17-jdk-headless"; exit 1; }

mkdir -p "$KS_DIR"
chmod 700 "$KS_DIR"

read -rsp "Contrasena para la llave (minimo 6 caracteres): " PASS; echo
read -rsp "Repite la contrasena: " PASS2; echo
[[ "$PASS" == "$PASS2" ]] || { echo "No coinciden."; exit 1; }
(( ${#PASS} >= 6 )) || { echo "Muy corta."; exit 1; }
if [[ "$PASS" == *'"'* || "$PASS" == *'\'* ]]; then
  echo "Usa una contrasena sin comillas dobles ni barras invertidas."; exit 1
fi

keytool -genkeypair -v -keystore "$KS_FILE" -alias "$ALIAS" \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -storepass "$PASS" -keypass "$PASS" \
  -dname "CN=Kiwi Next personal, O=Personal"

printf '%s' "$PASS" > "$KS_DIR/keystore_pass"
cat > "$KS_DIR/keystore.gn" <<EOF
android_keystore_name = "$ALIAS"
android_keystore_password = "$PASS"
android_keystore_path = "//../../uc_keystore/uc-release-key.keystore"
EOF
chmod 600 "$KS_DIR"/*

echo
echo "Llave creada en $KS_DIR (respaldala fuera de esta maquina)."
[[ -n "${KN_TODO_EN_UNO:-}" ]] || echo "Siguiente paso: ./scripts/03-compilar.sh --instalar-deps"
