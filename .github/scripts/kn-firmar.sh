#!/usr/bin/env bash
# Arma los 2 APK terminados y los deja en $GITHUB_WORKSPACE/resultado, firmados con la llave
# publica de prueba de Chromium. Lo corre el ultimo tramo de .github/workflows/compilar.yml.
# Tu llave no entra aqui, porque en este trabajo corren programas de la base y de
# ungoogled-chromium: la pone despues kn-poner-llave.sh, en el trabajo "firmar".
#
# Uso: kn-firmar.sh <arquitectura>
# Entradas (variables de entorno):
#   UGC_WORK       carpeta de la compilacion (/mnt/ugc)
#   SIN_LLAVE      "true" si se pidio sin tu llave: estos APK son el resultado final
set -euo pipefail

ARCH="${1:?uso: kn-firmar.sh <arquitectura>}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=../../config.env
source "$ROOT/config.env"

SALIDA="${GITHUB_WORKSPACE:?}/resultado"
KS_DIR="${RUNNER_TEMP:?}/ks"
rm -rf "$SALIDA"
mkdir -p "$SALIDA"

cd "${UGC_WORK:?}"

# Script de la base. Sin una llave, deja el APK con la de prueba de Chromium y arma releases/<version>/
build/release.sh "$ARCH"

# shellcheck disable=SC1091,SC2154
. ./.build_config
# shellcheck disable=SC2154
REL="releases/${chromium_version}-${ungoogled_chromium_android_revision}"
APK_IN="$REL/ChromePublic_${ARCH}.apk"
[[ -f "$APK_IN" ]] || { echo "::error title=Sin APK::No encuentro $APK_IN"; exit 1; }

BASE_NOMBRE="${KN_APK}-${ARCH}-SIN-LLAVE"
# 2 APK del mismo navegador (ver scripts/09-empacar-apks.sh):
#   -smallinstall:  el que firmo release.sh (chrome_public_apk, librerias sin comprimir)
#   -smalldownload: universal.apk del bundle (librerias comprimidas), con la misma llave
NOMBRE="$BASE_NOMBRE-smallinstall.apk"
cp -f "$APK_IN" "$SALIDA/$NOMBRE"
echo "KN_APK=${KN_APK}" >> "${GITHUB_ENV:-/dev/null}"   # nombre del artefacto

CHICO=""
AAB="src/out/Default/apks/ChromePublic.aab"
# La misma llave de prueba con la que Chromium firma el otro APK.
mkdir -p "$KS_DIR"
chmod 700 "$KS_DIR"
printf 'chromium' > "$KS_DIR/pass-prueba"
KS_CHICO="src/build/android/chromium-debug.keystore" ALIAS_CHICO="chromiumdebugkey" PASS_CHICO="$KS_DIR/pass-prueba"
# Si este falla, no se pierde nada: el smallinstall ya esta listo.
if [[ -f "$AAB" ]] && bash "$ROOT/scripts/09-empacar-apks.sh" --src src --ks "$KS_CHICO" --alias "$ALIAS_CHICO" \
     --passfile "$PASS_CHICO" --destino "$SALIDA" --nombre "$BASE_NOMBRE" --aab "$AAB"; then
  CHICO="$BASE_NOMBRE-smalldownload.apk"
else
  echo "::warning title=APK smalldownload::No pude armar el APK de descarga chica desde $AAB. El smallinstall si esta listo."
fi
( cd "$SALIDA" && sha256sum "$NOMBRE" ${CHICO:+"$CHICO"} > sha256.txt )

APKSIGNER="$(find src/third_party/android_sdk/public/build-tools -name apksigner 2>/dev/null | sort -V | tail -1 || true)"
# apksigner necesita Java, y "Liberar disco" borra el del runner: usa el de Chromium (como release.sh).
if [[ -x src/third_party/jdk/current/bin/java ]]; then
  JAVA_HOME="$(cd src/third_party/jdk/current && pwd)"
  export JAVA_HOME
  export PATH="$JAVA_HOME/bin:$PATH"
fi
CERT=""
if [[ -x "$APKSIGNER" ]]; then
  CERTS="$("$APKSIGNER" verify --print-certs "$SALIDA/$NOMBRE" 2>/dev/null || true)"
  CERT="$(awk '/certificate SHA-256 digest/ && !f {print $NF; f=1}' <<<"$CERTS")"
fi
CERT="${CERT:-desconocido}"

if [[ -n "$CHICO" ]]; then
  INSTALAR="Instalar: pasa UNO de los 2 APK al telefono y abrelo desde Mis archivos.
  ${CHICO}  pesa menos (unos 190 MB); instalado ocupa mas: Android descomprime sus librerias.
  ${NOMBRE}   pesa mas (unos 365 MB); instalado ocupa lo mismo que pesa.
Es el mismo navegador con la misma firma: uno se instala encima del otro."
else
  INSTALAR="Instalar: pasa ${NOMBRE} al telefono y abrelo desde Mis archivos."
fi
cat > "$SALIDA/LEEME.txt" <<EOF
${KN_NOMBRE} ${chromium_version} (base ungoogled-chromium-android ${uca_base:-${chromium_version}-${ungoogled_chromium_android_revision}})
Paquete:       ${KN_PACKAGE}
Arquitectura:  ${ARCH}  (Galaxy Note 9 = arm64, necesita Android 10)
Firma:         llave de PRUEBA de Chromium: no podras instalar encima una version firmada con tu llave
Certificado SHA-256: ${CERT}
Compilado por GitHub Actions: ${GITHUB_SERVER_URL:-}/${GITHUB_REPOSITORY:-}/actions/runs/${GITHUB_RUN_ID:-}

${INSTALAR}
Revisar las extensiones incluidas (uBlock Origin es MV2): Fase 6 de tutoriales/GUIA-GITHUB-GRATIS.md.
EOF

echo "=== resultado ==="
ls -lh "$SALIDA"
if [[ "${SIN_LLAVE:-false}" != "true" ]]; then
  echo "Falta tu llave: la pone el trabajo Firmar con tu llave."
  exit 0
fi
{
  echo "## ${KN_NOMBRE} listo"
  echo
  echo "Baja el artefacto **${KN_APK}-${ARCH}** al final de esta pagina (seccion *Artifacts*)."
  if [[ -n "$CHICO" ]]; then
    echo "Adentro estan \`${CHICO}\` (se baja mas rapido) y \`${NOMBRE}\` (instalado ocupa menos): el mismo navegador, instala uno."
  else
    echo "Adentro esta \`${NOMBRE}\`. El de descarga chica no salio (aviso arriba)."
  fi
  echo
  echo "Certificado SHA-256: \`${CERT}\`"
} >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
