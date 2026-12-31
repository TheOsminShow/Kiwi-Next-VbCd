#!/usr/bin/env bash
# Descarga ungoogled-chromium-android en la version fijada y le inyecta
# las capas de Kiwi Next (parches + flags). No descarga Chromium todavia:
# eso lo hace 03-compilar.sh.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$ROOT/config.env"

UCA_DIR="$KN_WORKDIR/uca"

case "$KN_ARCH" in
  arm64|arm|x86|x64) ;;
  *) echo "KN_ARCH='$KN_ARCH' no es valido (usa arm64, arm, x86 o x64)"; exit 1 ;;
esac
if [[ ! "$KN_PACKAGE" =~ ^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$ ]]; then
  echo "KN_PACKAGE='$KN_PACKAGE' no es un nombre de paquete Android valido"; exit 1
fi
# El nombre va dentro de un XML de Android: solo letras, numeros, espacios y . - ( )
if [[ ! "$KN_NOMBRE" =~ ^[A-Za-z0-9][A-Za-z0-9\ .()-]{0,39}$ ]]; then
  echo "KN_NOMBRE='$KN_NOMBRE' no sirve: usa hasta 40 letras, numeros, espacios, puntos, guiones o parentesis"; exit 1
fi
if [[ ! "$KN_REPO" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]]; then
  echo "KN_REPO='$KN_REPO' no sirve: escribe dueno/repositorio, por ejemplo TheOsminShow/kiwi-next-vbcd"; exit 1
fi

# Una etiqueta sin sus 2 commits en config.env puede llevar a cualquier codigo, y los
# programas de la base corren aqui. KN_BASE_SIN_COMPROBAR=si la deja pasar: compilar.yml lo
# pone solo al compilar sin tu llave.
if [[ -z "$UCA_COMMIT" || -z "$UGC_COMMIT" ]] && [[ "${KN_BASE_SIN_COMPROBAR:-}" != si ]]; then
  echo "config.env no tiene los commits de la base $UCA_TAG: no la uso sin comprobarla."
  echo "Miralos y anotalos, sin correr nada de ella: ./scripts/13-anotar-base.sh $UCA_TAG --anotar"
  exit 1
fi

if [[ -e "$UCA_DIR" ]]; then
  echo "Ya existe $UCA_DIR."
  echo "Para empezar de cero, borrala tu mismo y vuelve a correr este script:"
  echo "  rm -rf \"$UCA_DIR\""
  exit 1
fi

mkdir -p "$KN_WORKDIR"
echo "== 1/5 Clonando ungoogled-chromium-android $UCA_TAG"
git clone --depth 1 --branch "$UCA_TAG" "$UCA_REPO" "$UCA_DIR"
# La etiqueta tiene que llevar al commit anotado en config.env, antes de usar nada de ahi.
commit="$(git -C "$UCA_DIR" rev-parse HEAD)"
if [[ -z "$UCA_COMMIT" ]]; then
  echo "   AVISO: config.env no tiene el commit de $UCA_TAG: uso $commit sin comprobarlo."
elif [[ "$commit" != "$UCA_COMMIT" ]]; then
  rm -rf "$UCA_DIR"   # se acaba de bajar aqui: no queda para la siguiente vez
  echo "La base $UCA_TAG cambio de codigo: esperaba el commit $UCA_COMMIT y llego $commit."
  echo "No sigo. Revisa en $UCA_REPO por que se movio esa etiqueta antes de cambiar config.env."
  exit 1
fi

# Chromium mas nuevo que el de la base (ver KN_CHROMIUM en config.env).
if [[ -n "$KN_UGC" ]]; then
  echo "   Chromium $KN_CHROMIUM en lugar de ${UCA_TAG%-*} (ungoogled-chromium $KN_UGC)"
  ADELANTO="$ROOT/patches/adelanto/$UCA_TAG"
  [[ -d "$ADELANTO" ]] || { echo "Falta la carpeta $ADELANTO"; exit 1; }
  cambiados=0
  while IFS= read -r p; do
    # Un nombre mal escrito se copiaria sin usarse: mejor detenerse.
    grep -qxF "$p" "$UCA_DIR/patches/series" || { echo "patches/adelanto: la base no usa $p"; exit 1; }
    cp "$ADELANTO/$p" "$UCA_DIR/patches/$p"
    cambiados=$((cambiados+1))
  done < <(cd "$ADELANTO" && find . -name '*.patch' -type f | sed 's#^\./##' | sort)
  quitados=0
  while IFS= read -r p; do
    grep -qxF "$p" "$UCA_DIR/patches/series" || { echo "patches/adelanto/quitar.list: la base no usa $p"; exit 1; }
    grep -vxF "$p" "$UCA_DIR/patches/series" > "$UCA_DIR/patches/series.nuevo"
    mv "$UCA_DIR/patches/series.nuevo" "$UCA_DIR/patches/series"
    quitados=$((quitados+1))
  done < <(grep -vE '^[[:space:]]*(#|$)' "$ADELANTO/quitar.list" 2>/dev/null || true)
  sed -i -E -e "s/^chromium_version=.*/chromium_version=$KN_CHROMIUM/" \
    -e "s/^ungoogled_chromium_version=.*/ungoogled_chromium_version=${KN_UGC%-*}/" \
    -e "s/^ungoogled_chromium_revision=.*/ungoogled_chromium_revision=${KN_UGC##*-}/" "$UCA_DIR/.build_config"
  # Para que el APK diga de que base sale (.github/scripts/kn-firmar.sh).
  echo "uca_base=$UCA_TAG" >> "$UCA_DIR/.build_config"
  for v in "chromium_version=$KN_CHROMIUM" "ungoogled_chromium_version=${KN_UGC%-*}" "ungoogled_chromium_revision=${KN_UGC##*-}"; do
    grep -qxF "$v" "$UCA_DIR/.build_config" || { echo "No pude poner $v en .build_config (cambio el archivo de la base)"; exit 1; }
  done
  # build.sh crea vacio un archivo que ungoogled borra. En Chromium 159 ya no existe ni su
  # carpeta y ese paso detendria la compilacion: se hace solo si la carpeta esta.
  sed -i 's#^  \[\[ -f \${psa_dat} \]\] || : > \${psa_dat}$#  [[ ! -d ${psa_dat%/*} || -f ${psa_dat} ]] || : > ${psa_dat}#' "$UCA_DIR/build.sh"
  if grep -q '^  \[\[ -f \${psa_dat}' "$UCA_DIR/build.sh"; then
    echo "No pude corregir el paso de psa_dat en build.sh (cambio el script de la base)"; exit 1
  fi
  # Chromium 159 quito el argumento android_override_version_name (el APK ya toma la
  # version de chrome/VERSION) y gn se detiene con un argumento que no existe.
  sed -i "s#^  printf '.nandroid_override_version_name=#  ! grep -q android_override_version_name build/config/android/config.gni || &#; s#config.gni ||   printf#config.gni || printf#" "$UCA_DIR/build.sh"
  if grep -q "^  printf '.nandroid_override_version_name" "$UCA_DIR/build.sh"; then
    echo "No pude corregir android_override_version_name en build.sh (cambio el script de la base)"; exit 1
  fi
  echo "   $cambiados parche(s) de la base cambiados y $quitados quitado(s) (patches/adelanto/$UCA_TAG)"
fi

# build.sh baja ungoogled-chromium por su etiqueta y corre sus programas: se le agrega la
# misma comprobacion. Con exit y no return, para que no lo reintente 10 veces. La marca del
# final le dice a kn-actualizar-arbol.sh que esta linea no cambia el arbol.
if [[ -n "$UGC_COMMIT" ]]; then
  sed -i '/^  git clone https:\/\/github.com\/ungoogled-software\/ungoogled-chromium.git /{n;/^   || return \$?$/a\
  [[ "$(git -C ungoogled-chromium rev-parse HEAD)" == "'"$UGC_COMMIT"'" ]] || { echo "FATAL: ungoogled-chromium no es el commit '"$UGC_COMMIT"' de config.env."; exit 1; } # Kiwi NXT: commit fijo
}' "$UCA_DIR/build.sh"
  grep -q '# Kiwi NXT: commit fijo$' "$UCA_DIR/build.sh" \
    || { echo "No pude fijar el commit de ungoogled-chromium en build.sh (cambio el script de la base)"; exit 1; }
else
  echo "   AVISO: config.env no tiene el commit de ungoogled-chromium para $UCA_TAG: build.sh lo usara sin comprobarlo."
fi

echo "== 2/5 Agregando parches de Kiwi NXT (nombre: $KN_NOMBRE, repo: $KN_REPO)"
shopt -s nullglob
KIWI="$ROOT/patches/KiwiNext"
# Primero los sueltos, en orden alfabetico. Luego los de las subcarpetas (las mismas de
# Helium), en el orden de patches/KiwiNext/series. "anteriores" no se compila.
sueltos=("$KIWI"/*.patch)
mapfile -t en_carpetas < <(grep -v -E '^[[:space:]]*(#|$)' "$KIWI/series" 2>/dev/null || true)
if ! diff <(printf '%s\n' "${en_carpetas[@]}" | sort) \
     <(cd "$KIWI" && { find . -mindepth 2 -name '*.patch' ! -path './anteriores/*' -printf '%P\n' | grep . || echo; } | sort); then
  echo "patches/KiwiNext/series no coincide con los parches de las subcarpetas:"
  echo "  < esta en la lista y no existe    > existe y falta en la lista"
  exit 1
fi
added=0
for name in "${sueltos[@]#"$KIWI"/}" "${en_carpetas[@]}"; do
  mkdir -p "$(dirname "$UCA_DIR/patches/KiwiNext/$name")"
  sed -e "s#@KN_NOMBRE@#$KN_NOMBRE#g" -e "s#@KN_REPO@#$KN_REPO#g" "$KIWI/$name" > "$UCA_DIR/patches/KiwiNext/$name"
  echo "KiwiNext/$name" >> "$UCA_DIR/patches/series"
  echo "   + KiwiNext/$name"
  added=$((added+1))
done
echo "   $added parche(s) agregados al final de patches/series"

echo "   + nombre \"$KN_NOMBRE\" en los textos del navegador (scripts/kn-marca-textos.py)"
mkdir -p "$UCA_DIR/kiwi-nxt"
cp "$ROOT/scripts/kn-marca-textos.py" "$UCA_DIR/kiwi-nxt/"
# Corre dentro de build.sh justo despues de aplicar los parches. Al continuar un arbol
# ya compilado build.sh no pasa por ahi: lo corre scripts/kn-actualizar-arbol.sh.
LINEA_PARCHES='  python3 ungoogled-chromium/utils/patches.py apply src patches'
if grep -qxF "$LINEA_PARCHES" "$UCA_DIR/build.sh"; then
  sed -i "/^  python3 ungoogled-chromium\/utils\/patches.py apply src patches\$/a\\  python3 kiwi-nxt/kn-marca-textos.py src '$KN_NOMBRE'" "$UCA_DIR/build.sh"
  grep -qF "kiwi-nxt/kn-marca-textos.py src" "$UCA_DIR/build.sh" || { echo "No pude agregar el cambio de nombre a build.sh"; exit 1; }
else
  echo "   AVISO: build.sh de la base cambio y no encontre donde poner el cambio de nombre: los textos diran Chromium."
fi

echo "== 3/5 Agregando flags de Kiwi NXT (paquete: $KN_PACKAGE)"
sed "s#@KN_PACKAGE@#$KN_PACKAGE#g" "$ROOT/flags/kiwi-next.gn" >> "$UCA_DIR/android_flags.release.gn"
if [[ "$KN_ARCH" == "arm64" ]]; then
  cat "$ROOT/flags/kiwi-next-arm64.gn" >> "$UCA_DIR/android_flags.release.gn"
  echo "   + perfil de velocidad de Google (solo arm64)"
fi

echo "== 4/5 Sin WebView del sistema (Kiwi Next no la necesita: ahorra horas y RAM al compilar)"
sed -i -E 's#(ninja_build "\$\{output_folder\}" "\$\{TARGET_EXPANDED\}" chrome_public_apk) system_webview(_64)?_apk$#\1#' "$UCA_DIR/build.sh"
if grep -q 'chrome_public_apk system_webview' "$UCA_DIR/build.sh"; then
  echo "   No pude quitar la WebView de build.sh (cambio el script de la base). Se compilara igual, solo tarda mas."
else
  echo "   WebView fuera"
fi

# KN_NINJA_K (servidor/compilar-todo.sh): cuantas fallas juntar antes de detenerse. Sin
# la variable, ninja se detiene en la primera, como siempre.
# shellcheck disable=SC2016
sed -i 's#"\$ninja_bin" \${NINJA_JOBS:+-j \${NINJA_JOBS}}#& ${KN_NINJA_K:+-k ${KN_NINJA_K}}#' "$UCA_DIR/build.sh"
grep -q 'KN_NINJA_K' "$UCA_DIR/build.sh" \
  || echo "   AVISO: no encontre como llama build.sh a ninja (cambio el script de la base): se detendra en el primer error."

echo "== 5/5 Arquitectura: $KN_ARCH"
if [[ "$KN_ARCH" == "x64" ]]; then
  # La base solo acepta arm64/arm/x86. Habilitamos x64 (sin probar por ellos).
  for f in build.sh bundle_generate_apk.sh; do
    sed -i 's#\[\[ "\$ARCH" != "x86" \]\]; then#[[ "$ARCH" != "x86" ]] \&\& [[ "$ARCH" != "x64" ]]; then#' "$UCA_DIR/$f"
    grep -q '"\$ARCH" != "x64"' "$UCA_DIR/$f" || { echo "No pude habilitar x64 en $f (cambio el script de la base)"; exit 1; }
  done
  echo "   x64 habilitado (experimental)"
fi

echo
echo "Listo: $UCA_DIR preparado."
[[ -n "${KN_TODO_EN_UNO:-}" ]] || echo "Siguiente paso: ./scripts/02-crear-firma.sh"
