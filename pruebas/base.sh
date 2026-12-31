#!/usr/bin/env bash
# shellcheck disable=SC2034
# Los commits fijos de config.env: 01-preparar.sh y build.sh no usan la base ni
# ungoogled-chromium si su etiqueta lleva a otro codigo, ni una version sin anotar. Y
# 13-anotar-base.sh, que la anota sin correr nada de ella. Usa repositorios de mentira.
source "$(dirname "$0")/util.sh"
export GIT_CONFIG_GLOBAL="$T/gitconfig" GIT_CONFIG_NOSYSTEM=1
git config --global user.name prueba; git config --global user.email prueba@example.com
git config --global init.defaultBranch main; git config --global advice.detachedHead false

V=9.8.7.6-1
# --- ungoogled-chromium de mentira ---
UGC="$T/ungoogled-chromium.git"; git init -q "$UGC"
echo bueno > "$UGC/archivo"; git -C "$UGC" add .; git -C "$UGC" commit -qm uno; git -C "$UGC" tag "$V"
UGC_BUENO="$(git -C "$UGC" rev-parse HEAD)"
# build.sh pide la direccion de GitHub: git la cambia por la carpeta de mentira.
git config --global "url.file://$UGC.insteadOf" https://github.com/ungoogled-software/ungoogled-chromium.git

# --- la base de mentira, con el mismo paso de bajada que build.sh ---
UCA="$T/base.git"; git init -q "$UCA"; mkdir "$UCA/patches"; : > "$UCA/patches/series"
printf 'chromium_version=9.8.7.6\nungoogled_chromium_version=9.8.7.6\nungoogled_chromium_revision=1\n' > "$UCA/.build_config"
echo 'official=true' > "$UCA/android_flags.release.gn"
cat > "$UCA/build.sh" <<'SH'
#!/usr/bin/env bash
set -eu -o pipefail
source .build_config
function prepare_repos {
  ## Clone ungoogled-chromium repo
  git clone https://github.com/ungoogled-software/ungoogled-chromium.git -b ${ungoogled_chromium_version}-${ungoogled_chromium_revision} \
   || return $?

  echo "SIGO CON LA DESCARGA"
}
for i in 1 2 3; do echo "intento $i"; rm -rf ungoogled-chromium; prepare_repos && s=0 && break || s=$?; done; (exit $s)
SH
chmod +x "$UCA/build.sh"
git -C "$UCA" add .; git -C "$UCA" commit -qm uno; git -C "$UCA" tag "$V"
UCA_BUENO="$(git -C "$UCA" rev-parse HEAD)"

# --- copia del proyecto que apunta a la base de mentira ---
P="$T/proyecto"; mkdir -p "$P/patches"
cp -R "$RAIZ/scripts" "$RAIZ/flags" "$RAIZ/config.env" "$P/"; cp -R "$RAIZ/patches/KiwiNext" "$P/patches/"
sed -i "s#^UCA_REPO=.*#UCA_REPO=\"file://$UCA\"#" "$P/config.env"
sin_fijar="$(cat "$P/config.env")"
fijar() {  # commit de la base, commit de ungoogled-chromium
  sed "s#^  \*) *UCA_COMMIT=\"\"; .*#  $V) UCA_COMMIT=\"$1\"; UGC_COMMIT=\"$2\" ;;\n&#" <<<"$sin_fijar" > "$P/config.env"
}
preparar() { rm -rf "$T/w"; UCA_TAG="${DE:-$V}" KN_ARCH=arm64 KN_WORKDIR="$T/w" KN_TODO_EN_UNO=1 bash "$P/scripts/01-preparar.sh" > "$T/log" 2>&1; }
construir() { ( cd "$T/w/uca" && ./build.sh ) > "$T/build.log" 2>&1; }
mover() { echo malo >> "$1/${2:-archivo}"; git -C "$1" add .; git -C "$1" commit -qm dos; git -C "$1" tag -f "$V" > /dev/null; }

fijar "$UCA_BUENO" "$UGC_BUENO"
ok "la base es la anotada: la prepara" preparar
ok "build.sh queda bien escrito" bash -n "$T/w/uca/build.sh"
ok "la revision va una sola vez en build.sh" eval '[[ "$(grep -c "# Kiwi NXT: commit fijo$" "$T/w/uca/build.sh")" == 1 ]]'
ok "ungoogled-chromium es el anotado: build.sh sigue" construir
ok "y llega al resto de la descarga" tiene "$T/build.log" 'SIGO CON LA DESCARGA'

SERIE="$T/w/uca/patches/series"
ok "los parches de las subcarpetas quedan en su carpeta" test -s "$T/w/uca/patches/KiwiNext/helium/core/noise/kiwi-perfil-privacidad.patch"
ok "van despues de los sueltos, en el orden de su lista" \
  cmp <(grep '^KiwiNext/.*/' "$SERIE") <(grep '^KiwiNext/' "$SERIE" | tail -n "$(grep -c '\.patch$' "$P/patches/KiwiNext/series")")
ok "las versiones anteriores no se compilan" no_tiene "$SERIE" 'anteriores/'
echo > "$P/patches/KiwiNext/helium/ui/olvidado.patch"
ok "un parche de subcarpeta que falta en la lista: se detiene" eval '! preparar'
ok "y dice cual es" tiene "$T/log" '> helium/ui/olvidado.patch'
rm "$P/patches/KiwiNext/helium/ui/olvidado.patch"

printf '%s\n' "$sin_fijar" > "$P/config.env"
ok "una version sin commits anotados: no la prepara" eval '! preparar'
ok "ni la baja" test ! -e "$T/w"
ok "y dice como anotarla" tiene "$T/log" "13-anotar-base.sh $V --anotar"
export KN_BASE_SIN_COMPROBAR=si
ok "KN_BASE_SIN_COMPROBAR=si: se puede probar" preparar
ok "pero avisa que no comprueba la base" tiene "$T/log" "no tiene el commit de $V"
ok "y que no comprueba ungoogled-chromium" tiene "$T/log" 'no tiene el commit de ungoogled-chromium'
unset KN_BASE_SIN_COMPROBAR
fijar "$UCA_BUENO" ""
ok "si falta solo el de ungoogled-chromium: tampoco la prepara" eval '! preparar'
fijar "" "$UGC_BUENO"
ok "si falta solo el de la base: tampoco" eval '! preparar'

# --- 13-anotar-base.sh ---
# La version nueva intenta correr algo de las formas que tendria a mano: su .build_config es
# un script, y su build.sh y las utilidades de ungoogled-chromium tambien.
N=9.9.0.1-2; MARCA="$T/corrio"
printf 'touch "%s"\nchromium_version=9.9.0.1\nungoogled_chromium_version=9.9.0.1\nungoogled_chromium_revision=2\n: "$(touch "%s")"\n' "$MARCA" "$MARCA" > "$UCA/.build_config"
printf '#!/bin/bash\ntouch "%s"\n' "$MARCA" > "$UCA/build.sh"
git -C "$UCA" add .; git -C "$UCA" commit -qm nueva; git -C "$UCA" tag -a "$N" -m anotada; UCA_N="$(git -C "$UCA" rev-parse HEAD)"
mkdir -p "$UGC/utils"; printf 'open("%s", "w")\n' "$MARCA" > "$UGC/utils/domain_substitution.py"
git -C "$UGC" add .; git -C "$UGC" commit -qm nueva; git -C "$UGC" tag -a "$N" -m anotada; UGC_N="$(git -C "$UGC" rev-parse HEAD)"
git -C "$UCA" tag 9.10.0.0-beta; git -C "$UCA" tag 10.0-1   # no son versiones de la base
anotar() { : > "$T/salida"; GITHUB_OUTPUT="$T/salida" bash "$P/scripts/13-anotar-base.sh" "$@" > "$T/log" 2>&1; }
anotada() { grep -qx "uca_tag=$1" "$T/salida" && grep -qx "base_anotada=$2" "$T/salida"; }  # version, si/no
fijar "$UCA_BUENO" "$UGC_BUENO"; antes="$(cat "$P/config.env")"
ok "13 ultima: encuentra la mas nueva" anotar ultima
ok "13 dice que no esta anotada" anotada "$N" no
ok "13 muestra los 2 commits, no los de las etiquetas" eval 'tiene "$T/log" "$UCA_N" && tiene "$T/log" "$UGC_N"'
ok "13 sin --anotar: no toca config.env" eval '[[ "$(cat "$P/config.env")" == "$antes" ]]'
ok "06 con una version sin anotar: se detiene" eval '! bash "$P/scripts/06-probar-version.sh" "$N" --aplicar > "$T/log" 2>&1'
ok "06 dice como anotarla" tiene "$T/log" "13-anotar-base.sh $N --anotar"
ok "06 no toca config.env" eval '[[ "$(cat "$P/config.env")" == "$antes" ]]'
ok "13 --anotar" anotar ultima --anotar
ok "13 la deja anotada" anotada "$N" si
ok "13 agrega una sola linea a config.env" eval '[[ "$(diff <(echo "$antes") "$P/config.env" | grep "^[<>]")" == ">   $N) UCA_COMMIT=\"$UCA_N\"; UGC_COMMIT=\"$UGC_N\" ;;" ]]'
ok "13 no cambia la version que se usa" eval '(unset UCA_TAG; source "$P/config.env"; [[ "$UCA_TAG" == "$(unset UCA_TAG; source "$RAIZ/config.env"; echo "$UCA_TAG")" ]])'
ok "13 otra vez: ya esta anotada y no la repite" eval 'anotar "$N" --anotar && anotada "$N" si && [[ $(grep -c "^  $N) UCA_COMMIT" "$P/config.env") == 1 ]]'
ok "hasta aqui no corrio nada de la base ni de ungoogled-chromium" test ! -e "$MARCA"
ok "el control si lo ve: su .build_config corre algo" eval 'bash "$UCA/.build_config"; [[ -e "$MARCA" ]]'
rm -f "$MARCA"
echo mas > "$UCA/otro"; git -C "$UCA" add .; git -C "$UCA" commit -qm movida; git -C "$UCA" tag -f "$N" > /dev/null
ok "se movio la etiqueta despues de anotarla: no la prepara" eval '! DE="$N" preparar'
ok "13 una version que no existe: error" eval '! anotar 1.2.3.4-5'
ok "13 algo que no es una version: error" eval '! anotar "../otra" && ! anotar "1.2.3.4-5#"'
printf 'ungoogled_chromium_version=$(touch %s)\nungoogled_chromium_revision=1\n' "$MARCA" > "$UCA/.build_config"
git -C "$UCA" add .; git -C "$UCA" commit -qm rara; git -C "$UCA" tag 9.9.0.2-1
ok "13 un .build_config raro: error, sin correrlo" eval '! anotar 9.9.0.2-1 --anotar && [[ ! -e "$MARCA" ]] && no_tiene "$P/config.env" 9.9.0.2-1'

fijar "$UCA_BUENO" "$UGC_BUENO"
mover "$UGC"
ok "se movio la etiqueta de ungoogled-chromium: la base se prepara igual" preparar
ok "pero build.sh se detiene" eval '! construir'
ok "antes de seguir con la descarga" no_tiene "$T/build.log" 'SIGO CON LA DESCARGA'
ok "sin reintentar" no_tiene "$T/build.log" 'intento 2'

mover "$UCA" extra
ok "se movio la etiqueta de la base: no la prepara" eval '! preparar'
ok "dice que cambio" tiene "$T/log" 'cambio de codigo'
ok "y no deja lo que bajo" test ! -e "$T/w/uca"

ok "config.env anota los 2 commits de la version que se compila" \
  bash -c 'source "$1/config.env"; [[ "$UCA_COMMIT" =~ ^[0-9a-f]{40}$ && "$UGC_COMMIT" =~ ^[0-9a-f]{40}$ ]]' _ "$RAIZ"
fin
