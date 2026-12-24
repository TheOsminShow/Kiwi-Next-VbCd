#!/bin/bash
# Kiwi NXT: script de inicio para un servidor nuevo (Ubuntu 24.04).
#
# Se pone en el "Initialization script" de UpCloud (o en el "user data" de
# otro proveedor) y corre solo una vez, en el primer arranque, como root:
#   1. Actualiza Ubuntu (apt-get update y full-upgrade).
#   2. Instala los programas que usa servidor/compilar-todo.sh.
#   3. Instala las dependencias de Chromium para Android con el instalador de
#      Chromium de la misma version que config.env (build/install-build-deps.py).
#   4. Revisa que no falte nada: programas, paquetes de Chromium, red,
#      nucleos, RAM y disco (scripts/00-revisar-equipo.sh).
#   5. Si todo salio bien, reinicia una vez para arrancar con todo al dia.
#
# Deja su estado en /root/kiwi-servidor/estado.txt (preparando, listo o error)
# y todo lo que hizo en /root/kiwi-servidor/preparacion.txt. compilar-todo.sh
# lee ese estado: espera si sigue preparando y se detiene si hubo un error.
#
# No reinicia si ya subiste el proyecto, para no cortar una compilacion.
# Para volver a correrlo a mano:
#   bash /root/kiwi-next/servidor/preparar-servidor.sh --otra-vez
set -uo pipefail
export HOME=/root
export DEBIAN_FRONTEND=noninteractive
# Que needrestart no reinicie servicios por su cuenta a mitad de la preparacion.
export NEEDRESTART_MODE=l NEEDRESTART_SUSPEND=1
export PATH="${PATH:-/usr/bin:/bin}:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

REPO="TheOsminShow/kiwi-next-vbcd"
RAW="https://raw.githubusercontent.com/$REPO/main"
DIR="${KN_SERVIDOR_DIR:-/root/kiwi-servidor}"
ESTADO="$DIR/estado.txt"
REG="$DIR/preparacion.txt"
HECHO="$DIR/ya-se-preparo"
PROYECTO_SUBIDO="/root/kiwi-next"

mkdir -p "$DIR"
if [[ -f "$HECHO" && "${1:-}" != "--otra-vez" ]]; then
  echo "$(date -u '+%F %T') Este servidor ya se preparo antes: no hago nada." >> "$REG"
  exit 0
fi

# En el primer arranque nadie mira: todo va al registro. Si lo corre
# compilar-todo.sh (en la pantalla del servidor), tambien se ve ahi.
if [[ -t 1 ]]; then
  exec > >(tee -a "$REG") 2>&1
else
  exec >> "$REG" 2>&1
fi
echo "preparando (empezo $(date -u '+%Y-%m-%d %H:%M UTC'))" > "$ESTADO"

paso() { printf '\n== %s (%s UTC)\n' "$*" "$(date -u +%H:%M:%S)"; }
error() {
  printf '\n[ERROR] %s\n' "$*"
  echo "error: $*" > "$ESTADO"
  touch "$HECHO"
  exit 1
}
bajar() { curl -fsSL --retry 5 --retry-delay 10 --max-time 120 "$1" -o "$2"; }

# Si corre desde el proyecto subido, usa esos archivos; si no (lo normal en el
# primer arranque), baja config.env y el revisor de equipo desde GitHub.
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]:-.}")/.." 2>/dev/null && pwd)"
if [[ -f "$AQUI/config.env" && -f "$AQUI/scripts/00-revisar-equipo.sh" ]]; then
  PROY="$AQUI"
else
  PROY="$DIR/proyecto"
  mkdir -p "$PROY/scripts"
fi

paso "0/5  Espera de instalaciones de Ubuntu"
# Si Ubuntu esta instalando algo (actualizaciones automaticas), apt-get espera
# hasta 15 minutos en vez de fallar. Queda para todo lo que se instale despues.
printf '%s\n' '// Kiwi NXT: esperar a que termine otra instalacion en vez de fallar.' \
  'DPkg::Lock::Timeout "900";' 'Acquire::Retries "5";' > /etc/apt/apt.conf.d/99-kiwi-next
echo "Listo: apt-get espera hasta 15 minutos si hay otra instalacion."

paso "1/5  Actualizar Ubuntu (5 minutos aprox.)"
apt-get update -q || error "apt-get update fallo (revisa la conexion a internet del servidor)."
apt-get full-upgrade -y -q -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold \
  || error "apt-get full-upgrade fallo."

paso "2/5  Programas que usa la compilacion (2 minutos aprox.)"
# Misma lista que el paso 1/6 de servidor/compilar-todo.sh, mas xz-utils y ca-certificates.
PAQUETES=(sudo git python3 curl patch ccache zip unzip util-linux lsb-release file tmux
  openjdk-17-jdk-headless nodejs npm rsync patchutils xz-utils ca-certificates)
apt-get install -y -q "${PAQUETES[@]}" || error "No pude instalar los programas basicos."

paso "3/5  Dependencias de Chromium para Android (5 a 10 minutos)"
if [[ "$PROY" == "$DIR/proyecto" ]]; then
  bajar "$RAW/config.env" "$PROY/config.env" || error "No pude bajar config.env de $RAW"
  bajar "$RAW/scripts/00-revisar-equipo.sh" "$PROY/scripts/00-revisar-equipo.sh" \
    || error "No pude bajar scripts/00-revisar-equipo.sh de $RAW"
fi
# shellcheck disable=SC2016
CHROMIUM="$(bash -c 'source "$1" && echo "$KN_CHROMIUM"' _ "$PROY/config.env")"
[[ "$CHROMIUM" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || error "No entiendo la version de Chromium en config.env: '$CHROMIUM'"
echo "Chromium $CHROMIUM"
IBD="$DIR/chromium-build"
mkdir -p "$IBD"
for f in install-build-deps.sh install-build-deps.py; do
  bajar "https://raw.githubusercontent.com/chromium/chromium/$CHROMIUM/build/$f" "$IBD/$f" \
    || { bajar "https://chromium.googlesource.com/chromium/src/+/refs/tags/$CHROMIUM/build/$f?format=TEXT" "$IBD/$f.b64" \
         && base64 -d "$IBD/$f.b64" > "$IBD/$f"; } \
    || error "No pude bajar build/$f de Chromium $CHROMIUM"
done
chmod +x "$IBD/install-build-deps.sh" "$IBD/install-build-deps.py"
# Las mismas opciones que usa compilar-todo.sh.
python3 "$IBD/install-build-deps.py" --android --no-prompt --unsupported \
  || error "Fallo el instalador de dependencias de Chromium."

paso "4/5  Revisar que no falte nada"
FALTAN=()
for t in git python3 curl patch ccache zip unzip getopt npm node rsync java keytool tmux \
         file lsb_release xz tar sudo sha256sum; do
  command -v "$t" >/dev/null 2>&1 || FALTAN+=("el programa $t")
done
echo "node $(node --version 2>&1), npm $(npm --version 2>&1)"
java -version 2>&1 | head -1
if python3 "$IBD/install-build-deps.py" --android --unsupported --quick-check; then
  echo "Paquetes de Chromium para Android: todos instalados."
else
  FALTAN+=("paquetes de Chromium (lista arriba, en install-build-deps)")
fi
REVISION="$(KN_TODO_EN_UNO=1 bash "$PROY/scripts/00-revisar-equipo.sh" 2>&1)"
RC_REVISION=$?
echo "$REVISION"
if (( RC_REVISION != 0 )); then
  while IFS= read -r linea; do
    FALTAN+=("${linea#*\[FALTA\] }")
  done < <(grep '^ *\[FALTA\]' <<< "$REVISION")
  (( ${#FALTAN[@]} > 0 )) || FALTAN+=("el revisor de equipo fallo")
fi
if (( ${#FALTAN[@]} > 0 )); then
  LISTA="$(printf '%s; ' "${FALTAN[@]}")"
  error "Falta: ${LISTA%; }"
fi
echo "listo ($(date -u '+%Y-%m-%d %H:%M UTC')): todo instalado y revisado" > "$ESTADO"
touch "$HECHO"
echo "Todo instalado y revisado."

paso "5/5  Reinicio"
if [[ -e "$PROYECTO_SUBIDO" ]] || tmux has-session -t kiwi 2>/dev/null; then
  echo "Ya subiste el proyecto: no reinicio para no cortar nada."
else
  echo "Reinicio en 1 minuto para arrancar con todo al dia."
  shutdown -r +1 "Kiwi NXT: reinicio despues de preparar el servidor" \
    || echo "No pude programar el reinicio; no hace falta para compilar."
fi
exit 0
