#!/usr/bin/env bash
# Las llamadas de los sitios (WebRTC) cuando hay un proxy: saca de los parches el código de verdad y lo
# compila con piezas simuladas de Chromium (datos/llamadas.cc).
# PARCHES=carpeta prueba otra versión: con la de antes de INFORME 10.108 tiene que fallar.
source "$(dirname "$0")/util.sh"
PARCHES="${PARCHES:-$RAIZ/patches/KiwiNext}"
command -v g++ >/dev/null || { echo "Falta g++ (sudo apt install g++)"; exit 1; }
NUEVO="$PARCHES/helium/core/network/kiwi-llamadas-con-proxy.patch"
python3 -I - "$PARCHES" "$DATOS/llamadas.cc" > "$T/llamadas.cc" <<'P' || exit 1
import os, re, sys
parches, datos = sys.argv[1:]
def parche(nombre):  # {archivo: su código con el parche puesto}
    f = f'{parches}/{nombre}'
    texto = open(f, encoding='utf-8').read() if os.path.exists(f) else ''
    return {k.split('/')[-1]: '\n'.join(l[1:] for l in v.split('\n') if l[:1] in ('+', ' ')) for k, v in
            re.findall(r'^\+\+\+ b/(\S+)\n(.*?)(?=^--- |\Z)', texto, re.S | re.M)}
def busca(patron, t):
    m = re.search(patron, t or '', re.S | re.M)
    return m.group(1) if m else ''
perfil = parche('helium/core/noise/kiwi-perfil-privacidad.patch')['renderer_preferences_util.cc']
nuevo = parche('helium/core/network/kiwi-llamadas-con-proxy.patch')
util = nuevo.get('renderer_preferences_util.cc')
elegido = busca(r'^(  prefs->webrtc_ip_handling_policy = blink::ToWebRTC.*?;)$', perfil)
kiwi = busca(r'^(  if \(helium_noise::IsKiwiNoiseProfileEnabled\(profile\)\) \{.*?^  \}$)', perfil)
if not elegido or not kiwi:
    sys.exit('No encuentro en los parches la regla de las llamadas')
cambios = {
    'NOMBRE': busca(r'^(inline constexpr char kKiwiProtectCallsWithProxy.*?;)$', nuevo.get('pref_names.h')),
    'REGISTRO': busca(r'^(  registry->RegisterBooleanPref\(prefs::kKiwiProtect.*?;)$', nuevo.get('chrome_content_browser_client.cc')),
    'AYUDAS': busca(r'^(bool HasOwnProxy.*?)^// Parses', util),
    'CUERPO': '\n'.join([elegido, busca(r'^(  if \(HasOwnProxy\(.*?^  \}$)', util), kiwi]),
}
print(re.sub(r'/\* \[\[(\w+)\]\] \*/', lambda m: cambios[m.group(1)], open(datos, encoding='utf-8').read()))
P
ok "compila el código de los parches" g++ -std=c++20 -Wall -Wextra -o "$T/llamadas" "$T/llamadas.cc"
"$T/llamadas" > "$T/salida.txt" || true
cat "$T/salida.txt"
BIEN=$((BIEN + $(grep -c '^PASA' "$T/salida.txt"))); MAL=$((MAL + $(grep -c '^FALLA' "$T/salida.txt")))
# Las pestañas abiertas se enteran al poner o quitar el proxy y al mover el interruptor.
ok "las pestañas abiertas se enteran del proxy" grep -q '^+.*Add(proxy_config::prefs::kProxy,' "$NUEVO"
ok "las pestañas abiertas se enteran del interruptor" grep -q '^+.*Add(prefs::kKiwiProtectCallsWithProxy,' "$NUEVO"
ok "el interruptor está en los ajustes avanzados" python3 -I - "$NUEVO" <<'P'
import re, sys
t = open(sys.argv[1], encoding='utf-8').read()
assert re.search(r'prefs_section_advanced" />\n\+ .*ChromeSwitchPreference\n\+ +android:key="kiwi_protect_calls_with_proxy"', t)
assert '"kiwi_protect_calls_with_proxy"' in t.split('KiwiTrackingProtectionSettings.java')[-1]
P
fin
