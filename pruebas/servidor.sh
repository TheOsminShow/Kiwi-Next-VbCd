#!/usr/bin/env bash
# compilar-todo.sh antes del paso 1/6: espera al script de inicio, lo repite si fallo
# y no arranca si el servidor se va a reiniciar. Corre una copia que se detiene ahi.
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
fin
