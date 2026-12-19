#!/usr/bin/env bash
# Empaca el arbol para el siguiente tramo (hosted-export.sh de la base), pero
# antes anota DENTRO del arbol que parches de Kiwi tiene aplicados. Con esa nota,
# kn-actualizar-arbol.sh puede poner al dia el arbol si despues cambia cualquier
# parche de Kiwi (nombre, icono, un parche nuevo) sin empezar de cero.
#
# Entradas (variables de entorno): UGC_WORK (/mnt/ugc), KN_UCA (base preparada)
set -euo pipefail

NOTA="${UGC_WORK:?}/src/out/Default/kiwi-next-aplicados"
if [[ -d "$UGC_WORK/src/out/Default" ]]; then
  rm -rf "$NOTA"
  mkdir -p "$NOTA"
  cp "${KN_UCA:?}/patches/series" "$NOTA/series"
  cp "$KN_UCA"/patches/KiwiNext/*.patch "$NOTA/"
  echo "Anotados $(find "$NOTA" -name '*.patch' | wc -l) parches de Kiwi aplicados en el arbol."
fi

bash "$KN_UCA/.github/scripts/hosted-export.sh"
