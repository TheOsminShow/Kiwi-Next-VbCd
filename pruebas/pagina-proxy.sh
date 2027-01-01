#!/usr/bin/env bash
# chrome://proxy: que nunca deje al navegador sin proxy sin decirlo. Baja los archivos de red de
# Chromium, les pone los parches, saca las funciones de verdad y las compila con piezas simuladas
# (datos/pagina-proxy.cc). Con SIN_PARCHE=1 las prueba como estaban antes: tiene que fallar.
# Si hay node y Playwright, tambien abre la pagina de verdad en un Chromium.
source "$(dirname "$0")/util.sh"
# shellcheck source=../config.env
source "$RAIZ/config.env"
CHROMIUM_FUENTE="$KN_CHROMIUM"
command -v g++ >/dev/null || { echo "Falta g++ (sudo apt install g++)"; exit 1; }
S="$T/src"
DE_CHROMIUM=(net/base/proxy_chain.cc net/base/proxy_string_util.cc net/proxy_resolution/proxy_list.cc
  net/base/scheme_host_port_matcher.cc net/base/scheme_host_port_matcher_rule.cc net/proxy_resolution/proxy_host_matching_rules.cc
  net/proxy_resolution/proxy_config.cc components/proxy_config/proxy_config_dictionary.cc)
DE_LA_PAGINA=(chrome/browser/ui/webui/proxy_config_ui.cc chrome/browser/resources/proxy_config.{html,js,css})
for a in "${DE_CHROMIUM[@]}"; do
  guardado="$CACHE_PRUEBAS/$CHROMIUM_FUENTE/$a"
  if [[ ! -s "$guardado" ]]; then
    mkdir -p "$(dirname "$guardado")"
    curl -fsSL --retry 3 -o "$guardado.tmp" "https://raw.githubusercontent.com/chromium/chromium/$CHROMIUM_FUENTE/$a" \
      || { echo "No pude bajar $a"; exit 1; }
    mv "$guardado.tmp" "$guardado"
  fi
  mkdir -p "$S/$(dirname "$a")"; cp "$guardado" "$S/$a"
done

# parte PARCHE ARCHIVO: lo que ese parche le cambia a ese archivo
parte() { awk -v b="b/$2" '/^--- /{guarda=$0; si=0; next} /^\+\+\+ /{si=($2==b); if (si) print guarda} si' "$1"; }
entra() {
  local a
  for a in "${DE_CHROMIUM[@]}" "${DE_LA_PAGINA[@]}"; do parte "$1" "$a"; done > "$T/parte.patch"
  patch -s -p1 -d "$S" < "$T/parte.patch"
}
PARCHES=("$(find "$RAIZ/patches/adelanto" -name Add-a-proxy-configuration-page.patch | sort -V | tail -n 1)"
  "$RAIZ/patches/KiwiNext/kiwi-encadenar-proxies.patch" "$RAIZ/patches/KiwiNext/kiwi-proxy-de-extensiones.patch")
[[ -n "${SIN_PARCHE:-}" ]] || PARCHES+=("$RAIZ/patches/KiwiNext/kiwi-proxy-pagina-sin-errores-callados.patch")
for p in "${PARCHES[@]}"; do ok "entra $(basename "$p")" entra "$p"; done

python3 -I - "$S" "$DATOS/pagina-proxy.cc" "$T/prueba.cc" <<'P' || exit 1
import re, sys
raiz, plantilla, salida = sys.argv[1:]
def funcion(texto, nombre, falta=False):
    m = re.search(r'^[^\s/#}][^;{}]*?\b' + re.escape(nombre) + r'\([^;{}]*\)[^;{}]*\{\n.*?^\}', texto, re.S | re.M)
    if not m and not falta:
        sys.exit('No encuentro ' + nombre)
    return m.group(0) if m else ''
QUE = {
    'net/base/proxy_chain.cc': ['ProxyChain::IsValidInternal'],
    'net/base/scheme_host_port_matcher_rule.cc': ['SchemeHostPortMatcherRule::FromUntrimmedRawString',
        'SchemeHostPortMatcherHostnamePatternRule::Evaluate', 'SchemeHostPortMatcherHostnamePatternRule::ToString'],
    'net/base/scheme_host_port_matcher.cc': ['SchemeHostPortMatcher::Evaluate', 'SchemeHostPortMatcher::ToString'],
    'net/proxy_resolution/proxy_host_matching_rules.cc': ['ParseRule'] + ['ProxyHostMatchingRules::' + x for x in
        ('Matches', 'ParseFromString', 'AddRuleFromString')],
    'net/proxy_resolution/proxy_list.cc': ['ProxyList::AddProxyChain', 'ProxyList::SetFromPacString', 'ProxyList::ToPacString'],
    'net/proxy_resolution/proxy_config.cc': ['AddProxyURIListToProxyList', 'ProxyConfig::ProxyRules::ParseFromString',
        'ProxyConfig::ProxyRules::ToString', 'ProxyConfig::ProxyRules::MapUrlSchemeToProxyListNoFallback'],
    'components/proxy_config/proxy_config_dictionary.cc': ['ProxyConfigDictionary::Create' + x for x in
        ('Direct', 'AutoDetect', 'PacScript', 'FixedServers', 'System', 'Dictionary')],
    'chrome/browser/ui/webui/proxy_config_ui.cc': ['?ReadProxyList', '?WriteProxyList', '?ReadBypassRules', 'omitDirect'] +
        ['ProxyConfigMessageHandler::' + x for x in ('encodeConfig', 'OnClear', 'OnApply', '?RejectBox', 'apply')],
}
def pieza(m):
    a = m.group(1)
    t = open(raiz + '/' + a, encoding='utf-8').read()
    if a.endswith('proxy_string_util.cc'):
        return t[t.index('namespace {'):t.rindex('}  // namespace net')]
    return '\n'.join(funcion(t, n.replace('?', ''), '?' in n) for n in QUE[a])
t = re.sub(r'^// \[\[(.+)\]\]$', pieza, open(plantilla, encoding='utf-8').read(), flags=re.M)
open(salida, 'w', encoding='utf-8').write(t)
P
if g++ -std=c++23 -O0 -o "$T/prueba" "$T/prueba.cc" 2> "$T/g.txt"; then
  "$T/prueba" > "$T/salida.txt"; cat "$T/salida.txt"
  BIEN=$((BIEN + $(grep -c '^PASA ' "$T/salida.txt"))); MAL=$((MAL + $(grep -c '^FALLA' "$T/salida.txt")))
else
  MAL=$((MAL+1)); echo "FALLA no compila"; head -n 30 "$T/g.txt"
fi

if command -v node >/dev/null && [[ -d "$RAIZ/pruebas/devkit/node_modules/playwright" && -z "${SIN_PARCHE:-}" ]]; then
  node "$RAIZ/pruebas/devkit/pagina-proxy.js" "$S/chrome/browser/resources" > "$T/pagina.txt" 2>&1
  grep -q '^== ' "$T/pagina.txt" || { echo "FALLA la página se detuvo"; MAL=$((MAL+1)); tail -n 5 "$T/pagina.txt"; }
  grep -E '^(PASA|FALL)' "$T/pagina.txt"
  BIEN=$((BIEN + $(grep -c '^PASA ' "$T/pagina.txt"))); MAL=$((MAL + $(grep -c '^FALL' "$T/pagina.txt")))
else
  echo "(La página no se abrió: hace falta Playwright en pruebas/devkit, o se pidió SIN_PARCHE)"
fi
fin
