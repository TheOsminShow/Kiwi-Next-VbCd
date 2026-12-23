#!/usr/bin/env bash
# Pone al dia un arbol guardado cuando cambiaron parches de Kiwi (nombre, icono,
# un arreglo, un parche nuevo), para seguir con continuar_run sin empezar de cero.
# Compara cada parche archivo por archivo: solo quita y pone lo que de verdad
# cambio, asi un parche que cambia en un archivo no choca con otro parche que
# comparte un archivo distinto.
#
# build.sh --resume rechaza un arbol si cambio cualquier parche (compara una
# "huella"). Este script quita del codigo las versiones viejas de los parches
# de Kiwi que cambiaron, aplica las nuevas y actualiza la huella. Ninja
# recompila solo lo que cambio. Solo toca el arbol si confirma que lo UNICO
# distinto son parches de Kiwi; si no, no toca nada y pide empezar de cero.
#
# Tambien pone el nombre del navegador en los textos: build.sh solo lo hace al
# aplicar los parches de cero, y al continuar se perderian los textos que
# kn-marca-textos.py haya aprendido a cambiar despues de guardar el arbol.
#
# Como sabe que parches tiene el arbol:
#   1. La nota que deja kn-empacar.sh dentro del arbol (arboles nuevos).
#   2. Si no hay nota (arboles de antes), prueba las combinaciones posibles: solo
#      los parches de anteriores/sin-nota.txt, cada uno en su version actual o en
#      una de anteriores/<nombre>.vN.patch. Si una da la huella del arbol, escribe
#      esa nota y sigue como en el caso 1.
#
# Entradas (variables de entorno):
#   UGC_WORK   arbol recuperado (/mnt/ugc)
#   KN_UCA     base preparada con los parches actuales
set -euo pipefail

STAMP="${UGC_WORK:?}/src/out/Default/.build-stamp"
NOTA="$UGC_WORK/src/out/Default/kiwi-next-aplicados"
ANTERIORES="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/patches/KiwiNext/anteriores"
P=(patch -p1 --ignore-whitespace --no-backup-if-mismatch -s -d "$UGC_WORK/src")

# La misma huella que calcula build.sh (se toma su funcion tal cual).
huella() {
  (
    cd "$1"
    # shellcheck disable=SC1091
    source ./.build_config
    eval "$(sed -n '/^build_fingerprint() {/,/^}/p' build.sh)"
    build_fingerprint | sha256sum | cut -d' ' -f1
  )
}

# Copia en $2 solo lo que entra en la huella de la base $1.
copia_ligera() {
  local f
  mkdir -p "$2"
  cp -a "$1/patches" "$2/"
  for f in build.sh .build_config .gclient android_flags.gn android_flags.release.gn android_flags.debug.gn; do
    [[ -e "$1/$f" ]] && cp -a "$1/$f" "$2/"
  done
  return 0
}

# Archivos que toca un parche.
archivos() { sed -n -E 's#^(\+\+\+ b/|--- a/)([^[:space:]]+).*#\2#p' "$1" | sort -u; }

# La parte de un parche ($1) que toca un archivo ($2); nada si el parche no
# existe o no toca ese archivo.
parte() {
  if [[ -n "$1" && -f "$1" ]]; then filterdiff -p1 -i "$2" "$1"; fi
}

# filterdiff (paquete patchutils) separa un parche por archivo.
hay_filterdiff() {
  command -v filterdiff > /dev/null 2>&1 && return 0
  local sudo=""
  [[ "$(id -u)" == 0 ]] || sudo="sudo"
  $sudo apt-get install -y -qq patchutils > /dev/null 2>&1 || true
  command -v filterdiff > /dev/null 2>&1 || {
    echo "::error title=Arbol::Falta filterdiff (paquete patchutils). Corre Run workflow SIN continuar_run."
    exit 1
  }
}

# Pone el nombre del navegador en los textos del arbol. Si ya lo tienen, no escribe
# nada y ninja no recompila. Un fallo aqui no vale perder horas ya compiladas: avisa y sigue.
marcar_textos() {
  local linea nombre
  linea="$(grep -m1 'kiwi-nxt/kn-marca-textos.py src ' "$KN_UCA/build.sh" || true)"
  [[ -n "$linea" ]] || return 0
  nombre="$(sed -E "s/.* src '(.*)'\$/\1/" <<< "$linea")"
  echo "Nombre \"$nombre\" en los textos:"
  python3 "$KN_UCA/kiwi-nxt/kn-marca-textos.py" "$UGC_WORK/src" "$nombre" ||
    echo "::warning title=Textos::No pude cambiar el nombre en algunos textos: pueden decir Chrome. La compilacion sigue."
}

# Deja la nota igual a los parches actuales y la huella nueva en el sello.
sellar() {
  sed -i "s/^fingerprint .*/fingerprint $QUIERE/" "$STAMP"
  printf 'session    %s  kiwi-next: parches puestos al dia (%s)\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$1" >> "$STAMP"
  rm -rf "$NOTA"
  mkdir -p "$NOTA"
  cp "$KN_UCA/patches/series" "$NOTA/series"
  cp "$KN_UCA"/patches/KiwiNext/*.patch "$NOTA/"
  echo "Listo: ninja recompila solo lo que cambio."
}

if [[ ! -f "$STAMP" ]]; then
  echo "No hay arbol compilado que poner al dia."
  exit 0
fi
TIENE="$(grep -m1 '^fingerprint ' "$STAMP" | awk '{print $2}')"
QUIERE="$(huella "${KN_UCA:?}")"
if [[ "$TIENE" == "$QUIERE" ]]; then
  echo "El arbol ya tiene los parches actuales."
  marcar_textos
  exit 0
fi

# ---------- 0. Arboles sin nota: averiguar que parches tienen ----------
intentar() { # $@ = archivo elegido para cada nombre de SIN_NOTA, en orden
  local prueba i linea
  local elegidos=("$@")
  prueba="$(mktemp -d)"
  copia_ligera "$KN_UCA" "$prueba"
  rm -f "$prueba"/patches/KiwiNext/*.patch
  for i in "${!SIN_NOTA[@]}"; do
    cp "${elegidos[$i]}" "$prueba/patches/KiwiNext/${SIN_NOTA[$i]}"
  done
  grep -v '^KiwiNext/' "$KN_UCA/patches/series" > "$prueba/patches/series" || true
  grep '^KiwiNext/' "$KN_UCA/patches/series" | while read -r linea; do
    if grep -qxF "${linea#KiwiNext/}" < <(printf '%s\n' "${SIN_NOTA[@]}"); then echo "$linea"; fi
  done >> "$prueba/patches/series"
  if [[ "$(huella "$prueba")" == "$TIENE" ]]; then
    rm -rf "$NOTA"
    mkdir -p "$NOTA"
    cp "$prueba/patches/series" "$NOTA/series"
    cp "$prueba"/patches/KiwiNext/*.patch "$NOTA/"
    rm -rf "$prueba"
    return 0
  fi
  rm -rf "$prueba"
  return 1
}
combinar() { # $1 = indice en SIN_NOTA; resto = archivos ya elegidos
  local i=$1 n f
  shift
  if (( i == ${#SIN_NOTA[@]} )); then
    intentar "$@"
    return
  fi
  n="${SIN_NOTA[$i]}"
  for f in "$KN_UCA/patches/KiwiNext/$n" "$ANTERIORES/${n%.patch}".v[0-9]*.patch; do
    [[ -f "$f" ]] || continue
    combinar $(( i + 1 )) "$@" "$f" && return 0
  done
  return 1
}
if [[ ! -f "$NOTA/series" && -f "$ANTERIORES/sin-nota.txt" ]]; then
  mapfile -t SIN_NOTA < <(grep -v -E '^\s*(#|$)' "$ANTERIORES/sin-nota.txt")
  if combinar 0; then
    echo "Arbol sin nota: reconoci con que parches se compilo."
  fi
fi

# ---------- 1. Arboles con nota: cualquier cambio en los parches de Kiwi ----------
if [[ -f "$NOTA/series" ]]; then
  prueba="$(mktemp -d)"
  copia_ligera "$KN_UCA" "$prueba"
  rm -f "$prueba"/patches/KiwiNext/*.patch
  cp "$NOTA"/*.patch "$prueba/patches/KiwiNext/"
  cp "$NOTA/series" "$prueba/patches/series"
  ANTES="$(huella "$prueba")"
  rm -rf "$prueba"
  if [[ "$ANTES" == "$TIENE" ]]; then
    mapfile -t viejos < <(grep '^KiwiNext/' "$NOTA/series" | sed 's#^KiwiNext/##')
    mapfile -t nuevos < <(grep '^KiwiNext/' "$KN_UCA/patches/series" | sed 's#^KiwiNext/##')
    hay_filterdiff
    declare -A V=() N=() DIF=() CAMBIA=() IGUAL_EN=() REHACER=()
    for n in "${viejos[@]}"; do V[$n]="$NOTA/$n"; done
    for n in "${nuevos[@]}"; do N[$n]="$KN_UCA/patches/KiwiNext/$n"; done
    # Se compara archivo por archivo: si un parche cambio solo en un archivo, sus
    # otros archivos se quedan como estan y no estorban a otros parches.
    cambiados=()
    while read -r n; do
      v="${V[$n]:-}"
      w="${N[$n]:-}"
      if [[ -n "$v" && -n "$w" ]] && cmp -s "$v" "$w"; then
        for f in $(archivos "$v"); do IGUAL_EN[$f]+="$n "; done
        continue
      fi
      cambiados+=("$n")
      for f in $( { if [[ -n "$v" ]]; then archivos "$v"; fi
                    if [[ -n "$w" ]]; then archivos "$w"; fi; } | sort -u); do
        if cmp -s <(parte "$v" "$f") <(parte "$w" "$f"); then
          IGUAL_EN[$f]+="$n "
        else
          DIF[$n]+="$f "
          CAMBIA[$f]=1
        fi
      done
    done < <(printf '%s\n' "${viejos[@]}" "${nuevos[@]}" | awk '!visto[$0]++')
    # Si otro parche toca un archivo que cambia y su parte ahi no cambia, el orden
    # importa. En ese archivo se quitan tambien las partes que no cambian y se ponen
    # todas otra vez en el orden nuevo: queda igual que al compilar de cero.
    for f in "${!CAMBIA[@]}"; do
      for n in ${IGUAL_EN[$f]:-}; do REHACER[$n]+="$f "; done
    done
    resumen=()
    for n in "${cambiados[@]}"; do resumen+=("$n (${DIF[$n]% })"); done
    echo "Cambian: ${resumen[*]:-nada}"
    resumen=()
    for n in "${!REHACER[@]}"; do resumen+=("$n (${REHACER[$n]% })"); done
    (( ${#resumen[@]} == 0 )) || echo "Se quitan y se ponen de nuevo, por compartir archivo: ${resumen[*]}"
    # Quitar las partes viejas en orden inverso y poner las nuevas en orden.
    trabajo="$(mktemp -d)"
    antes="$(mktemp -d)"
    for f in "${!CAMBIA[@]}"; do
      [[ ! -f "$UGC_WORK/src/$f" ]] || (cd "$UGC_WORK/src" && cp -p --parents "$f" "$antes/")
    done
    quitadas=()
    puestas=()
    k=0
    deshacer() {
      local i
      for (( i=${#puestas[@]}-1; i>=0; i-- )); do "${P[@]}" -R < "${puestas[$i]}" || true; done
      for (( i=${#quitadas[@]}-1; i>=0; i-- )); do "${P[@]}" < "${quitadas[$i]}" || true; done
    }
    for (( i=${#viejos[@]}-1; i>=0; i-- )); do
      n="${viejos[$i]}"
      for f in ${DIF[$n]:-} ${REHACER[$n]:-}; do
        k=$((k + 1))
        pieza="$trabajo/$k.patch"
        parte "${V[$n]}" "$f" > "$pieza"
        [[ -s "$pieza" ]] || continue
        if ! "${P[@]}" -R --dry-run < "$pieza" > /dev/null; then
          deshacer
          echo "::error title=Arbol::No pude quitar la version anterior de $n en $f. Corre Run workflow SIN continuar_run."
          exit 1
        fi
        "${P[@]}" -R < "$pieza"
        quitadas+=("$pieza")
      done
    done
    for n in "${nuevos[@]}"; do
      for f in ${DIF[$n]:-} ${REHACER[$n]:-}; do
        k=$((k + 1))
        pieza="$trabajo/$k.patch"
        parte "${N[$n]}" "$f" > "$pieza"
        [[ -s "$pieza" ]] || continue
        if ! "${P[@]}" --dry-run < "$pieza" > /dev/null; then
          deshacer
          echo "::error title=Arbol::La version nueva de $n no aplica en $f. Corre Run workflow SIN continuar_run."
          exit 1
        fi
        "${P[@]}" < "$pieza"
        puestas+=("$pieza")
      done
    done
    marcar_textos
    # Un archivo que quedo igual recupera su fecha: ninja decide por la fecha, y uno
    # como graphics_context.h (Blink) haria recompilar miles de archivos para nada.
    iguales=0
    for f in "${!CAMBIA[@]}"; do
      cmp -s "$antes/$f" "$UGC_WORK/src/$f" || continue
      touch -r "$antes/$f" "$UGC_WORK/src/$f"
      iguales=$((iguales + 1))
    done
    (( iguales == 0 )) || echo "Quedaron igual y no se recompilan: $iguales archivo(s)."
    rm -rf "$trabajo" "$antes"
    sellar "${cambiados[*]:-ninguno}"
    exit 0
  fi
fi

echo "::error title=Parches distintos::Este arbol se compilo con otros parches o con otra version de Chromium y no se puede poner al dia solo. Corre Run workflow SIN continuar_run para empezar de cero."
exit 1
