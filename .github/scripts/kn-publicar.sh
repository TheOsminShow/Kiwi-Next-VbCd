#!/usr/bin/env bash
# Publica en Releases un APK que ya probaste: el de un run de "Compilar Kiwi NXT" o el
# que compilaste en un servidor rentado y subiste a un borrador de release (RUN=upcloud).
# Lo corre .github/workflows/publicar.yml. Antes de publicar revisa que:
#   1. el run sea de compilar.yml, se haya lanzado con Run workflow en este repositorio, ya
#      haya terminado y su APK siga guardado; o que haya un solo borrador con APK, bien
#      subido y sin nada mas adentro (como la llave);
#   2. el APK no sea de prueba (SIN-LLAVE), no este danado y pase la firma de Android;
#   3. la firma sea la de tu llave (secretos KEYSTORE_B64 y KEYSTORE_PASS) y la misma
#      de la release anterior: si cambia, nadie podria actualizar encima;
#   4. esos mismos APK no esten publicados ya.
# Las notas son para quien instala: van primero en ingles y luego en espanol, y no llevan
# el numero del run ni donde se compilo.
# Si algo no cuadra no publica nada y dice por que en el resumen del run.
#
# Entradas (variables de entorno):
#   RUN             el run: su numero (#6), lo que sale despues de /runs/ o la direccion;
#                   "upcloud" (o "servidor", "borrador") = los APK del borrador
#   COMMIT          solo con el borrador: commit del que salio el APK. Vacio = el ultimo
#                   de la rama principal que cambio lo que se compila
#   NOTAS_INGLES    texto opcional para la release, en ingles
#   NOTAS           el mismo texto en espanol
#   PRUEBA          "true" = marcarla como pre-release (version de prueba)
#   KEYSTORE_B64, KEYSTORE_PASS   los mismos secretos que usa compilar.yml
#   GH_TOKEN, GITHUB_REPOSITORY, GITHUB_SERVER_URL, RUNNER_TEMP   los pone GitHub Actions
#   KN_NO_PUBLICAR  "1" = revisar todo y armar las notas sin publicar (para probar)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=../../config.env
source "$ROOT/config.env"

REPO="${GITHUB_REPOSITORY:?falta GITHUB_REPOSITORY}"
SERVER="${GITHUB_SERVER_URL:-https://github.com}"
RESUMEN="${GITHUB_STEP_SUMMARY:-/dev/null}"
TRABAJO="$(mktemp -d "${RUNNER_TEMP:-/tmp}/publicar.XXXXXX")"
trap 'rm -rf "$TRABAJO"' EXIT

falla() {  # titulo, mensaje
  echo "::error title=$1::$2"
  { echo "## No se publico nada"; echo; echo "**$1.** $2"; } >> "$RESUMEN"
  exit 1
}
aviso() { echo "::warning title=$1::$2"; }
# Los runners traen apksigner y aapt2 en el SDK de Android, pero no en el PATH.
herramienta() {  # nombre -> ruta (vacio si no esta)
  local sdk ruta
  for sdk in "${ANDROID_HOME:-}" "${ANDROID_SDK_ROOT:-}" /usr/local/lib/android/sdk; do
    [[ -n "$sdk" && -d "$sdk/build-tools" ]] || continue
    ruta="$(find "$sdk/build-tools" -maxdepth 2 -name "$1" -type f 2>/dev/null | sort -V | tail -n 1)"
    [[ -z "$ruta" ]] || { echo "$ruta"; return; }
  done
  command -v "$1" || true
}

# --- 1. El run ---------------------------------------------------------------
entrada="$(printf '%s' "${RUN:-}" | tr -d '[:space:]')"
entrada="${entrada#\#}"
MODO=run
case "${entrada,,}" in upcloud|servidor|borrador) MODO=borrador ;; esac

buscar_run() {
  [[ "$entrada" =~ /runs/([0-9]+) ]] && entrada="${BASH_REMATCH[1]}"
  [[ "$entrada" =~ ^[0-9]+$ ]] \
    || falla "Run" "Escribe el numero del run (por ejemplo 6), lo que sale despues de /runs/ en su direccion, o la direccion completa. Para un APK de UpCloud escribe upcloud."

  FLUJO=".github/workflows/compilar.yml"
  if (( ${#entrada} <= 6 )); then
    # Numero corto: es el #N que muestra la lista de Actions. Se busca su id.
    numero=$((10#$entrada))
    RUN_ID=""
    for pagina in $(seq 1 20); do
      lote="$(gh api "repos/$REPO/actions/workflows/compilar.yml/runs?per_page=100&page=$pagina")"
      RUN_ID="$(jq -r --argjson n "$numero" '[.workflow_runs[] | select(.run_number == $n) | .id][0] // empty' <<<"$lote")"
      [[ -n "$RUN_ID" ]] && break
      (( $(jq '.workflow_runs | length' <<<"$lote") == 100 )) || break
    done
    [[ -n "$RUN_ID" ]] || falla "Run" "No encuentro el run #$numero de Compilar Kiwi NXT."
  else
    RUN_ID="$entrada"
  fi

  datos="$(gh api "repos/$REPO/actions/runs/$RUN_ID" 2>/dev/null)" \
    || falla "Run" "No encuentro el run $RUN_ID en este repositorio."
  ruta="$(jq -r '.path // ""' <<<"$datos")"
  [[ "${ruta%%@*}" == "$FLUJO" ]] \
    || falla "Run" "El run $RUN_ID no es de Compilar Kiwi NXT."
  # La ruta no basta: un pull request puede cambiar su copia de compilar.yml y crear aqui un
  # run con el APK que quiera. Run workflow solo lo puede usar quien escribe en el repositorio.
  jq -e --arg repo "$REPO" '.event == "workflow_dispatch" and .head_repository.full_name == $repo' <<<"$datos" >/dev/null \
    || falla "Run" "El run $RUN_ID no se lanzo con Run workflow en este repositorio (puede venir de un pull request). No publico su APK."
  [[ "$(jq -r .status <<<"$datos")" == "completed" ]] \
    || falla "Run" "El run todavia no termina. Espera a que acabe y vuelve a intentarlo."
  NUMERO="$(jq -r .run_number <<<"$datos")"
  SHA="$(jq -r .head_sha <<<"$datos")"
  conclusion="$(jq -r '.conclusion // ""' <<<"$datos")"
  [[ "$conclusion" == "success" ]] \
    || aviso "Run" "El run #$NUMERO termino como '$conclusion'. Sigo porque lo que cuenta es el APK, y lo reviso abajo."
  echo "Run #$NUMERO (id $RUN_ID), commit ${SHA:0:7}"
  ORIGEN="del run #$NUMERO"
  OTRA_VEZ="Compila con tu llave y publica ese run."
}
[[ "$MODO" == borrador ]] || buscar_run

releases="$(gh api "repos/$REPO/releases?per_page=100")"

# --- 2. El APK ---------------------------------------------------------------
mkdir "$TRABAJO/apk"

sin_publicar() {  # apk, sha256
  local ya
  ya="$(jq -r --arg d "sha256:$2" \
    '[.[] | select(.draft | not) | select(any((.assets // [])[]; .digest == $d)) | .tag_name][0] // empty' <<<"$releases")"
  [[ -z "$ya" ]] || falla "Ya publicado" "$(basename "$1") ya esta en la release $ya."
}

bajar_de_run() {
  local a
  arts="$(gh api "repos/$REPO/actions/runs/$RUN_ID/artifacts?per_page=100")"
  apk_arts="$(jq -c '[.artifacts[] | select(.name | test("-(arm64|arm)$")) | select(.name | startswith("build-tree") | not)]' <<<"$arts")"
  cuantos="$(jq 'length' <<<"$apk_arts")"
  (( cuantos > 0 )) \
    || falla "Sin APK" "El run #$NUMERO no tiene APK. Si su Resumen dice que falta compilar, siguelo con continuar_run y publica el run que termine."
  (( cuantos == 1 )) || falla "Varios APK" "El run #$NUMERO tiene $cuantos APK y espero uno."
  [[ "$(jq -r '.[0].expired' <<<"$apk_arts")" == "false" ]] \
    || falla "APK vencido" "El APK del run #$NUMERO ya se borro (se guarda 30 dias). Compila de nuevo y publica ese run."
  ART_ID="$(jq -r '.[0].id' <<<"$apk_arts")"
  ART_NOMBRE="$(jq -r '.[0].name' <<<"$apk_arts")"
  ARCH="${ART_NOMBRE##*-}"

  echo "Bajo el artefacto $ART_NOMBRE"
  gh api "repos/$REPO/actions/artifacts/$ART_ID/zip" > "$TRABAJO/apk.zip"
  unzip -q "$TRABAJO/apk.zip" -d "$TRABAJO/apk"
  while IFS= read -r a; do
    sin_publicar "$a" "$(sha256sum "$a" | cut -d' ' -f1)"
  done < <(find "$TRABAJO/apk" -maxdepth 1 -type f -name '*.apk')
}

# Los APK de un servidor llegan en un borrador de release: un formulario de Actions no
# recibe archivos, y el borrador solo lo ve quien puede escribir en el repositorio.
bajar_de_borrador() {
  local borradores cuantos ajenos sin_subir a id nombre digest suma
  # Un borrador con "Certificado SHA-256" en su texto lo dejo este script al fallar a medias.
  borradores="$(jq -c '[.[] | select(.draft)
    | select((.body // "") | test("Certificado SHA-256") | not)
    | select((.assets // []) | length > 0)]' <<<"$releases")"
  cuantos="$(jq 'length' <<<"$borradores")"
  (( cuantos > 0 )) \
    || falla "Sin borrador" "No hay ningun borrador de release con archivos. En Releases > Draft a new release arrastra los 2 APK, espera a que terminen de subir y toca Save draft (no Publish release)."
  (( cuantos == 1 )) \
    || falla "Varios borradores" "Hay $cuantos borradores con archivos y espero uno. Borra en Releases los que sobren y vuelve a correr este flujo."
  BORRADOR_ID="$(jq -r '.[0].id' <<<"$borradores")"

  ajenos="$(jq -r '[.[0].assets[].name | select(endswith(".apk") | not)] | join(", ")' <<<"$borradores")"
  [[ -z "$ajenos" ]] \
    || falla "Archivos de mas" "El borrador trae algo que no es un APK ($ajenos). Borralo del borrador y deja solo los 2 APK. Si es tu llave (uc_keystore) o un ZIP de la carpeta resultado, borralo ya: con ella cualquiera puede firmar como tu."
  sin_subir="$(jq -r '[.[0].assets[] | select((.state // "uploaded") != "uploaded") | .name] | join(", ")' <<<"$borradores")"
  [[ -z "$sin_subir" ]] \
    || falla "Subida a medias" "Estos archivos no terminaron de subir: $sin_subir. Borralos del borrador y subelos otra vez."

  while IFS=$'\t' read -r id nombre digest; do
    [[ "$nombre" =~ ^$KN_APK-(arm64|arm)(-smallinstall|-smalldownload)?\.apk$ ]] \
      || falla "Nombre del APK" "No reconozco $nombre. Sube los APK con el nombre que traen en la carpeta resultado (por ejemplo $KN_APK-arm64-smalldownload.apk)."
    [[ -z "$ARCH" || "$ARCH" == "${BASH_REMATCH[1]}" ]] \
      || falla "Arquitecturas distintas" "El borrador mezcla APK arm64 y arm. Deja solo los de una compilacion."
    ARCH="${BASH_REMATCH[1]}"
    echo "Bajo $nombre del borrador"
    a="$TRABAJO/apk/$nombre"
    gh api "repos/$REPO/releases/assets/$id" -H "Accept: application/octet-stream" > "$a" \
      || falla "Borrador" "No pude bajar $nombre del borrador. Vuelve a correr este flujo."
    suma="$(sha256sum "$a" | cut -d' ' -f1)"
    [[ -z "$digest" || "sha256:$suma" == "$digest" ]] \
      || falla "APK danado" "$nombre no se bajo completo. Vuelve a correr este flujo."
    sin_publicar "$a" "$suma"
  done < <(jq -r '.[0].assets[] | [.id, .name, .digest // ""] | @tsv' <<<"$borradores")

  (( $(jq '.[0].assets | length' <<<"$borradores") > 1 )) \
    || aviso "Un solo APK" "El borrador trae un solo APK. Publico ese."

  # El servidor no sabe de que commit salio: solo recibe los archivos.
  local commit
  commit="$(printf '%s' "${COMMIT:-}" | tr -d '[:space:]')"
  [[ "$commit" =~ /commit/([0-9a-fA-F]+) ]] && commit="${BASH_REMATCH[1]}"
  if [[ -z "$commit" ]]; then
    commit="$(git -C "$ROOT" log --first-parent -1 --format=%H -- patches flags scripts config.env)"
    aviso "Commit" "No escribiste el commit: pongo ${commit:0:7}, el ultimo que cambio lo que se compila. Si compilaste con archivos mas viejos, corrigelo en las notas de la release."
  fi
  [[ "$commit" =~ ^[0-9a-fA-F]{7,40}$ ]] \
    || falla "Commit" "Escribe el commit con sus 7 a 40 letras y numeros (por ejemplo a21f88b), o dejalo vacio."
  SHA="$(gh api "repos/$REPO/commits/$commit" --jq .sha 2>/dev/null)" \
    || falla "Commit" "No encuentro el commit $commit en este repositorio."
  ORIGEN="del borrador (servidor rentado)"
  OTRA_VEZ="Compila en el servidor con tu llave en la carpeta mi-llave (Fase 2 de tutoriales/GUIA-UPCLOUD.md)."
}

ARCH=""
ART_NOMBRE="del borrador"
BORRADOR_ID=""
if [[ "$MODO" == borrador ]]; then bajar_de_borrador; else bajar_de_run; fi
mapfile -t apks < <(find "$TRABAJO/apk" -maxdepth 1 -type f -name '*.apk' | sort)
# Desde el 21 dic 2026 el artefacto trae 2 APK del mismo navegador (-smallinstall y
# -smalldownload, ver scripts/09-empacar-apks.sh); los runs de antes traen 1.
case ${#apks[@]} in
  1)
    APKS=("${apks[0]}")
    NOMBRES=("$KN_APK-$ARCH.apk")
    ;;
  2)
    INSTALA="" CHICO=""
    for a in "${apks[@]}"; do
      case "$a" in
        *-smallinstall.apk) INSTALA="$a" ;;
        *-smalldownload.apk) CHICO="$a" ;;
      esac
    done
    [[ -n "$INSTALA" && -n "$CHICO" ]] \
      || falla "Sin APK" "El artefacto $ART_NOMBRE trae 2 APK, pero no son el -smallinstall y el -smalldownload."
    APKS=("$INSTALA" "$CHICO")
    NOMBRES=("$KN_APK-$ARCH-smallinstall.apk" "$KN_APK-$ARCH-smalldownload.apk")
    ;;
  *)
    falla "Sin APK" "El artefacto $ART_NOMBRE no trae APK, o trae mas de 2."
    ;;
esac
for a in "${APKS[@]}"; do
  [[ "$(basename "$a")" != *SIN-LLAVE* ]] \
    || falla "APK de prueba" "Este APK esta firmado con la llave de prueba de Chromium. Compila sin marcar 'Compilar sin mi llave' y publica ese run."
done
if [[ -f "$TRABAJO/apk/sha256.txt" ]]; then
  ( cd "$TRABAJO/apk" && sha256sum --quiet -c sha256.txt ) \
    || falla "APK danado" "El APK no coincide con su sha256.txt."
fi

# Version y paquete: del LEEME.txt que deja kn-firmar.sh; si no esta, del propio APK.
BASE=""
VERSION=""
PAQUETE=""
LEEME="$TRABAJO/apk/LEEME.txt"
if [[ -f "$LEEME" ]]; then
  BASE="$(sed -n 's/.*(base ungoogled-chromium-android \([0-9][0-9.]*-[0-9][0-9]*\)).*/\1/p;T;q' "$LEEME")"
  # La version de Chromium va antes: puede ser mas nueva que la de la base (KN_CHROMIUM).
  VERSION="$(sed -n 's/.* \([0-9][0-9.]*\) (base ungoogled-chromium-android .*/\1/p;T;q' "$LEEME")"
  PAQUETE="$(sed -n 's/^Paquete:[[:space:]]*\([A-Za-z0-9_.]*\).*/\1/p;T;q' "$LEEME")"
fi
if [[ -z "$VERSION" ]]; then
  # Sin LEEME.txt (un APK de servidor nunca lo trae) todo sale del propio APK.
  AAPT="$(herramienta aapt2)"
  [[ -n "$AAPT" ]] || AAPT="$(herramienta aapt)"
  for a in "${APKS[@]}"; do
    ficha="$([[ -n "$AAPT" ]] && "$AAPT" dump badging "$a" 2>/dev/null || true)"
    v="$(sed -n "s/^package:.*versionName='\([0-9][0-9.]*\)'.*/\1/p" <<<"$ficha")"
    p="$(sed -n "s/^package: name='\([^']*\)'.*/\1/p" <<<"$ficha")"
    [[ -z "$VERSION" || "$v" == "$VERSION" ]] \
      || falla "Versiones distintas" "Los 2 APK son de versiones distintas ($VERSION y $v). Sube los 2 de la misma compilacion."
    [[ -z "$p" || "$p" == "$KN_PACKAGE" || "$MODO" == run ]] \
      || falla "Otra app" "$(basename "$a") es de la app $p, no de $KN_PACKAGE."
    VERSION="$v"
    PAQUETE="${PAQUETE:-$p}"
  done
  if [[ "$MODO" == borrador && "$KN_CHROMIUM" == "$VERSION" ]]; then BASE="$UCA_TAG"; fi
fi
BASE="${BASE:-$VERSION}"
BASE_EN="ungoogled-chromium-android $BASE"
BASE_ES="$BASE_EN"
if [[ "${BASE%-*}" != "$VERSION" ]]; then
  BASE_EN+=", moved to Chromium $VERSION"
  BASE_ES+=", pasada a Chromium $VERSION"
fi
[[ "$VERSION" =~ ^[0-9]+(\.[0-9]+)+$ ]] || falla "Version" "No pude leer la version de Chromium del APK."
PAQUETE="${PAQUETE:-$KN_PACKAGE}"

# --- 3. La firma -------------------------------------------------------------
APKSIGNER="$(herramienta apksigner)"
if [[ -z "$APKSIGNER" ]] && command -v sudo >/dev/null; then
  sudo apt-get install -y -qq apksigner >/dev/null 2>&1 || true
  APKSIGNER="$(command -v apksigner || true)"
fi
[[ -n "$APKSIGNER" ]] || falla "Firma" "No encontre apksigner para revisar la firma."

CERT=""
for a in "${APKS[@]}"; do
  firma="$("$APKSIGNER" verify --print-certs "$a" 2>/dev/null)" \
    || falla "Firma" "$(basename "$a") no pasa la revision de firma de Android."
  # El nombre (DN) del certificado lo escribe quien firma, y sale antes que la huella: puede
  # imitar esa linea, hasta con saltos de linea, para mostrar la huella de otra llave. La de
  # verdad siempre sale: se leen todas y, si no dicen lo mismo, no se publica.
  c="$(awk '/certificate SHA-256 digest/ && !visto[$NF]++ {print tolower($NF)}' <<<"$firma")"
  [[ "$c" =~ ^[0-9a-f]{64}$ ]] || falla "Firma" "No pude leer el certificado de $(basename "$a"), o trae mas de uno."
  [[ -z "$CERT" || "$c" == "$CERT" ]] \
    || falla "Firmas distintas" "Los 2 APK $ORIGEN tienen firmas distintas. $OTRA_VEZ"
  CERT="$c"
done
echo "Certificado del APK: $CERT"

comprobado=""
if [[ -n "${KEYSTORE_B64:-}" && -n "${KEYSTORE_PASS:-}" ]]; then
  KEYTOOL="$(command -v keytool || echo "${JAVA_HOME:-/usr}/bin/keytool")"
  printf '%s' "$KEYSTORE_B64" | tr -d ' \r\n\t' | base64 -d > "$TRABAJO/llave.jks" 2>/dev/null \
    || falla "Llave" "El secreto KEYSTORE_B64 no es una llave en base64."
  CERT_LLAVE="$(LC_ALL=C "$KEYTOOL" -list -v -keystore "$TRABAJO/llave.jks" -storepass:env KEYSTORE_PASS 2>/dev/null \
    | awk '/^Entry type: PrivateKeyEntry/ {f=1} f && $1 == "SHA256:" {gsub(":", "", $2); print tolower($2); exit}' || true)"
  rm -f "$TRABAJO/llave.jks"
  [[ -n "$CERT_LLAVE" ]] || falla "Llave" "La contrasena (KEYSTORE_PASS) no abre la llave (KEYSTORE_B64)."
  [[ "$CERT" == "$CERT_LLAVE" ]] \
    || falla "Otra llave" "El APK no esta firmado con tu llave (el APK trae ${CERT:0:12}..., tu llave es ${CERT_LLAVE:0:12}...). $OTRA_VEZ"
  comprobado="tu llave"
fi

anterior="$(jq -c '[.[] | select(.draft | not)
  | {tag: .tag_name,
     c: ((.body // "") | [match("Certificado SHA-256[^0-9A-Fa-f]*([0-9A-Fa-f]{64})").captures[0].string][0]),
     commit: ((.body // "") | [match("/commit/([0-9a-f]{40})").captures[0].string][0])}
  | select(.c != null)][0] // empty' <<<"$releases")"
TAG_ANTERIOR=""
COMMIT_ANTERIOR=""
if [[ -n "$anterior" ]]; then
  TAG_ANTERIOR="$(jq -r .tag <<<"$anterior")"
  COMMIT_ANTERIOR="$(jq -r '.commit // empty' <<<"$anterior")"
  CERT_ANTERIOR="$(jq -r '.c | ascii_downcase' <<<"$anterior")"
  [[ "$CERT" == "$CERT_ANTERIOR" ]] \
    || falla "Firma distinta" "La release $TAG_ANTERIOR usa otra firma. Con este APK, quien ya tenga Kiwi NXT no podria actualizar encima."
  comprobado="${comprobado:+$comprobado y }la release $TAG_ANTERIOR"
fi
[[ -n "$comprobado" ]] \
  || falla "Sin llave para comparar" "Agrega los secretos KEYSTORE_B64 y KEYSTORE_PASS (Fase 2 de tutoriales/GUIA-GITHUB-GRATIS.md) para confirmar que el APK lleva tu llave."
echo "La firma coincide con $comprobado"

# --- 4. Etiqueta, notas y publicacion (las notas llevan acentos: son publicas) ----------------------------------------
max=0
while read -r ref; do
  [[ "$ref" =~ -r([0-9]+)$ ]] && (( 10#${BASH_REMATCH[1]} > max )) && max=$((10#${BASH_REMATCH[1]}))
done < <(gh api "repos/$REPO/git/matching-refs/tags/v$VERSION-r" --jq '.[].ref' 2>/dev/null || true)
R="r$((max + 1))"
TAG="v$VERSION-$R"

RAMA="$(gh api "repos/$REPO" --jq .default_branch)"
TARGET="$SHA"
HASTA="$SHA"
if ! gh api "repos/$REPO/commits/$SHA" --silent 2>/dev/null; then
  TARGET="$RAMA"
  HASTA=""
  aviso "Commit" "El commit ${SHA:0:7} ya no esta en el repo: la etiqueta apunta a $RAMA."
fi

ASSETS=()
for i in "${!APKS[@]}"; do
  cp "${APKS[$i]}" "$TRABAJO/${NOMBRES[$i]}"
  ASSETS+=("$TRABAJO/${NOMBRES[$i]}")
done
megas() { echo "$(( ($(stat -c %s "$1") + 524288) / 1048576 ))"; }
BITS_EN="64-bit (arm64)"
BITS_ES="64 bits (arm64)"
if [[ "$ARCH" == "arm" ]]; then BITS_EN="32-bit (arm)"; BITS_ES="32 bits (arm)"; fi
TITULO="$KN_NOMBRE $VERSION ($R)"
TITULO_ES="$TITULO"
if [[ "${PRUEBA:-false}" == "true" ]]; then
  TITULO="$TITULO, test version"
  TITULO_ES="$TITULO_ES, versión de prueba"
fi

CAMBIOS_EN="${NOTAS_INGLES:-}"
CAMBIOS_ES="${NOTAS:-}"
if [[ -n "$CAMBIOS_ES" && -z "$CAMBIOS_EN" ]]; then
  CAMBIOS_EN="What changed is described in Spanish below."
  aviso "Notas" "Falta que cambio en ingles: esa parte manda a leer el espanol. Puedes agregarlo en la release con el lapiz."
elif [[ -n "$CAMBIOS_EN" && -z "$CAMBIOS_ES" ]]; then
  CAMBIOS_ES="Lo que cambió está arriba, en inglés."
  aviso "Notas" "Falta que cambio en espanol: esa parte manda a leer el ingles. Puedes agregarlo en la release con el lapiz."
fi
CAMBIOS_EN="${CAMBIOS_EN:-$KN_NOMBRE built on Chromium $VERSION.}"
CAMBIOS_ES="${CAMBIOS_ES:-Compilación de $KN_NOMBRE sobre Chromium $VERSION.}"

# De commit a commit, no de etiqueta a etiqueta: con el plan B la etiqueta apunta a la
# rama principal, que puede llevar cambios que este APK no trae (paso en la r2).
COMPARAR=""
if [[ -n "$TAG_ANTERIOR" && -n "$HASTA" ]]; then
  COMPARAR="$SERVER/$REPO/compare/${COMMIT_ANTERIOR:-$TAG_ANTERIOR}...$HASTA"
fi
ENLACE_COMMIT="[\`${SHA:0:7}\`]($SERVER/$REPO/commit/$SHA)"
SUMAS=()
for a in "${ASSETS[@]}"; do SUMAS+=("$(sha256sum "$a" | cut -d' ' -f1)"); done
ETIQUETA_EN_RAMA=""   # con el plan B, la rama a la que apunta la etiqueta

notas_en() {
  local i
  echo "## $TITULO"
  echo
  echo "_En español más abajo._"
  echo
  printf '%s\n' "$CAMBIOS_EN"
  if [[ -n "$COMPARAR" ]]; then
    echo
    echo "Changes since $TAG_ANTERIOR: [see commits]($COMPARAR)"
  fi
  echo
  echo "### Install"
  echo
  if (( ${#ASSETS[@]} == 2 )); then
    echo "1. Download **one** of the 2 APKs (below, under *Assets*). They are the same browser with the same signature:"
    echo "   - **${NOMBRES[1]}** ($(megas "${ASSETS[1]}") MB): faster to download. It takes more space once installed, because Android unpacks its libraries."
    echo "   - **${NOMBRES[0]}** ($(megas "${ASSETS[0]}") MB): slower to download, but it takes less space once installed."
    echo "2. Open it from your phone's file manager and allow installing apps from that source if asked."
    echo "3. If you already have $KN_NOMBRE, it installs on top and keeps your extensions and data, whichever APK you had."
  else
    echo "1. Download **${NOMBRES[0]}** (below, under *Assets*)."
    echo "2. Open it from your phone's file manager and allow installing apps from that source if asked."
    echo "3. If you already have $KN_NOMBRE, it installs on top and keeps your extensions and data."
  fi
  echo
  echo "You need Android 10 or newer and a $BITS_EN phone."
  echo
  echo "### Build details"
  echo
  echo "| | |"
  echo "|---|---|"
  echo "| Base | $BASE_EN |"
  echo "| Package | \`$PAQUETE\` |"
  echo "| Certificate SHA-256 | \`$CERT\` |"
  for i in "${!ASSETS[@]}"; do
    echo "| ${NOMBRES[$i]} SHA-256 | \`${SUMAS[$i]}\` |"
  done
  echo "| Source code | $ENLACE_COMMIT |"
  if [[ -n "$ETIQUETA_EN_RAMA" ]]; then
    echo
    echo "The tag points to \`$ETIQUETA_EN_RAMA\` as it was when this was published; the APK was built from commit $ENLACE_COMMIT."
  fi
}

# "Certificado SHA-256" no se traduce ni se quita: por ese texto este script reconoce sus
# propias notas y encuentra la firma de la release anterior.
notas_es() {
  local i
  echo "## En español: $TITULO_ES"
  echo
  printf '%s\n' "$CAMBIOS_ES"
  if [[ -n "$COMPARAR" ]]; then
    echo
    echo "Cambios desde $TAG_ANTERIOR: [ver commits]($COMPARAR)"
  fi
  echo
  echo "### Instalar"
  echo
  if (( ${#ASSETS[@]} == 2 )); then
    echo "1. Baja **uno** de los 2 APK (abajo, en *Assets*). Son el mismo navegador con la misma firma:"
    echo "   - **${NOMBRES[1]}** ($(megas "${ASSETS[1]}") MB): se baja más rápido. Ya instalado ocupa más, porque Android descomprime sus librerías."
    echo "   - **${NOMBRES[0]}** ($(megas "${ASSETS[0]}") MB): tarda más en bajar, pero ya instalado ocupa menos."
    echo "2. Ábrelo desde **Mis archivos** y permite instalar apps de esa fuente si lo pide."
    echo "3. Si ya tienes $KN_NOMBRE, se instala encima y conservas tus extensiones y datos, venga del APK que venga."
  else
    echo "1. Baja **${NOMBRES[0]}** (abajo, en *Assets*)."
    echo "2. Ábrelo desde **Mis archivos** y permite instalar apps de esa fuente si lo pide."
    echo "3. Si ya tienes $KN_NOMBRE, se instala encima y conservas tus extensiones y datos."
  fi
  echo
  echo "Necesita Android 10 o más nuevo y un teléfono de $BITS_ES."
  echo
  echo "### Datos de la compilación"
  echo
  echo "| | |"
  echo "|---|---|"
  echo "| Base | $BASE_ES |"
  echo "| Paquete | \`$PAQUETE\` |"
  echo "| Certificado SHA-256 | \`$CERT\` |"
  if (( ${#ASSETS[@]} == 1 )); then
    echo "| SHA-256 del APK | \`${SUMAS[0]}\` |"
  else
    for i in "${!ASSETS[@]}"; do
      echo "| SHA-256 de ${NOMBRES[$i]} | \`${SUMAS[$i]}\` |"
    done
  fi
  echo "| Código | $ENLACE_COMMIT |"
  if [[ -n "$ETIQUETA_EN_RAMA" ]]; then
    echo
    echo "La etiqueta apunta a \`$ETIQUETA_EN_RAMA\` tal como estaba al publicar; el APK se compiló del commit $ENLACE_COMMIT."
  fi
}

NOTAS_MD="$TRABAJO/notas.md"
escribir_notas() { { notas_en; echo; echo "---"; echo; notas_es; } > "$NOTAS_MD"; }
escribir_notas

echo "=== notas de $TAG ==="
cat "$NOTAS_MD"

if [[ "${KN_NO_PUBLICAR:-}" == "1" ]]; then
  { echo "## Revision lista ($TAG)"; echo; echo "No publique nada (KN_NO_PUBLICAR=1)."; } >> "$RESUMEN"
  echo "KN_NO_PUBLICAR=1: no publico."
  exit 0
fi

# Quita borradores con esta etiqueta que hayan quedado de un intento que fallo a medias.
# El que subio la persona no: si publicar falla, sus APK tienen que seguir ahi.
borrar_borradores() {
  local id
  for id in $(gh api "repos/$REPO/releases?per_page=100" \
                --jq ".[] | select(.draft and .tag_name == \"$TAG\" and .id != ${BORRADOR_ID:-0}) | .id" 2>/dev/null || true); do
    gh api "repos/$REPO/releases/$id" -X DELETE --silent 2>/dev/null || true
  done
}
publicar() {  # destino de la etiqueta
  local args=(release create "$TAG" "${ASSETS[@]}" -R "$REPO" --target "$1" --title "$TITULO" --notes-file "$NOTAS_MD")
  if [[ "${PRUEBA:-false}" == "true" ]]; then args+=(--prerelease); else args+=(--latest); fi
  local codigo=0
  gh "${args[@]}" 2> "$TRABAJO/error.txt" || codigo=$?
  cat "$TRABAJO/error.txt" >&2
  return "$codigo"
}
ultimo_error() { grep -v '^[[:space:]]*$' "$TRABAJO/error.txt" | tail -n 1; }

borrar_borradores
if ! publicar "$TARGET"; then
  # GitHub no deja que el token de Actions etiquete un commit viejo (sin rama ni etiqueta)
  # que cambio archivos de .github/workflows: pide el permiso "workflows", que ese token
  # no puede tener, y responde 403. Plan B: la etiqueta apunta a la rama principal y las
  # notas dicen de que commit salio el APK.
  if [[ "$TARGET" != "$RAMA" ]] && grep -qE 'HTTP 403|not accessible' "$TRABAJO/error.txt"; then
    aviso "Etiqueta" "GitHub no deja etiquetar el commit ${SHA:0:7} desde Actions (cambio archivos de flujos). La etiqueta apunta a $RAMA; el APK sigue siendo el $ORIGEN."
    borrar_borradores
    ETIQUETA_EN_RAMA="$RAMA"
    escribir_notas
    TARGET="$RAMA"
    publicar "$TARGET" \
      || falla "Releases" "GitHub no dejo crear la release ($(ultimo_error)). Si dice 403: Settings > Actions > General > Workflow permissions > Read and write permissions > Save, y vuelve a correr este flujo."
  else
    falla "Releases" "GitHub no dejo crear la release ($(ultimo_error))."
  fi
fi

URL="$SERVER/$REPO/releases/tag/$TAG"
if [[ -n "$BORRADOR_ID" ]]; then
  gh api "repos/$REPO/releases/$BORRADOR_ID" -X DELETE --silent 2>/dev/null \
    || aviso "Borrador" "Ya se publico, pero no pude borrar el borrador. Borralo en Releases."
fi
{
  echo "## Publicado: [$TAG]($URL)"
  echo
  echo "1. APK: $(printf '`%s` ' "${NOMBRES[@]}")$ORIGEN"
  echo "2. Firma revisada contra $comprobado"
  echo "3. Etiqueta en $( [[ "$TARGET" == "$SHA" ]] && echo "el commit ${SHA:0:7}, del que salio el APK" || echo "$TARGET (el APK salio del commit ${SHA:0:7})")"
  echo "4. $( [[ "${PRUEBA:-false}" == "true" ]] && echo "Marcada como version de prueba (pre-release)" || echo "Marcada como la version mas nueva (Latest)")"
  echo
  echo "Para cambiar el texto: abre la release y toca el lapiz."
} >> "$RESUMEN"
echo "Publicado: $URL"
