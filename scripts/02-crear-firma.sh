#!/usr/bin/env bash
# Crea TU llave de firma para los APK. Se hace una sola vez.
# Guarda la carpeta uc_keystore en un lugar seguro: sin ella no podras
# instalar actualizaciones encima de tu Kiwi Next (Android exige la misma firma).
#
# Si ya tienes una llave (por ejemplo kiwi-next-llave.keystore, la misma que usa
# GitHub), ponla sola en la carpeta mi-llave/ del proyecto: se usa esa en vez de
# crear otra, y el APK se instala encima de los que compilas en GitHub.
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

guardar_config() {  # deja la contrasena y keystore.gn junto a la llave
  printf '%s' "$PASS" > "$KS_DIR/keystore_pass"
  cat > "$KS_DIR/keystore.gn" <<EOF
android_keystore_name = "$ALIAS"
android_keystore_password = "$PASS"
android_keystore_path = "//../../uc_keystore/uc-release-key.keystore"
EOF
  chmod 600 "$KS_DIR"/*
}

# ---- Tu llave de siempre (carpeta mi-llave) ----
mapfile -t PROPIAS < <(find "$ROOT/mi-llave" -maxdepth 1 -type f \( -name '*.keystore' -o -name '*.jks' \) 2>/dev/null | sort)
if (( ${#PROPIAS[@]} > 1 )); then
  echo "En mi-llave hay ${#PROPIAS[@]} llaves. Deja solo la tuya y vuelve a intentar."
  exit 1
fi
if (( ${#PROPIAS[@]} == 1 )); then
  PROPIA="${PROPIAS[0]}"
  echo "Encontre tu llave: $(basename "$PROPIA"). La uso en vez de crear otra."
  for intento in 1 2 3; do
    read -rsp "Contrasena de tu llave (la misma que pusiste en GitHub): " PASS; echo
    # Alias de la llave privada (el primero que aparezca).
    TIENE="$(LC_ALL=C KN_PASS="$PASS" keytool -list -v -keystore "$PROPIA" -storepass:env KN_PASS 2>/dev/null \
      | awk -F': ' '/^Alias name:/ {a=$2} /^Entry type: PrivateKeyEntry/ && !f {print a; f=1}' || true)"
    [[ -n "$TIENE" ]] && break
    echo "Esa contrasena no abre la llave (intento $intento de 3)."
    if (( intento == 3 )); then exit 1; fi
  done
  # shellcheck disable=SC1003  # '\' es una barra invertida literal
  if [[ "$PASS" == *'"'* || "$PASS" == *'\'* ]]; then
    echo "La contrasena tiene comillas dobles o barras invertidas y la compilacion no las acepta."
    exit 1
  fi
  cp "$PROPIA" "$KS_FILE"
  if [[ "$TIENE" != "$ALIAS" ]]; then
    # La base firma con el alias "uc": se renombra en la copia (la firma no cambia).
    LC_ALL=C KN_PASS="$PASS" keytool -changealias -keystore "$KS_FILE" -storepass:env KN_PASS \
      -keypass:env KN_PASS -alias "$TIENE" -destalias "$ALIAS" > /dev/null
    echo "Renombre el alias de tu llave de '$TIENE' a '$ALIAS' (la firma es la misma)."
  fi
  guardar_config
  echo "Lista tu llave en $KS_DIR: el APK se instala encima de los que compilas en GitHub."
  exit 0
fi

read -rsp "Contrasena para la llave (minimo 6 caracteres): " PASS; echo
read -rsp "Repite la contrasena: " PASS2; echo
[[ "$PASS" == "$PASS2" ]] || { echo "No coinciden."; exit 1; }
(( ${#PASS} >= 6 )) || { echo "Muy corta."; exit 1; }
# shellcheck disable=SC1003  # '\' es una barra invertida literal
if [[ "$PASS" == *'"'* || "$PASS" == *'\'* ]]; then
  echo "Usa una contrasena sin comillas dobles ni barras invertidas."; exit 1
fi

keytool -genkeypair -v -keystore "$KS_FILE" -alias "$ALIAS" \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -storepass "$PASS" -keypass "$PASS" \
  -dname "CN=Kiwi Next personal, O=Personal"

guardar_config

echo
echo "Llave creada en $KS_DIR (respaldala fuera de esta maquina)."
[[ -n "${KN_TODO_EN_UNO:-}" ]] || echo "Siguiente paso: ./scripts/03-compilar.sh --instalar-deps"
