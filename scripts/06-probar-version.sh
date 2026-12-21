#!/usr/bin/env bash
# Prueba en 1 o 2 minutos si los parches de Kiwi NXT entran en una
# version de la base (ungoogled-chromium-android), SIN bajar Chromium entero:
# baja solo los archivos que tocan los parches de Kiwi y les aplica, en orden,
# los parches de ungoogled-chromium, los de la base y los de Kiwi.
#
# Uso:
#   ./scripts/06-probar-version.sh                 # la version de config.env
#   ./scripts/06-probar-version.sh ultima          # la mas nueva publicada
#   ./scripts/06-probar-version.sh 159.0.8154.58-1 # una version concreta
#   ./scripts/06-probar-version.sh ultima --aplicar   # si entra, la deja en config.env
#
# Lo usa tambien el workflow de GitHub antes de compilar (trabajo "revisar").
# Necesita: git, curl, patch y filterdiff (paquete patchutils).
# UCA_TAG se cambia solo dentro de la prueba (subshell): es a proposito.
# shellcheck disable=SC2030,SC2031
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$ROOT/config.env"

PEDIDA="${1:-}"
APLICAR=""
[[ "${2:-}" == "--aplicar" || "${1:-}" == "--aplicar" ]] && APLICAR=1
[[ "$PEDIDA" == "--aplicar" ]] && PEDIDA=""

ultima() {
  git ls-remote --tags "$UCA_REPO" | awk -F/ '{print $3}' | grep -v '\^{}' \
    | grep -E '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+-[0-9]+$' | sort -V | tail -1
}
case "$PEDIDA" in
  "")     VERSION="$UCA_TAG" ;;
  ultima) VERSION="$(ultima)" ;;
  *)      VERSION="$PEDIDA" ;;
esac
[[ -n "$VERSION" ]] || { echo "No pude saber cual es la version mas nueva de la base."; exit 1; }
echo "Base actual en config.env: $UCA_TAG"
echo "Version a probar:          $VERSION"

if ! command -v filterdiff >/dev/null 2>&1; then
  if command -v apt-get >/dev/null 2>&1 && { (( EUID == 0 )) || sudo -n true 2>/dev/null; }; then
    SUDO=""; (( EUID == 0 )) || SUDO="sudo"
    $SUDO apt-get install -y -qq patchutils >/dev/null 2>&1 || true
  fi
  command -v filterdiff >/dev/null 2>&1 || { echo "Falta filterdiff: sudo apt install patchutils"; exit 1; }
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "== 1/5 Base $VERSION con la capa Kiwi"
if ! ( export UCA_TAG="$VERSION" KN_WORKDIR="$TMP/w" KN_TODO_EN_UNO=1
       bash "$ROOT/scripts/01-preparar.sh" > "$TMP/preparar.log" 2>&1 ); then
  tail -5 "$TMP/preparar.log"
  echo "No pude preparar la base $VERSION (existe ese tag?)."
  exit 1
fi
UCA="$TMP/w/uca"
# shellcheck disable=SC1091
source "$UCA/.build_config"
# shellcheck disable=SC2154
UGC_TAG="${ungoogled_chromium_version}-${ungoogled_chromium_revision}"
# shellcheck disable=SC2154
echo "   Chromium $chromium_version, ungoogled-chromium $UGC_TAG"

echo "== 2/5 Parches de ungoogled-chromium $UGC_TAG"
git clone -q --depth 1 --branch "$UGC_TAG" https://github.com/ungoogled-software/ungoogled-chromium.git "$TMP/ugc" 2>/dev/null \
  || { echo "No encuentro ungoogled-chromium $UGC_TAG"; exit 1; }

mapfile -t KIWI < <(grep '^KiwiNext/' "$UCA/patches/series")
mapfile -t ARCHIVOS < <(for p in "${KIWI[@]}"; do sed -n -E 's#^\+\+\+ b/([^[:space:]]+).*#\1#p' "$UCA/patches/$p"; done | sort -u)

echo "== 3/5 Bajando ${#ARCHIVOS[@]} archivos de Chromium $chromium_version"
SRC="$TMP/src"
mkdir -p "$SRC"
for f in "${ARCHIVOS[@]}"; do
  mkdir -p "$SRC/$(dirname "$f")"
  if ! curl -fsSL --retry 3 -o "$SRC/$f" 2>/dev/null "https://raw.githubusercontent.com/chromium/chromium/$chromium_version/$f"; then
    rm -f "$SRC/$f"
    echo "   (no existe en Chromium $chromium_version: $f; si un parche lo crea, esta bien)"
  fi
  # La compilacion real cambia los dominios de Google en estos archivos ANTES de
  # los parches de la base y de Kiwi: la prueba hace lo mismo (ver mas abajo).
  if [[ -f "$SRC/$f" ]] && grep -qxF "$f" "$TMP/ugc/domain_substitution.list" 2>/dev/null; then
    echo "$f" >> "$TMP/dominios.txt"
  fi
  if grep -qxF "$f" "$UCA/domain_sub_2.list" 2>/dev/null; then
    echo "   OJO: $f pasa por la segunda sustitucion de dominios (despues de los parches)."
  fi
done

aplicar_filtrado() { # $1 parche: aplica solo la parte que toca nuestros archivos
  local f parte="$TMP/parte.diff"
  for f in "${ARCHIVOS[@]}"; do
    filterdiff -p1 -i "$f" "$1" > "$parte"
    [[ -s "$parte" ]] || continue
    if ! patch -p1 --ignore-whitespace --no-backup-if-mismatch --forward -s -d "$SRC" < "$parte" > /dev/null; then
      echo "   (aviso: $(basename "$1") no entro en $f; la base tampoco compilaria)"
    fi
  done
}
grep -v -E '^\s*(#|$)' "$TMP/ugc/patches/series" | while read -r p; do aplicar_filtrado "$TMP/ugc/patches/$p"; done
if [[ -s "$TMP/dominios.txt" ]]; then
  echo "   sustitucion de dominios de ungoogled-chromium en $(wc -l < "$TMP/dominios.txt") archivo(s), como en la compilacion"
  python3 "$TMP/ugc/utils/domain_substitution.py" apply -r "$TMP/ugc/domain_regex.list" \
    -f "$TMP/dominios.txt" -c "$TMP/domsub.tar.gz" "$SRC" > /dev/null
fi
grep -v -E '^\s*(#|$)' "$UCA/patches/series" | grep -v '^KiwiNext/' | while read -r p; do aplicar_filtrado "$UCA/patches/$p"; done

echo "== 4/5 Parches de Kiwi NXT"
FALLAN=0
for p in "${KIWI[@]}"; do
  if salida="$(patch -p1 --ignore-whitespace --no-backup-if-mismatch --forward -d "$SRC" < "$UCA/patches/$p" 2>&1)"; then
    if grep -q 'with fuzz' <<<"$salida"; then
      echo "   OK con ajuste  $p   (entra, pero conviene revisarlo: el codigo cambio cerca)"
    else
      echo "   OK             $p"
    fi
  else
    echo "   NO ENTRA       $p"
    grep -E 'FAILED|can.t find|No file|Reversed' <<<"$salida" | head -5 | while read -r l; do echo "                    $l"; done
    FALLAN=$((FALLAN+1))
  fi
done

echo
if (( FALLAN > 0 )); then
  echo "RESULTADO: $FALLAN parche(s) de Kiwi no entran en $VERSION. Hay que adaptarlos antes de compilar esa version."
  exit 1
fi

# Los CSS que tocan los parches pasan por el mismo revisor de estilo que usa la
# compilacion (lint_css). Si no se puede revisar (sin node o sin red), solo avisa.
echo "== 5/5 Revisor de estilo de CSS de Chromium"
mapfile -t CSS < <(printf '%s\n' "${ARCHIVOS[@]}" | grep '\.css$' || true)
rc_css=0
bash "$ROOT/scripts/10-revisar-css.sh" "$SRC" "$chromium_version" "${CSS[@]}" || rc_css=$?
echo
if (( rc_css == 1 )); then
  echo "RESULTADO: los parches entran en $VERSION, pero un CSS no pasa el revisor de Chromium. Arreglalo antes de compilar."
  exit 1
fi
(( rc_css != 0 )) && echo "AVISO: no pude revisar el estilo de los CSS (salida $rc_css, ver arriba). La compilacion lo revisara igual."
echo "RESULTADO: todos los parches de Kiwi entran en $VERSION."
if [[ -n "$APLICAR" && "$VERSION" != "$UCA_TAG" ]]; then
  sed -i -E "s#^UCA_TAG=\"\\\$\\{UCA_TAG:-[^}]*\\}\"#UCA_TAG=\"\\\${UCA_TAG:-$VERSION}\"#" "$ROOT/config.env"
  grep -q "UCA_TAG:-$VERSION}" "$ROOT/config.env" && echo "config.env ahora usa $VERSION."
elif [[ "$VERSION" != "$UCA_TAG" ]]; then
  echo "Para usarla siempre: ./scripts/06-probar-version.sh $VERSION --aplicar"
fi
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "uca_tag=$VERSION" >> "$GITHUB_OUTPUT"
fi
