#!/usr/bin/env bash
# La pantalla que ven las páginas con Privacidad Kiwi: la de un teléfono común parecido, nunca más chica
# que la real. Arma el código de verdad con los parches y lo compila con piezas simuladas de Chromium
# (datos/pantalla.cc).
source "$(dirname "$0")/util.sh"
PARCHES="${PARCHES:-$RAIZ/patches/KiwiNext}"
command -v g++ >/dev/null || { echo "Falta g++ (sudo apt install g++)"; exit 1; }
NUEVO="$PARCHES/helium/core/noise/kiwi-pantalla-comun.patch"
H=third_party/blink/renderer/core/helium_noise
for a in helium_noise_hash.h helium_noise_hash.cc kiwi_noise.cc; do
  python3 -I "$DATOS/archivo-final.py" "$PARCHES" "$H/$a" > "$T/$a" || exit 1
done
python3 -I - "$T" "$DATOS/pantalla.cc" > "$T/pantalla.cc" <<'P' || exit 1
import re, sys
t, datos = sys.argv[1:]
lee = lambda n: re.sub(r'^#.*\n', '', open(f'{t}/{n}', encoding='utf-8').read(), flags=re.M)
def busca(patron, texto):
    m = re.search(patron, texto, re.S | re.M)
    return m.group(1) if m else sys.exit('No encuentro en los parches: ' + patron)
ruido = lee('kiwi_noise.cc')
cambios = {
    'HASH': lee('helium_noise_hash.h') + lee('helium_noise_hash.cc'),
    'AYUDAS': busca(r'^(namespace \{\n.*?^\}  // namespace)$', ruido),
    'PANTALLA': busca(r'^(gfx::Size KiwiNoise::ExtraScreenSize.*?^\}$)', ruido),
}
print(re.sub(r'/\* \[\[(\w+)\]\] \*/', lambda m: cambios[m.group(1)], open(datos, encoding='utf-8').read()))
P
ok "compila el código de los parches" g++ -std=c++20 -Wall -Wextra -o "$T/pantalla" "$T/pantalla.cc"
"$T/pantalla" > "$T/salida.txt" || true
cat "$T/salida.txt"
BIEN=$((BIEN + $(grep -c '^PASA' "$T/salida.txt"))); MAL=$((MAL + $(grep -c '^FALLA' "$T/salida.txt")))
# Si JavaScript y CSS dijeran medidas distintas, se notaría más que la pantalla de verdad.
ok "JavaScript y las reglas CSS dicen lo mismo" test "$(grep -c '^+.*KiwiNoise::ExtraScreenSize(\*frame, screen_info)' "$NUEVO")" = 3
fin
