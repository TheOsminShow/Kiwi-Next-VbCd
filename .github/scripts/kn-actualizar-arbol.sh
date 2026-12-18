#!/usr/bin/env bash
# Pone al dia un arbol guardado cuando se corrigio UN parche de Kiwi Next, para
# continuar la compilacion (continuar_run) sin empezar de cero.
#
# build.sh --resume rechaza un arbol si cambio cualquier parche (compara una
# "huella"). Si el arbol se compilo con una version anterior de un parche que
# esta en patches/KiwiNext/anteriores/<nombre>.vN.patch, este script quita esa
# version del codigo, aplica la nueva y actualiza la huella. Ninja recompila
# solo lo que cambio. Si no reconoce la huella, no toca nada.
#
# Entradas (variables de entorno):
#   UGC_WORK   arbol recuperado (/mnt/ugc)
#   KN_UCA     base preparada con los parches actuales
set -euo pipefail

STAMP="${UGC_WORK:?}/src/out/Default/.build-stamp"
ANTERIORES="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/patches/KiwiNext/anteriores"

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

shopt -s nullglob
for vieja in "$ANTERIORES"/*.v[0-9]*.patch; do
  nombre="$(basename "$vieja")"
  nombre="${nombre%.v[0-9]*.patch}.patch"
  nueva="$KN_UCA/patches/KiwiNext/$nombre"
  [[ -f "$nueva" ]] || continue

  prueba="$(mktemp -d)"
  cp -a "$KN_UCA/." "$prueba/"
  cp "$vieja" "$prueba/patches/KiwiNext/$nombre"
  ANTES="$(huella "$prueba")"
  rm -rf "$prueba"
  [[ "$ANTES" == "$TIENE" ]] || continue

  echo "El arbol se compilo con $(basename "$vieja"). Lo cambio por la version actual de $nombre."
  P=(patch -p1 --ignore-whitespace --no-backup-if-mismatch -s -d "$UGC_WORK/src")
  "${P[@]}" -R --dry-run < "$vieja" || { echo "::error title=Arbol::No pude quitar la version anterior de $nombre."; exit 1; }
  "${P[@]}" -R < "$vieja"
  if ! "${P[@]}" --dry-run < "$nueva"; then
    "${P[@]}" < "$vieja"
    echo "::error title=Arbol::La version nueva de $nombre no aplica sobre el arbol. Hay que empezar de cero (sin continuar_run)."
    exit 1
  fi
  "${P[@]}" < "$nueva"
  sed -i "s/^fingerprint .*/fingerprint $QUIERE/" "$STAMP"
  printf 'session    %s  kiwi-next: %s puesto al dia en el arbol\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$nombre" >> "$STAMP"
  echo "Listo: ninja recompila solo lo que cambio."
  exit 0
done

echo "::error title=Parches distintos::Este arbol se compilo con otros parches y no se puede poner al dia solo. Corre Run workflow SIN continuar_run para empezar de cero."
exit 1
