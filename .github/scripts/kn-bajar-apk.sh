#!/usr/bin/env bash
# Baja el APK de arm64 que se va a probar y deja su ruta en $GITHUB_OUTPUT (apk, origen).
# Uso: kn-bajar-apk.sh <carpeta>, con REPO, GH_TOKEN y VERSION:
#   VERSION vacia            la ultima version estable de Releases
#   VERSION=v159.0.1.2-r3    esa version
#   VERSION=22               el run #22 de "Compilar Kiwi NXT", aunque no se haya publicado
set -euo pipefail
CARPETA="${1:?Falta la carpeta}"; mkdir -p "$CARPETA"
VERSION="$(tr -d '[:space:]#' <<<"${VERSION:-}")"
falla() { echo "::error title=$1::$2"; exit 1; }
api() { gh api "repos/$REPO/$1" "${@:2}"; }

if [[ "$VERSION" =~ ^[0-9]{1,6}$ ]]; then
  id=""
  for pagina in $(seq 1 10); do
    lote="$(api "actions/workflows/compilar.yml/runs?per_page=100&page=$pagina")"
    id="$(jq -r --argjson n "$((10#$VERSION))" '[.workflow_runs[] | select(.run_number == $n) | .id][0] // empty' <<<"$lote")"
    # Un pull request tambien crea aqui corridas de Compilar, con el APK que quiera quien lo mando.
    # Run workflow solo lo puede usar quien escribe en el repositorio.
    [[ -z "$id" ]] || jq -e --argjson id "$id" --arg repo "$REPO" \
      '.workflow_runs[] | select(.id == $id) | .event == "workflow_dispatch" and .head_repository.full_name == $repo' <<<"$lote" >/dev/null \
      || falla "Run" "El run #$VERSION no se lanzo con Run workflow en este repositorio (puede venir de un pull request). No pruebo su APK."
    [[ -z "$id" ]] || break
    (( $(jq '.workflow_runs | length' <<<"$lote") == 100 )) || break
  done
  [[ -n "$id" ]] || falla "Run" "No encuentro el run #$VERSION de Compilar Kiwi NXT."
  arte="$(api "actions/runs/$id/artifacts?per_page=100" \
    | jq -c '[.artifacts[] | select(.name | test("-arm64$")) | select(.name | startswith("build-tree") | not)][0] // empty')"
  [[ -n "$arte" ]] || falla "Sin APK" "El run #$VERSION no tiene APK de arm64."
  [[ "$(jq -r .expired <<<"$arte")" == false ]] || falla "APK vencido" "El APK del run #$VERSION ya se borro (se guarda 30 dias)."
  api "actions/artifacts/$(jq -r .id <<<"$arte")/zip" > "$CARPETA/apk.zip"
  unzip -q -o "$CARPETA/apk.zip" -d "$CARPETA"; rm -f "$CARPETA/apk.zip"
  origen="run #$VERSION de Compilar Kiwi NXT, sin publicar"
else
  if [[ -z "$VERSION" ]]; then ruta="releases/latest"
  elif [[ "$VERSION" =~ ^v[0-9.]+-r[0-9]+$ ]]; then ruta="releases/tags/$VERSION"
  else falla "Version" "Escribe una etiqueta (v159.0.8154.112-r3), el numero de un run de Compilar, o dejalo vacio."
  fi
  datos="$(api "$ruta" 2>/dev/null)" || falla "Version" "No encuentro la version ${VERSION:-estable} en Releases."
  arte="$(jq -c '[.assets[] | select(.name | test("-arm64-smalldownload\\.apk$"))][0] // empty' <<<"$datos")"
  [[ -n "$arte" ]] || falla "Sin APK" "Esa version no tiene el APK -arm64-smalldownload."
  apk="$CARPETA/$(jq -r .name <<<"$arte")"
  api "releases/assets/$(jq -r .id <<<"$arte")" -H "Accept: application/octet-stream" > "$apk"
  esperado="$(jq -r '.digest // empty' <<<"$arte")"
  [[ -z "$esperado" || "$esperado" == "sha256:$(sha256sum "$apk" | cut -d' ' -f1)" ]] \
    || falla "APK incompleto" "El SHA-256 no es el que publica GitHub. Vuelve a intentarlo."
  origen="$(jq -r .tag_name <<<"$datos")"
fi
apk="$(find "$CARPETA" -type f -name '*-arm64-smalldownload.apk' | sort | head -n 1)"
[[ -n "$apk" ]] || falla "Sin APK" "No encuentro el APK -arm64-smalldownload."
echo "APK: $(basename "$apk"), de $origen"
{ echo "apk=$apk"; echo "origen=$origen"; } >> "${GITHUB_OUTPUT:-/dev/null}"
