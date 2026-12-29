#!/usr/bin/env bash
# Sirve la pagina de prueba del proyecto ("Cafe Kiwi", marca/capturar.js) y escribe en que direccion
# abrirla dentro del Android que arranco kn-redroid.sh.
# Uso: SITIO="$(bash .github/scripts/kn-sitio.sh <carpeta> <es|en>)"
#
# Con https://cafe.example/ la barra se ve como en las capturas del README. Para eso el Android, que se
# borra al terminar, recibe ese nombre y un certificado que se hace aqui y no sale de esta corrida.
# Si Kiwi NXT no logra abrirla asi, avisa y da http://localhost:8099/, que sirve igual para revisar.
set -euo pipefail
DIR="${1:?Falta la carpeta}"; IDIOMA="${2:-es}"
SERIE="${SERIE:-localhost:5555}"; PAQUETE="${PAQUETE:-org.kiwinext.browser}"
HTTP="${KN_PUERTO:-8099}"; HTTPS=$((HTTP + 1)); NOMBRE=cafe.example
CAPTURAR="$(cd "$(dirname "$0")/../.." && pwd)/marca/capturar.js"
mkdir -p "$DIR"; cd "$DIR"

node "$CAPTURAR" sitio "$HTTP" "$IDIOMA" > http.txt 2>&1 < /dev/null &
espera() { for _ in $(seq 1 40); do ! curl -fsS --noproxy "localhost,cafe.example" -o /dev/null "$@" 2>/dev/null || return 0; sleep 0.25; done; return 1; }
espera "http://localhost:$HTTP/"
adb -s "$SERIE" reverse "tcp:$HTTP" "tcp:$HTTP" >&2

con_nombre() {
  openssl req -x509 -newkey rsa:2048 -nodes -keyout ca-k.pem -out ca.pem -days 2 -subj '/CN=Capturas de Kiwi NXT' || return
  openssl req -newkey rsa:2048 -nodes -keyout k.pem -out c.csr -subj "/CN=$NOMBRE" || return
  printf 'subjectAltName=DNS:%s\nextendedKeyUsage=serverAuth\nbasicConstraints=CA:FALSE\n' "$NOMBRE" > c.ext
  openssl x509 -req -in c.csr -CA ca.pem -CAkey ca-k.pem -CAcreateserial -days 2 -extfile c.ext -out c.pem || return
  rm -f ca-k.pem                                            # con esto nadie puede firmar otro
  CERT="$PWD" node "$CAPTURAR" sitio "$HTTPS" "$IDIOMA" > https.txt 2>&1 < /dev/null &
  espera --cacert ca.pem --resolve "$NOMBRE:$HTTPS:127.0.0.1" "https://$NOMBRE:$HTTPS/" || return

  # El certificado va donde Android guarda los que instala el usuario.
  local suma lugar=/data/misc/user/0/cacerts-added
  suma="$(openssl x509 -in ca.pem -noout -subject_hash_old)" || return
  sudo docker exec -i redroid sh -c "mkdir -p $lugar && cat > $lugar/$suma.0 && chmod 755 $lugar && chmod 644 $lugar/$suma.0 \
    && chown -R 1000:1000 $lugar && echo '127.0.0.1 $NOMBRE' >> /system/etc/hosts" < ca.pem || return
  adb -s "$SERIE" reverse tcp:443 "tcp:$HTTPS" || return

  # La peticion solo llega si Kiwi NXT encontro el nombre y acepto el certificado.
  adb -s "$SERIE" shell am force-stop "$PAQUETE" || return
  adb -s "$SERIE" shell am start -a android.intent.action.VIEW -d "https://$NOMBRE/" \
    --es com.android.browser.application_id "$PAQUETE" "$PAQUETE" || return
  for _ in $(seq 1 "${KN_INTENTOS:-30}"); do
    ! grep -qF "GET $NOMBRE/" https.txt || return 0
    sleep 1
  done
  return 1
}
if con_nombre > nombre.txt 2>&1; then
  echo "https://$NOMBRE/"
else
  echo "::warning title=Pagina de prueba::No abrio como $NOMBRE. La barra dira localhost:$HTTP. Lo demas sale igual." >&2
  tail -n 5 nombre.txt >&2
  echo "http://localhost:$HTTP/"
fi
