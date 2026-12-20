#!/usr/bin/env bash
# Revision de 1 minuto ANTES de gastar horas: repo publico y llave de firma valida.
# Lo corre el job "revisar" de .github/workflows/compilar.yml.
#
# Entradas (variables de entorno):
#   REPO_PRIVADO   "true" si el repo es privado
#   SIN_LLAVE      "true" si se pidio compilar sin llave propia
#   KEYSTORE_B64   secreto: la llave en texto base64
#   KEYSTORE_PASS  secreto: la contrasena de la llave
set -uo pipefail

RESUMEN="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
ERRORES=0

error() {
  echo "::error title=$1::$2"
  printf -- '- **%s:** %s\n' "$1" "$2" >> "$RESUMEN"
  ERRORES=$((ERRORES+1))
}
ok() {
  echo "OK: $1"
  printf -- '- OK: %s\n' "$1" >> "$RESUMEN"
}

echo "## Revision antes de compilar" >> "$RESUMEN"

if [[ "${REPO_PRIVADO:-false}" == "true" ]]; then
  error "Repo privado" "GitHub solo regala 2000 minutos al mes y 500 MB de artefactos a los repos privados; esta compilacion necesita unas 30 horas y artefactos de varios GB. Hazlo publico (Settings > General > Change visibility) y vuelve a correr."
else
  ok "El repo es publico: GitHub Actions es gratis."
fi

buscar_keytool() {
  local k
  for k in "${JAVA_HOME:-}/bin/keytool" "${JAVA_HOME_17_X64:-}/bin/keytool" "$(command -v keytool 2>/dev/null)"; do
    [[ -n "$k" && -x "$k" ]] && { echo "$k"; return 0; }
  done
  k="$(find /usr/lib/jvm -path '*/bin/keytool' 2>/dev/null | head -1)"
  [[ -n "$k" ]] && { echo "$k"; return 0; }
  return 1
}

if [[ "${SIN_LLAVE:-false}" == "true" ]]; then
  echo "::warning title=Sin llave::El APK saldra firmado con la llave publica de prueba de Chromium. Sirve para probar, pero no podras instalar encima una version firmada con tu llave: tendras que desinstalar y perder tus datos."
  printf -- '- OJO: compilas **sin tu llave** (solo para probar).\n' >> "$RESUMEN"
else
  if [[ -z "${KEYSTORE_B64:-}" ]]; then
    error "Falta el secreto KEYSTORE_B64" "Sigue la Fase 2 de tutoriales/GUIA-GITHUB-GRATIS.md. Si solo quieres probar, vuelve a correr marcando 'Compilar sin mi llave'."
  fi
  if [[ -z "${KEYSTORE_PASS:-}" ]]; then
    error "Falta el secreto KEYSTORE_PASS" "Crealo en Settings > Secrets and variables > Actions con la contrasena de tu llave."
  fi
  if [[ -n "${KEYSTORE_B64:-}" && -n "${KEYSTORE_PASS:-}" ]]; then
    TMP="$(mktemp -d)"
    trap 'rm -rf "$TMP"' EXIT
    if ! printf '%s' "$KEYSTORE_B64" | tr -d ' \r\n\t' | base64 -d > "$TMP/llave" 2>/dev/null || [[ ! -s "$TMP/llave" ]]; then
      error "KEYSTORE_B64 no es valido" "El texto no se pudo convertir en llave. Vuelve a copiarlo completo (Ctrl+A y Ctrl+C) y reemplaza el secreto."
    elif ! KT="$(buscar_keytool)"; then
      error "Sin keytool" "Este runner no trae Java. Avisale a Claude."
    else
      ALIAS="$(LC_ALL=C "$KT" -list -v -keystore "$TMP/llave" -storepass "$KEYSTORE_PASS" 2>/dev/null \
               | awk -F': ' '/^Alias name:/ {a=$2} /^Entry type: PrivateKeyEntry/ && !f {print a; f=1}')"
      if [[ -z "$ALIAS" ]]; then
        error "La contrasena no abre la llave" "KEYSTORE_PASS no coincide con la llave de KEYSTORE_B64, o la llave no tiene clave privada. Revisa la contrasena y reemplaza el secreto."
      else
        ok "La llave abre con tu contrasena (alias: $ALIAS)."
      fi
    fi
  fi
fi

if (( ERRORES > 0 )); then
  printf '\nCorrige lo de arriba y vuelve a tocar **Run workflow**. Solo se uso 1 minuto.\n' >> "$RESUMEN"
  exit 1
fi
printf '\nTodo listo. Empieza la descarga de Chromium.\n' >> "$RESUMEN"
