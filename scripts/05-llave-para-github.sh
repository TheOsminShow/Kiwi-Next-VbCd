#!/usr/bin/env bash
# Crea TU llave de firma para compilar en GitHub Actions y deja listo el texto
# que pegas como secreto KEYSTORE_B64. Se hace UNA sola vez.
#
# Pensado para GitHub Codespaces (navegador), sirve en cualquier Linux o Mac con Java.
# Uso:
#   bash scripts/05-llave-para-github.sh                  # crea una llave nueva
#   bash scripts/05-llave-para-github.sh RUTA/A/LLAVE     # usa una que ya tengas
#                                                         # (ej. uc-release-key.keystore del servidor)
#
# Deja todo en la carpeta "resultado/llave-github" de este proyecto (git la ignora):
#   kiwi-next-llave.keystore   la llave
#   KEYSTORE_B64.txt           la misma llave en texto: va en el secreto KEYSTORE_B64
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIR="$ROOT/resultado/llave-github"
KS="$DIR/kiwi-next-llave.keystore"
B64="$DIR/KEYSTORE_B64.txt"
ALIAS="uc"   # mismo alias que 02-crear-firma.sh; el workflow acepta cualquiera
EXISTENTE="${1:-}"

if ! command -v keytool >/dev/null 2>&1; then
  echo "Instalando Java (1 minuto)..."
  if command -v apt-get >/dev/null 2>&1; then
    SUDO=""; (( EUID == 0 )) || SUDO="sudo"
    $SUDO apt-get update -qq >/dev/null && $SUDO apt-get install -y -qq openjdk-17-jre-headless >/dev/null
  fi
  command -v keytool >/dev/null 2>&1 || { echo "No encuentro keytool. Instala Java 17 y vuelve a correr esto."; exit 1; }
fi

mkdir -p "$DIR"
chmod 700 "$DIR"

if [[ -f "$KS" ]]; then
  echo "Ya tienes una llave en $KS. La reuso (no creo otra)."
elif [[ -n "$EXISTENTE" ]]; then
  [[ -f "$EXISTENTE" ]] || { echo "No existe el archivo $EXISTENTE"; exit 1; }
  cp "$EXISTENTE" "$KS"
  echo "Uso tu llave existente: $EXISTENTE"
else
  echo "Inventa una contrasena para tu llave: minimo 6 letras o numeros, sin comillas."
  echo "Mientras la escribes no se ve nada: es normal. ANOTALA en papel."
  read -rsp "Contrasena: " PASS; echo
  read -rsp "Repitela:   " PASS2; echo
  [[ "$PASS" == "$PASS2" ]] || { echo "No coinciden. Vuelve a correr el comando."; exit 1; }
  (( ${#PASS} >= 6 )) || { echo "Muy corta (minimo 6). Vuelve a correr el comando."; exit 1; }
  # shellcheck disable=SC1003
  if [[ "$PASS" == *'"'* || "$PASS" == *"'"* || "$PASS" == *'\'* ]]; then
    echo "Sin comillas ni barras invertidas, por favor. Vuelve a correr el comando."; exit 1
  fi
  keytool -genkeypair -keystore "$KS" -storetype PKCS12 -alias "$ALIAS" \
    -keyalg RSA -keysize 4096 -validity 10000 \
    -storepass "$PASS" -keypass "$PASS" \
    -dname "CN=Kiwi Next personal, O=Personal" >/dev/null 2>&1
  echo "Llave creada."
fi

base64 -w0 "$KS" > "$B64" 2>/dev/null || base64 < "$KS" | tr -d '\n' > "$B64"
chmod 600 "$DIR"/*

REPO="$(git -C "$ROOT" config --get remote.origin.url 2>/dev/null | sed -E 's#(git@github.com:|https://github.com/)##; s#\.git$##')"
SECRETOS="https://github.com/${REPO:-TU_USUARIO/kiwi-next-vbcd}/settings/secrets/actions"

cat <<FIN

LISTO. Tu llave esta en: $DIR

Ahora (la guia lo explica con mas detalle, Fase 2):
  1. Abre: $SECRETOS
  2. New repository secret > Name: KEYSTORE_B64
     Secret: todo el texto del archivo que se abre a continuacion (Ctrl+A, Ctrl+C, Ctrl+V)
  3. New repository secret > Name: KEYSTORE_PASS  > Secret: tu contrasena
  4. RESPALDO: guarda el texto de KEYSTORE_B64.txt y la contrasena en un lugar
     privado (gestor de contrasenas o una nota privada). Sin eso no podras
     instalar actualizaciones encima de tu Kiwi Next.
FIN

if command -v code >/dev/null 2>&1; then
  code "$B64" 2>/dev/null || true
fi
