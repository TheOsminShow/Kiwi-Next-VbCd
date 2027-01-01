#!/usr/bin/env bash
# Corre las pruebas del proyecto, todas a la vez, y dice cuales fallaron. Las que miden
# tiempos van al final y de una en una: con otros navegadores abiertos medirian la espera.
#
#   pruebas/correr.sh                 todas
#   pruebas/correr.sh publicar apks   solo esas
#   pruebas/correr.sh devkit          las del DevKit y la Tienda (necesitan node y un Chromium)
#   ublock-navegador ademas baja un Chrome 138 la primera vez
#
# Ninguna toca GitHub, tu llave ni un servidor. Que necesita cada una: pruebas/README.md
set -uo pipefail
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPTS=(publicar firma base apks servidor errores arbol tramo ublock extensiones pagina-proxy otra-app al-salir ruido dibujos pantalla llamadas interfaz instalar-extensiones actualizaciones probar-apk capturas reabrir segundo-plano ublock-navegador)
DEVKIT=(peticiones consola consola2 consola3 aplicacion aplicacion2 sesion datos-ajenos fuentes incluidas tienda tienda-ublock proxy proxy2 proxy-a-medias solo-la-extension texto-al-zoom red-bloqueada disfraz vps tema tema-cambio diseno)
DEVKIT_TIEMPOS=(red rendimiento)
PEDIDAS=("$@")
(( $# )) || PEDIDAS=("${SCRIPTS[@]}" devkit)

LOGS="$(mktemp -d)"
trap 'rm -rf "$LOGS"' EXIT
declare -A PID
lanzar() { local n="$1"; shift; "$@" > "$LOGS/${n//\//-}" 2>&1 & PID[$n]=$!; }

# Una sola instalacion antes de lanzar nada: el DevKit y ublock-navegador usan la misma carpeta.
if [[ " ${PEDIDAS[*]} " == *" devkit "* || " ${PEDIDAS[*]} " == *" ublock-navegador "* ]] \
   && [[ ! -d "$AQUI/devkit/node_modules/playwright" ]]; then
  echo "Instalo lo que usan las pruebas del DevKit..."
  (cd "$AQUI/devkit" && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --no-fund --no-audit --silent) || exit 1
fi

for p in "${PEDIDAS[@]}"; do
  if [[ "$p" == devkit ]]; then
    for d in "${DEVKIT[@]}"; do lanzar "devkit/$d" node "$AQUI/devkit/$d.js"; done
  elif [[ -f "$AQUI/$p.sh" && "$p" != util && "$p" != correr ]]; then
    lanzar "$p" bash "$AQUI/$p.sh"
  else
    echo "No existe la prueba '$p'. Hay: ${SCRIPTS[*]} devkit"; exit 1
  fi
done

FALLARON=()
esperar() {
  local n="$1" log="$LOGS/${1//\//-}"
  if wait "${PID[$n]}"; then grep '^== ' "$log" | tail -n 1
  else
    FALLARON+=("$n")
    echo "---------- $n FALLO ----------"
    grep -E '^FALL' "$log" || true
    tail -n 25 "$log"
  fi
}
for n in "${!PID[@]}"; do esperar "$n"; done
for p in "${PEDIDAS[@]}"; do
  [[ "$p" == devkit ]] || continue
  for d in "${DEVKIT_TIEMPOS[@]}"; do
    lanzar "devkit/$d" node "$AQUI/devkit/$d.js"
    esperar "devkit/$d"
  done
done
echo
if (( ${#FALLARON[@]} )); then echo "FALLARON: ${FALLARON[*]}"; exit 1; fi
echo "TODO BIEN: $(cat "$LOGS"/* | grep -c '^PASA ') pruebas"
