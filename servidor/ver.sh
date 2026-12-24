#!/usr/bin/env bash
# Muestra la pantalla de compilacion si esta abierta; si no, el estado.
if command -v tmux >/dev/null 2>&1 && tmux has-session -t kiwi 2>/dev/null; then
  exec tmux attach -t kiwi
fi
echo "No hay ninguna compilacion abierta en el servidor."
if ls "$HOME"/*.apk >/dev/null 2>&1; then
  ls -lh "$HOME"/*.apk
  echo "El APK ya esta listo: usa 3-bajar-apk-y-llave.bat en tu PC."
elif [[ -f "$HOME"/kiwi-next-registro.txt ]]; then
  echo "Ultimas lineas del registro:"
  tail -n 20 "$HOME"/kiwi-next-registro.txt
  echo
  echo "Si ves [ERROR]: abre 4-bajar-errores.bat y manda ese archivo a Claude."
  echo "Para reintentar: 1-subir-y-compilar.bat"
else
  echo "Todavia no empezo. Usa 1-subir-y-compilar.bat en tu PC."
fi
