#!/usr/bin/env bash
# Kiwi Next: TODO EN UNO para un servidor rentado (Ubuntu 24.04, entrando como root).
#
# Lo lanza windows/1-subir-y-compilar.bat. A mano seria:
#   bash /root/kiwi-next/servidor/compilar-todo.sh
#
# Se puede correr las veces que haga falta: sigue donde se quedo. Si subes el proyecto
# con un arreglo, cambia en el codigo solo lo que cambio y no empieza de cero.
set -uo pipefail

PROY="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$PROY/config.env"
export KN_TODO_EN_UNO=1
# El servidor se borra al terminar: la cache de ccache nunca se reusa y solo agrega
# trabajo (un 18 % mas por archivo, medido; docs/INFORME.md 10.34).
export CCACHE_DISABLE=1
# Si un archivo no compila, seguir con los demas (hasta 200 fallas): asi salen todos los
# errores en una vuelta y no uno por uno (scripts/01-preparar.sh).
export KN_NINJA_K=200

UCA_DIR="$KN_WORKDIR/uca"
STAMP="$UCA_DIR/src/out/Default/.build-stamp"
# Los 2 APK (mismo navegador, misma firma; ver scripts/09-empacar-apks.sh).
APK_CHICO="$HOME/$KN_APK-$KN_ARCH-smalldownload.apk"
APK_INSTALA="$HOME/$KN_APK-$KN_ARCH-smallinstall.apk"
REGISTRO="$HOME/kiwi-next-registro.txt"
REGISTRANDO=""
# Con que proyecto se armaron los APK: si subes uno distinto, se compila otra vez.
APK_DE="$HOME/.kiwi-next-apk-de"
PROYECTO_ES="$(cd "$PROY" && echo "$KN_ARCH" && find config.env flags patches scripts -type f \
  ! -name '*.md' ! -name '*.pyc' -exec sha256sum {} + 2>/dev/null | LC_ALL=C sort)"
PROYECTO_ES="$(sha256sum <<< "$PROYECTO_ES" | cut -d' ' -f1)"

paso()  { printf '\n========== %s ==========\n' "$*"; }
fallo() {
  printf '\n[ERROR] %s\n\n' "$*"
  if [[ -n "$REGISTRANDO" ]]; then
    sleep 1  # que tee termine de escribir el registro
    python3 "$PROY/servidor/errores.py" || true
    printf '\n##################################################################\n'
    printf '  Se detuvo. Para corregirlo, en tu PC:\n'
    printf '    1. Doble clic en  windows\\4-bajar-errores.bat\n'
    printf '    2. Mandale a Claude el archivo  kiwi-next-errores.txt\n'
    printf '    3. Con el arreglo, baja el ZIP nuevo del proyecto y abre su\n'
    printf '       1-subir-y-compilar.bat: sigue desde lo que ya se compilo\n'
    printf '  El servidor sigue cobrando. Si vas a tardar mas de 2 horas, borralo.\n'
    printf '##################################################################\n'
  else
    printf 'Copia estas lineas y mandaselas a Claude. Cuando este corregido, vuelve a\n'
    printf 'correr 1-subir-y-compilar.bat: sigue donde quedo.\n'
  fi
  exit 1
}
listo() {
  printf '\n##################################################################\n'
  printf '  LISTO. %s esta compilado (mismo navegador y tu firma en cada APK):\n' "$KN_NOMBRE"
  [[ -f "$APK_CHICO" ]] && printf '    %s   se baja mas rapido; instalado ocupa mas\n' "$(basename "$APK_CHICO")"
  [[ -f "$APK_INSTALA" ]] && printf '    %s    pesa mas; instalado ocupa menos\n' "$(basename "$APK_INSTALA")"
  cat <<EOF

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

if [[ -f "$APK_CHICO" && -f "$APK_INSTALA" ]]; then
  # Sin el arbol no hay nada que poner al dia. Con el arbol, solo si es el mismo proyecto.
  if [[ ! -f "$STAMP" || "$(cat "$APK_DE" 2>/dev/null)" == "$PROYECTO_ES" ]]; then
    listo
    exit 0
  fi
  echo "Ya habia APK, pero de otra version del proyecto: compilo lo que cambio."
  echo "Los de antes quedan en $HOME/apk-anteriores."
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
  lsb-release file tmux openjdk-17-jdk-headless nodejs npm rsync patchutils >/dev/null \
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
REGISTRANDO=1
echo "Registro de esta corrida: $REGISTRO ($(date -u '+%Y-%m-%d %H:%M UTC'))"

paso "4/6  Ya puedes cerrar esta ventana: el servidor sigue solo"
echo "Para volver a mirar: doble clic en windows\\2-ver-progreso.bat"

# Los APK de otra version no se deben confundir con los que van a salir.
if compgen -G "$HOME/$KN_APK-$KN_ARCH-*.apk" > /dev/null; then
  mkdir -p "$HOME/apk-anteriores"
  mv -f "$HOME/$KN_APK-$KN_ARCH"-*.apk "$HOME/apk-anteriores/"
fi
rm -f "$APK_DE"

# Si ya hay algo compilado, se cambia en el codigo solo lo que cambio en el proyecto.
if [[ -f "$STAMP" ]]; then
  paso "5/6  Reviso que cambio en el proyecto (1 minuto)"
  NUEVA="$KN_WORKDIR/nueva"
  rm -rf "$NUEVA"
  mkdir -p "$NUEVA"
  KN_WORKDIR="$NUEVA" bash "$PROY/scripts/01-preparar.sh" > "$NUEVA/preparar.txt" 2>&1 \
    || { tail -n 15 "$NUEVA/preparar.txt"; fallo "No pude preparar la base con los cambios."; }
  UGC_WORK="$UCA_DIR" KN_UCA="$NUEVA/uca" bash "$PROY/scripts/kn-actualizar-arbol.sh" 2>&1 \
    | sed -E 's/^::[a-z]+ title=[^:]*:://'
  case "${PIPESTATUS[0]}" in
    0) ;;
    3) echo "Este cambio no se puede poner sobre lo ya compilado: empiezo de nuevo."
       rm -f "$STAMP" ;;
    *) fallo "No pude poner los cambios en el codigo." ;;
  esac
  rm -rf "$NUEVA"
fi

if [[ -f "$STAMP" ]]; then
  paso "5/6  Sigo la compilacion donde quedo"
  ( cd "$UCA_DIR/src" && ./build/install-build-deps.sh --no-prompt --android --unsupported ) \
    || fallo "No pude instalar las dependencias de Chromium."
  bash "$PROY/scripts/03-compilar.sh" --reanudar || fallo "La compilacion se detuvo."
else
  if [[ -e "$UCA_DIR" && "$UCA_DIR" == */kiwi-next-work/uca ]]; then
    echo "Borro la descarga anterior y empiezo de nuevo."
    rm -rf "$UCA_DIR"
  fi
  paso "5/6  Descarga (10 a 60 min) y compilacion (1 a 4 h, segun los nucleos)"
  bash "$PROY/scripts/01-preparar.sh" || fallo "No pude preparar la base."
  bash "$PROY/scripts/03-compilar.sh" --instalar-deps || fallo "La compilacion se detuvo."
fi

paso "6/6  Resultado: los 2 APK (unos 5 minutos)"
OUT_D="$UCA_DIR/src/out/Default"
KS_DIR="$KN_WORKDIR/uc_keystore"
bash "$PROY/scripts/09-empacar-apks.sh" --src "$UCA_DIR/src" \
  --ks "$KS_DIR/uc-release-key.keystore" --alias uc --passfile "$KS_DIR/keystore_pass" \
  --destino "$HOME" --nombre "$KN_APK-$KN_ARCH" \
  --apk "$OUT_D/apks/ChromePublic.apk" --aab "$OUT_D/apks/ChromePublic.aab" || true
# Plan B para el de descarga chica: el que ya armo bundle_generate_apk.sh de la base.
if [[ ! -f "$APK_CHICO" && -f "$UCA_DIR/apk_out/ChromePublic.apk" ]]; then
  cp -f "$UCA_DIR/apk_out/ChromePublic.apk" "$APK_CHICO"
fi
[[ -f "$APK_CHICO" || -f "$APK_INSTALA" ]] || fallo "La compilacion termino pero no pude armar ningun APK."
[[ -f "$APK_CHICO" && -f "$APK_INSTALA" ]] || echo "Aviso: uno de los 2 APK no salio (detalle arriba). Te dejo el que si salio."
ls -lh "$HOME"/"$KN_APK-$KN_ARCH"-*.apk
echo "$PROYECTO_ES" > "$APK_DE"
listo
