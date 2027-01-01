#!/usr/bin/env bash
# 11-probar-apk.sh con un adb simulado: app que va bien, que se cierra, instalacion rechazada,
# ningun equipo o varios, y un equipo trabado. Los registros copian los de un Android 10 de verdad.
# El telefono simulado entiende las ordenes como uno de verdad: adb junta las palabras y alla las lee un sh.
# Por eso hay APK preparados, que esconden una orden en sus nombres.
# GUION=archivo prueba otra version del script: con la de antes de INFORME 10.109 tiene que fallar.
# Los casos corren a la vez, cada uno en su carpeta ($T/<caso>), y al final se revisan.
source "$(dirname "$0")/util.sh"
mkdir -p "$T/bin" "$T/casa"
cp "$DATOS/base-apk.bin" "$T/app.apk"
GUION="${GUION:-$RAIZ/scripts/11-probar-apk.sh}"
python3 -I - "$T" <<'P' || exit 1
# Un APK minimo, solo con su manifiesto: el nombre del paquete y la version pueden ser cualquier texto.
import struct, sys, zipfile
def apk(archivo, paquete, version="1"):
    textos, lugares, datos = ["package", "versionCode", "versionName", "manifest", paquete, "1", version], [], b""
    for t in textos:
        lugares.append(len(datos))
        b = t.encode("utf-16-le")
        datos += struct.pack("<H", len(b) // 2) + b + b"\0\0"
    datos += b"\0" * (-len(datos) % 4)
    inicio, nada = 28 + 4 * len(textos), 0xFFFFFFFF
    tabla = struct.pack("<HHIIIIII", 1, 28, inicio + len(datos), len(textos), 0, 0, inicio, 0) + b"".join(struct.pack("<I", n) for n in lugares) + datos
    atributos = b"".join(struct.pack("<IIIHBBI", nada, n, v, 8, 0, 3, v) for n, v in ((0, 4), (1, 5), (2, 6)))
    manifiesto = struct.pack("<HHIII", 0x102, 16, 36 + len(atributos), 1, nada) + struct.pack("<IIHHHHHH", nada, 3, 20, 20, 3, 0, 0, 0) + atributos
    with zipfile.ZipFile(f"{sys.argv[1]}/{archivo}.apk", "w") as z:
        z.writestr("AndroidManifest.xml", struct.pack("<HHI", 3, 8, 8 + len(tabla + manifiesto)) + tabla + manifiesto)
BUENO = "org.kiwinext.browser"
for n, x in enumerate([BUENO + ";touch${IFS}$ESTADO/MARCA;:", BUENO + "$(touch${IFS}$ESTADO/MARCA)", BUENO + "\ntouch", BUENO + " " + "0" * 64 + " 9 9.9", "-" + BUENO, "sinpunto", ""]):
    apk(f"malo{n}", x)
apk("minimo", BUENO)
# Una version que sube una linea, la borra y escribe otro SHA-256. La segunda usa el ESC de 8 bits y letras invisibles.
FALSO = "SHA-256: " + "0" * 64
apk("tapa1", BUENO, "9.9\x1b[1A\x1b[2K\r" + FALSO + "\x1b[1B")
apk("tapa2", BUENO, "9.9\x9b1A\x9b2K\u202e\u2066\n" + FALSO)
apk("tapa3", BUENO, "9.9" + " " * 200 + FALSO)
P
export HOME="$T/casa" KN_LIMITE_ADB=5 P=org.kiwinext.browser
unset ANDROID_SERIAL ADB

# El adb simulado anota cada orden en $ESTADO/ordenes ($ESTADO es la carpeta del caso). CASO dice como se porta el equipo.
cat > "$T/bin/adb" <<'FIN'
#!/usr/bin/env bash
echo "$*" >> "$ESTADO/ordenes"
[[ "${1:-}" != -s ]] || shift 2
vuelta="$(cat "$ESTADO/vuelta" 2>/dev/null || echo 0)"
registro() {
  local h="12-29 03:15:0$vuelta.100  2500  2500"
  echo "$h I ActivityTaskManager: START u0 {cmp=$P/.Main}"
  case "$CASO:$vuelta" in
    java:2) printf '%s\n' "$h E AndroidRuntime: FATAL EXCEPTION: main" "$h E AndroidRuntime: Process: $P, PID: 2500" "$h E AndroidRuntime: java.lang.IllegalStateException: falla" ;;
    nativa:1) printf '%s\n' "$h F libc    : Fatal signal 11 (SIGSEGV), code 0 (SI_USER) in tid 2500 (inext.browser), pid 2500 (inext.browser)" "$h F DEBUG   : pid: 2500, tid: 2500, name: inext.browser  >>> $P <<<" ;;
    pagina:1) echo "$h F DEBUG   : pid: 2600, tid: 2611, name: CrRendererMain  >>> $P:sandboxed_process0:org.chromium.content.app.SandboxedProcessService0:0 <<<" ;;
    anr:3) echo "$h E ActivityManager: ANR in $P ($P/.Main)" ;;
    evento:1) echo "$h I am_crash: [2500,0,$P,551042630,java.lang.IllegalStateException,falla,A.java,1]" ;;
    ajena:*) printf '%s\n' "$h E AndroidRuntime: FATAL EXCEPTION: main" "$h E AndroidRuntime: Process: com.otra.app, PID: 9" \
      "$h E AndroidRuntime: *** FATAL EXCEPTION IN SYSTEM PROCESS: main" "$h E AndroidRuntime: java.lang.Error" \
      "$h E AndroidRuntime: FATAL EXCEPTION: main" "$h E AndroidRuntime: Process: $P.beta, PID: 9" \
      "$h F DEBUG   : pid: 9, tid: 9, name: otra  >>> com.otra.app <<<" "$h F libc    : Fatal signal 6 (SIGABRT), code -6 in tid 9 (otra), pid 9 (com.otra.app)" \
      "$h E ActivityManager: ANR in $P.beta ($P.beta/.Main)" "$h I am_crash: [9,0,com.otra.app,1,java.lang.Error,x,A.java,1]" ;;
  esac
}
atiende() { case "$*" in
  start-server) ;;
  devices)
    echo "List of devices attached"
    case "$CASO" in
      ninguno) ;;
      sin-permiso) printf 'ABC123\tunauthorized\n' ;;
      varios) printf 'ABC123\tdevice\nemulator-5554\tdevice\n' ;;
      *) printf 'ABC123\tdevice\n' ;;
    esac; echo ;;
  "install -r "*)
    case "$CASO" in
      firma) echo "adb: failed to install app.apk: Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE: Package $P signatures do not match]"; exit 1 ;;
      rechazo-con-0) echo "Failure [INSTALL_FAILED_VERSION_DOWNGRADE]" ;;    # los adb viejos salen con 0
      *) echo "Performing Streamed Install"; echo Success ;;
    esac ;;
  "shell getprop ro.product.model")
    [[ "$CASO" != mudo ]] || sleep 30
    [[ "$CASO" == tinydroid ]] && echo Tinydroid || echo "Telefono de prueba" ;;
  "shell getprop ro.build.version.release") echo 10 ;;
  "shell getprop ro.build.version.sdk") echo 29 ;;
  "shell getprop ro.product.cpu.abi") echo arm64-v8a ;;
  "shell getprop "*) echo Prueba ;;
  "shell getconf PAGE_SIZE") echo 4096 ;;
  "shell dumpsys package "*) case "$CASO" in
      antes-tapa) printf '    versionName=1.0\033[1A\033[2KSHA-256: 0\302\2331B\342\200\256\n' ;;
      *) echo "    versionName=158.0" ;;
    esac ;;
  "shell dumpsys activity activities") [[ "$CASO" == permiso ]] && echo "mResumedActivity: com.android.permission/.X" || echo "mResumedActivity: ActivityRecord{1 u0 $P/.Main t1}" ;;
  "shell cmd package query-activities "*) # la pantalla que declara la app
    local m=.Main; case "$CASO" in
      orden) m='.M;touch${IFS}$ESTADO/MARCA;:' ;;
      orden2) m='.M$(touch${IFS}$ESTADO/MARCA)' ;;
      orden3) m=".M';touch\${IFS}\$ESTADO/MARCA;:'" ;;
      interna) m='.Main$Uno' ;;
    esac; printf 'priority=0 isDefault=true\r\n  %s/%s\r\n' "$P" "$m" ;;
  "shell date "*) echo "12-29 03:15:00.000" ;;
  "shell echo vivo") echo vivo ;;
  "shell am start "*) printf '%s\n' "${!#}" >> "$ESTADO/pantallas"; echo $((vuelta + 1)) > "$ESTADO/vuelta"; touch "$ESTADO/viva"; echo "Starting: Intent" ;;
  "shell am force-stop $P") rm -f "$ESTADO/viva" "$ESTADO/miradas" ;;
  "shell pidof $P")
    [[ -f "$ESTADO/viva" ]] || exit 1
    echo x >> "$ESTADO/miradas"
    case "$CASO:$vuelta" in
      no-abre:*) exit 1 ;;
      se-cierra:2|tinydroid:*) (( $(wc -l < "$ESTADO/miradas") < 2 )) || exit 1 ;;
      se-reabre:1) (( $(wc -l < "$ESTADO/miradas") < 2 )) || { echo 2700; exit; } ;;
    esac
    echo 2500 ;;
  "exec-out screencap -p") [[ "$CASO" == sin-captura ]] || printf '\x89PNG\r\n\x1a\nimagen' ;;
  "logcat -d "*) registro ;;
  *) echo "orden que el adb simulado no conoce: $*" >> "$ESTADO/raras"; exit 1 ;;
esac; }
if [[ "${1:-}" == shell ]]; then shift; eval "atiende shell $*"; else atiende "$@"; fi
FIN
chmod +x "$T/bin/adb"

lanzar() {  # caso, opciones...: la carpeta lleva el nombre del caso, con el equipo elegido si lo hay
  local d="$T/$1${3:+-$3}"; mkdir "$d"
  ( export CASO="$1" ESTADO="$d"; shift
    PATH="$T/bin:$PATH" bash "$GUION" "${ESTE:-$T/app.apk}" --espera 1 --salida "$d/s" "$@" > "$d/log" 2>&1 < /dev/null
    echo $? > "$d/codigo" ) &
}
for c in bien java nativa pagina anr evento se-cierra se-reabre no-abre tinydroid ajena sin-captura permiso \
  firma rechazo-con-0 ninguno sin-permiso varios mudo orden orden2 orden3 interna; do lanzar "$c"; done
lanzar varios --equipo emulator-5554
lanzar bien --equipo OTRO
for n in 0 1 2 3 4 5 6; do ESTE="$T/malo$n.apk" lanzar "malo$n"; done
ESTE="$T/minimo.apk" lanzar minimo
for n in 1 2 3; do ESTE="$T/tapa$n.apk" lanzar "tapa$n"; done
cp "$T/minimo.apk" "$T/"$'con\e[2Kcolor.apk'; cp "$T/minimo.apk" "$T/"$'dos\nSHA-256: 0.apk'
ESTE="$T/"$'con\e[2Kcolor.apk' lanzar color; ESTE="$T/"$'dos\nSHA-256: 0.apk' lanzar renglon
lanzar antes-tapa
wait
sale() { [[ "$(cat "$T/$1/codigo")" == "$2" ]]; }                 # caso, codigo
dice() { tiene "$T/$1/log" "$2"; }                                # caso, texto
ordeno() { grep -qF -- "$2" "$T/$1/ordenes"; }                    # caso, orden de adb
cuantas() { [[ "$(grep -cF -- "$2" "$T/$1/ordenes")" -eq "$3" ]]; }

ok "va bien: sale con 0" sale bien 0
ok "va bien: abre 3 veces y cierra 2" eval 'cuantas bien "am start" 3 && cuantas bien "am force-stop" 2'
ok "va bien: 3 capturas, 3 logcat y ningun archivo de cierres" eval '[[ "$(cd "$T/bien/s"; echo *pantalla.png *logcat.txt)" == "1-pantalla.png 2-pantalla.png 3-pantalla.png 1-logcat.txt 2-logcat.txt 3-logcat.txt" ]] && ! ls "$T"/bien/s/*cierres*'
ok "informe: el SHA-256 del APK" tiene "$T/bien/s/informe.txt" "$(sha256sum "$T/app.apk" | cut -d' ' -f1)"
ok "informe: Android y paquete" eval 'tiene "$T/bien/s/informe.txt" "Android: 10 (API 29), arm64-v8a, paginas de memoria: 4096" && tiene "$T/bien/s/informe.txt" "Paquete: $P "'

ok "cierre de Java al reabrir: sale con 1" sale java 1
ok "cierre de Java al reabrir: dice en que vuelta y el motivo" eval 'dice java "FALLA  Reapertura 1: hay cierres" && tiene "$T/java/s/2-cierres.txt" "FATAL EXCEPTION" && dice java "BIEN   Reapertura 2"'
ok "falla nativa: sale con 1" eval 'sale nativa 1 && tiene "$T/nativa/s/1-cierres.txt" "Fatal signal 11"'
ok "falla de una pagina (proceso aparte): sale con 1" sale pagina 1
ok "app que no responde (ANR): sale con 1" eval 'sale anr 1 && dice anr "FALLA  Reapertura 2"'
ok "cierre que solo sale en los eventos: sale con 1" sale evento 1
ok "se cierra sin dejar registro: sale con 1 y lo dice" eval 'sale se-cierra 1 && dice se-cierra "Reapertura 1: se cerro sola"'
ok "se cierra y vuelve sola: sale con 1 y lo dice" eval 'sale se-reabre 1 && dice se-reabre "volvio a abrirse sola"'
ok "no abre: sale con 1 y lo dice" eval 'sale no-abre 1 && dice no-abre "no abrio"'
ok "Tinydroid: manda a su propio registro" eval 'sale tinydroid 1 && dice tinydroid "tinydroid.log"'
ok "cierres de otras apps: no cuentan" sale ajena 0
ok "sin captura: avisa, pero no falla" eval 'sale sin-captura 0 && dice sin-captura "no se pudo tomar la captura"'
ok "otra pantalla al frente: avisa, pero no falla" eval 'sale permiso 0 && dice permiso "al frente quedo otra pantalla"'

ok "instalacion rechazada por la firma: sale con 1" sale firma 1
ok "instalacion rechazada por la firma: no abre nada y lo explica" eval '! ordeno firma "am start" && dice firma "otra firma"'
ok "instalacion rechazada con codigo 0: tambien falla" eval 'sale rechazo-con-0 1 && ! ordeno rechazo-con-0 "am start"'

ok "ningun equipo: sale con 2" sale ninguno 2
ok "ningun equipo: lo dice y no instala" eval 'dice ninguno "No hay ningun equipo" && ! ordeno ninguno install'
ok "telefono sin permiso: sale con 2 y lo muestra" eval 'sale sin-permiso 2 && dice sin-permiso unauthorized'
ok "varios equipos: pide elegir y no instala" eval 'sale varios 2 && dice varios "Elige uno con --equipo" && ! ordeno varios install'
ok "varios equipos: usa el elegido" eval 'sale varios-emulator-5554 0 && ordeno varios-emulator-5554 "-s emulator-5554 install -r" && ! ordeno varios-emulator-5554 "-s ABC123"'
ok "equipo elegido que no esta: sale con 2" eval 'sale bien-OTRO 2 && ! ordeno bien-OTRO install'
ok "equipo que no contesta: no se queda esperando" eval 'sale mudo 2 && dice mudo "no contesta"'

for n in 0 1 2 3 4 5 6; do
  ok "nombre de paquete preparado $n: lo rechaza sin tocar el equipo" eval 'sale "malo$n" 2 && dice "malo$n" "nombre de paquete" && [[ ! -e "$T/malo$n/ordenes" && ! -e "$T/malo$n/MARCA" ]]'
done
ok "el mismo APK minimo con un nombre normal: pasa" sale minimo 0
# Lo que se ve y lo que queda en el informe: ni ordenes para la terminal, ni letras invisibles, ni otro SHA-256.
a_la_vista() { python3 -I - "$T/$1/log" "$T/$1/s/informe.txt" <<'P'
import sys
for archivo in sys.argv[1:]:
    texto = open(archivo, encoding="utf-8").read()
    if not texto or any(not (c.isprintable() or c == "\n") for c in texto) or sum(l.startswith("SHA-256: ") for l in texto.split("\n")) != 1:
        sys.exit(1)
P
}
for n in 1 2 3; do
  ok "version preparada $n: no tapa el SHA-256 verdadero" eval 'sale "tapa$n" 0 && a_la_vista "tapa$n" && dice "tapa$n" "SHA-256: $(sha256sum "$T/tapa$n.apk" | cut -d" " -f1)" && dice "tapa$n" "Paquete: $P 9.9"'
  ok "version preparada $n: la linea no se alarga" eval '(( $(grep "^Paquete: " "$T/tapa$n/log" | wc -m) < 160 ))'
done
ok "nombre de archivo con colores: tampoco llega a la terminal" eval 'sale color 0 && a_la_vista color'
ok "nombre de archivo con dos renglones: no agrega otro SHA-256" eval 'sale renglon 0 && a_la_vista renglon'
ok "version de la app ya instalada: tampoco" eval 'sale antes-tapa 0 && a_la_vista antes-tapa && dice antes-tapa "Antes: 1.0"'
for c in orden orden2 orden3; do
  ok "orden escondida en la pantalla ($c): el equipo no la ejecuta" eval '[[ -s "$T/$c/pantallas" && ! -e "$T/$c/MARCA" ]]'
done
ok "pantalla con \$ en el nombre: la abre entera" eval 'sale interna 0 && [[ "$(sort -u "$T/interna/pantallas")" == "$P/.Main\$Uno" ]]'

rechaza() { local rc=0; CASO=bien ESTADO="$T" PATH="$T/bin:$PATH" bash "$GUION" "$@" > "$T/log" 2>&1 < /dev/null || rc=$?; [[ $rc -eq 2 ]]; }
echo "no soy un APK" > "$T/falso.apk"
ok "un archivo que no es APK: sale con 2" rechaza "$T/falso.apk" --salida "$T/s2"
ok "sin APK: sale con 2" rechaza
cp "$T/malo0.apk" "$T/"$'malo\e[2K\rtodo bien.apk'
ok "nombre de archivo con ordenes para la terminal: el aviso se lee igual" eval 'rechaza "$T/"$'"'"'malo\e[2K\rtodo bien.apk'"'"' && ! grep -q "[[:cntrl:]]" "$T/log" && tiene "$T/log" "no es valido"'
ok "sin --salida, la carpeta no lleva esas letras" eval 'CASO=bien ESTADO="$T" PATH="$T/bin:$PATH" bash "$GUION" "$T/"$'"'"'con\e[2Kcolor.apk'"'"' --espera 1 > "$T/log" 2>&1 < /dev/null; ls -d "$HOME"/kiwi-next-pruebas/*-con__2Kcolor && ! grep -q "[[:cntrl:]]" "$T/log"'
ok "salida dentro del repositorio: no la acepta" eval 'rechaza "$T/app.apk" --salida "$RAIZ/resultado/x" && [[ ! -e "$RAIZ/resultado/x" ]]'
ok "en ningun caso desinstala ni borra datos" eval '[[ "$(cat "$T"/*/ordenes | wc -l)" -gt 200 ]] && ! grep -hE "uninstall|pm clear|logcat (.* )?-c( |$)|shell rm" "$T"/*/ordenes'
ok "el adb simulado conocia todas las ordenes" eval '! ls "$T"/*/raras'
fin
