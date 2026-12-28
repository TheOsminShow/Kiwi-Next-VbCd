#!/usr/bin/env bash
# Prueba en unos 2 minutos si los parches de Kiwi NXT entran en una
# version de la base (ungoogled-chromium-android), SIN bajar Chromium entero:
# baja solo los archivos que tocan los parches y les aplica, en orden,
# los parches de ungoogled-chromium, los de la base y los de Kiwi.
# Si config.env adelanta Chromium (KN_CHROMIUM), prueba tambien todos los de la
# base: nadie los ha compilado antes en esa version.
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
  echo "No pude preparar la base $VERSION. Si arriba no dice por que, revisa que exista esa etiqueta."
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
# El commit de la base ya lo comprobo 01-preparar.sh; falta el de ungoogled-chromium.
UCA_ES="$(git -C "$UCA" rev-parse HEAD)"
UGC_ES="$(git -C "$TMP/ugc" rev-parse HEAD)"
# shellcheck source=../config.env
UGC_FIJO="$(UCA_TAG="$VERSION"; source "$ROOT/config.env"; echo "$UGC_COMMIT")"
if [[ -z "$UGC_FIJO" ]]; then
  echo "   AVISO: config.env no tiene los commits de $VERSION: nada comprueba que sus etiquetas no se movieron."
elif [[ "$UGC_ES" != "$UGC_FIJO" ]]; then
  echo "ungoogled-chromium $UGC_TAG cambio de codigo: esperaba el commit $UGC_FIJO y llego $UGC_ES. No sigo."
  exit 1
else
  echo "   Los commits de la base y de ungoogled-chromium son los de config.env."
fi

serie() { sed -E -e 's/[[:space:]]+#.*//' -e '/^[[:space:]]*(#|$)/d' "$1"; }
mapfile -t KIWI < <(serie "$UCA/patches/series" | grep '^KiwiNext/')
mapfile -t DE_LA_BASE < <(serie "$UCA/patches/series" | grep -v '^KiwiNext/')
mapfile -t DE_UNGOOGLED < <(serie "$TMP/ugc/patches/series")
# Los que tienen que entrar: siempre los de Kiwi; con Chromium adelantado, tambien los
# de la base (sin adelanto ya los probo quien publica la base).
PROBAR=("${KIWI[@]}")
[[ -n "${uca_base:-}" ]] && PROBAR=("${DE_LA_BASE[@]}" "${KIWI[@]}")
rutas() { for p in "${PROBAR[@]}"; do sed -n -E "s#^($1) [ab]/([^[:space:]]+).*#\\2#p" "$UCA/patches/$p"; done | sort -u; }
rutas '\+\+\+|---' > "$TMP/archivos.txt"
# Archivos que no existen en Chromium porque los crea un parche.
for p in "${PROBAR[@]}"; do
  awk '/^--- \/dev\/null/ {n=1; next} n && /^\+\+\+ b\// {sub(/^\+\+\+ b\//, ""); sub(/[ \t].*/, ""); print} {n=0}' "$UCA/patches/$p"
done | sort -u > "$TMP/nuevos.txt"
mapfile -t ARCHIVOS < "$TMP/archivos.txt"

echo "== 3/5 Bajando ${#ARCHIVOS[@]} archivos de Chromium $chromium_version"
SRC="$TMP/src"
mkdir -p "$SRC"
faltan() { while read -r f; do [[ -e "$SRC/$f" ]] || echo "$f"; done < <(comm -23 "$TMP/archivos.txt" "$TMP/nuevos.txt"); }
for _ in 1 2 3; do  # si la red corta alguno, se pide otra vez
  mapfile -t PEDIR < <(faltan)
  (( ${#PEDIR[@]} )) || break
  for f in "${PEDIR[@]}"; do
    printf 'url = "https://raw.githubusercontent.com/chromium/chromium/%s/%s"\noutput = "%s/%s"\n' "$chromium_version" "$f" "$SRC" "$f"
  done > "$TMP/bajar.cfg"
  curl -fsSL --create-dirs --parallel --parallel-max 24 --retry 3 --remove-on-error -K "$TMP/bajar.cfg" 2> /dev/null || true
done
# Lo que no esta en el repositorio de Chromium puede venir de otro que se baja junto con el
# (BoringSSL, por ejemplo). Su direccion y su version exacta estan en el archivo DEPS.
curl -fsSL --retry 3 -o "$TMP/DEPS" "https://raw.githubusercontent.com/chromium/chromium/$chromium_version/DEPS" 2> /dev/null || rm -f "$TMP/DEPS"
if [[ -n "$(faltan)" && -s "$TMP/DEPS" ]]; then
  faltan | python3 "$ROOT/scripts/kn-de-otro-repo.py" "$TMP/DEPS" "$SRC" || true
fi
# La compilacion real cambia los dominios de Google en estos archivos ANTES de
# los parches de la base y de Kiwi: la prueba hace lo mismo (ver mas abajo).
( cd "$SRC" && find . -type f | sed 's#^\./##' | sort ) > "$TMP/bajados.txt"
grep -xF -f "$TMP/bajados.txt" "$TMP/ugc/domain_substitution.list" > "$TMP/dominios.txt" || true
grep -xF -f "$TMP/archivos.txt" "$UCA/domain_sub_2.list" 2>/dev/null \
  | sed 's#^#   OJO: #; s#$# pasa por la segunda sustitucion de dominios (despues de los parches).#' || true

aplicar_filtrado() { # $1 parche: aplica solo la parte que toca nuestros archivos
  local parte="$TMP/parte.diff" salida
  filterdiff -p1 -I "$TMP/archivos.txt" "$1" > "$parte"
  [[ -s "$parte" ]] || return 0
  salida="$(patch -p1 --batch --ignore-whitespace --no-backup-if-mismatch --forward -d "$SRC" < "$parte" 2>&1)" \
    || echo "   (aviso: $(basename "$1") no entro completo; la base tampoco compilaria: $(grep -m1 'FAILED --\|find file\|Reversed' <<<"$salida"))"
}
for p in "${DE_UNGOOGLED[@]}"; do aplicar_filtrado "$TMP/ugc/patches/$p"; done
faltan | sed "s#^#   (no existe en Chromium $chromium_version: #; s#\$#)#"
if [[ -s "$TMP/dominios.txt" ]]; then
  echo "   sustitucion de dominios de ungoogled-chromium en $(wc -l < "$TMP/dominios.txt") archivo(s), como en la compilacion"
  python3 "$TMP/ugc/utils/domain_substitution.py" apply -r "$TMP/ugc/domain_regex.list" \
    -f "$TMP/dominios.txt" -c "$TMP/domsub.tar.gz" "$SRC" 2>&1 \
    | grep -v '^INFO: Path has no substitutions' || true
fi

FALLAN=0
probar() { # $@ parches de patches/ que tienen que entrar
  local p salida
  for p in "$@"; do
    if salida="$(patch -p1 --batch --ignore-whitespace --no-backup-if-mismatch --forward -d "$SRC" < "$UCA/patches/$p" 2>&1)"; then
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
}
if [[ -n "${uca_base:-}" ]]; then
  echo "== 4/5 Parches de la base (${#DE_LA_BASE[@]}) y de Kiwi NXT (${#KIWI[@]})"
  probar "${DE_LA_BASE[@]}"
else
  for p in "${DE_LA_BASE[@]}"; do aplicar_filtrado "$UCA/patches/$p"; done
  echo "== 4/5 Parches de Kiwi NXT (${#KIWI[@]})"
fi
probar "${KIWI[@]}"

# El perfil de velocidad (flags/kiwi-next-arm64.gn) llega con la descarga de Chromium.
# Si una version nueva lo cambia de lugar, se sabe aqui y no despues de bajar todo.
if [[ "$KN_ARCH" == "arm64" ]]; then
  if [[ ! -s "$TMP/DEPS" ]]; then
    echo "   AVISO: no pude revisar si Chromium $chromium_version trae el perfil de velocidad."
  elif grep -qF "'src/chrome/android/orderfiles/arm64': {" "$TMP/DEPS"; then
    echo "   OK             perfil de velocidad de Google (lo trae Chromium $chromium_version)"
  else
    echo "   NO ESTA        perfil de velocidad de Google: Chromium $chromium_version ya no lo trae en chrome/android/orderfiles/arm64."
    echo "                    Corrige las rutas de flags/kiwi-next-arm64.gn"
    FALTA_PERFIL=1
  fi
fi

echo
CUALES="de Kiwi"
[[ -n "${uca_base:-}" ]] && CUALES="de la base y de Kiwi"
if (( FALLAN > 0 )); then
  echo "RESULTADO: $FALLAN parche(s) $CUALES no entran en Chromium $chromium_version (base $VERSION). Hay que adaptarlos antes de compilar."
  exit 1
fi
if [[ -n "${FALTA_PERFIL:-}" ]]; then
  echo "RESULTADO: los parches entran en Chromium $chromium_version, pero falta el perfil de velocidad. Corrigelo antes de compilar."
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
  echo "RESULTADO: los parches entran en Chromium $chromium_version, pero un CSS no pasa el revisor de Chromium. Arreglalo antes de compilar."
  exit 1
fi
(( rc_css != 0 )) && echo "AVISO: no pude revisar el estilo de los CSS (salida $rc_css, ver arriba). La compilacion lo revisara igual."
echo "RESULTADO: todos los parches $CUALES entran en Chromium $chromium_version (base $VERSION)."
if [[ -n "$APLICAR" && "$VERSION" != "$UCA_TAG" ]]; then
  sed -i -E "s#^UCA_TAG=\"\\\$\\{UCA_TAG:-[^}]*\\}\"#UCA_TAG=\"\\\${UCA_TAG:-$VERSION}\"#" "$ROOT/config.env"
  grep -q "UCA_TAG:-$VERSION}" "$ROOT/config.env" && echo "config.env ahora usa $VERSION."
  if [[ -z "$UGC_FIJO" ]]; then
    sed -i "s#^  \*) *UCA_COMMIT=\"\"; .*#  $VERSION) UCA_COMMIT=\"$UCA_ES\"; UGC_COMMIT=\"$UGC_ES\" ;;\n&#" "$ROOT/config.env"
    grep -qF "$VERSION) UCA_COMMIT=\"$UCA_ES\"" "$ROOT/config.env" \
      && echo "Sus commits quedaron fijos en config.env." \
      || echo "AVISO: no pude anotar los commits de $VERSION en config.env. Agregalos a mano."
  fi
elif [[ "$VERSION" != "$UCA_TAG" ]]; then
  echo "Para usarla siempre: ./scripts/06-probar-version.sh $VERSION --aplicar"
fi
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "uca_tag=$VERSION" >> "$GITHUB_OUTPUT"
fi
