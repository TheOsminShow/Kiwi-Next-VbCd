#!/usr/bin/env bash
# Revisa si esta maquina puede compilar Kiwi Next (Chromium 158 para Android).
# No cambia nada: solo lee y reporta.
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$ROOT/config.env"

ok()   { printf '  [OK]    %s\n' "$*"; }
warn() { printf '  [OJO]   %s\n' "$*"; WARNS=$((WARNS+1)); }
bad()  { printf '  [FALTA] %s\n' "$*"; FAILS=$((FAILS+1)); }
WARNS=0; FAILS=0

echo "== Sistema"
if [[ "$(uname -s)" == "Linux" && "$(uname -m)" == "x86_64" ]]; then
  ok "Linux x86_64"
else
  bad "Chromium para Android solo compila en Linux x86_64 (tienes $(uname -s) $(uname -m)). En Windows usa WSL2 con Ubuntu."
fi
if [[ -r /etc/os-release ]]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  case "${ID:-}" in
    ubuntu|debian) ok "Distro: ${PRETTY_NAME:-$ID}" ;;
    *) warn "Distro ${PRETTY_NAME:-desconocida}: la instalacion automatica de dependencias solo soporta Ubuntu/Debian." ;;
  esac
fi

echo "== CPU y memoria"
CORES=$(nproc)
RAM_GB=$(awk '/MemTotal/ {printf "%d", $2/1024/1024}' /proc/meminfo)
SWAP_GB=$(awk '/SwapTotal/ {printf "%d", $2/1024/1024}' /proc/meminfo)
if   (( CORES >= 16 )); then ok "$CORES nucleos"
elif (( CORES >= 8 ));  then warn "$CORES nucleos: compila, pero tarda (ver README)"
else bad "$CORES nucleos: demasiado lento para una compilacion completa"; fi
if   (( RAM_GB >= 32 )); then ok "${RAM_GB} GB de RAM"
elif (( RAM_GB >= 16 )); then warn "${RAM_GB} GB de RAM: usa NINJA_JOBS bajo (ej. 4) y agrega swap"
else bad "${RAM_GB} GB de RAM: el enlazado final de Chromium suele fallar con menos de 16 GB"; fi
(( SWAP_GB >= 16 )) && ok "${SWAP_GB} GB de swap" || warn "${SWAP_GB} GB de swap (recomendado 16 GB o mas si tienes poca RAM)"

echo "== Disco en $KN_WORKDIR"
mkdir -p "$KN_WORKDIR" 2>/dev/null || true
FREE_GB=$(df -BG --output=avail "$KN_WORKDIR" 2>/dev/null | tail -1 | tr -dc '0-9')
FREE_GB=${FREE_GB:-0}
if [[ -n "${KN_REANUDANDO:-}" ]]; then
  # Al reanudar, Chromium ya esta descargado y casi todo compilado: falta poco disco.
  if   (( FREE_GB >= 40 )); then ok "${FREE_GB} GB libres (reanudando: alcanza)"
  elif (( FREE_GB >= 20 )); then warn "${FREE_GB} GB libres: justo para terminar"
  else bad "${FREE_GB} GB libres: no alcanza para terminar la compilacion"; fi
elif (( FREE_GB >= 250 )); then ok "${FREE_GB} GB libres"
elif (( FREE_GB >= 150 )); then warn "${FREE_GB} GB libres: justo. Recomendado 250 GB"
else bad "${FREE_GB} GB libres: necesitas al menos 150 GB (recomendado 250 GB, SSD)"; fi

echo "== Red (hosts que usa la descarga de Chromium)"
for host in github.com chromium.googlesource.com chrome-infra-packages.appspot.com commondatastorage.googleapis.com registry.npmjs.org; do
  if curl -sS -o /dev/null --max-time 15 "https://$host/" 2>/dev/null; then ok "$host"
  else bad "$host no responde"; fi
done

echo "== Herramientas"
for t in git python3 curl patch zip unzip ccache getopt npm rsync; do
  command -v "$t" >/dev/null 2>&1 && ok "$t" || warn "$t no esta instalado (sudo apt install $t)"
done

echo
echo "Resumen: $FAILS faltantes, $WARNS advertencias."
if (( FAILS > 0 )); then
  echo "Esta maquina NO sirve tal cual. Revisa los [FALTA] de arriba."
  exit 1
fi
[[ -n "${KN_TODO_EN_UNO:-}" ]] || echo "Siguiente paso: ./scripts/01-preparar.sh"
