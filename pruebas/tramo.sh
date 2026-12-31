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
ok "274 min (la r2, que antes no guardaba): guarda" probar 274 si
ok "320 min: guarda" probar 320 si
ok "321 min: ya no" probar 321 no
printf '#!/bin/bash\nexit 1\n' > "$T/empacar.sh"
falla_al_empacar() { : > "$T/salida"; ! KN_INICIO=$(date +%s) KN_EMPACAR="$T/empacar.sh" GITHUB_OUTPUT="$T/salida" bash "$S" && [[ ! -s "$T/salida" ]]; }
ok "si falla al empacar, no dice que guardo" falla_al_empacar
ok "el tramo llama a este script" tiene "$RAIZ/.github/actions/tramo/action.yml" 'kn-guardar-final.sh'
# Al continuar una compilacion, "Preparar" se omite. Sin !cancelled(), GitHub omite tambien los tramos 2 al 10.
condiciones() {  # archivo
  local n a b
  for n in 02 03 04 05 06 07 08 09 10; do
    a="$(printf 'tramo-%02d' $((10#$n - 1)))"
    b="$(sed -n "/^  tramo-$n:/,/^    steps:/p" "$1")"
    grep -qF "if: \${{ !cancelled() && needs.$a.result == 'success' && needs.$a.outputs.status == 'running' }}" <<<"$b" || return 1
  done
}
ok "los tramos 2 al 10 siguen aunque Preparar se omita" condiciones "$RAIZ/.github/workflows/compilar.yml"
# Al continuar, kn-revisar.sh solo acepta un run lanzado aqui con Run workflow: el arbol de un
# pull request se compilaria y se firmaria con la llave. Usa el gh simulado, sin red.
mkdir -p "$T/bin" "$T/gh"; cp "$DATOS/gh-simulado" "$T/bin/gh"
revisar() {  # CONTINUAR_RUN, datos del run 7 (vacio = no existe)
  rm -f "$T/gh/"*
  [[ -z "$2" ]] || echo "$2" > "$T/gh/run_7.json"
  PATH="$T/bin:$PATH" MOCK_DIR="$T/gh" GITHUB_REPOSITORY=dueno/repo GITHUB_STEP_SUMMARY="$T/resumen" \
    SIN_LLAVE=true CONTINUAR_RUN="$1" bash "$RAIZ/.github/scripts/kn-revisar.sh" > "$T/log" 2>&1
}
rechaza() { ! revisar 7 "$1" && grep -qF "title=continuar_run::$2" "$T/log"; }  # datos del run, mensaje
de_cero() { revisar "" "" && [[ ! -e "$T/gh/llamadas.txt" ]]; }
AJENO="El run 7 no se lanzo con Run workflow en este repositorio"
ok "continuar un run lanzado aqui: sigue" revisar 7 '{"event":"workflow_dispatch","head_repository":{"full_name":"dueno/repo"}}'
ok "continuar el pull request de un fork: no" rechaza '{"event":"pull_request","head_repository":{"full_name":"otro/repo"}}' "$AJENO"
ok "continuar un pull request de este repositorio: no" rechaza '{"event":"pull_request","head_repository":{"full_name":"dueno/repo"}}' "$AJENO"
ok "continuar un run de otro repositorio: no" rechaza '{"event":"workflow_dispatch","head_repository":{"full_name":"otro/repo"}}' "$AJENO"
ok "continuar un run de un fork borrado: no" rechaza '{"event":"workflow_dispatch","head_repository":null}' "$AJENO"
ok "continuar un run que no existe: no" rechaza '' "No pude leer el run 7"
ok "empezar de cero: no busca ningun run" de_cero
trabajo_revisar() {  # texto: esta en el trabajo "revisar" de compilar.yml
  sed -n '/^  revisar:/,/^  preparar:/p' "$RAIZ/.github/workflows/compilar.yml" | grep -qF -- "$1"
}
ok "compilar.yml le pasa el run a kn-revisar.sh" trabajo_revisar 'CONTINUAR_RUN: ${{ inputs.continuar_run }}'
ok "compilar.yml le pasa el token a kn-revisar.sh" trabajo_revisar 'GH_TOKEN: ${{ github.token }}'
fin
