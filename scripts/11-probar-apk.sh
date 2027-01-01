#!/usr/bin/env bash
# Prueba un APK ya compilado en el equipo que adb tenga conectado: un telefono, Tinydroid,
# zeroemu u otro emulador. Lo instala encima, lo abre, espera, lo cierra y lo reabre 2 veces,
# y en cada vuelta revisa que siga vivo y busca cierres en el registro.
#
# Nunca desinstala la app ni borra sus datos. Si el APK no se puede instalar encima, se detiene.
#
# Uso: ./scripts/11-probar-apk.sh <archivo.apk> [opciones]
#   --equipo SERIE       que equipo usar, si hay varios (la serie que muestra "adb devices")
#   --espera SEGUNDOS    cuanto dejarla abierta en cada vuelta (20)
#   --salida CARPETA     donde guardar todo (~/kiwi-next-pruebas/<fecha>-<apk>), fuera del repositorio
#   --herramienta TEXTO  para el informe, por ejemplo "Tinydroid 0.11.4" (adb no dice la version)
#
# Deja informe.txt, y por cada vuelta una captura, el logcat y los cierres que encontro.
# Sale con 0 si todo salio bien, 1 si algo fallo y 2 si no se pudo hacer la prueba.
# Que demuestra y que no: tutoriales/PROBAR-APK.md. Sirve tambien con el bash 3.2 de las Mac.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
# shellcheck source=../config.env
source "$ROOT/config.env"
no_se_puede() { local t="$*"; echo "${t//[[:cntrl:]]/?}" >&2; exit 2; }   # el nombre del archivo tambien puede traer ordenes para la terminal

APK=""; EQUIPO="${ANDROID_SERIAL:-}"; ESPERA=20; SALIDA=""; HERRAMIENTA=""
while (( $# )); do
  case "$1" in
    --equipo|--espera|--salida|--herramienta)
      [[ -n "${2:-}" ]] || no_se_puede "Falta el valor de $1."
      case "$1" in
        --equipo) EQUIPO="$2" ;;
        --espera) ESPERA="$2" ;;
        --salida) SALIDA="$2" ;;
        --herramienta) HERRAMIENTA="$2" ;;
      esac
      shift 2 ;;
    -h|--help) sed -n '2,/^set /{/^set /d;s/^# \{0,1\}//;p;}' "$0"; exit 0 ;;
    -*) no_se_puede "No conozco la opcion $1. Ayuda: $0 --help" ;;
    *) [[ -z "$APK" ]] || no_se_puede "Pasa un solo APK."; APK="$1"; shift ;;
  esac
done
[[ -n "$APK" ]] || no_se_puede "Falta la ruta del APK. Ayuda: $0 --help"
[[ -f "$APK" ]] || no_se_puede "No existe el archivo $APK"
[[ "$ESPERA" =~ ^[1-9][0-9]*$ ]] || no_se_puede "--espera va en segundos enteros, por ejemplo 20."
command -v python3 >/dev/null || no_se_puede "Falta python3."
ADB="${ADB:-$(command -v adb || true)}"
[[ -n "$ADB" ]] || no_se_puede "No encuentro adb. En Ubuntu: sudo apt install adb. En otros: Android SDK Platform-Tools."

# --- Que APK es: paquete, version y SHA-256, sin pedir el SDK de Android ---
DATOS="$(python3 -I - "$APK" <<'EOF'
import hashlib, re, struct, sys, zipfile
try:
    d = zipfile.ZipFile(sys.argv[1]).read("AndroidManifest.xml")
    u16 = lambda i: struct.unpack_from("<H", d, i)[0]
    u32 = lambda i: struct.unpack_from("<I", d, i)[0]
    pool = 8                                               # la tabla de textos, en UTF-16
    def texto(n):
        if n == 0xFFFFFFFF:
            return ""
        i = pool + u32(pool + 20) + u32(pool + 28 + 4 * n)
        return d[i + 2:i + 2 + 2 * u16(i)].decode("utf-16-le")
    i, v = pool + u32(pool + 4), {}
    while i < len(d):
        if u16(i) == 0x0102 and texto(u32(i + 20)) == "manifest":
            for n in range(u16(i + 28)):
                a = i + 16 + u16(i + 24) + n * u16(i + 26)
                v[texto(u32(a + 4))] = texto(u32(a + 8)) or str(u32(a + 16))
            break
        i += u32(i + 4)
    # El nombre se usa en ordenes para el equipo. Las mismas letras que acepta Android, y nada mas.
    if not re.fullmatch(r"[A-Za-z]\w*(\.[A-Za-z]\w*)+", v["package"], re.A):
        sys.exit(3)
    h = hashlib.sha256()
    with open(sys.argv[1], "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    # La version puede ser cualquier texto, tambien uno que tape en la terminal el SHA-256 de verdad.
    limpio = lambda t: " ".join("".join(c if c.isprintable() else " " for c in t).split())[:60]
    print(v["package"], h.hexdigest(), limpio(v.get("versionCode", "?")).replace(" ", "_") or "?", limpio(v.get("versionName", "?")))
except Exception:
    sys.exit(1)
EOF
)"
case $? in
  0) ;;
  3) no_se_puede "El nombre de paquete de $APK no es valido. No lo instales: un APK normal no viene asi." ;;
  *) no_se_puede "$APK no es un APK que se pueda leer." ;;
esac
read -r PAQUETE SHA CODIGO VERSION <<< "$DATOS"

# --- adb, siempre con limite de tiempo: un emulador trabado no debe dejar esto esperando ---
# adb junta lo que va despues de "shell" y se lo da a un sh del equipo. Cada dato va entre comillas, para que
# un nombre que venga del APK nunca se lea como una orden.
a() {  # segundos, argumentos de adb...: sale con 124 si no contesto a tiempo
  python3 -I -c '
import shlex, subprocess, sys
orden = sys.argv[2:]
if "shell" in orden:
    i = orden.index("shell") + 1
    orden[i:] = map(shlex.quote, orden[i:])
try: sys.exit(subprocess.run(orden, stdin=subprocess.DEVNULL, timeout=float(sys.argv[1])).returncode)
except subprocess.TimeoutExpired: sys.exit(124)' "$1" "$ADB" ${EQUIPO:+-s "$EQUIPO"} "${@:2}"
}
shell() { a "${KN_LIMITE_ADB:-60}" shell "$@" 2>/dev/null | tr -d '\r'; }

# --- Que equipo ---
"$ADB" start-server >/dev/null 2>&1
LISTA="$(EQUIPO='' a 30 devices | tr -d '\r' | awk 'NR > 1 && NF > 1')"
LISTOS="$(awk '$2 == "device" {print $1}' <<< "$LISTA")"
if [[ -z "$LISTOS" ]]; then
  [[ -z "$LISTA" ]] || printf 'adb ve esto, pero no lo puede usar (acepta el aviso en la pantalla del telefono):\n%s\n' "$LISTA" >&2
  no_se_puede "No hay ningun equipo conectado. Conecta el telefono con Depuracion USB o abre el emulador, y revisa con: adb devices"
fi
if [[ -z "$EQUIPO" && "$(wc -l <<< "$LISTOS")" -gt 1 ]]; then
  echo "Hay varios equipos conectados:"
  # shellcheck disable=SC2086
  set -- $LISTOS
  n=0; for e in "$@"; do n=$((n+1)); echo "  $n) $e  $(EQUIPO="$e" shell getprop ro.product.model)"; done
  [[ -t 0 ]] || no_se_puede "Elige uno con --equipo SERIE."
  read -r -p "Numero del equipo: " n
  if ! [[ "$n" =~ ^[1-9][0-9]*$ ]] || (( n > $# )); then no_se_puede "Ese numero no esta en la lista."; fi
  EQUIPO="${!n}"
fi
EQUIPO="${EQUIPO:-$LISTOS}"
grep -qxF -- "$EQUIPO" <<< "$LISTOS" || no_se_puede "$EQUIPO no esta conectado. Hay: $(tr '\n' ' ' <<< "$LISTOS")"

# --- Donde se guarda: nunca dentro del repositorio ---
NOMBRE="$(basename "$APK" .apk)"
SALIDA="${SALIDA:-$HOME/kiwi-next-pruebas/$(date +%Y-%m-%d_%H%M%S)-${NOMBRE//[^A-Za-z0-9._-]/_}}"
SALIDA="$(python3 -I -c 'import os, sys; print(os.path.realpath(sys.argv[1]))' "$SALIDA")"
[[ "$SALIDA/" != "$ROOT"/* ]] || no_se_puede "La carpeta de salida no puede estar dentro del repositorio."
mkdir -p "$SALIDA" || no_se_puede "No pude crear $SALIDA"
INFORME="$SALIDA/informe.txt"; : > "$INFORME"
FALLAS=0
# Lo que viene del APK o del equipo puede traer ordenes para la terminal (colores, subir una linea y borrarla) o
# letras invisibles. Aqui se cambian por "?", en la pantalla y en el informe. Cada llamada escribe un solo renglon.
di() {
  python3 -I -c 'import sys
t = sys.argv[1].encode("utf-8", "surrogateescape").decode("utf-8", "replace")
sys.stdout.buffer.write(("".join(c if c.isprintable() else "?" for c in t) + "\n").encode())' "$*" | tee -a "$INFORME"
}
falla() { FALLAS=$((FALLAS+1)); di "FALLA  $*"; }
aviso() { di "AVISO  $*"; }
terminar() {
  if (( FALLAS )) && [[ "$MODELO" == Tinydroid ]]; then
    di "Tinydroid no manda a adb los cierres de las apps. El motivo esta en su propio registro: la terminal donde lo abriste (Linux) o storage\\tinydroid.log (Windows)."
    [[ "$PAQUETE" != "$KN_PACKAGE" ]] || di "Ademas, Kiwi NXT no abre en Tinydroid 0.11.4 (docs/INFORME.md 10.77). Este resultado no dice que el APK este mal: pruebalo en un Android completo."
  fi
  if (( FALLAS )); then di "RESULTADO: con fallas ($FALLAS)"; else di "RESULTADO: bien. Falta mirar las capturas."; fi
  echo "Todo quedo en $SALIDA"
  (( FALLAS == 0 )); exit
}

MODELO="$(shell getprop ro.product.model)"
[[ -n "$MODELO" ]] || no_se_puede "$EQUIPO esta conectado pero no contesta. Reinicia el telefono o el emulador."
PAGINA="$(shell getconf PAGE_SIZE)"; [[ "$PAGINA" =~ ^[0-9]+$ ]] || PAGINA="no se sabe"
ANTES="$(shell dumpsys package "$PAQUETE" | sed -n 's/^ *versionName=//p' | head -n 1)"
di "Fecha: $(date '+%Y-%m-%d %H:%M')"
di "Herramienta: ${HERRAMIENTA:-anota aqui cual y que version (o usa --herramienta)}"
di "Equipo: $(shell getprop ro.product.manufacturer) $MODELO ($EQUIPO)"
di "Android: $(shell getprop ro.build.version.release) (API $(shell getprop ro.build.version.sdk)), $(shell getprop ro.product.cpu.abi), paginas de memoria: $PAGINA"
di "APK: $(basename "$APK")"
di "SHA-256: $SHA"
di "Paquete: $PAQUETE $VERSION ($CODIGO). Antes: ${ANTES:-no estaba instalado}"
di ""

# --- Instalar encima ---
a 900 install -r "$APK" > "$SALIDA/instalar.txt" 2>&1; rc=$?
if (( rc != 0 )) || ! grep -q '^Success' "$SALIDA/instalar.txt"; then
  falla "No se instalo: $(grep -E 'INSTALL_|rror|ailure' "$SALIDA/instalar.txt" | tail -n 1)"
  case "$(cat "$SALIDA/instalar.txt")" in
    *UPDATE_INCOMPATIBLE*) di "Ya hay una con otra firma. No la quito, porque se borrarian sus datos: decide tu." ;;
    *VERSION_DOWNGRADE*) di "La instalada es mas nueva. No la quito, porque se borrarian sus datos: decide tu." ;;
    *NO_MATCHING_ABIS*) di "El APK no trae librerias para el procesador de este equipo." ;;
  esac
  (( rc != 124 )) || di "Paso el limite de 15 minutos."
  terminar
fi
di "BIEN   Instalado"

# --- Abrir, cerrar y reabrir 2 veces ---
INICIO=(-a android.intent.action.MAIN -c android.intent.category.LAUNCHER)
PANTALLA="$(shell cmd package query-activities --brief "${INICIO[@]}" "$PAQUETE" | tr -d ' ' | grep -m 1 "^$PAQUETE/")"
[[ -n "$PANTALLA" ]] || { falla "La app no tiene una pantalla que abrir desde el inicio."; terminar; }
proceso() { shell pidof "$PAQUETE" | awk '{print $1; exit}'; }
ahora() { shell date '+%m-%d %H:%M:%S.000'; }

# Cierres de esta app y de sus procesos (paquete:algo), no de otras. Lee un logcat -v threadtime.
cierres() {
  awk -v p="$PAQUETE" '
    BEGIN { gsub(/\./, "\\.", p); fin = "([^A-Za-z0-9_.]|$)"; nombre = "[ ,\\[]" p fin }
    /FATAL EXCEPTION/ { fatal = /IN SYSTEM PROCESS/ ? "" : $0; next }
    fatal != "" && /AndroidRuntime/ {
      if ($0 !~ /Process: / || $0 ~ ("Process: " p fin)) print fatal "\n" $0
      fatal = ""; next
    }
    $0 ~ (">>> " p "[^ ]* <<<") { print; next }                        # falla nativa, con su nombre completo
    /Fatal signal/ {                                                    # aqui solo van las ultimas letras
      if (match($0, /pid [0-9]+ \([^)]*\)/)) {
        q = substr($0, RSTART, RLENGTH); sub(/^pid [0-9]+ \(/, "", q); sub(/\)$/, "", q); gsub(/\./, "\\.", q)
        r = p; gsub(/\\/, "", r); if (q != "" && r ~ (q "$")) print
      }
      next
    }
    /ANR in / && $0 ~ ("ANR in " p fin) { print; next }
    /am_(crash|anr) *:/ && $0 ~ nombre { print }' "$1"
}

vuelta() {  # numero, titulo
  local n="$1" que="$2" pid="" pid2 i texto mal="$FALLAS"
  a 60 shell am start "${INICIO[@]}" -n "$PANTALLA" > "$SALIDA/$n-abrir.txt" 2>&1
  for (( i = 0; i < ESPERA; i++ )); do pid="$(proceso)"; [[ -z "$pid" ]] || break; sleep 1; done
  sleep "$ESPERA"
  pid2="$(proceso)"
  if [[ -z "$pid" ]]; then falla "$que: no abrio, o se cerro enseguida"
  elif [[ -z "$pid2" ]]; then falla "$que: se cerro sola antes de $ESPERA segundos"
  elif [[ "$pid" != "$pid2" ]]; then falla "$que: se cerro y volvio a abrirse sola"
  fi

  a 120 exec-out screencap -p > "$SALIDA/$n-pantalla.png" 2>/dev/null
  if [[ "$(head -c 4 "$SALIDA/$n-pantalla.png" | tail -c 3)" != PNG ]]; then
    rm -f "$SALIDA/$n-pantalla.png"; aviso "$que: no se pudo tomar la captura"
  fi
  if [[ -n "$pid2" ]] && ! shell dumpsys activity activities | grep -i 'ResumedActivity' | grep -qF "$PAQUETE/"; then
    aviso "$que: al frente quedo otra pantalla (un permiso o un aviso, por ejemplo). Mira la captura."
  fi

  # El registro no se vacia (es del telefono): se pide desde la hora en que empezo la vuelta.
  local siguiente; siguiente="$(ahora)"
  a 120 logcat -d -v threadtime -b main -b system -b crash -b events -T "$DESDE" > "$SALIDA/$n-logcat.txt" 2>&1 \
    || aviso "$que: el logcat quedo incompleto"
  DESDE="${siguiente:-$DESDE}"
  cierres "$SALIDA/$n-logcat.txt" | awk '!visto[$0]++' > "$SALIDA/$n-cierres.txt"
  if [[ -s "$SALIDA/$n-cierres.txt" ]]; then
    falla "$que: hay cierres en el registro"
    while IFS= read -r texto; do di "$texto"; done < <(head -n 4 "$SALIDA/$n-cierres.txt" | cut -c1-220)
  else
    rm -f "$SALIDA/$n-cierres.txt"
  fi
  (( FALLAS > mal )) || di "BIEN   $que: sigue viva y sin cierres"
}

DESDE="$(ahora)"
vuelta 1 "Primera apertura"
for v in 2 3; do
  shell am force-stop "$PAQUETE"
  for (( i = 0; i < 15; i++ )); do [[ -n "$(proceso)" ]] || break; sleep 1; done
  [[ -z "$(proceso)" ]] || falla "No se pudo cerrar la app"
  [[ -n "$(shell echo vivo)" ]] || { falla "El equipo dejo de contestar a adb. Reinicialo y repite."; break; }
  vuelta "$v" "Reapertura $((v-1))"
done
terminar
