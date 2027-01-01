#!/usr/bin/env bash
# El ruido reforzado de los dibujos: que repetir un dibujo no devuelva el original en Incógnito ni con
# Privacidad Kiwi, y que el perfil de Helium quede idéntico en las pestañas normales. Arma el código de
# verdad con los parches y lo compila con piezas simuladas de Chromium (datos/dibujos.cc).
# PARCHES=carpeta prueba otra versión: con la de antes de INFORME 10.110 tiene que fallar.
source "$(dirname "$0")/util.sh"
PARCHES="${PARCHES:-$RAIZ/patches/KiwiNext}"
command -v g++ >/dev/null || { echo "Falta g++ (sudo apt install g++)"; exit 1; }
NUEVO=helium/core/noise/kiwi-dibujos-reforzados.patch
H=third_party/blink/renderer/core/helium_noise
armar() {  # armar salida.cc [parche que se deja fuera]
  local a
  for a in $H/helium_noise_hash.h $H/helium_noise_hash.cc $H/canvas_noising_helper.cc content/browser/helium_noise/noise_token_data.cc; do
    python3 -I "$DATOS/archivo-final.py" "$PARCHES" "$a" "${@:2}" > "$T/$(basename "$a")" || return 1
  done
  python3 -I - "$T" "$DATOS/dibujos.cc" > "$1" <<'P'
import re, sys
t, datos = sys.argv[1:]
lee = lambda n: re.sub(r'^#.*\n', '', open(f'{t}/{n}', encoding='utf-8').read(), flags=re.M)
def busca(patron, texto):
    m = re.search(patron, texto, re.S | re.M)
    return m.group(1) if m else sys.exit('No encuentro: ' + patron)
token = lee('noise_token_data.cc')
cambios = {
    'HASH': lee('helium_noise_hash.h') + lee('helium_noise_hash.cc'),
    'DIBUJO': busca(r'^(namespace \{\n.*?^\}  // namespace)$', lee('canvas_noising_helper.cc')),
    'NACEN': '\n'.join(re.findall(r'blink::HeliumNoiseFeature::(k\w+)\] =', token)),
    'TOKENS': busca(r'^(  const bool kiwi_profile =.*?^  return result;)$', token),
}
cambios['NACEN'] = ' '.join(f'HeliumNoiseFeature::{n},' for n in cambios['NACEN'].split())
print(re.sub(r'/\* \[\[(\w+)\]\] \*/', lambda m: cambios[m.group(1)], open(datos, encoding='utf-8').read()))
P
}
armar "$T/dibujos.cc" && armar "$T/antes.cc" "$NUEVO" || { echo "No pude armar el código de los parches"; exit 1; }
g++ -O1 -std=c++20 -o "$T/antes" "$T/antes.cc" & PID_ANTES=$!
ok "compila el código de los parches" g++ -O1 -std=c++20 -Wall -Wextra -Wno-unused -Wno-sign-compare -o "$T/dibujos" "$T/dibujos.cc"
ok "compila el de antes" wait "$PID_ANTES"
"$T/dibujos" > "$T/salida.txt" || true
grep -v '^huella' "$T/salida.txt"
BIEN=$((BIEN + $(grep -c '^PASA' "$T/salida.txt"))); MAL=$((MAL + $(grep -c '^FALLA' "$T/salida.txt")))
"$T/antes" | grep '^huella helium-normal' > "$T/huella.txt" || true
ok "Helium en pestañas normales: los mismos puntos que sin este parche" grep -qxFf "$T/huella.txt" "$T/salida.txt"
fin
