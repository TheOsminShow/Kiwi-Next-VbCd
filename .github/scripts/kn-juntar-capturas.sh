#!/usr/bin/env bash
# Junta lo que dejaron 11-probar-apk.sh y 12-capturas.py en una carpeta lista para bajar.
# Uso: kn-juntar-capturas.sh <carpeta del 11> <carpeta del 12> <salida>
#
# Tambien deja las imagenes dentro del registro del run, en texto (base64). Un agente que trabaja en
# la nube puede leer el registro, pero no bajar los archivos adjuntos. Para sacarlas de ahi:
#   sed -n '/CAPTURAS-INICIO/,/CAPTURAS-FIN/p' registro.txt | sed '1d;$d' | awk '{print $NF}' | base64 -d | tar -x
set -euo pipefail
ABRIR="$1"; CAPTURAS="$2"; SALIDA="$3"
mkdir -p "$SALIDA" "$CAPTURAS"
[[ ! -f "$ABRIR/informe.txt" ]] || cp "$ABRIR/informe.txt" "$SALIDA/"
for t in "$CAPTURAS"/{capturas,reaperturas,cierre*}.txt; do [[ ! -f "$t" ]] || cp "$t" "$SALIDA/"; done
if grep -q '^FALLA' "$ABRIR/informe.txt" 2>/dev/null; then cp "$ABRIR"/*-logcat.txt "$ABRIR"/*-cierres.txt "$SALIDA/" 2>/dev/null || true; fi

en_orden() { find "$1" -maxdepth 1 -name "$2" -printf '%T@ %p\n' 2>/dev/null | sort -n | cut -d' ' -f2-; }   # como se tomaron
mapfile -t fotos < <(en_orden "$CAPTURAS" '*.png')
(( ${#fotos[@]} )) || mapfile -t fotos < <(en_orden "$ABRIR" '*-pantalla.png')   # si no hubo capturas, las de la apertura
for f in ${fotos[@]+"${fotos[@]}"}; do cwebp -quiet -q 85 "$f" -o "$SALIDA/$(basename "$f" .png).webp"; done
if (( ${#fotos[@]} )); then
  montage "${fotos[@]}" -resize 360x -tile 6x -geometry +10+10 -background '#dfe5ea' "$SALIDA/todas.png"
  cwebp -quiet -q 80 "$SALIDA/todas.png" -o "$SALIDA/todas.webp"; rm -f "$SALIDA/todas.png"
fi

{
  echo "## Capturas de Kiwi NXT"
  echo
  echo "APK: ${ORIGEN:-no se sabe}. Bajalas abajo, en **Artifacts**: \`todas.webp\` las trae juntas."
  echo
  echo '```'
  for t in "$SALIDA"/{informe,capturas,reaperturas}.txt; do [[ ! -f "$t" ]] || cat "$t"; done
  echo '```'
} >> "${GITHUB_STEP_SUMMARY:-/dev/null}"

echo "::group::Las mismas imagenes en texto, para un agente"
echo "CAPTURAS-INICIO"
(cd "$SALIDA" && find . -type f \( -name '*.webp' -o -name '*.txt' \) ! -name '*-logcat.txt' -print0 | sort -z | tar -c --null -T - | base64 -w 8000)
echo "CAPTURAS-FIN"
echo "::endgroup::"
