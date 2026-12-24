#!/usr/bin/env bash
# compilar-todo.sh. Primero, antes del paso 1/6: espera al script de inicio, lo repite si
# fallo y no arranca si el servidor se va a reiniciar (una copia que se detiene ahi).
# Despues, el recorrido entero con programas de mentira: compilar, fallar, subir un
# arreglo y seguir, y no confundir los APK de antes con los nuevos.
source "$(dirname "$0")/util.sh"
P="$T/proyecto"; I="$T/inicio"
mkdir -p "$P/servidor" "$I" "$T/casa" "$T/bin"
cp "$RAIZ/config.env" "$P/"
printf '#!/bin/bash\necho "status: done"\n' > "$T/bin/cloud-init"; chmod +x "$T/bin/cloud-init"
sed -e "s#^INICIO_DIR=.*#INICIO_DIR=\"$I\"#" -e "s#/run/systemd/shutdown/scheduled#$T/reinicio#" \
    -e 's#sleep 30#sleep 1#' -e 's#(( EUID != 0 ))#false#' \
    -e 's#^paso "1/6 .*#echo "LLEGA AL PASO 1"; exit 0#' "$RAIZ/servidor/compilar-todo.sh" > "$P/servidor/compilar-todo.sh"
preparador() { printf '#!/bin/bash\necho "%s: prueba" > "$KN_SERVIDOR_DIR/estado.txt"\n[[ %s == listo ]]\n' "$1" "$1" > "$P/servidor/preparar-servidor.sh"; }
correr() { HOME="$T/casa" PATH="$T/bin:$PATH" bash "$P/servidor/compilar-todo.sh" > "$T/log" 2>&1; }
no_corre() { ! correr; }

ok "la copia de prueba se detiene en el paso 1" tiene "$P/servidor/compilar-todo.sh" 'LLEGA AL PASO 1'
ok "sin script de inicio: sigue" correr
echo "preparando (x)" > "$I/estado.txt"; echo "== 1/5  Actualizar Ubuntu" > "$I/preparacion.txt"
( sleep 2; echo "== 3/5  Dependencias" >> "$I/preparacion.txt"; sleep 2; echo "listo (y)" > "$I/estado.txt" ) &
ok "preparando: espera a que termine y sigue" correr
wait
ok "preparando: muestra cada paso" tiene "$T/log" '3/5  Dependencias'
echo "error: Falta: npm" > "$I/estado.txt"; preparador listo
ok "error que se arregla al repetir: sigue" correr
echo "error: Falta: npm" > "$I/estado.txt"; preparador error
ok "error que vuelve a fallar: se detiene" no_corre
ok "error que vuelve a fallar: lo explica" tiene "$T/log" 'fallo otra vez'
echo "listo (x)" > "$I/estado.txt"; touch "$T/reinicio"
ok "reinicio programado: no arranca" no_corre
ok "reinicio programado: lo explica" tiene "$T/log" 'se va a reiniciar'

# --- El recorrido entero ---
rm -f "$T/reinicio"; rm -rf "$I"; P="$T/entero"; C="$T/casa2"; B="$T/bin2"; mkdir -p "$P" "$C" "$B"
cp -R "$RAIZ/config.env" "$RAIZ/flags" "$RAIZ/servidor" "$P/"; mkdir -p "$P/scripts" "$P/patches/KiwiNext"
echo uno > "$P/patches/KiwiNext/a.patch"
sed -i -e "s#^INICIO_DIR=.*#INICIO_DIR=\"$I\"#" -e "s#/run/systemd/shutdown/scheduled#$T/reinicio#" \
  -e 's#(( EUID != 0 ))#false#' -e "s#/etc/apt/apt.conf.d#$T#" -e 's#^    sleep 1 .*#    sleep 0.3#' "$P/servidor/compilar-todo.sh"
printf '#!/bin/bash\nexit 0\n' | tee "$B/apt-get" "$P/scripts/00-revisar-equipo.sh" "$P/scripts/02-crear-firma.sh" > /dev/null
printf '#!/bin/bash\necho "status: done"\n' > "$B/cloud-init"; chmod +x "$B"/*
cat > "$P/scripts/01-preparar.sh" <<'FIN'
source "$(dirname "$0")/../config.env"; echo "preparar $KN_WORKDIR" >> "$PASOS"; mkdir -p "$KN_WORKDIR/uca"; cat "$(dirname "$0")/../patches/KiwiNext/a.patch" > "$KN_WORKDIR/uca/parche"
FIN
cat > "$P/scripts/03-compilar.sh" <<'FIN'
source "$(dirname "$0")/../config.env"; echo "compilar $1 k=$KN_NINJA_K" >> "$PASOS"; U="$KN_WORKDIR/uca"; D="$U/src/out/Default"
mkdir -p "$D" "$U/src/build"; touch "$D/.build-stamp"; printf '#!/bin/bash\n' > "$U/src/build/install-build-deps.sh"; chmod +x "$U/src/build/install-build-deps.sh"
if grep -q malo "$U/parche"; then
  printf '== 4/4 Compilacion\n[1/2] CXX obj/x.o\nFAILED: obj/x.o\n/bin/clang++ -c x\n../../chrome/x.cc:3:1: error: algo anda mal\n[2/2] CXX obj/y.o\nninja: build stopped: cannot make progress due to previous errors.\n'
  exit 1
fi
FIN
cat > "$P/scripts/kn-actualizar-arbol.sh" <<'FIN'
echo "actualizar" >> "$PASOS"; [[ ! -e "$(dirname "$0")/../no-se-puede" ]] || { echo "::error title=Arbol::No se puede."; exit 3; }
cp "$KN_UCA/parche" "$UGC_WORK/parche"
FIN
cat > "$P/scripts/09-empacar-apks.sh" <<'FIN'
echo empacar >> "$PASOS"
cat "$HOME/kiwi-next-work/uca/parche" | tee "$HOME/KiwiNXT-arm64-smalldownload.apk" > "$HOME/KiwiNXT-arm64-smallinstall.apk"
FIN
export PASOS="$T/pasos"
entero() { : > "$PASOS"; env -u KN_WORKDIR HOME="$C" PATH="$B:$PATH" bash "$P/servidor/compilar-todo.sh" > "$T/log" 2>&1; }
entero_falla() { ! entero; }
pasos_vacio() { [[ ! -s "$PASOS" ]]; }
pasos() { diff <(printf '%s\n' "$@") <(sed "s#$C/kiwi-next-work#W#" "$PASOS"); }
apk_es() { [[ "$(cat "$C/KiwiNXT-arm64-smallinstall.apk")" == "$1" ]]; }

echo malo > "$P/patches/KiwiNext/a.patch"
ok "primera vez con un error de codigo: se detiene" entero_falla
ok "primera vez: empieza de cero y junta hasta 200 errores" pasos "preparar W" "compilar --instalar-deps k=200"
ok "el error queda en el informe" tiene "$C/kiwi-next-errores.txt" 'chrome/x.cc:3: algo anda mal'
ok "dice que archivo mandar" tiene "$T/log" '4-bajar-errores.bat'
echo bueno > "$P/patches/KiwiNext/a.patch"
ok "con el arreglo: termina" entero
ok "con el arreglo: lo pone sobre lo compilado y sigue" pasos "preparar W/nueva" actualizar "compilar --reanudar k=200" empacar
ok "con el arreglo: el APK lo lleva" apk_es bueno
ok "sin cambios y con APK: no compila otra vez" entero
ok "sin cambios y con APK: no hace ningun paso" pasos_vacio
echo otro > "$P/patches/KiwiNext/a.patch"
ok "otro arreglo cuando ya habia APK: compila" entero
ok "otro arreglo cuando ya habia APK: el APK es el nuevo" apk_es otro
ok "los APK de antes quedan aparte" grep -qx bueno "$C/apk-anteriores/KiwiNXT-arm64-smallinstall.apk"
touch "$P/no-se-puede"; echo tercero > "$P/patches/KiwiNext/a.patch"
ok "un cambio que no se puede poner encima: termina" entero
ok "un cambio que no se puede poner encima: empieza de cero" pasos "preparar W/nueva" actualizar "preparar W" "compilar --instalar-deps k=200" empacar
rm "$P/no-se-puede"; echo malo > "$P/patches/KiwiNext/a.patch"
ok "si falla despues de haber APK: no deja los de antes como si fueran nuevos" entero_falla
ok "si falla despues de haber APK: no queda ninguno en la carpeta" test ! -e "$C/KiwiNXT-arm64-smallinstall.apk"
fin
