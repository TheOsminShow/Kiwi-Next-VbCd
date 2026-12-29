#!/usr/bin/env bash
# Los commits fijos de config.env: 01-preparar.sh y build.sh no usan la base ni
# ungoogled-chromium si su etiqueta lleva a otro codigo. Usa repositorios de mentira.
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
preparar() { rm -rf "$T/w"; UCA_TAG="$V" KN_ARCH=arm64 KN_WORKDIR="$T/w" KN_TODO_EN_UNO=1 bash "$P/scripts/01-preparar.sh" > "$T/log" 2>&1; }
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
ok "una version sin commits anotados se puede probar" preparar
ok "pero avisa que no comprueba la base" tiene "$T/log" "no tiene el commit de $V"
ok "y que no comprueba ungoogled-chromium" tiene "$T/log" 'no tiene el commit de ungoogled-chromium'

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
