#!/usr/bin/env bash
# Anota en config.env los 2 commits de una version de la base: el de
# ungoogled-chromium-android y el del ungoogled-chromium que usa. Sin ellos no se
# prepara (scripts/01-preparar.sh).
#
# No corre nada de lo que baja: lee los commits de las etiquetas y, como texto, el
# archivo .build_config. Asi puedes mirar que trae una version ANTES de que sus programas
# corran en tu PC (06-probar-version.sh) o donde se compila.
#
# Uso:
#   ./scripts/13-anotar-base.sh ultima            # la mas nueva publicada: solo la muestra
#   ./scripts/13-anotar-base.sh 159.0.8154.58-1   # una version concreta
#   ./scripts/13-anotar-base.sh ultima --anotar   # ademas la agrega a config.env
#
# Lo usa tambien el trabajo "revisar" de compilar.yml: deja en GITHUB_OUTPUT la version
# (uca_tag) y si esta anotada (base_anotada=si/no).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$ROOT/config.env"
UGC_REPO="https://github.com/ungoogled-software/ungoogled-chromium.git"
ES_VERSION='^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+-[0-9]+$'

PEDIDA="${1:-}"
ANOTAR=""
[[ "${2:-}" == "--anotar" || "$PEDIDA" == "--anotar" ]] && ANOTAR=1
[[ "$PEDIDA" == "--anotar" ]] && PEDIDA=""
case "$PEDIDA" in
  "")     VERSION="$UCA_TAG" ;;
  ultima) VERSION="$(git ls-remote --tags "$UCA_REPO" | awk -F/ '{print $3}' | grep -E "$ES_VERSION" | sort -V | tail -1 || true)" ;;
  *)      VERSION="$PEDIDA" ;;
esac
[[ -n "$VERSION" ]] || { echo "No pude saber cual es la version mas nueva de la base."; exit 1; }
[[ "$VERSION" =~ $ES_VERSION ]] || { echo "'$VERSION' no es una version de la base. Escribe ultima, o una como 158.0.8127.88-1."; exit 1; }

terminar() {  # si/no: esta anotada
  [[ -z "${GITHUB_OUTPUT:-}" ]] || printf 'uca_tag=%s\nbase_anotada=%s\n' "$VERSION" "$1" >> "$GITHUB_OUTPUT"
  exit 0
}

# Los de la version que usa hoy config.env, para enlazar lo que cambia. Despues, los de la pedida.
DE_UCA="$UCA_COMMIT" DE_UGC="$UGC_COMMIT"
UCA_TAG="$VERSION"
# shellcheck source=../config.env
source "$ROOT/config.env"
if [[ -n "$UCA_COMMIT" && -n "$UGC_COMMIT" ]]; then
  echo "La base $VERSION ya esta anotada en config.env:"
  echo "   ungoogled-chromium-android $UCA_COMMIT"
  echo "   ungoogled-chromium         $UGC_COMMIT"
  terminar si
fi
if grep -qE "^ *${VERSION//./\\.}\) *UCA_COMMIT=" "$ROOT/config.env"; then
  echo "config.env ya tiene una linea para $VERSION y le falta un commit. Corrigela o borrala, y corre esto otra vez."; exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
# Solo los objetos de git: sin sacar los archivos a una carpeta no hay nada que se pueda correr.
git init -q --bare "$TMP/uca"
git -C "$TMP/uca" fetch -q --depth 1 --no-tags "$UCA_REPO" "refs/tags/$VERSION" \
  || { echo "No pude bajar la version $VERSION de la base. Revisa que exista esa etiqueta."; exit 1; }
UCA_ES="$(git -C "$TMP/uca" rev-parse 'FETCH_HEAD^{commit}')"

UGC_TAG="$KN_UGC"
if [[ -z "$UGC_TAG" ]]; then
  git -C "$TMP/uca" cat-file blob "$UCA_ES:.build_config" > "$TMP/build_config" || { echo "La base $VERSION no trae .build_config."; exit 1; }
  valor() { tr -d '\0' < "$TMP/build_config" | sed -n "s/^$1=\([0-9.]*\)\$/\1/p"; }
  UGC_TAG="$(valor ungoogled_chromium_version)-$(valor ungoogled_chromium_revision)"
fi
[[ "$UGC_TAG" =~ $ES_VERSION ]] || { echo "No entiendo que ungoogled-chromium pide la base $VERSION (cambio su .build_config)."; exit 1; }
# Una etiqueta anotada sale 2 veces: la segunda (^{}) es la que lleva al commit.
UGC_ES="$(git ls-remote "$UGC_REPO" "refs/tags/$UGC_TAG" "refs/tags/$UGC_TAG^{}" | awk '{print $1}' | tail -n 1)"
[[ "$UGC_ES" =~ ^[0-9a-f]{40}$ ]] || { echo "No encuentro ungoogled-chromium $UGC_TAG."; exit 1; }

echo "La base $VERSION no esta anotada en config.env. Sus commits:"
echo "   ungoogled-chromium-android $UCA_ES"
echo "   ungoogled-chromium         $UGC_ES   ($UGC_TAG)"
echo "Lo que cambia desde la base de hoy:"
enlace() { echo "   ${1%.git}/$([[ -n "$2" && "$2" != "$3" ]] && echo "compare/$2...$3" || echo "commit/$3")"; }
enlace "$UCA_REPO" "$DE_UCA" "$UCA_ES"
enlace "$UGC_REPO" "$DE_UGC" "$UGC_ES"

LINEA="  $VERSION) UCA_COMMIT=\"$UCA_ES\"; UGC_COMMIT=\"$UGC_ES\" ;;"
if [[ -z "$ANOTAR" ]]; then
  echo "Para anotarla: ./scripts/13-anotar-base.sh $VERSION --anotar"
  echo "O agrega esta linea a config.env, justo encima de la que dice *) UCA_COMMIT:"
  echo "$LINEA"
  terminar no
fi
sed -i "s#^  \*) *UCA_COMMIT=\"\"; .*#$LINEA\n&#" "$ROOT/config.env"
grep -qxF "$LINEA" "$ROOT/config.env" \
  || { echo "No pude anotarla en config.env. Agrega esta linea a mano:"; echo "$LINEA"; exit 1; }
echo "Anotada en config.env. Mira esos 2 enlaces ANTES de subirlo o de correr 06-probar-version.sh:"
echo "a partir de ahi corren sus programas. Si algo no te cuadra, borra la linea."
terminar si
