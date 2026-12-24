#!/usr/bin/env bash
# Empaca el arbol para el siguiente tramo (hosted-export.sh de la base), pero
# antes anota DENTRO del arbol con que parches y flags se compilo. Con esa nota,
# scripts/kn-actualizar-arbol.sh puede poner al dia el arbol si despues cambia
# cualquiera (un arreglo, el icono, un parche nuevo) sin empezar de cero.
#
# Entradas (variables de entorno): UGC_WORK (/mnt/ugc), KN_UCA (base preparada)
set -euo pipefail

bash "$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/scripts/kn-actualizar-arbol.sh" --anotar

bash "${KN_UCA:?}/.github/scripts/hosted-export.sh"
