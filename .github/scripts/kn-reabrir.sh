#!/usr/bin/env bash
# Busca cierres que solo salen a veces. En cada vuelta deja la app como recien instalada, la abre 2 veces
# en la pagina de inicio y 4 en una pagina web, y siempre la cierra a la fuerza, cada vez en otro momento.
# Uso: kn-reabrir.sh <carpeta> <pagina> <vueltas>
#
# Si se cierra, guarda lo que anoto Android en cierre-<vuelta>.txt y la abre 2 veces mas. Si se sigue
# cerrando, es por algo que quedo guardado: lo busca quitando un archivo o carpeta a la vez.
# BORRA LOS DATOS de la app: solo corre en el Android de kn-redroid.sh, que se borra al terminar.
# Sale con 0 si nunca se cerro, 1 si se cerro alguna vez y 2 si no se pudo hacer la prueba, o si lo que
# se cayo fue Android.
set -uo pipefail
DIR="${1:?Falta la carpeta}"; SITIO="${2:?Falta la pagina}"; VUELTAS="${3:?Faltan las vueltas}"
SERIE="${SERIE:-localhost:5555}"; PAQUETE="${PAQUETE:-org.kiwinext.browser}"
LIMITE="${KN_LIMITE:-1260}"; PAUSA="${KN_PAUSA:-1}"                 # 21 minutos, y 1 segundo entre miradas
DATOS="/data/data/$PAQUETE"; COPIA=/data/local/tmp/kn-copia
s() { timeout 60 adb -s "$SERIE" shell "$@" 2>/dev/null < /dev/null | tr -d '\r'; }
raiz() { timeout 120 sudo docker exec redroid sh -c "$1" 2>/dev/null < /dev/null; }
[[ "$VUELTAS" =~ ^[1-9][0-9]{0,2}$ ]] || { echo "::error title=Vueltas::Escribe cuantas vueltas, por ejemplo 20."; exit 2; }
[[ "$(s getprop ro.product.model)" == redroid* ]] || { echo "::error title=Equipo::Esto borra los datos de la app: solo corre en redroid."; exit 2; }
mkdir -p "$DIR"; : > "$DIR/reaperturas.txt"
di() { echo "$*" | tee -a "$DIR/reaperturas.txt"; }
proceso() { s pidof "$PAQUETE" | awk '{print $1; exit}'; }
SISTEMA="$(s pidof system_server)"                                  # si cambia o no esta, se cayo Android

ABIERTAS=0; DESDE=""
abre() {  # inicio o pagina, segundos: la cierra, la abre y sale con 0 si a los tantos segundos sigue viva y sin cierres
  local pid="" i registro
  s am force-stop "$PAQUETE"; DESDE="$(s "date '+%m-%d %H:%M:%S.000'")"; ABIERTAS=$((ABIERTAS + 1))
  if [[ "$1" == inicio ]]; then s am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER "$PAQUETE"
  else s am start -a android.intent.action.VIEW -d "$SITIO" --es com.android.browser.application_id "$PAQUETE" "$PAQUETE"; fi > /dev/null
  for (( i = 0; i < 15; i++ )); do pid="$(proceso)"; [[ -z "$pid" ]] || break; sleep "$PAUSA"; done
  [[ -n "$pid" ]] || return 1
  for (( i = 0; i < $2; i++ )); do sleep "$PAUSA"; [[ "$(proceso)" == "$pid" ]] || return 1; done
  registro="$(s logcat -d -b crash -T "'$DESDE'")"                  # tambien los procesos de las paginas
  [[ "$registro" != *"$PAQUETE"* ]]
}

anota() {  # vuelta, historia: lo que dejo Android del ultimo cierre
  sleep "$PAUSA"; sleep "$PAUSA"
  {
    echo "Vuelta $1:$2"; echo
    s logcat -d -v threadtime -b crash -T "'$DESDE'"
    echo; echo "--- main y system ---"
    s logcat -d -v threadtime -b main -b system -b events -T "'$DESDE'" \
      | grep -E ' (AndroidRuntime|DEBUG|libc|chromium|ActivityManager|ActivityTaskManager|Watchdog|Zygote|lowmemorykiller|lmkd|am_[a-z_]+|cr_[^ ]*) *: ' | tail -n 1500
    echo; echo "--- memoria y espacio ---"; s 'uptime; head -n 3 /proc/meminfo; df /data'
    echo; echo "--- tombstone ---"
    # shellcheck disable=SC2016
    raiz 'f="$(ls -t /data/tombstones/tombstone_* | grep -v "\.pb$" | head -n 1)"; [ -z "$f" ] || head -n 300 "$f"'
  } > "$DIR/cierre-$1.txt"
  grep -hE 'FATAL|Process: |Fatal signal|Abort message|Caused by: |: +at |#0[0-9] pc|am_(crash|anr|kill|proc_died)' "$DIR/cierre-$1.txt" \
    | awk '!visto[$0]++' | head -n 16 | cut -c1-240 | sed 's/^/         /' | tee -a "$DIR/reaperturas.txt"
}

culpable() {  # con la app en un estado en que siempre se cierra: que archivo o carpeta lo causa
  local cosa hallo=0
  s am force-stop "$PAQUETE"
  raiz "rm -rf $COPIA && cp -a $DATOS $COPIA" || { di "       No pude copiar los datos de la app."; return; }
  while IFS= read -r cosa; do
    (( SECONDS < LIMITE )) || { di "       Se acabo el tiempo antes de probar con todo."; break; }
    s am force-stop "$PAQUETE"
    raiz "rm -rf $DATOS/* && cp -a $COPIA/. $DATOS/ && rm -rf \"$DATOS/$cosa\"" || continue
    if abre pagina 5; then di "       Sin $cosa ya no se cierra."; hallo=1; fi
  done < <(raiz "cd $COPIA && ls -d app_tabs shared_prefs files databases cache app_chrome/* app_chrome/Default/*" | grep -vx 'app_chrome/Default')
  (( hallo )) || di "       Quitando una sola cosa a la vez, se sigue cerrando."
}

ESPERAS=(15 15 3 9 5 12 2 18 7 4 10); CIERRES=0; BUSCADO=""
for (( n = 1; n <= VUELTAS; n++ )); do
  (( SECONDS < LIMITE )) || { di "Se acabo el tiempo despues de $((n - 1)) vueltas."; break; }
  s pm clear "$PAQUETE" > /dev/null
  s pm grant "$PAQUETE" android.permission.POST_NOTIFICATIONS
  s cmd role add-role-holder android.app.role.BROWSER "$PAQUETE"
  a="${ESPERAS[(n - 1) % 11]}"; b="${ESPERAS[(n * 4 - 3) % 11]}"; historia=""; bien=1
  for paso in "inicio $a" "inicio $b" "pagina 2" "pagina $b" "pagina $a" "pagina 5"; do
    historia+=" $paso s,"
    # shellcheck disable=SC2086
    abre $paso || { bien=0; break; }
  done
  if (( bien )); then di "BIEN   Vuelta $n:${historia%,}"; continue; fi
  CIERRES=$((CIERRES + 1))
  di "FALLA  Vuelta $n:${historia%,}: se cerro en la ultima"
  anota "$n" "${historia%,}"
  if [[ "$(s pidof system_server)" != "$SISTEMA" ]]; then
    di "RESULTADO: Android se reinicio o dejo de funcionar en la vuelta $n, y no se sabe si por la app. Repite la prueba."; exit 2
  fi
  sigue=0; for _ in 1 2; do abre pagina 5 || sigue=$((sigue + 1)); done
  di "       Al abrirla 2 veces mas se cerro $sigue."
  if (( sigue == 2 )) && [[ -z "$BUSCADO" ]]; then BUSCADO=si; culpable; fi
done
di "RESULTADO: $((n - 1)) vueltas, $ABIERTAS aperturas, $CIERRES vueltas con cierres"
(( CIERRES == 0 ))
