#!/usr/bin/env bash
# Pone al dia un arbol guardado cuando cambiaron parches de Kiwi (nombre, icono,
# un arreglo, un parche nuevo), para seguir con continuar_run sin empezar de cero.
#
# build.sh --resume rechaza un arbol si cambio cualquier parche (compara una
# "huella"). Este script quita del codigo las versiones viejas de los parches
# de Kiwi que cambiaron, aplica las nuevas y actualiza la huella. Ninja
# recompila solo lo que cambio. Solo toca el arbol si confirma que lo UNICO
# distinto son parches de Kiwi; si no, no toca nada y pide empezar de cero.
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
    quitar=(); poner=(); quedan=()
    for n in "${viejos[@]}"; do
      if [[ -f "$KN_UCA/patches/KiwiNext/$n" ]] && cmp -s "$NOTA/$n" "$KN_UCA/patches/KiwiNext/$n"; then
        quedan+=("$n")
      else
        quitar+=("$n")
      fi
    done
    for n in "${nuevos[@]}"; do
      if [[ ! -f "$NOTA/$n" ]] || ! cmp -s "$NOTA/$n" "$KN_UCA/patches/KiwiNext/$n"; then
        poner+=("$n")
      fi
    done
    # Si un parche que cambia comparte archivos con uno que no cambia, el orden
    # importa y no es seguro tocar solo una parte: mejor empezar de cero.
    tocados="$( { for n in "${quitar[@]}"; do archivos "$NOTA/$n"; done
                  for n in "${poner[@]}"; do archivos "$KN_UCA/patches/KiwiNext/$n"; done; } | sort -u)"
    for n in "${quedan[@]}"; do
      comun="$(comm -12 <(echo "$tocados") <(archivos "$KN_UCA/patches/KiwiNext/$n"))"
      if [[ -n "$comun" ]]; then
        echo "::error title=Parches cruzados::$n comparte archivos con un parche que cambio ($comun). Corre Run workflow SIN continuar_run."
        exit 1
      fi
    done
    echo "Cambian: quitar [${quitar[*]:-}] poner [${poner[*]:-}]"
    hechos=()
    for (( i=${#quitar[@]}-1; i>=0; i-- )); do
      n="${quitar[$i]}"
      if ! "${P[@]}" -R --dry-run < "$NOTA/$n"; then
        for h in "${hechos[@]}"; do "${P[@]}" < "$NOTA/$h"; done
        echo "::error title=Arbol::No pude quitar la version anterior de $n. Corre Run workflow SIN continuar_run."
        exit 1
      fi
      "${P[@]}" -R < "$NOTA/$n"
      hechos=("$n" "${hechos[@]}")
    done
    puestos=()
    for n in "${poner[@]}"; do
      if ! "${P[@]}" --dry-run < "$KN_UCA/patches/KiwiNext/$n"; then
        for (( j=${#puestos[@]}-1; j>=0; j-- )); do "${P[@]}" -R < "$KN_UCA/patches/KiwiNext/${puestos[$j]}"; done
        for h in "${hechos[@]}"; do "${P[@]}" < "$NOTA/$h"; done
        echo "::error title=Arbol::La version nueva de $n no aplica sobre el arbol. Corre Run workflow SIN continuar_run."
        exit 1
      fi
      "${P[@]}" < "$KN_UCA/patches/KiwiNext/$n"
      puestos+=("$n")
    done
    sellar "${poner[*]:-ninguno}"
    exit 0
  fi
fi

echo "::error title=Parches distintos::Este arbol se compilo con otros parches o con otra version de Chromium y no se puede poner al dia solo. Corre Run workflow SIN continuar_run para empezar de cero."
exit 1
