#!/usr/bin/env bash
# kn-actualizar-arbol.sh: cambiar parches y flags sobre un arbol ya compilado. Usa una base
# y un Chromium de mentira, y compara siempre con el mismo arbol hecho de cero.
source "$(dirname "$0")/util.sh"
A="$RAIZ/scripts/kn-actualizar-arbol.sh"
command -v filterdiff > /dev/null || sudo -n apt-get install -y -qq patchutils > /dev/null 2>&1
command -v filterdiff > /dev/null || { echo "Falta filterdiff (sudo apt install patchutils)"; exit 1; }

# --- Chromium de mentira: 4 archivos de 60 lineas ---
O="$T/original"; mkdir -p "$O/chrome" "$O/ui"
for f in chrome/a.cc chrome/b.cc chrome/c.cc ui/d.cc; do
  for i in $(seq 1 60); do echo "$f linea $i"; done > "$O/$f"
done
sed -i '30s#$# http://a.gstatic.com/x#' "$O/ui/d.cc"  # para la segunda sustitucion de dominios

# parche SALIDA ARCHIVO LINEA TEXTO [ARCHIVO LINEA TEXTO]...: cambia esas lineas del original
parche() {
  local s="$1" t; shift
  t="$(mktemp -d "$T/p.XXXX")"; mkdir -p "$t/a" "$t/b" "$(dirname "$s")"
  while (( $# )); do
    mkdir -p "$t/a/$(dirname "$1")" "$t/b/$(dirname "$1")"
    [[ -f "$t/b/$1" ]] || { cp "$O/$1" "$t/a/$1"; cp "$O/$1" "$t/b/$1"; }
    sed -i "$2s#.*#$3#" "$t/b/$1"; shift 3
  done
  (cd "$t" && diff -ru a b) | sed -E 's/^(---|\+\+\+) ([^\t]*)\t.*/\1 \2/' > "$s"
}
# base DIR: base preparada, como la deja 01-preparar.sh
base() {
  mkdir -p "$1"
  printf 'chromium_version=159.0.1.2\nungoogled_chromium_android_revision=1\n' > "$1/.build_config"
  echo 'solutions = []' > "$1/.gclient"
  echo 'flag_base=true' > "$1/android_flags.gn"; echo 'debug=true' > "$1/android_flags.debug.gn"
  printf 'official=true\nkiwi=1\n' > "$1/android_flags.release.gn"
  cat > "$1/build.sh" <<'FIN'
#!/bin/bash
echo preparar
build_fingerprint() {
  printf '%s\n' "${chromium_version}-${ungoogled_chromium_android_revision}"
  ( cat patches/series; find patches -name '*.patch' -type f | sort | xargs cat ) | sha256sum | cut -d' ' -f1
  cat build.sh .build_config .gclient android_flags.gn android_flags.release.gn \
      android_flags.debug.gn 2>/dev/null | sha256sum | cut -d' ' -f1
}
## Set compiler flags
ninja todo
FIN
  parche "$1/patches/Base/uno.patch" chrome/a.cc 5 'base uno' chrome/b.cc 5 'base uno'
  parche "$1/patches/Base/dos.patch" chrome/a.cc 25 'base dos' ui/d.cc 10 'base dos'
  parche "$1/patches/KiwiNext/k1.patch" chrome/a.cc 45 'kiwi 1' chrome/c.cc 8 'kiwi 1'
  parche "$1/patches/KiwiNext/k2.patch" chrome/c.cc 30 'kiwi 2'
  printf 'Base/uno.patch\n#Base/apagado.patch\nBase/dos.patch\nKiwiNext/k1.patch\nKiwiNext/k2.patch\n' > "$1/patches/series"
}
huella() { ( cd "$1" || exit; source ./.build_config; eval "$(sed -n '/^build_fingerprint() {/,/^}/p' build.sh)"; build_fingerprint | sha256sum | cut -d' ' -f1 ); }
# de_cero BASE ARBOL: lo que hace build.sh hasta antes de ninja
de_cero() {
  local p out="$2/src/out/Default"
  mkdir -p "$out"; cp -R "$O/." "$2/src/"
  grep -v '^#' "$1/patches/series" | while read -r p; do
    patch -p1 -s --no-backup-if-mismatch -d "$2/src" < "$1/patches/$p" || echo "NO ENTRA $p"
  done
  if [[ -f "$1/domain_sub_2.list" ]]; then  # despues de los parches, como build.sh
    mkdir -p "$2/ungoogled-chromium"
    echo 'gstatic([A-Za-z\-]*?\\*?)\.com#95tat1c\g<1>.qjz9zk' > "$2/ungoogled-chromium/domain_regex.list"
    (cd "$2/src" && xargs sed -i 's/gstatic\.com/95tat1c.qjz9zk/g' < "$1/domain_sub_2.list")
  fi
  { echo 'ugc=1'; cat "$1/android_flags.gn" "$1/android_flags.release.gn"; echo 'llave="x"'; echo 'target_cpu="arm64"'; } > "$out/args.gn"
  printf 'build x\nfingerprint %s\n' "$(huella "$1")" > "$out/.build-stamp"
  find "$2/src" -type f -exec touch -d '2026-01-01' {} +
}
# escenario NOMBRE [github]: arbol compilado con la base normal; deja V (vieja), N (nueva), W (arbol)
# Con DOMINIOS=1, la base cambia los dominios de ui/d.cc despues de los parches.
escenario() {
  E="$T/$1"; V="$E/vieja"; N="$E/nueva"; W="$E/arbol"; mkdir -p "$E"
  base "$V"; base "$N"
  [[ -z "${DOMINIOS:-}" ]] || echo ./ui/d.cc | tee "$V/domain_sub_2.list" > "$N/domain_sub_2.list"
  de_cero "$V" "$W"
  if [[ "${2:-}" == github ]]; then UGC_WORK="$W" KN_UCA="$V" bash "$A" --anotar > /dev/null
  else cp -a "$V/." "$W/"; fi
  cp -a "$W/src" "$E/src-antes"
}
actualizar() { UGC_WORK="$W" KN_UCA="$N" bash "$A" > "$E/log" 2>&1; }
sale() { actualizar; [[ $? == "$1" ]] || { cat "$E/log"; return 1; }; }
codigo_igual() { diff -r -x .build-stamp -x kiwi-next-aplicados "$1" "$2"; }
como_de_cero() { rm -rf "$E/ref"; de_cero "$N" "$E/ref"; codigo_igual "$E/ref/src" "$W/src"; }
sin_tocar() { codigo_igual "$E/src-antes" "$W/src" && cmp "$E/src-antes/out/Default/.build-stamp" "$W/src/out/Default/.build-stamp"; }
reanuda() { [[ "$(grep -m1 ^fingerprint "$W/src/out/Default/.build-stamp" | cut -d' ' -f2)" == "$(huella "$1")" ]]; }
fecha_vieja() { [[ "$(date -r "$W/src/$1" +%F)" == 2026-01-01 ]]; }

escenario igual
ok "sin cambios: no toca nada" sale 0
ok "sin cambios: lo dice" tiene "$E/log" 'ya tiene los parches actuales'

escenario kiwi
parche "$N/patches/KiwiNext/k1.patch" chrome/a.cc 45 'kiwi 1 corregido' chrome/c.cc 8 'kiwi 1'
ok "servidor, cambia un parche de Kiwi: sigue" sale 0
ok "servidor, cambia un parche de Kiwi: queda como de cero" como_de_cero
ok "servidor: build.sh del arbol acepta reanudar" reanuda "$W"
ok "un archivo que no cambia conserva su fecha" fecha_vieja chrome/c.cc
ok "no quita los de la base si solo cambio uno de Kiwi" no_tiene "$E/log" 'Base/'
ok "otra vez con lo mismo: ya esta al dia" sale 0

escenario base
parche "$N/patches/Base/uno.patch" chrome/a.cc 5 'base uno corregido' chrome/b.cc 5 'base uno'
ok "cambia un parche de la base: sigue" sale 0
ok "cambia un parche de la base: queda como de cero" como_de_cero
ok "cambia un parche de la base: recompila solo ese archivo" fecha_vieja chrome/b.cc

escenario orden
parche "$N/patches/Base/tres.patch" chrome/a.cc 55 'base tres' chrome/b.cc 40 'base tres'
rm "$N/patches/KiwiNext/k2.patch"
printf 'Base/tres.patch\nBase/uno.patch\nBase/dos.patch\nKiwiNext/k1.patch\n' > "$N/patches/series"
ok "uno nuevo al principio y uno quitado: sigue" sale 0
ok "uno nuevo al principio y uno quitado: queda como de cero" como_de_cero
ok "el parche quitado ya no esta junto al arbol" test ! -e "$W/patches/KiwiNext/k2.patch"

escenario flags
printf 'official=true\nkiwi=2\nnueva=true\n' > "$N/android_flags.release.gn"
ok "cambian las flags: sigue" sale 0
ok "cambian las flags: args.gn queda como de cero, con la llave" como_de_cero

escenario ninja
sed -i 's/^ninja todo/ninja -k 200 todo/' "$N/build.sh"
ok "solo cambia como se llama a ninja: sigue" sale 0
ok "solo cambia como se llama a ninja: el arbol usa el nuevo" reanuda "$N"

escenario commitfijo
sed -i 's/^echo preparar$/&\n  [[ x == x ]] || exit 1 # Kiwi NXT: commit fijo/' "$N/build.sh"
ok "solo se agrega la revision del commit: sigue" sale 0
ok "solo se agrega la revision del commit: el arbol usa el nuevo" reanuda "$N"

escenario preparacion
sed -i 's/^echo preparar/echo preparar distinto/' "$N/build.sh"
ok "cambia la preparacion: pide empezar de cero" sale 3
ok "cambia la preparacion: no toca nada" sin_tocar

escenario version
sed -i 's/159.0.1.2/159.0.1.3/' "$N/.build_config"
ok "otra version de Chromium: pide empezar de cero" sale 3
ok "otra version de Chromium: no toca nada" sin_tocar

escenario choque
sed -i '46s/.*/otra cosa/' "$W/src/chrome/a.cc"; rm -rf "$E/src-antes"; cp -a "$W/src" "$E/src-antes"
parche "$N/patches/KiwiNext/k1.patch" chrome/a.cc 45 'kiwi 1 corregido' chrome/c.cc 9 'kiwi 1'
ok "un parche no se deja quitar: pide empezar de cero" sale 3
ok "un parche no se deja quitar: el codigo queda como estaba" sin_tocar

escenario desconocido
sed -i 's/^fingerprint .*/fingerprint 0000/' "$W/src/out/Default/.build-stamp"
rm -rf "$E/src-antes"; cp -a "$W/src" "$E/src-antes"
ok "no se sabe con que se compilo: pide empezar de cero" sale 3
ok "no se sabe con que se compilo: no toca nada" sin_tocar

escenario github github
parche "$N/patches/Base/dos.patch" chrome/a.cc 25 'base dos corregido' ui/d.cc 10 'base dos'
ok "GitHub, con la nota del arbol: sigue" sale 0
ok "GitHub: queda como de cero" como_de_cero
ok "GitHub: no deja la base junto al arbol" test ! -e "$W/build.sh"

escenario notavieja github
NOTA="$W/src/out/Default/kiwi-next-aplicados"; rm -rf "$NOTA"; mkdir "$NOTA"
cp "$V/patches/series" "$V"/patches/KiwiNext/*.patch "$NOTA/"
parche "$N/patches/KiwiNext/k2.patch" chrome/c.cc 30 'kiwi 2 corregido'
ok "nota de antes, solo con los parches de Kiwi: sigue" sale 0
ok "nota de antes: queda como de cero" como_de_cero

escenario notavieja2 github
NOTA="$W/src/out/Default/kiwi-next-aplicados"; rm -rf "$NOTA"; mkdir "$NOTA"
cp "$V/patches/series" "$V"/patches/KiwiNext/*.patch "$NOTA/"
# shellcheck disable=SC2016
sed -i 's/^ninja todo/ninja ${KN_NINJA_K:+-k ${KN_NINJA_K}} todo/' "$N/build.sh"
parche "$N/patches/KiwiNext/k2.patch" chrome/c.cc 30 'kiwi 2 corregido'
ok "nota de antes y build.sh sin KN_NINJA_K: sigue" sale 0
ok "nota de antes y build.sh sin KN_NINJA_K: queda como de cero" como_de_cero

escenario carpetas github
NOTA="$W/src/out/Default/kiwi-next-aplicados"; rm -rf "$NOTA"; mkdir "$NOTA"
cp "$V/patches/series" "$V"/patches/KiwiNext/*.patch "$NOTA/"
parche "$N/patches/KiwiNext/helium/core/k3.patch" chrome/b.cc 50 'kiwi 3'
echo KiwiNext/helium/core/k3.patch >> "$N/patches/series"
ok "nota de antes y un parche nuevo en una subcarpeta: sigue" sale 0
ok "nota de antes y un parche nuevo en una subcarpeta: queda como de cero" como_de_cero

DOMINIOS=1 escenario dominios github
parche "$N/patches/KiwiNext/k3.patch" ui/d.cc 30 'sin esa direccion' ui/d.cc 33 'otra http://b.gstatic.com/y'
echo KiwiNext/k3.patch >> "$N/patches/series"
ok "un parche nuevo quita un dominio que el arbol ya tiene cambiado: sigue" sale 0
ok "un parche nuevo quita un dominio que el arbol ya tiene cambiado: queda como de cero" como_de_cero
ok "el dominio que agrega ese parche tambien queda cambiado" tiene "$W/src/ui/d.cc" 'b.95tat1c.qjz9zk/y'

DOMINIOS=1 escenario dominios2 github
sed -i '/k1.patch/d' "$N/patches/series"; rm "$N/patches/KiwiNext/k1.patch"
parche "$N/patches/Base/dos.patch" chrome/a.cc 25 'base dos' ui/d.cc 28 'base dos, cerca del dominio'
ok "un parche cambia de lugar junto a un dominio cambiado: sigue" sale 0
ok "un parche cambia de lugar junto a un dominio cambiado: queda como de cero" como_de_cero

DOMINIOS=1 escenario dominios3 github
rm "$W/ungoogled-chromium/domain_regex.list"
parche "$N/patches/Base/dos.patch" chrome/a.cc 25 'base dos' ui/d.cc 28 'base dos, cerca del dominio'
ok "no estan las reglas de los dominios: pide empezar de cero" sale 3
ok "no estan las reglas de los dominios: no toca nada" sin_tocar
fin
