#!/usr/bin/env bash
# Firma con tu llave los APK que armo el ultimo tramo (kn-firmar.sh) y deja el resultado en
# $GITHUB_WORKSPACE/resultado. Lo corre el trabajo "firmar" de .github/workflows/compilar.yml.
#
# Va en un trabajo aparte porque en los tramos corren programas de la base y de
# ungoogled-chromium, y ahi no debe entrar la llave. Aqui no corre nada de ellos ni nada
# de lo que mando el tramo: apksigner y keytool son los del runner.
#
# Uso: kn-poner-llave.sh <arquitectura> <carpeta con lo que mando el tramo>
# Entradas (variables de entorno):
#   KEYSTORE_B64   secreto: la llave en base64
#   KEYSTORE_PASS  secreto: su contrasena
set -euo pipefail

ARCH="${1:?uso: kn-poner-llave.sh <arquitectura> <carpeta>}"
ENTRADA="${2:?uso: kn-poner-llave.sh <arquitectura> <carpeta>}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=../../config.env
source "$ROOT/config.env"
falla() { echo "::error title=$1::$2"; exit 1; }

[[ -n "${KEYSTORE_B64:-}" && -n "${KEYSTORE_PASS:-}" ]] \
  || falla "Llave" "Faltan los secretos KEYSTORE_B64 y KEYSTORE_PASS (Fase 2 de tutoriales/GUIA-GITHUB-GRATIS.md)."

SALIDA="${GITHUB_WORKSPACE:?}/resultado"
rm -rf "$SALIDA"
mkdir -p "$SALIDA"
[[ -z "${JAVA_HOME:-}" ]] || PATH="$JAVA_HOME/bin:$PATH"   # keytool y java del runner
KS_DIR="$(mktemp -d)"
trap 'rm -rf "$KS_DIR"' EXIT
printf '%s' "$KEYSTORE_B64" | tr -d ' \r\n\t' | base64 -d > "$KS_DIR/release.jks"
printf '%s' "$KEYSTORE_PASS" > "$KS_DIR/pass"
# La llave puede venir de este repo (alias "uc") o de otra ruta (ej. "key0"): se detecta sola.
ALIAS="$(LC_ALL=C keytool -list -v -keystore "$KS_DIR/release.jks" -storepass:file "$KS_DIR/pass" 2>/dev/null \
         | awk -F': ' '/^Alias name:/ {a=$2} /^Entry type: PrivateKeyEntry/ && !f {print a; f=1}' || true)"
[[ -n "$ALIAS" ]] || falla "Llave" "La contrasena no abre la llave."
echo "Firmo con tu llave (alias $ALIAS)"

# Los runners traen apksigner en el SDK de Android, pero no en el PATH.
[[ -n "${APKSIGNER:-}" ]] \
  || APKSIGNER="$(find "${ANDROID_HOME:-/usr/local/lib/android/sdk}/build-tools" -maxdepth 2 -name apksigner -type f 2>/dev/null | sort -V | tail -n 1 || true)"
export APKSIGNER

BASE_NOMBRE="$KN_APK-$ARCH"
CERT=""
for tipo in smallinstall smalldownload; do
  apk="$ENTRADA/$BASE_NOMBRE-SIN-LLAVE-$tipo.apk"
  if [[ ! -f "$apk" ]]; then
    [[ "$tipo" == smalldownload ]] || falla "Sin APK" "El tramo no mando $(basename "$apk")."
    echo "::warning title=APK smalldownload::El tramo no pudo armar el APK de descarga chica. El smallinstall si queda firmado."
    continue
  fi
  # 09-empacar-apks.sh firma un APK ya armado con --apk, revisa que la firma sea la de la
  # llave y siempre lo llama -smallinstall: por eso sale en una carpeta aparte.
  registro="$(bash "$ROOT/scripts/09-empacar-apks.sh" --src "$KS_DIR" --ks "$KS_DIR/release.jks" --alias "$ALIAS" \
    --passfile "$KS_DIR/pass" --destino "$KS_DIR/$tipo" --nombre firmado --apk "$apk" 2>&1)" \
    || { echo "$registro"; falla "Firma" "No pude firmar $(basename "$apk")."; }
  mv "$KS_DIR/$tipo/firmado-smallinstall.apk" "$SALIDA/$BASE_NOMBRE-$tipo.apk"
  CERT="${registro##*Certificado SHA-256: }"
  echo "Firmado $BASE_NOMBRE-$tipo.apk"
done
( cd "$SALIDA" && sha256sum -- *.apk > sha256.txt )
awk -v alias="$ALIAS" -v cert="$CERT" '
  {gsub(/-SIN-LLAVE/, "")}
  /^Firma:/ {$0 = "Firma:         tu llave (alias " alias ")"}
  /^Certificado SHA-256:/ {$0 = "Certificado SHA-256: " cert}
  1' "$ENTRADA/LEEME.txt" > "$SALIDA/LEEME.txt"
echo "KN_APK=$KN_APK" >> "${GITHUB_ENV:-/dev/null}"   # nombre del artefacto

echo "=== resultado ==="
ls -lh "$SALIDA"
{
  echo "## $KN_NOMBRE listo"
  echo
  echo "Baja el artefacto **$BASE_NOMBRE** al final de esta pagina (seccion *Artifacts*)."
  if [[ -f "$SALIDA/$BASE_NOMBRE-smalldownload.apk" ]]; then
    echo "Adentro estan \`$BASE_NOMBRE-smalldownload.apk\` (se baja mas rapido) y \`$BASE_NOMBRE-smallinstall.apk\` (instalado ocupa menos): el mismo navegador, instala uno."
  else
    echo "Adentro esta \`$BASE_NOMBRE-smallinstall.apk\`. El de descarga chica no salio (aviso arriba)."
  fi
  echo
  echo "Certificado SHA-256: \`$CERT\`"
} >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
