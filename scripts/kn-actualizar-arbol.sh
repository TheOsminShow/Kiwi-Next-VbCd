#!/usr/bin/env bash
# Pone al dia un arbol ya compilado (o a medias) cuando cambiaron los parches o las
# flags, para seguir sin empezar de cero. Lo usan GitHub (continuar_run) y el servidor
# rentado (servidor/compilar-todo.sh).
#
# build.sh --resume rechaza un arbol si cambio cualquier parche (compara una
# "huella"). Este script compara cada parche archivo por archivo, de la base y de Kiwi:
# solo quita y pone lo que de verdad cambio, asi un parche que cambia en un archivo no
# choca con otro que comparte un archivo distinto. Si cambiaron las flags, corrige
# args.gn. Al final actualiza la huella, y ninja recompila solo lo que cambio.
#
# Solo toca el arbol si sabe con que se compilo. Si no lo sabe, si cambio la version de
# Chromium o build.sh, o si un parche no se deja cambiar, deja el arbol como estaba, sale
# con 3 y pide empezar de cero. Sale con 1 si el problema es otro (falta un programa).
#
# Tambien pone el nombre del navegador en los textos: build.sh solo lo hace al
# aplicar los parches de cero, y al continuar se perderian los textos que
# kn-marca-textos.py haya aprendido a cambiar despues de guardar el arbol.
#
# Como sabe con que se compilo el arbol (siempre lo confirma con la huella):
#   1. La nota que deja kn-empacar.sh dentro del arbol (GitHub).
#   2. La base que quedo junto al arbol (en el servidor no se borra).
#   3. Una nota de antes, que solo traia los parches de Kiwi.
#   4. Sin nota (los primeros arboles): prueba las combinaciones posibles, solo con los
#      parches de anteriores/sin-nota.txt, cada uno en su version actual o en una de
#      anteriores/<nombre>.vN.patch.
#
# Entradas (variables de entorno):
#   UGC_WORK   arbol compilado (/mnt/ugc en GitHub, ~/kiwi-next-work/uca en el servidor)
#   KN_UCA     base preparada con los parches actuales
# Con --anotar solo guarda la nota: los parches de KN_UCA son los que tiene el arbol.
set -euo pipefail

STAMP="${UGC_WORK:?}/src/out/Default/.build-stamp"
NOTA="$UGC_WORK/src/out/Default/kiwi-next-aplicados"
ANTERIORES="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/patches/KiwiNext/anteriores"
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

# Deja en la nota todo lo que entra en la huella de los parches actuales.
anotar() {
  rm -rf "$NOTA"
  copia_ligera "$KN_UCA" "$NOTA"
}
if [[ "${1:-}" == "--anotar" ]]; then
  [[ -d "$UGC_WORK/src/out/Default" ]] || exit 0
  anotar
  echo "Anotados $(grep -c . "$NOTA/patches/series") parches aplicados en el arbol."
  exit 0
fi

DE_CERO="Hay que empezar de cero (en GitHub: Run workflow SIN continuar_run)."

# Archivos que toca un parche.
archivos() { sed -n -E 's#^(\+\+\+ b/|--- a/)([^[:space:]]+).*#\2#p' "$1" | sort -u; }

# La parte de un parche ($1) que toca un archivo ($2); nada si el parche no
# existe o no toca ese archivo.
parte() {
  if [[ -n "$1" && -f "$1" ]]; then filterdiff -p1 -i "$2" "$1"; fi
}

# Al compilar de cero, despues de los parches build.sh cambia los dominios de Google en los
# archivos de domain_sub_2.list (gstatic.com pasa a 95tat1c.qjz9zk). El arbol ya los tiene
# cambiados: la pieza de un parche ($1) que toca uno de esos archivos ($2) se cambia igual,
# para que se deje poner y quitar y el archivo quede como al compilar de cero.
SEGUNDA="$(sed 's#^\./##' "${KN_UCA:-/dev/null}/domain_sub_2.list" 2>/dev/null || true)"
REGLAS="$UGC_WORK/ungoogled-chromium/domain_regex.list"
en_segunda() { [[ -n "$SEGUNDA" ]] && grep -qxF -- "$1" <<< "$SEGUNDA"; }
cambiar_dominios() {
  en_segunda "$2" || return 0
  python3 - "$REGLAS" "$1" <<'PY'
import re, sys
reglas, pieza = sys.argv[1:3]
with open(pieza, encoding="latin-1", newline="") as f:
    cabecera, corte, cambios = f.read().partition("\n@@")  # la cabecera lleva la ruta: no se toca
for linea in filter(None, open(reglas, encoding="utf-8").read().splitlines()):
    patron, por = linea.split("#")
    cambios = re.sub(patron, por, cambios)
with open(pieza, "w", encoding="latin-1", newline="") as f:
    f.write(cabecera + corte + cambios)
PY
}

# filterdiff (paquete patchutils) separa un parche por archivo.
hay_filterdiff() {
  command -v filterdiff > /dev/null 2>&1 && return 0
  local sudo=""
  [[ "$(id -u)" == 0 ]] || sudo="sudo"
  $sudo apt-get install -y -qq patchutils > /dev/null 2>&1 || true
  command -v filterdiff > /dev/null 2>&1 || {
    echo "::error title=Arbol::Falta filterdiff (sudo apt install patchutils)."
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
  if [[ -f "$UGC_WORK/build.sh" && ! "$UGC_WORK" -ef "$KN_UCA" ]]; then
    # Servidor: build.sh corre desde la base que esta junto al arbol. Queda igual a la nueva.
    rm -rf "$UGC_WORK/patches"
    copia_ligera "$KN_UCA" "$UGC_WORK"
    [[ ! -d "$KN_UCA/kiwi-nxt" ]] || cp -a "$KN_UCA/kiwi-nxt" "$UGC_WORK/"
  fi
  anotar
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

# ---------- 1. Con que se compilo el arbol: carpeta con sus parches, flags y build.sh ----------
ANT=""
if [[ -f "$NOTA/build.sh" && "$(huella "$NOTA")" == "$TIENE" ]]; then
  ANT="$NOTA"
elif [[ -f "$UGC_WORK/build.sh" && "$(huella "$UGC_WORK")" == "$TIENE" ]]; then
  ANT="$UGC_WORK"
elif [[ -f "$NOTA/series" ]]; then
  # Nota de antes: solo los parches de Kiwi. Lo demas tiene que ser igual a lo de ahora.
  ANT="$(mktemp -d)"
  copia_ligera "$KN_UCA" "$ANT"
  # Con sus subcarpetas: la huella cuenta todos los .patch que haya. Los de antes van sueltos.
  rm -rf "$ANT/patches/KiwiNext"
  mkdir "$ANT/patches/KiwiNext"
  cp "$NOTA"/*.patch "$ANT/patches/KiwiNext/"
  cp "$NOTA/series" "$ANT/patches/series"
  if [[ "$(huella "$ANT")" != "$TIENE" ]]; then
    # Esos arboles tambien son de antes de KN_NINJA_K, que solo cambia como se llama a ninja.
    # shellcheck disable=SC2016
    sed -i 's# ${KN_NINJA_K:+-k ${KN_NINJA_K}}##' "$ANT/build.sh"
    [[ "$(huella "$ANT")" == "$TIENE" ]] || { rm -rf "$ANT"; ANT=""; }
  fi
fi

# Arboles sin nota: averiguar que parches tienen.
intentar() { # $@ = archivo elegido para cada nombre de SIN_NOTA, en orden
  local prueba i linea
  local elegidos=("$@")
  prueba="$(mktemp -d)"
  copia_ligera "$KN_UCA" "$prueba"
  rm -rf "$prueba/patches/KiwiNext"
  mkdir "$prueba/patches/KiwiNext"
  for i in "${!SIN_NOTA[@]}"; do
    cp "${elegidos[$i]}" "$prueba/patches/KiwiNext/${SIN_NOTA[$i]}"
  done
  grep -v '^KiwiNext/' "$KN_UCA/patches/series" > "$prueba/patches/series" || true
  grep '^KiwiNext/' "$KN_UCA/patches/series" | while read -r linea; do
    if grep -qxF "${linea#KiwiNext/}" < <(printf '%s\n' "${SIN_NOTA[@]}"); then echo "$linea"; fi
  done >> "$prueba/patches/series"
  if [[ "$(huella "$prueba")" == "$TIENE" ]]; then
    ANT="$prueba"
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
if [[ -z "$ANT" && ! -e "$NOTA" && -f "$ANTERIORES/sin-nota.txt" ]]; then
  mapfile -t SIN_NOTA < <(grep -v -E '^\s*(#|$)' "$ANTERIORES/sin-nota.txt")
  if combinar 0; then
    echo "Arbol sin nota: reconoci con que parches se compilo."
  fi
fi

# Parches que usa una base, en orden.
serie() { grep -v -E '^[[:space:]]*(#|$)' "$1/patches/series"; }
# Lo que build.sh ya le hizo al arbol (descarga, parches, args.gn). Lo que sigue es
# solo como llama a ninja: si cambia eso, el arbol sirve igual. Tampoco cuenta la linea con
# la que 01-preparar.sh comprueba el commit de ungoogled-chromium: no cambia lo que se baja.
preparacion() { sed -e '/^## Set compiler flags/,$d' -e '/# Kiwi NXT: commit fijo$/d' "$1/build.sh"; }
# Las flags tal como build.sh las copia en args.gn (sin la llave ni la arquitectura).
flags() { cat "$1/android_flags.gn" "$1/android_flags.release.gn"; }

# ---------- 2. Cambiar en el arbol solo lo que cambio ----------
if [[ -n "$ANT" ]] && cmp -s "$ANT/.build_config" "$KN_UCA/.build_config" &&
   cmp -s <(cat "$ANT/.gclient" 2>/dev/null) <(cat "$KN_UCA/.gclient" 2>/dev/null) &&
   cmp -s <(preparacion "$ANT") <(preparacion "$KN_UCA"); then
  # args.gn se revisa antes de tocar nada y se escribe al final.
  ARGS="$UGC_WORK/src/out/Default/args.gn"
  FLAGS_NUEVAS=""
  if ! cmp -s <(flags "$ANT") <(flags "$KN_UCA"); then
    FLAGS_NUEVAS="$(mktemp)"
    if ! python3 - "$ARGS" <(flags "$ANT") <(flags "$KN_UCA") "$FLAGS_NUEVAS" <<'PY'
import sys
args, antes, ahora = (open(a, encoding="utf-8").read() for a in sys.argv[1:4])
if args.count(antes) != 1:
    sys.exit(1)
open(sys.argv[4], "w", encoding="utf-8").write(args.replace(antes, ahora))
PY
    then
      echo "::error title=Flags::No encontre las flags anteriores en args.gn. $DE_CERO"
      exit 3
    fi
    echo "Cambian las flags: se corrige args.gn."
  fi
  mapfile -t viejos < <(serie "$ANT")
  mapfile -t nuevos < <(serie "$KN_UCA")
  hay_filterdiff
  declare -A V=() N=() DIF=() CAMBIA=() CAMBIA_BASE=() IGUAL_EN=() REHACER=()
  for n in "${viejos[@]}"; do V[$n]="$ANT/patches/$n"; done
  for n in "${nuevos[@]}"; do N[$n]="$KN_UCA/patches/$n"; done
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
        [[ "$n" == KiwiNext/* ]] || CAMBIA_BASE[$f]=1
      fi
    done
  done < <(printf '%s\n' "${viejos[@]}" "${nuevos[@]}" | awk '!visto[$0]++')
  # Si otro parche toca un archivo que cambia y su parte ahi no cambia, el orden
  # importa. En ese archivo se quitan tambien las partes que no cambian y se ponen
  # todas otra vez en el orden nuevo: queda igual que al compilar de cero. Los de la
  # base van antes que los de Kiwi: si solo cambio uno de Kiwi, no hace falta moverlos.
  for f in "${!CAMBIA[@]}"; do
    for n in ${IGUAL_EN[$f]:-}; do
      [[ "$n" == KiwiNext/* || -n "${CAMBIA_BASE[$f]:-}" ]] || continue
      REHACER[$n]+="$f "
    done
  done
  for f in "${!CAMBIA[@]}"; do
    if en_segunda "$f" && [[ ! -s "$REGLAS" ]]; then
      echo "::error title=Dominios::Falta $REGLAS para poner al dia $f. $DE_CERO"
      exit 3
    fi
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
  k=0
  deshacer() { # cada archivo vuelve a como estaba, con su fecha
    local f
    for f in "${!CAMBIA[@]}"; do
      if [[ -f "$antes/$f" ]]; then cp -p "$antes/$f" "$UGC_WORK/src/$f"; else rm -f "$UGC_WORK/src/$f"; fi
    done
  }
  for (( i=${#viejos[@]}-1; i>=0; i-- )); do
    n="${viejos[$i]}"
    for f in ${DIF[$n]:-} ${REHACER[$n]:-}; do
      k=$((k + 1))
      pieza="$trabajo/$k.patch"
      parte "${V[$n]}" "$f" > "$pieza"
      [[ -s "$pieza" ]] || continue
      cambiar_dominios "$pieza" "$f"
      if ! "${P[@]}" -R --dry-run < "$pieza" > /dev/null; then
        deshacer
        echo "::error title=Arbol::No pude quitar la version anterior de $n en $f. $DE_CERO"
        exit 3
      fi
      "${P[@]}" -R < "$pieza"
    done
  done
  for n in "${nuevos[@]}"; do
    for f in ${DIF[$n]:-} ${REHACER[$n]:-}; do
      k=$((k + 1))
      pieza="$trabajo/$k.patch"
      parte "${N[$n]}" "$f" > "$pieza"
      [[ -s "$pieza" ]] || continue
      cambiar_dominios "$pieza" "$f"
      if ! "${P[@]}" --dry-run < "$pieza" > /dev/null; then
        deshacer
        echo "::error title=Arbol::La version nueva de $n no aplica en $f. $DE_CERO"
        exit 3
      fi
      "${P[@]}" < "$pieza"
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
  [[ -z "$FLAGS_NUEVAS" ]] || cat "$FLAGS_NUEVAS" > "$ARGS"
  sellar "${cambiados[*]:-ninguno}"
  exit 0
fi

echo "::error title=Parches distintos::Este arbol se compilo con otra version de Chromium o con una preparacion distinta y no se puede poner al dia solo. $DE_CERO"
exit 3
