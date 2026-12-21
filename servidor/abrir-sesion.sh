#!/usr/bin/env bash
# Abre la pantalla de compilacion dentro de tmux (sigue viva aunque se corte tu internet).
# Si ya hay una abierta, la vuelve a mostrar en vez de empezar otra.
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if ! command -v tmux >/dev/null 2>&1; then
  echo "Instalando tmux (30 segundos; mas si el servidor esta instalando otra cosa)..."
  apt-get -o DPkg::Lock::Timeout=900 update -qq \
    && DEBIAN_FRONTEND=noninteractive apt-get -o DPkg::Lock::Timeout=900 install -y -qq tmux >/dev/null
fi
if tmux has-session -t kiwi 2>/dev/null; then
  exec tmux attach -t kiwi
fi
exec tmux new -s kiwi "bash '$DIR/compilar-todo.sh'; echo; read -rp 'Presiona Enter para cerrar esta pantalla. ' _"
