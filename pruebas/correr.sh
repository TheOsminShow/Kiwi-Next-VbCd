#!/usr/bin/env bash
# Corre las pruebas del proyecto, todas a la vez, y dice cuales fallaron.
#
#   pruebas/correr.sh                 todas
#   pruebas/correr.sh publicar apks   solo esas
#   pruebas/correr.sh devkit          las del DevKit y la Tienda (necesitan node y un Chromium)
#
# Ninguna toca GitHub, tu llave ni un servidor. Que necesita cada una: pruebas/README.md
set -uo pipefail
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPTS=(publicar firma apks servidor tramo ublock extensiones actualizaciones)
DEVKIT=(red peticiones aplicacion aplicacion2 sesion fuentes rendimiento incluidas tienda)
PEDIDAS=("$@")
(( $# )) || PEDIDAS=("${SCRIPTS[@]}" devkit)

LOGS="$(mktemp -d)"
trap 'rm -rf "$LOGS"' EXIT
declare -A PID
lanzar() { local n="$1"; shift; "$@" > "$LOGS/${n//\//-}" 2>&1 & PID[$n]=$!; }

for p in "${PEDIDAS[@]}"; do
  if [[ "$p" == devkit ]]; then
    if [[ ! -d "$AQUI/devkit/node_modules/playwright" ]]; then
      echo "Instalo lo que usan las pruebas del DevKit..."
      (cd "$AQUI/devkit" && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --no-fund --no-audit --silent) || exit 1
    fi
    for d in "${DEVKIT[@]}"; do lanzar "devkit/$d" node "$AQUI/devkit/$d.js"; done
  elif [[ -f "$AQUI/$p.sh" && "$p" != util && "$p" != correr ]]; then
    lanzar "$p" bash "$AQUI/$p.sh"
  else
    echo "No existe la prueba '$p'. Hay: ${SCRIPTS[*]} devkit"; exit 1
  fi
done

FALLARON=()
for n in "${!PID[@]}"; do
  log="$LOGS/${n//\//-}"
  if wait "${PID[$n]}"; then grep '^== ' "$log" | tail -n 1
  else
    FALLARON+=("$n")
    echo "---------- $n FALLO ----------"
    grep -E '^FALL' "$log" || true
    tail -n 25 "$log"
  fi
done
echo
if (( ${#FALLARON[@]} )); then echo "FALLARON: ${FALLARON[*]}"; exit 1; fi
echo "TODO BIEN: $(cat "$LOGS"/* | grep -c '^PASA ') pruebas"
