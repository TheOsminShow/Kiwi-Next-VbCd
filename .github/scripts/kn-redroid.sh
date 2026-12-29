#!/usr/bin/env bash
# Arranca un Android 15 completo (redroid) en una maquina ARM64 de GitHub y lo deja conectado a adb.
# Uso: kn-redroid.sh <archivo donde anotar la herramienta y su version>
#
# Por que Android 15: con 11, 12 y 13 Kiwi NXT se cierra al abrir, y 16 no arranca en una maquina
# sin tarjeta grafica. Las pruebas estan en docs/INFORME.md, 10.79 y 10.80.
set -euo pipefail
ANOTA="${1:?Falta el archivo donde anotar la herramienta}"
IMAGEN="redroid/redroid:15.0.0-latest@sha256:81889852444606824d33eb0232fa5813bce3f0993afe871785120af0d7c991ad"
SERIE="${SERIE:-localhost:5555}"
s() { timeout 60 adb -s "$SERIE" shell "$@" 2>/dev/null | tr -d '\r'; }

# Los procesos de Android se hablan por binder. El nucleo de estas maquinas lo trae como modulo.
if ! sudo modprobe binder_linux devices=binder,hwbinder,vndbinder; then
  sudo apt-get update -qq
  sudo apt-get install -y -qq "linux-modules-extra-$(uname -r)" >/dev/null
  sudo modprobe binder_linux devices=binder,hwbinder,vndbinder \
    || { echo "::error title=Sin binder::El nucleo de esta maquina no trae binder, y sin eso Android no arranca."; exit 1; }
fi

for intento in 1 2 3; do
  sudo docker pull -q "$IMAGEN" && break
  (( intento < 3 )) || { echo "::error title=Imagen::No se pudo bajar la imagen de Android."; exit 1; }
  sleep 10
done
sudo docker rm -f redroid >/dev/null 2>&1 || true
sudo docker run -d --name redroid --privileged -p 127.0.0.1:5555:5555 "$IMAGEN" \
  androidboot.redroid_width=1080 androidboot.redroid_height=2280 androidboot.redroid_dpi=420 \
  androidboot.redroid_fps=30 androidboot.redroid_gpu_mode=guest androidboot.use_memfd=true >/dev/null

inicio=$SECONDS
until [[ "$(timeout 5 adb connect "$SERIE" >/dev/null 2>&1; s getprop sys.boot_completed || true)" == 1 ]]; do
  if (( SECONDS - inicio > ${LIMITE_ARRANQUE:-180} )); then
    echo "::error title=Android::No arranco en $((SECONDS - inicio)) segundos."
    sudo docker logs --tail 40 redroid || true
    timeout 30 sudo docker exec redroid logcat -d -b crash | grep -E 'Fatal signal|Abort message|FATAL' | cut -c1-200 | sort | uniq -c | sort -rn | awk 'NR <= 20' || true
    exit 1
  fi
  sleep 2
done
sleep 5
echo "redroid, imagen $IMAGEN" > "$ANOTA"
echo "Android $(s getprop ro.build.version.release) arranco en $((SECONDS - inicio)) segundos"

# Pantalla siempre encendida, sin animaciones y con la barra de estado siempre igual: 10:00 y bateria llena.
s 'svc power stayon true
for a in window_animation_scale transition_animation_scale animator_duration_scale; do settings put global $a 0; done
settings put global sysui_demo_allowed 1
d="am broadcast -a com.android.systemui.demo -e command"
$d enter; $d clock -e hhmm 1000; $d battery -e level 100 -e plugged false
$d network -e wifi show -e level 4 -e fully true; $d notifications -e visible false' >/dev/null || true
