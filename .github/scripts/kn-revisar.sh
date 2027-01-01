#!/usr/bin/env bash
# Revision de 1 minuto ANTES de gastar horas: repo publico, llave de firma valida, base
# anotada en config.env y, si se continua una compilacion, que ese run sea de aqui.
# Lo corre el job "revisar" de .github/workflows/compilar.yml.
#
# Entradas (variables de entorno):
#   REPO_PRIVADO   "true" si el repo es privado
#   SIN_LLAVE      "true" si se pidio compilar sin llave propia
#   KEYSTORE_B64   secreto: la llave en texto base64
#   KEYSTORE_PASS  secreto: la contrasena de la llave
#   CONTINUAR_RUN  id del run que se continua (vacio = empezar de cero)
#   BASE_ANOTADA   "si" si config.env tiene los commits de la base (13-anotar-base.sh)
#   GH_TOKEN       para leer ese run (GITHUB_REPOSITORY lo pone GitHub Actions)
# Salida: comprobada=si/no en GITHUB_OUTPUT (si se sabe de que codigo sale todo el arbol).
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

# Los programas de la base compilan lo que despues se firma. Sin sus commits en config.env, su
# etiqueta puede llevar a cualquier codigo: solo se deja sin tu llave, y el arbol queda marcado
# (trabajo "sin-comprobar" de compilar.yml) para no continuarlo despues con ella.
# Los runs de antes de que existiera ese trabajo (31 dic 2026) pasan: su arbol dura 3 dias.
MARCA="Base sin comprobar (este arbol no se continua con tu llave)"
COMPROBADA=si
sin_comprobar() {  # titulo, que pasa, que hacer
  COMPROBADA=no
  if [[ "${SIN_LLAVE:-false}" == "true" ]]; then
    echo "::warning title=$1::$2 Sirve para probar, pero no podras continuarlo con tu llave."
    printf -- '- OJO: %s\n' "$2" >> "$RESUMEN"
  else
    error "$1" "$2 $3"
  fi
}
[[ "${BASE_ANOTADA:-}" == si ]] || sin_comprobar "Base sin anotar" "config.env no tiene los commits de esta version de la base." \
  "En el paso 'Version de la base' estan la linea que falta y los enlaces a lo que cambia: miralos, agrega la linea a config.env y vuelve a correr. Para probarla antes, marca 'Compilar sin mi llave'."

# El arbol de ese run se compila y se firma con la llave. Un pull request puede crear aqui un
# run con un arbol hecho por otra persona, y la huella del arbol se puede imitar. Run workflow
# solo lo puede usar quien escribe en el repositorio. Vale tambien sin llave: ese arbol se
# podria continuar despues con ella.
if [[ -n "${CONTINUAR_RUN:-}" ]]; then
  if ! DATOS="$(gh api "repos/${GITHUB_REPOSITORY:-}/actions/runs/$CONTINUAR_RUN" 2>/dev/null)"; then
    error "continuar_run" "No pude leer el run $CONTINUAR_RUN en este repositorio. Revisa el numero (lo que sale despues de /runs/ en la direccion) y vuelve a intentarlo."
  elif ! jq -e '(.path // "") | split("@")[0] == ".github/workflows/compilar.yml"' <<<"$DATOS" >/dev/null; then
    error "continuar_run" "El run $CONTINUAR_RUN no es de Compilar Kiwi NXT. Ahi no hay un arbol que continuar."
  elif ! jq -e --arg repo "${GITHUB_REPOSITORY:-}" '.event == "workflow_dispatch" and .head_repository.full_name == $repo' <<<"$DATOS" >/dev/null; then
    error "continuar_run" "El run $CONTINUAR_RUN no se lanzo con Run workflow en este repositorio (puede venir de un pull request). No continuo desde su arbol."
  elif ! TRABAJOS="$(gh api "repos/${GITHUB_REPOSITORY:-}/actions/runs/$CONTINUAR_RUN/jobs?filter=all&per_page=100" 2>/dev/null)"; then
    error "continuar_run" "No pude leer los trabajos del run $CONTINUAR_RUN. Vuelve a intentarlo."
  # Si tiene mas trabajos de los que caben en la respuesta, no se sabe: cuenta como marcado.
  elif ! jq -e --arg marca "$MARCA" '.total_count <= (.jobs | length) and all(.jobs[]; .name != $marca or .conclusion == "skipped")' <<<"$TRABAJOS" >/dev/null; then
    sin_comprobar "continuar_run" "El arbol del run $CONTINUAR_RUN sale de una base sin comprobar." "Compila desde cero, con continuar_run vacio."
  else
    ok "El run $CONTINUAR_RUN, que se continua, se lanzo en este repositorio."
  fi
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

[[ -z "${GITHUB_OUTPUT:-}" ]] || echo "comprobada=$COMPROBADA" >> "$GITHUB_OUTPUT"
if (( ERRORES > 0 )); then
  printf '\nCorrige lo de arriba y vuelve a tocar **Run workflow**. Solo se uso 1 minuto.\n' >> "$RESUMEN"
  exit 1
fi
printf '\nTodo listo. Empieza la descarga de Chromium.\n' >> "$RESUMEN"
