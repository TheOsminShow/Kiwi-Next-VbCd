#!/usr/bin/env bash
# kn-reabrir.sh con un adb y un docker simulados: app que nunca se cierra, que se queda cerrandose por
# un archivo guardado, que se cierra una sola vez, una pagina que se cae sola, y un telefono de verdad.
source "$(dirname "$0")/util.sh"
mkdir "$T/bin"
export P=org.kiwinext.browser KN_PAUSA=0

# Las ordenes de root corren de verdad, pero dentro de la carpeta del caso.
cat > "$T/bin/sudo" <<'FIN'
#!/usr/bin/env bash
[[ "$1 $2 $3 $4 $5" == "docker exec redroid sh -c" ]] || exit 9
exec sh -c "$(sed -E "s#/data/(data|local|tombstones)/#$ESTADO/raiz/data/\1/#g" <<< "$6")"
FIN
cat > "$T/bin/adb" <<'FIN'
#!/usr/bin/env bash
[[ "$1 $2 $3" == "-s localhost:5555 shell" ]] || exit 9
shift 3; echo "$*" >> "$ESTADO/ordenes"
D="$ESTADO/raiz/data/data/$P"; V="$(grep -c '^pm clear' "$ESTADO/ordenes")"
case "$*" in
  "getprop ro.product.model") [[ "$CASO" == telefono ]] && echo "SM-N960F" || echo redroid15_arm64 ;;
  "pm clear $P") rm -rf "$D"; mkdir -p "$D/app_tabs" "$D/app_chrome/Default" "$D/shared_prefs"; echo 0 > "$ESTADO/n"
    echo x > "$D/app_tabs/tab0"; echo x > "$D/app_chrome/Default/History"; echo x > "$D/app_chrome/Local State" ;;
  "pm grant $P "*|"cmd role add-role-holder "*) ;;
  "date "*) echo "12-30 18:25:09.000" ;;
  "am force-stop $P") rm -f "$ESTADO/viva" "$ESTADO/cierre" ;;
  "am start "*)
    n=$(( $(cat "$ESTADO/n") + 1 )); echo "$n" > "$ESTADO/n"; touch "$ESTADO/viva"
    [[ "$CASO:$V:$n" != se-queda:2:5 ]] || echo malo > "$D/app_chrome/Local State"
    if [[ "$CASO:$V:$n" == @(una-vez|sin-android):1:4 ]] || grep -qs malo "$D/app_chrome/Local State"; then rm "$ESTADO/viva"; echo "$REGISTRO" > "$ESTADO/cierre"; fi
    [[ "$CASO:$V:$n" != pagina:1:3 ]] || { echo "x F DEBUG : >>> $P:sandboxed_process0 <<<" > "$ESTADO/p"; echo "$ESTADO/p" > "$ESTADO/cierre"; } ;;
  "pidof system_server") [[ "$CASO:$V:$(cat "$ESTADO/n" 2>/dev/null)" == sin-android:1:4 ]] || echo 600 ;;
  "uptime; "*) echo "MemFree: 1 kB" ;;
  "pidof $P") [[ -f "$ESTADO/viva" ]] && echo 2500 ;;
  "logcat -d "*) [[ ! -f "$ESTADO/cierre" ]] || cat "$(cat "$ESTADO/cierre")" ;;
  *) echo "$*" >> "$ESTADO/raras" ;;
esac
FIN
chmod +x "$T/bin"/*
export REGISTRO="$DATOS/registro-de-un-cierre.txt"
lanzar() {  # caso, vueltas
  local d="$T/$1"; mkdir -p "$d/raiz/data/local/tmp" "$d/raiz/data/tombstones"
  echo "tombstone de prueba" > "$d/raiz/data/tombstones/tombstone_00"
  ( export CASO="$1" ESTADO="$d"
    PATH="$T/bin:$PATH" bash "$RAIZ/.github/scripts/kn-reabrir.sh" "$d/s" https://cafe.example/ "$2" > "$d/log" 2>&1
    echo $? > "$d/codigo" ) &
}
lanzar bien 3; lanzar se-queda 3; lanzar una-vez 2; lanzar pagina 1; lanzar sin-android 3; lanzar telefono 1; lanzar mal-pedido "muchas"
wait
sale() { [[ "$(cat "$T/$1/codigo")" == "$2" ]]; }                 # caso, codigo
dice() { tiene "$T/$1/log" "$2"; }                                # caso, texto

ok "si nunca se cierra: sale con 0 y dice cuantas aperturas fueron" eval 'sale bien 0 && dice bien "RESULTADO: 3 vueltas, 18 aperturas, 0 vueltas con cierres"'
ok "cada vuelta empieza sin datos y espera distinto" eval '[[ "$(grep -c "^pm clear" "$T/bien/ordenes")" == 3 && "$(sed -n "s/^BIEN   Vuelta [0-9]*://p" "$T/bien/log" | sort -u | wc -l)" == 3 ]]'
ok "si se cierra: sale con 1, dice despues de que y con que motivo" eval 'sale se-queda 1 && dice se-queda "FALLA  Vuelta 2: inicio" && dice se-queda "Fatal signal 11 (SIGSEGV)"'
ok "guarda lo que anoto Android, y el tombstone" eval 'tiene "$T/se-queda/s/cierre-2.txt" "#00 pc 0000000005a1b2c0" && tiene "$T/se-queda/s/cierre-2.txt" "tombstone de prueba"'
ok "si se queda cerrandose: dice que archivo lo causa, y solo ese" eval 'dice se-queda "se cerro 2." && [[ "$(grep "ya no se cierra" "$T/se-queda/log")" == "       Sin app_chrome/Local State ya no se cierra." ]]'
ok "despues de un cierre sigue con las demas vueltas" dice se-queda "RESULTADO: 3 vueltas"
ok "si se cierra una sola vez: lo dice y no busca el archivo" eval 'sale una-vez 1 && dice una-vez "se cerro 0." && ! dice una-vez "Sin app_"'
ok "si se cae solo la pagina, tambien cuenta" eval 'sale pagina 1 && dice pagina "FALLA  Vuelta 1"'
ok "si lo que se cayo fue Android: sale con 2, lo dice y no sigue" eval 'sale sin-android 2 && dice sin-android "RESULTADO: Android se reinicio" && ! dice sin-android "Vuelta 2" && tiene "$T/sin-android/s/cierre-1.txt" MemFree'
ok "en un telefono de verdad no corre ni borra nada" eval 'sale telefono 2 && [[ "$(cat "$T/telefono/ordenes")" == "getprop ro.product.model" ]]'
ok "vueltas mal escritas: sale con 2 y no toca nada" eval 'sale mal-pedido 2 && [[ ! -e "$T/mal-pedido/ordenes" ]]'
ok "el adb simulado conocia todas las ordenes" eval '! ls "$T"/*/raras'
fin
