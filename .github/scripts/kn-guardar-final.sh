#!/usr/bin/env bash
# Cuando la compilacion termina, guarda tambien el arbol terminado si alcanza el
# tiempo: asi un cambio chico se compila con continuar_run sin repetir el ultimo tramo.
#
# El trabajo se corta a los 350 min. Empacar y subir el arbol tarda unos 11 min
# (medido en el run #8: 5 a 7 empacar, 1 a 4 subir), asi que se intenta hasta el
# minuto 320. Antes el limite era 270 y el run #8 llego a 274: no guardo su arbol y
# el run #9 repitio el tramo 3 entero (docs/INFORME.md 10.35).
#
# Entradas (variables de entorno):
#   KN_INICIO      hora en que empezo el tramo (segundos)
#   KN_LIMITE_MIN  minuto maximo para empezar a guardar (320)
#   KN_EMPACAR     comando que empaca (kn-empacar.sh; las pruebas ponen otro)
# Salida: guardado=si en GITHUB_OUTPUT cuando dejo build-tree.tar.zst listo.
set -euo pipefail
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIMITE="${KN_LIMITE_MIN:-320}"
usados=$(( ($(date +%s) - ${KN_INICIO:?falta KN_INICIO}) / 60 ))
if (( usados > LIMITE )); then
  echo "Van $usados min de 350: no alcanza para guardar el arbol. El APK ya esta guardado."
  exit 0
fi
echo "Van $usados min de 350: guardo el arbol terminado."
bash "${KN_EMPACAR:-$AQUI/kn-empacar.sh}"
echo "guardado=si" >> "${GITHUB_OUTPUT:-/dev/null}"
