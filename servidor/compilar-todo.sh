#!/usr/bin/env bash
# Kiwi Next: TODO EN UNO para un servidor rentado (Ubuntu 24.04, entrando como root).
#
# Lo lanza windows/1-subir-y-compilar.bat. A mano seria:
#   bash /root/kiwi-next/servidor/compilar-todo.sh
#
# Se puede correr las veces que haga falta: sigue donde se quedo.
set -uo pipefail

PROY="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$PROY/config.env"
export KN_TODO_EN_UNO=1

UCA_DIR="$KN_WORKDIR/uca"
STAMP="$UCA_DIR/src/out/Default/.build-stamp"
APK_FINAL="$HOME/$KN_APK-$KN_ARCH.apk"
REGISTRO="$HOME/kiwi-next-registro.txt"

paso()  { printf '\n========== %s ==========\n' "$*"; }
fallo() {
  printf '\n[ERROR] %s\n\n' "$*"
  printf 'Para pedir ayuda, copia lo que salga con este comando y mandaselo a Claude:\n'
  printf '  tail -n 60 %s\n\n' "$REGISTRO"
  printf 'Cuando este corregido, vuelve a correr 1-subir-y-compilar.bat: sigue donde quedo.\n'
  exit 1
}
listo() {
  cat <<EOF

##################################################################
  LISTO. $KN_NOMBRE esta compilado:  $APK_FINAL

  Ahora, en tu PC:
    1. Doble clic en  windows\\3-bajar-apk-y-llave.bat
    2. Guarda la carpeta "resultado" en un lugar seguro (Drive, USB)
    3. BORRA el servidor en la pagina de tu proveedor (apagarlo NO basta)
##################################################################
EOF
}

if (( EUID != 0 )); then
  echo "Corre esto como root (en el servidor rentado entras como root)."
  exit 1
fi

if [[ -f "$APK_FINAL" ]]; then
  listo
  exit 0
fi

# Script de inicio (servidor/preparar-servidor.sh), si lo pusiste al crear el servidor.
INICIO_DIR="/root/kiwi-servidor"
if command -v cloud-init >/dev/null 2>&1 && grep -q running <<< "$(cloud-init status 2>/dev/null)"; then
  paso "0/6  Espero a que el servidor termine su primer arranque"
  echo "Si pusiste el script de inicio, esta actualizando Ubuntu e instalando todo (10 a 20 minutos)."
  timeout 2700 cloud-init status --wait >/dev/null 2>&1 || true
fi
if [[ -f "$INICIO_DIR/estado.txt" ]] && grep -q '^preparando' "$INICIO_DIR/estado.txt"; then
  paso "0/6  Espero al script de inicio"
  echo "Esta actualizando Ubuntu e instalando todo (10 a 20 minutos en total)."
  ULTIMO=""
  for _ in $(seq 1 90); do
    grep -q '^preparando' "$INICIO_DIR/estado.txt" || break
    AHORA="$(grep '^== ' "$INICIO_DIR/preparacion.txt" 2>/dev/null | tail -1)"
    [[ "$AHORA" != "$ULTIMO" ]] && echo "  ${AHORA#== }" && ULTIMO="$AHORA"
    sleep 30
  done
  grep -q '^preparando' "$INICIO_DIR/estado.txt" \
    && fallo "El script de inicio lleva mas de 45 minutos. Detalle: tail -n 40 $INICIO_DIR/preparacion.txt"
fi
if [[ -f "$INICIO_DIR/estado.txt" ]] && grep -q '^error' "$INICIO_DIR/estado.txt"; then
  paso "0/6  El script de inicio encontro un problema: lo repito (5 a 15 minutos)"
  echo "Problema: $(sed 's/^error: //' "$INICIO_DIR/estado.txt")"
  KN_SERVIDOR_DIR="$INICIO_DIR" bash "$PROY/servidor/preparar-servidor.sh" --otra-vez \
    || fallo "La preparacion del servidor fallo otra vez ($(sed 's/^error: //' "$INICIO_DIR/estado.txt")). Detalle: tail -n 40 $INICIO_DIR/preparacion.txt"
fi
if [[ -f /run/systemd/shutdown/scheduled ]]; then
  printf '\nEl servidor se va a reiniciar en menos de 1 minuto: el script de inicio termino\n'
  printf 'de prepararlo. Espera 2 minutos y vuelve a abrir 1-subir-y-compilar.bat.\n\n'
  exit 1
fi

paso "1/6  Programas basicos (unos 2 minutos)"
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=l NEEDRESTART_SUSPEND=1
# Si Ubuntu esta instalando algo (actualizaciones automaticas), apt-get espera
# hasta 15 minutos en vez de fallar. Vale tambien para el instalador de Chromium.
printf '%s\n' '// Kiwi NXT: esperar a que termine otra instalacion en vez de fallar.' \
  'DPkg::Lock::Timeout "900";' 'Acquire::Retries "5";' > /etc/apt/apt.conf.d/99-kiwi-next
apt-get update -qq || fallo "No pude actualizar la lista de programas (apt-get update)."
apt-get install -y -qq sudo git python3 curl patch ccache zip unzip util-linux \
  lsb-release file tmux openjdk-17-jdk-headless nodejs npm rsync >/dev/null \
  || fallo "No pude instalar los programas basicos."

paso "2/6  Revisando el servidor (1 minuto)"
# Si ya hay una compilacion a medias, el disco ocupado es suyo: pedir menos libre.
[[ -f "$STAMP" ]] && export KN_REANUDANDO=1
bash "$PROY/scripts/00-revisar-equipo.sh" \
  || fallo "Este servidor no alcanza. Usa uno x86 (CCX, no CAX) con 16+ vCPU, 64+ GB de RAM y 250+ GB de disco."

paso "3/6  Llave de firma"
if [[ ! -f "$KN_WORKDIR/uc_keystore/uc-release-key.keystore" ]]; then
  if compgen -G "$PROY/mi-llave/*.keystore" > /dev/null; then
    echo "Subiste tu llave en mi-llave: escribe SU contrasena (la misma que pusiste en GitHub)."
  else
    echo "Inventa una contrasena (minimo 6 letras o numeros, sin comillas) y ANOTALA en papel."
  fi
  echo "Mientras la escribes no se ve nada en pantalla: es normal."
fi
bash "$PROY/scripts/02-crear-firma.sh" || fallo "No se creo la llave de firma."

# Desde aqui ya no hace falta que escribas nada. Todo queda guardado en el registro.
exec > >(tee -a "$REGISTRO") 2>&1
echo "Registro de esta corrida: $REGISTRO ($(date -u '+%Y-%m-%d %H:%M UTC'))"

paso "4/6  Ya puedes cerrar esta ventana: el servidor sigue solo"
echo "Para volver a mirar: doble clic en windows\\2-ver-progreso.bat"

if [[ -f "$STAMP" ]]; then
  paso "5/6  Sigo la compilacion donde quedo"
  ( cd "$UCA_DIR/src" && ./build/install-build-deps.sh --no-prompt --android --unsupported ) \
    || fallo "No pude instalar las dependencias de Chromium."
  bash "$PROY/scripts/03-compilar.sh" --reanudar || fallo "La compilacion se detuvo."
else
  if [[ -e "$UCA_DIR" && "$UCA_DIR" == */kiwi-next-work/uca ]]; then
    echo "Hay una descarga a medias de una vez anterior: la borro y empiezo de nuevo."
    rm -rf "$UCA_DIR"
  fi
  paso "5/6  Descarga (10 a 60 min) y compilacion (1 a 4 h, segun los nucleos)"
  bash "$PROY/scripts/01-preparar.sh" || fallo "No pude preparar la base."
  bash "$PROY/scripts/03-compilar.sh" --instalar-deps || fallo "La compilacion se detuvo."
fi

paso "6/6  Resultado"
APK_SRC="$UCA_DIR/apk_out/ChromePublic.apk"
if [[ ! -f "$APK_SRC" ]]; then
  APK_SRC="$(find "$UCA_DIR/apk_out" -maxdepth 1 -name '*.apk' 2>/dev/null | head -1)"
fi
[[ -n "$APK_SRC" && -f "$APK_SRC" ]] || fallo "La compilacion termino pero no encuentro el APK."
cp -f "$APK_SRC" "$APK_FINAL"
ls -lh "$APK_FINAL"
listo
