#!/usr/bin/env bash
# shellcheck disable=SC2034
# kn-guardar-final.sh: guarda el arbol terminado solo si alcanza el tiempo. kn-revisar.sh y
# compilar.yml: que se continua, y que tu llave no entre donde corren programas de la base.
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
revisar() {  # CONTINUAR_RUN, datos del run 7 (vacio = no existe), sus trabajos (vacio = los de siempre)
  local trabajos='{"total_count":2,"jobs":[{"name":"Preparar","conclusion":"success"},{"name":"'"$MARCA"'","conclusion":"skipped"}]}'
  rm -f "$T/gh/"*; : > "$T/salida"
  [[ -z "$2" ]] || echo "$2" > "$T/gh/run_7.json"
  echo "${3:-$trabajos}" > "$T/gh/jobs_7.json"
  PATH="$T/bin:$PATH" MOCK_DIR="$T/gh" GITHUB_REPOSITORY=dueno/repo GITHUB_STEP_SUMMARY="$T/resumen" GITHUB_OUTPUT="$T/salida" \
    SIN_LLAVE="${SIN:-true}" KEYSTORE_B64="$LLAVE" KEYSTORE_PASS=clave123 BASE_ANOTADA="${ANOTADA-si}" CONTINUAR_RUN="$1" \
    bash "$RAIZ/.github/scripts/kn-revisar.sh" > "$T/log" 2>&1
}
MARCA="$(sed -n 's/^MARCA="\(.*\)"$/\1/p' "$RAIZ/.github/scripts/kn-revisar.sh")"
llave "$T/k.jks" uc clave123; LLAVE="$(base64 -w0 "$T/k.jks")"
rechaza() { ! revisar 7 "$1" && grep -qF "title=continuar_run::$2" "$T/log"; }  # datos del run, mensaje
de_cero() { revisar "" "" && [[ ! -e "$T/gh/llamadas.txt" ]]; }
AJENO="El run 7 no se lanzo con Run workflow en este repositorio"
ok "continuar un run lanzado aqui: sigue" revisar 7 '{"path":".github/workflows/compilar.yml","event":"workflow_dispatch","head_repository":{"full_name":"dueno/repo"}}'
ok "continuar el pull request de un fork: no" rechaza '{"path":".github/workflows/compilar.yml","event":"pull_request","head_repository":{"full_name":"otro/repo"}}' "$AJENO"
ok "continuar un pull request de este repositorio: no" rechaza '{"path":".github/workflows/compilar.yml","event":"pull_request","head_repository":{"full_name":"dueno/repo"}}' "$AJENO"
ok "continuar un run de otro repositorio: no" rechaza '{"path":".github/workflows/compilar.yml","event":"workflow_dispatch","head_repository":{"full_name":"otro/repo"}}' "$AJENO"
ok "continuar un run de un fork borrado: no" rechaza '{"path":".github/workflows/compilar.yml","event":"workflow_dispatch","head_repository":null}' "$AJENO"
OTRO="El run 7 no es de Compilar Kiwi NXT"
for otro in '".github/workflows/capturas.yml"' '".github/workflows/compilar.yml.yml"' '"compilar.yml"' null; do
  ok "continuar un run que no es de Compilar ($otro): no" rechaza '{"path":'"$otro"',"event":"workflow_dispatch","head_repository":{"full_name":"dueno/repo"}}' "$OTRO"
done
ok "la ruta con la rama al final tambien vale" revisar 7 '{"path":".github/workflows/compilar.yml@refs/heads/main","event":"workflow_dispatch","head_repository":{"full_name":"dueno/repo"}}'
ok "continuar un run que no existe: no" rechaza '' "No pude leer el run 7"
ok "empezar de cero: no busca ningun run" de_cero
# Una base sin anotar en config.env: con tu llave no se compila, ni se continua su arbol.
MIO='{"path":".github/workflows/compilar.yml","event":"workflow_dispatch","head_repository":{"full_name":"dueno/repo"}}'
marcado() { echo '{"total_count":'"${2:-1}"',"jobs":[{"name":"'"$MARCA"'","conclusion":"'"$1"'"}]}'; }  # como termino la marca, total
queda() { grep -qx "comprobada=$1" "$T/salida"; }
ok "base anotada, con tu llave: sigue" eval 'SIN=false revisar "" "" && queda si'
ok "base sin anotar, con tu llave: no" eval '! SIN=false ANOTADA=no revisar "" "" && grep -q "title=Base sin anotar" "$T/log"'
ok "si no se sabe si esta anotada, con tu llave: no" eval '! SIN=false ANOTADA= revisar "" ""'
ok "base sin anotar, sin llave: sigue y queda marcada" eval 'ANOTADA=no revisar "" "" && queda no'
ok "continuar un arbol sin marca, con tu llave: sigue" eval 'SIN=false revisar 7 "$MIO" && queda si'
ok "continuar un arbol marcado, con tu llave: no" eval '! SIN=false revisar 7 "$MIO" "$(marcado success)" && grep -q "title=continuar_run" "$T/log"'
ok "ni si la marca se cancelo" eval '! SIN=false revisar 7 "$MIO" "$(marcado cancelled)"'
ok "ni si no caben todos sus trabajos en la respuesta" eval '! SIN=false revisar 7 "$MIO" "$(marcado skipped 101)"'
ok "ni si no se pueden leer" eval '! SIN=false revisar 7 "$MIO" "no es json"'
ok "continuar un arbol marcado, sin llave: sigue y la marca pasa al siguiente" eval 'revisar 7 "$MIO" "$(marcado success)" && queda no'

# En los trabajos que corren programas de la base no debe entrar la llave.
FLUJO="$RAIZ/.github/workflows/compilar.yml"; TRAMO="$RAIZ/.github/actions/tramo/action.yml"
trabajos() { sed '1,/^jobs:/d' "$FLUJO" | sed -n -E 's/^  ([a-z0-9-]+):$/\1/p'; }
trabajo() { sed '1,/^jobs:/d' "$FLUJO" | awk -v t="  $1:" '/^  [a-z0-9-]+:$/ {si = ($0 == t)} si'; }  # nombre
que_tienen() { local t; for t in $(trabajos); do if trabajo "$t" | grep -qiE "$1"; then echo "$t"; fi; done | xargs; }  # expresion
DE_LA_BASE='KN_UCA|01-preparar|06-probar|hosted-|actions/tramo'
ok "la llave solo entra en revisar y en firmar" test "$(que_tienen 'secrets|keystore')" = "revisar firmar"
ok "y los programas de la base, en los demas" \
  test "$(que_tienen "$DE_LA_BASE")" = "parches preparar tramo-01 tramo-02 tramo-03 tramo-04 tramo-05 tramo-06 tramo-07 tramo-08 tramo-09 tramo-10"
ok "la accion del tramo no pide la llave" eval '! grep -qi keystore "$TRAMO"'
ok "kn-revisar.sh, 13-anotar-base.sh y kn-poner-llave.sh no corren nada de la base" \
  eval '! grep -v "^ *#" "$RAIZ"/.github/scripts/kn-{revisar,poner-llave}.sh "$RAIZ/scripts/13-anotar-base.sh" | grep -v "echo \"" | grep -E "$DE_LA_BASE|(source|\.) .*build_config"'
solo_sin_llave() {  # las 3 veces que se deja pasar una base sin comprobar dependen de sin_llave
  grep -h "KN_BASE_SIN_COMPROBAR:" "$FLUJO" "$TRAMO" > "$T/deja"
  [[ $(grep -cE "\{\{ inputs\.sin_llave( == 'true')? && 'si' \|\| '' \}\}\$" "$T/deja") == 3 && $(wc -l < "$T/deja") == 3 ]]
}
ok "la base sin comprobar solo se deja al compilar sin llave" solo_sin_llave
ok "la marca se llama igual en compilar.yml y sale si no esta comprobada" \
  eval '[[ -n "$MARCA" ]] && trabajo sin-comprobar | grep -qxF "    name: $MARCA" && trabajo sin-comprobar | grep -qxF "    if: needs.revisar.outputs.comprobada != '"'si'"'"'
ok "el tramo y firmar usan el mismo nombre de artefacto" \
  eval 'trabajo firmar | grep -qF -- "-n \"\$ARCH-sin-firmar\"" && tiene "$TRAMO" "format('"'{0}-sin-firmar'"', inputs.architecture)"'
trabajo_revisar() {  # texto: esta en el trabajo "revisar" de compilar.yml
  sed -n '/^  revisar:/,/^  preparar:/p' "$RAIZ/.github/workflows/compilar.yml" | grep -qF -- "$1"
}
ok "compilar.yml le pasa el run a kn-revisar.sh" trabajo_revisar 'CONTINUAR_RUN: ${{ inputs.continuar_run }}'
ok "compilar.yml le dice si la base esta anotada" trabajo_revisar 'BASE_ANOTADA: ${{ steps.version.outputs.base_anotada }}'
ok "compilar.yml le pasa el token a kn-revisar.sh" trabajo_revisar 'GH_TOKEN: ${{ github.token }}'
fin
