#!/usr/bin/env bash
# kn-publicar.sh con gh simulado (pruebas/datos/gh-simulado): no toca GitHub.
# Firma un APK minimo (pruebas/datos/base-apk.bin) con 2 llaves creadas al momento.
source "$(dirname "$0")/util.sh"
buscar_android
SCRIPT="$RAIZ/.github/scripts/kn-publicar.sh"
S="$T"
mkdir -p "$S/bin"
cp "$DATOS/gh-simulado" "$S/bin/gh"
for l in mia otra; do
  llave "$S/$l.jks" "$l" clave123
  "$APKSIGNER" sign --ks "$S/$l.jks" --ks-pass pass:clave123 --in "$DATOS/base-apk.bin" --out "$S/firmado-$l.apk"
done
CERT_MIA="$(cert_llave "$S/mia.jks" clave123)"
CERT_OTRA="$(cert_llave "$S/otra.jks" clave123)"
B64_MIA="$(base64 -w0 "$S/mia.jks")"
SHA_RUN=b5c43297b4f8383e693fa7b9e6a07dbc31ba3ce6
ID=10000000006
HERRAMIENTAS="$S/bin:$(dirname "$(command -v java)"):$(dirname "$APKSIGNER"):/usr/bin:/bin:/usr/local/bin"

base() {  # $1 = dir del caso; $2 = apk firmado; $3 = nombre del apk; $4 = nombre artefacto
  local M=$1 apk=${2:-$S/firmado-mia.apk} nom=${3:-KiwiNXT-arm64.apk} art=${4:-KiwiNXT-arm64}
  rm -rf "$M"; mkdir -p "$M/zip"
  cp "$apk" "$M/zip/$nom"
  printf 'Kiwi NXT 158.0.8127.88 (base ungoogled-chromium-android 158.0.8127.88-1)\nPaquete:       org.kiwinext.browser\nArquitectura:  arm64\n' > "$M/zip/LEEME.txt"
  (cd "$M/zip" && sha256sum "$nom" > sha256.txt)
  cat > "$M/run_$ID.json" <<J
{"id":$ID,"run_number":6,"path":".github/workflows/compilar.yml","event":"workflow_dispatch","head_repository":{"full_name":"dueno/repo"},"status":"completed","conclusion":"success","head_sha":"b5c43297b4f8383e693fa7b9e6a07dbc31ba3ce6","html_url":"https://github.com/dueno/repo/actions/runs/$ID"}
J
  echo "{\"workflow_runs\":[{\"id\":$ID,\"run_number\":6},{\"id\":10000000005,\"run_number\":5}]}" > "$M/lista.json"
  echo "{\"artifacts\":[{\"id\":1,\"name\":\"build-tree-arm64\",\"expired\":false},{\"id\":2,\"name\":\"$art\",\"expired\":false}]}" > "$M/arts_$ID.json"
}
empaca() { (cd "$1/zip" && zip -q -r "../art_2.zip" .); }

correr() {  # nombre, codigo esperado, texto esperado en la salida, entorno extra...
  local nombre=$1 esperado=$2 texto=$3; shift 3
  local M=$S/casos/$nombre
  local out
  out="$(cd "$RAIZ" && env -i PATH="$HERRAMIENTAS" ${ANDROID_HOME:+ANDROID_HOME="$ANDROID_HOME"} HOME=/tmp MOCK_DIR="$M" \
        GITHUB_REPOSITORY=dueno/repo GITHUB_SERVER_URL=https://github.com GITHUB_STEP_SUMMARY="$M/resumen.md" \
        RUNNER_TEMP="$M" "$@" bash "$SCRIPT" 2>&1)"
  local code=$?
  echo "$out" > "$M/salida.txt"
  if [[ $code -eq $esperado ]] && grep -qF -- "$texto" <<<"$out"; then
    BIEN=$((BIEN+1)); echo "PASA  $nombre"
  else
    MAL=$((MAL+1)); echo "FALLA $nombre (codigo $code, esperaba $esperado y '$texto')"; tail -5 <<<"$out" | sed 's/^/      /'
  fi
}
C=$S/casos
# 1. normal por numero
base $C/normal; empaca $C/normal
correr normal 0 "Publicado: https://github.com/dueno/repo/releases/tag/v158.0.8127.88-r1" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
ok "normal: las notas no dicen el run" no_tiene $C/normal/notas_publicadas.md "run"
ok "normal: ni enlazan a Actions" no_tiene $C/normal/notas_publicadas.md "/actions/"
ok "normal: siguen diciendo el commit" tiene $C/normal/notas_publicadas.md "/commit/$SHA_RUN)"
antes() {  # archivo, texto, otro texto: los 2 estan y el primero sale antes
  local a b
  a="$(grep -nF -m1 -- "$2" "$1" | cut -d: -f1)"; b="$(grep -nF -m1 -- "$3" "$1" | cut -d: -f1)"
  [[ -n "$a" && -n "$b" ]] && (( a < b ))
}
ok "normal: primero en ingles y luego en espanol" antes $C/normal/notas_publicadas.md "### Install" "### Instalar"
ok "normal: sin texto propio, las 2 partes dicen que es" antes $C/normal/notas_publicadas.md "Kiwi NXT built on Chromium 158.0.8127.88." "Compilación de Kiwi NXT sobre Chromium 158.0.8127.88."
# 1b. Chromium mas nuevo que el de la base (KN_CHROMIUM en config.env)
base $C/adelanto; sed -i 's/NXT 158.0.8127.88 /NXT 159.0.8154.112 /' $C/adelanto/zip/LEEME.txt; empaca $C/adelanto
correr adelanto 0 "Publicado: https://github.com/dueno/repo/releases/tag/v159.0.8154.112-r1" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
ok "adelanto: las notas dicen la base y el Chromium, en los 2 idiomas" antes $C/adelanto/notas_publicadas.md "| Base | ungoogled-chromium-android 158.0.8127.88-1, moved to Chromium 159.0.8154.112 |" "| Base | ungoogled-chromium-android 158.0.8127.88-1, pasada a Chromium 159.0.8154.112 |"
ok "adelanto: el titulo lleva el Chromium" tiene $C/adelanto/release_args.txt "Kiwi NXT 159.0.8154.112 (r1)"
# 2. por direccion con /job/
base $C/direccion; empaca $C/direccion
correr direccion 0 "Run #6 (id $ID)" RUN="https://github.com/dueno/repo/actions/runs/$ID/job/123" KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 3. con numeral y espacios
base $C/numeral; empaca $C/numeral
correr numeral 0 "Run #6 (id $ID)" RUN=" #6 " KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 4. id directo
base $C/id; empaca $C/id
correr id 0 "v158.0.8127.88-r1" RUN=$ID KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 5. APK sin llave
base $C/sinllave $S/firmado-mia.apk KiwiNXT-arm64-SIN-LLAVE.apk; empaca $C/sinllave
correr sinllave 1 "title=APK de prueba" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 6. firmado con otra llave
base $C/otrallave $S/firmado-otra.apk; empaca $C/otrallave
correr otrallave 1 "title=Otra llave" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 6b y 6c. otra llave cuyo nombre (DN) imita la linea con la huella de la tuya: dentro de su
# linea, y con saltos de linea para que parezca una linea entera de apksigner
imita() {  # caso, nombre (DN)
  llave "$S/$1.jks" "$1" clave123 "$2"
  "$APKSIGNER" sign --ks "$S/$1.jks" --ks-pass pass:clave123 --in "$DATOS/base-apk.bin" --out "$S/firmado-$1.apk"
  base "$C/$1" "$S/firmado-$1.apk"; empaca "$C/$1"
  correr "$1" 1 "o trae mas de uno" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
  ok "$1: no publica" test -s "$S/firmado-$1.apk" -a ! -e "$C/$1/release_args.txt"
}
imita imita "CN=certificate SHA-256 digest: $CERT_MIA"
imita imita_linea "CN=\"x
Signer #1 certificate SHA-256 digest: $CERT_MIA
x\""
# 7. ya publicado: lo reconoce por el APK, aunque se llame distinto y las notas no digan el run
base $C/yapublicado; empaca $C/yapublicado
echo "[{\"tag_name\":\"v158.0.8127.88-r1\",\"draft\":false,\"body\":\"\",\"assets\":[{\"name\":\"otro.apk\",\"digest\":\"sha256:$(sha256sum $S/firmado-mia.apk | cut -d' ' -f1)\"}]}]" > $C/yapublicado/releases.json
correr yapublicado 1 "ya esta en la release v158.0.8127.88-r1" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 8. otro APK no cuenta como publicado; r2 contra release anterior, sin secretos
base $C/r2; empaca $C/r2
echo "[{\"tag_name\":\"v158.0.8127.88-r1\",\"draft\":false,\"body\":\"| Certificado SHA-256 | \`${CERT_MIA^^}\` |\",\"assets\":[{\"name\":\"KiwiNXT-arm64.apk\",\"digest\":\"sha256:$(printf '0%.0s' {1..64})\"}]}]" > $C/r2/releases.json
echo '[{"ref":"refs/tags/v158.0.8127.88-r1"}]' > $C/r2/tags.json
correr r2 0 "compare/v158.0.8127.88-r1...$SHA_RUN)" RUN=6
# 9. release anterior con otra firma
base $C/firmadistinta; empaca $C/firmadistinta
echo "[{\"tag_name\":\"v158.0.8127.88-r1\",\"draft\":false,\"body\":\"| Certificado SHA-256 | \`$CERT_OTRA\` |\"}]" > $C/firmadistinta/releases.json
correr firmadistinta 1 "title=Firma distinta" RUN=6
# 10. sin secretos ni releases
base $C/sinnada; empaca $C/sinnada
correr sinnada 1 "title=Sin llave para comparar" RUN=6
# 11. vencido
base $C/vencido; empaca $C/vencido; sed -i 's/"id":2,\("name":"KiwiNXT-arm64"\),"expired":false/"id":2,\1,"expired":true/' $C/vencido/arts_$ID.json
correr vencido 1 "title=APK vencido" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 12. run de otro flujo
base $C/otroflujo; empaca $C/otroflujo; sed -i 's#compilar.yml#otra.yml#' $C/otroflujo/run_$ID.json
correr otroflujo 1 "no es de Compilar Kiwi NXT" RUN=$ID KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 12b. run de compilar.yml que no se lanzo aqui con Run workflow: ni siquiera mira sus artefactos
ajeno() {  # caso, filtro de jq que cambia los datos del run, RUN
  base "$C/$1"; empaca "$C/$1"
  jq -c "$2" "$C/$1/run_$ID.json" > "$C/$1/r.tmp" && mv "$C/$1/r.tmp" "$C/$1/run_$ID.json"
  correr "$1" 1 "no se lanzo con Run workflow en este repositorio" RUN="$3" KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
  ok "$1: no pide sus artefactos" no_tiene "$C/$1/llamadas.txt" "artifacts"
}
ajeno pr_de_fork '.event = "pull_request" | .head_repository.full_name = "otro/repo"' 6
ajeno pr_de_fork_id '.event = "pull_request" | .head_repository.full_name = "otro/repo"' $ID
ajeno pr_de_aqui '.event = "pull_request"' 6
ajeno otro_repo '.head_repository.full_name = "otro/repo"' 6
ajeno fork_borrado '.head_repository = null' 6
ajeno sin_evento 'del(.event)' 6
# 13. sha256 no coincide
base $C/danado; echo "0000000000000000000000000000000000000000000000000000000000000000  KiwiNXT-arm64.apk" > $C/danado/zip/sha256.txt; empaca $C/danado
correr danado 1 "title=APK danado" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 14. contrasena mala
base $C/clavemala; empaca $C/clavemala
correr clavemala 1 "no abre la llave" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=otra
# 15. pre-release
base $C/prueba; empaca $C/prueba
correr prueba 0 "versión de prueba" RUN=6 PRUEBA=true KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
ok "prueba: el titulo de la release va en ingles" tiene $C/prueba/release_args.txt "Kiwi NXT 158.0.8127.88 (r1), test version"
# 16. artefacto con el nombre viejo
base $C/viejo $S/firmado-mia.apk KiwiBrowserNXT-arm64.apk KiwiBrowserNXT-arm64; sed -i 's/^Kiwi NXT/Kiwi Browser NXT/' $C/viejo/zip/LEEME.txt; empaca $C/viejo
correr viejo 0 "Baja **KiwiNXT-arm64.apk**" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 17. sin LEEME: version desde el APK
base $C/sinleeme; rm $C/sinleeme/zip/LEEME.txt; empaca $C/sinleeme
correr sinleeme 0 "| Base | ungoogled-chromium-android 158.0.8127.88 |" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 18. run sin terminar
base $C/encurso; empaca $C/encurso; sed -i 's/"status":"completed"/"status":"in_progress"/' $C/encurso/run_$ID.json
correr encurso 1 "todavia no termina" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 19. numero que no existe
base $C/noexiste; empaca $C/noexiste
correr noexiste 1 "No encuentro el run #99" RUN=99 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 20. commit borrado
base $C/sincommit; empaca $C/sincommit; touch $C/sincommit/sin_commit
correr sincommit 0 "la etiqueta apunta a main" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 21. solo revisar
base $C/norevisar; empaca $C/norevisar
correr norevisar 0 "KN_NO_PUBLICAR=1: no publico." RUN=6 KN_NO_PUBLICAR=1 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 22. notas con caracteres raros (no se ejecutan)
base $C/notas; empaca $C/notas
correr notas 0 'Arreglo `popups` $(touch '"$S"'/HACKEADO) "comillas"' RUN=6 NOTAS='Arreglo `popups` $(touch '"$S"'/HACKEADO) "comillas"' KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
ok "notas: sin ingles, esa parte manda al espanol" antes $C/notas/notas_publicadas.md "What changed is described in Spanish below." "Arreglo \`popups\`"
ok "notas: y avisa que falta" tiene $C/notas/salida.txt "::warning title=Notas::Falta que cambio en ingles"
# 22b. notas en los 2 idiomas, con varias lineas; tampoco se ejecutan
base $C/notas2; empaca $C/notas2
correr notas2 0 'Fixed `pop-ups` $(touch '"$S"'/HACKEADO)' RUN=6 NOTAS_INGLES='Fixed `pop-ups` $(touch '"$S"'/HACKEADO)
- Second line' NOTAS='Arreglo de ventanas' KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
ok "notas2: cada texto en su parte" antes $C/notas2/notas_publicadas.md "- Second line" "Arreglo de ventanas"
ok "notas2: el espanol va despues de instalar en ingles" antes $C/notas2/notas_publicadas.md "### Build details" "Arreglo de ventanas"
ok "notas2: no avisa que falte un idioma" no_tiene $C/notas2/salida.txt "title=Notas"
# 22c. solo en ingles
base $C/notas_en; empaca $C/notas_en
correr notas_en 0 "Lo que cambió está arriba, en inglés." RUN=6 NOTAS_INGLES='Fixed pop-ups' KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 23. entrada basura
base $C/basura; empaca $C/basura
correr basura 1 "Escribe el numero del run" RUN="hola" KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 24. run fallido pero con APK
base $C/fallido; empaca $C/fallido; sed -i 's/"conclusion":"success"/"conclusion":"failure"/' $C/fallido/run_$ID.json
correr fallido 0 "termino como 'failure'" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 25. run sin APK (falta compilar)
base $C/sinapk; empaca $C/sinapk; echo '{"artifacts":[{"id":1,"name":"build-tree-arm64","expired":false}]}' > $C/sinapk/arts_$ID.json
correr sinapk 1 "title=Sin APK" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123

ok "las notas no ejecutan codigo" test ! -e "$S/HACKEADO"

# --- plan B cuando GitHub no deja etiquetar el commit del run ---
# 26. 403 con el commit: publica apuntando a main
base $C/plan_b; empaca $C/plan_b
correr plan_b 0 "La etiqueta apunta a main; el APK sigue siendo el del run #6" RUN=6 MOCK_403_SHA=1 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
grep -qx main <(sed -n '/^--target$/{n;p}' $C/plan_b/release_args.txt) && grep -q 'tal como estaba al publicar' $C/plan_b/notas_publicadas.md && grep -q 'Etiqueta en main (el APK salio del commit b5c4329)' $C/plan_b/resumen.md && { BIEN=$((BIEN+1)); echo "PASA  plan_b: destino main, nota y resumen"; } || { MAL=$((MAL+1)); echo "FALLA plan_b: destino/nota/resumen"; }
# 27. 403 tambien con main
base $C/plan_b_falla; empaca $C/plan_b_falla
correr plan_b_falla 1 "Workflow permissions > Read and write permissions" RUN=6 MOCK_403_TODO=1 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 28. otro error: no intenta plan B
base $C/error422; empaca $C/error422
correr error422 1 "GitHub no dejo crear la release (HTTP 422: Validation Failed" RUN=6 MOCK_422=1 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
[[ $(grep -c '^gh release create' $C/error422/llamadas.txt) -eq 1 ]] && { BIEN=$((BIEN+1)); echo "PASA  error422: un solo intento"; } || { MAL=$((MAL+1)); echo "FALLA error422: reintento"; }
# 29. borrador viejo con la misma etiqueta y el mismo APK: no cuenta como publicado y se borra
base $C/borrador; empaca $C/borrador
echo "[{\"id\":77,\"tag_name\":\"v158.0.8127.88-r1\",\"draft\":true,\"body\":\"\",\"assets\":[{\"name\":\"KiwiNXT-arm64.apk\",\"digest\":\"sha256:$(sha256sum $S/firmado-mia.apk | cut -d' ' -f1)\"}]}]" > $C/borrador/releases.json
correr borrador 0 "Publicado: https://github.com/dueno/repo/releases/tag/v158.0.8127.88-r1" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
grep -qx 'borrado 77' $C/borrador/borrados.txt && { BIEN=$((BIEN+1)); echo "PASA  borrador: se borro el 77"; } || { MAL=$((MAL+1)); echo "FALLA borrador: no se borro"; }
# 30. caso normal: etiqueta en el commit del run
grep -qx b5c43297b4f8383e693fa7b9e6a07dbc31ba3ce6 <(sed -n '/^--target$/{n;p}' $C/normal/release_args.txt) && grep -q 'Etiqueta en el commit b5c4329' $C/normal/resumen.md && { BIEN=$((BIEN+1)); echo "PASA  normal: etiqueta en el commit del run"; } || { MAL=$((MAL+1)); echo "FALLA normal: destino"; }

# --- 2 APK (smallinstall y smalldownload) ---
dos() {  # dir, apk instala, apk chica, nombres opcionales
  local M=$1
  base "$M" "$2" "${4:-KiwiNXT-arm64-smallinstall.apk}"
  cp "$3" "$M/zip/${5:-KiwiNXT-arm64-smalldownload.apk}"
  (cd "$M/zip" && sha256sum ./*.apk | sed 's# \./# #' > sha256.txt)
}
# 31. los 2 APK: publica los 2, en orden, con notas de los 2
dos $C/dos $S/firmado-mia.apk $S/firmado-mia.apk; empaca $C/dos
correr dos 0 "Publicado: https://github.com/dueno/repo/releases/tag/v158.0.8127.88-r1" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
grep -c '\.apk$' $C/dos/release_args.txt | grep -qx 2 && [[ -f $C/dos/asset_1-KiwiNXT-arm64-smallinstall.apk && -f $C/dos/asset_2-KiwiNXT-arm64-smalldownload.apk ]] \
  && grep -q 'Baja \*\*uno\*\* de los 2 APK' $C/dos/notas_publicadas.md && grep -q '| SHA-256 de KiwiNXT-arm64-smalldownload.apk |' $C/dos/notas_publicadas.md \
  && grep -q 'APK: `KiwiNXT-arm64-smallinstall.apk` `KiwiNXT-arm64-smalldownload.apk` del run #6' $C/dos/resumen.md \
  && { BIEN=$((BIEN+1)); echo "PASA  dos: 2 assets, notas y resumen"; } || { MAL=$((MAL+1)); echo "FALLA dos: assets/notas/resumen"; }
# 32. uno de los 2 con otra llave
dos $C/dos_mezcla $S/firmado-mia.apk $S/firmado-otra.apk; empaca $C/dos_mezcla
correr dos_mezcla 1 "title=Firmas distintas" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 33. 2 APK sin la llave
dos $C/dos_sinllave $S/firmado-mia.apk $S/firmado-mia.apk KiwiNXT-arm64-SIN-LLAVE-smallinstall.apk KiwiNXT-arm64-SIN-LLAVE-smalldownload.apk; empaca $C/dos_sinllave
correr dos_sinllave 1 "title=APK de prueba" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 34. 2 APK con nombres que no son los esperados
dos $C/dos_raros $S/firmado-mia.apk $S/firmado-mia.apk a.apk b.apk; empaca $C/dos_raros
correr dos_raros 1 "no son el -smallinstall y el -smalldownload" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 35. uno de los 2 danado (sha256 no coincide)
dos $C/dos_danado $S/firmado-mia.apk $S/firmado-mia.apk; echo x >> $C/dos_danado/zip/KiwiNXT-arm64-smalldownload.apk; empaca $C/dos_danado
correr dos_danado 1 "title=APK danado" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 36. 3 APK
dos $C/tres $S/firmado-mia.apk $S/firmado-mia.apk; cp $S/firmado-mia.apk $C/tres/zip/otro.apk; empaca $C/tres
correr tres 1 "trae mas de 2" RUN=6 KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123
# 37. 2 APK contra una release anterior con la misma firma, sin secretos
dos $C/dos_r2 $S/firmado-mia.apk $S/firmado-mia.apk; empaca $C/dos_r2
echo "[{\"tag_name\":\"v158.0.8127.88-r1\",\"draft\":false,\"body\":\"| Certificado SHA-256 | \`${CERT_MIA^^}\` |\"}]" > $C/dos_r2/releases.json
echo '[{"ref":"refs/tags/v158.0.8127.88-r1"}]' > $C/dos_r2/tags.json
correr dos_r2 0 "Publicado: https://github.com/dueno/repo/releases/tag/v158.0.8127.88-r2" RUN=6

# --- el enlace "ver commits" va de commit a commit ---
# 38. la release anterior dice su commit: se compara desde ahi, no desde su etiqueta
COMMIT_R1=1111111111111111111111111111111111111111
r1_con_commit() { echo "[{\"tag_name\":\"v158.0.8127.88-r1\",\"draft\":false,\"body\":\"| Certificado SHA-256 | \`$CERT_MIA\` |\\n| Codigo | [x](https://github.com/dueno/repo/commit/$COMMIT_R1) |\"}]"; }
base $C/enlace; empaca $C/enlace; r1_con_commit > $C/enlace/releases.json
correr enlace 0 "compare/$COMMIT_R1...$SHA_RUN)" RUN=6
# 39. con el plan B (la etiqueta apunta a main) el enlace sigue siendo el del commit del run
base $C/enlace_b; empaca $C/enlace_b; r1_con_commit > $C/enlace_b/releases.json
correr enlace_b 0 "La etiqueta apunta a main" RUN=6 MOCK_403_SHA=1
ok "enlace_b: las notas comparan hasta el commit del APK" tiene $C/enlace_b/notas_publicadas.md "compare/$COMMIT_R1...$SHA_RUN)"
ok "enlace_b: dicen a donde apunta la etiqueta, en los 2 idiomas" antes $C/enlace_b/notas_publicadas.md "The tag points to \`main\`" "La etiqueta apunta a \`main\`"
# 40. si el commit del run ya no esta en el repo, no pone un enlace roto
base $C/enlace_sin; empaca $C/enlace_sin; r1_con_commit > $C/enlace_sin/releases.json; touch $C/enlace_sin/sin_commit
correr enlace_sin 0 "la etiqueta apunta a main" RUN=6
ok "enlace_sin: sin enlace a un commit que no existe" no_tiene $C/enlace_sin/notas_publicadas.md "/compare/"

# 40b. las notas en 2 idiomas sirven de release anterior: se leen su firma y su commit
base $C/cadena; empaca $C/cadena
jq -n --rawfile b $C/dos/notas_publicadas.md '[{tag_name:"v158.0.8127.88-r1", draft:false, body:$b}]' > $C/cadena/releases.json
correr cadena 0 "La firma coincide con la release v158.0.8127.88-r1" RUN=6
ok "cadena: compara desde el commit de esas notas" tiene $C/cadena/notas_publicadas.md "compare/$SHA_RUN...$SHA_RUN)"

# --- APK de un servidor, en un borrador de release (RUN=upcloud) ---
CHICO=KiwiNXT-arm64-smalldownload.apk
INSTALA=KiwiNXT-arm64-smallinstall.apk
borrador() {  # dir, apk instala, apk chica: deja un borrador (id 77) con los 2
  local M=$1
  rm -rf "$M"; mkdir -p "$M"
  cp "$2" "$M/asset_1"; cp "$3" "$M/asset_2"
  jq -n --arg i "$INSTALA" --arg c "$CHICO" \
    --arg di "sha256:$(sha256sum "$2" | cut -d' ' -f1)" --arg dc "sha256:$(sha256sum "$3" | cut -d' ' -f1)" \
    '[{id:77, tag_name:"untagged-abc", draft:true, body:"", assets:[
       {id:1, name:$i, state:"uploaded", digest:$di}, {id:2, name:$c, state:"uploaded", digest:$dc}]}]' > "$M/releases.json"
}
cambiar() { jq "$2" "$1/releases.json" > "$1/r.tmp" && mv "$1/r.tmp" "$1/releases.json"; }  # dir, filtro de jq
MIA=(KEYSTORE_B64="$B64_MIA" KEYSTORE_PASS=clave123)
# 41. normal: publica los 2 con la version que trae el APK, el commit escrito, y borra el borrador
borrador $C/upcloud $S/firmado-mia.apk $S/firmado-mia.apk
correr upcloud 0 "Publicado: https://github.com/dueno/repo/releases/tag/v158.0.8127.88-r1" RUN=UpCloud COMMIT=$SHA_RUN "${MIA[@]}"
ok "upcloud: publica los 2 APK" test -f $C/upcloud/asset_1-$INSTALA -a -f $C/upcloud/asset_2-$CHICO
ok "upcloud: no dice donde se compilo" no_tiene $C/upcloud/notas_publicadas.md "Compilado en"
ok "upcloud: ni que fue un servidor" no_tiene $C/upcloud/notas_publicadas.md "ervidor"
ok "upcloud: tampoco en ingles" no_tiene $C/upcloud/notas_publicadas.md "server"
ok "upcloud: pone el commit escrito" tiene $C/upcloud/notas_publicadas.md "/commit/$SHA_RUN)"
ok "upcloud: borra el borrador ya publicado" grep -qx 'borrado 77' $C/upcloud/borrados.txt
# 42. sin commit: usa el ultimo que cambio lo que se compila
borrador $C/up_sincommit $S/firmado-mia.apk $S/firmado-mia.apk
correr up_sincommit 0 "No escribiste el commit" RUN=upcloud "${MIA[@]}"
ok "up_sincommit: es el de git" tiene $C/up_sincommit/notas_publicadas.md \
  "/commit/$(git -C "$RAIZ" log --first-parent -1 --format=%H -- patches flags scripts config.env))"
# 43 y 44. commit que no existe o mal escrito
borrador $C/up_commitmalo $S/firmado-mia.apk $S/firmado-mia.apk
correr up_commitmalo 1 "No encuentro el commit fffffff" RUN=upcloud COMMIT=fffffff "${MIA[@]}"
borrador $C/up_commitraro $S/firmado-mia.apk $S/firmado-mia.apk
correr up_commitraro 1 "title=Commit" RUN=upcloud COMMIT='main;ls' "${MIA[@]}"
# 45. no hay borrador; uno que dejo este script al fallar no cuenta
borrador $C/up_nada $S/firmado-mia.apk $S/firmado-mia.apk; cambiar $C/up_nada '.[0].body = "| Certificado SHA-256 | x |"'
correr up_nada 1 "title=Sin borrador" RUN=upcloud "${MIA[@]}"
# 46. dos borradores con archivos
borrador $C/up_varios $S/firmado-mia.apk $S/firmado-mia.apk; cambiar $C/up_varios '. + [.[0] | .id = 78]'
correr up_varios 1 "title=Varios borradores" RUN=upcloud "${MIA[@]}"
# 47. el borrador trae la llave: no publica y avisa
borrador $C/up_llave $S/firmado-mia.apk $S/firmado-mia.apk; cambiar $C/up_llave '.[0].assets += [{id:3, name:"uc-release-key.keystore", state:"uploaded"}]'
correr up_llave 1 "title=Archivos de mas" RUN=upcloud "${MIA[@]}"
# 48. un APK a medio subir
borrador $C/up_medias $S/firmado-mia.apk $S/firmado-mia.apk; cambiar $C/up_medias '.[0].assets[1].state = "starter"'
correr up_medias 1 "title=Subida a medias" RUN=upcloud "${MIA[@]}"
# 49. lo que se bajo no es lo que GitHub dice que tiene
borrador $C/up_danado $S/firmado-mia.apk $S/firmado-mia.apk; echo x >> $C/up_danado/asset_2
correr up_danado 1 "title=APK danado" RUN=upcloud "${MIA[@]}"
# 50. nombre cambiado
borrador $C/up_nombre $S/firmado-mia.apk $S/firmado-mia.apk; cambiar $C/up_nombre '.[0].assets[0].name = "kiwi.apk"'
correr up_nombre 1 "title=Nombre del APK" RUN=upcloud "${MIA[@]}"
# 51. compilado en el servidor con otra llave (sin la Fase 2)
borrador $C/up_otrallave $S/firmado-otra.apk $S/firmado-otra.apk
correr up_otrallave 1 "carpeta mi-llave" RUN=upcloud "${MIA[@]}"
ok "up_otrallave: el borrador sigue ahi" test ! -e $C/up_otrallave/borrados.txt
# 52. esos mismos APK ya estan publicados
borrador $C/up_ya $S/firmado-mia.apk $S/firmado-mia.apk
cambiar $C/up_ya '. + [{id:5, tag_name:"v158.0.8127.88-r4", draft:false, body:"", assets:.[0].assets}]'
correr up_ya 1 "ya esta en la release v158.0.8127.88-r4" RUN=upcloud "${MIA[@]}"
# 53. si GitHub no deja publicar, el borrador no se borra aunque tenga la etiqueta que toca
borrador $C/up_falla $S/firmado-mia.apk $S/firmado-mia.apk; cambiar $C/up_falla '.[0].tag_name = "v158.0.8127.88-r1"'
correr up_falla 1 "GitHub no dejo crear la release" RUN=upcloud MOCK_422=1 "${MIA[@]}"
ok "up_falla: el borrador sigue ahi" test ! -e $C/up_falla/borrados.txt
fin
