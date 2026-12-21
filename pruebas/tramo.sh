#!/usr/bin/env bash
# kn-guardar-final.sh: guarda el arbol terminado solo si alcanza el tiempo.
source "$(dirname "$0")/util.sh"
S="$RAIZ/.github/scripts/kn-guardar-final.sh"
printf '#!/bin/bash\necho EMPACADO >> "%s/llamadas"\n' "$T" > "$T/empacar.sh"
probar() {  # minutos usados, guarda (si/no)
  rm -f "$T/llamadas" "$T/salida"; : > "$T/salida"
  KN_INICIO=$(( $(date +%s) - $1 * 60 )) KN_EMPACAR="$T/empacar.sh" GITHUB_OUTPUT="$T/salida" bash "$S" > "$T/log" 2>&1 || return 1
  if [[ "$2" == si ]]; then grep -qx EMPACADO "$T/llamadas" && grep -qx 'guardado=si' "$T/salida"
  else [[ ! -e "$T/llamadas" && ! -s "$T/salida" ]] && grep -q 'no alcanza' "$T/log"; fi
}
ok "60 min: guarda" probar 60 si
ok "274 min (el run #8, que antes no guardaba): guarda" probar 274 si
ok "320 min: guarda" probar 320 si
ok "321 min: ya no" probar 321 no
printf '#!/bin/bash\nexit 1\n' > "$T/empacar.sh"
falla_al_empacar() { : > "$T/salida"; ! KN_INICIO=$(date +%s) KN_EMPACAR="$T/empacar.sh" GITHUB_OUTPUT="$T/salida" bash "$S" && [[ ! -s "$T/salida" ]]; }
ok "si falla al empacar, no dice que guardo" falla_al_empacar
ok "el tramo llama a este script" tiene "$RAIZ/.github/actions/tramo/action.yml" 'kn-guardar-final.sh'
fin
