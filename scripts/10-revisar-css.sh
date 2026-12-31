#!/usr/bin/env bash
# Pasa los CSS que tocan los parches de Kiwi por el revisor de estilo de Chromium
# (el paso lint_css: stylelint con ui/webui/resources/tools/stylelint.config_base.mjs),
# con las mismas versiones de stylelint que fija esa version de Chromium.
# Asi un error de estilo sale en 1 minuto y no a mitad de una compilacion de horas
# (docs/INFORME.md 10.30: una compilacion se detuvo en el paso 82252 por esto).
#
# Uso: scripts/10-revisar-css.sh <carpeta-src> <version-de-chromium> <ruta.css>...
#   Las rutas son relativas a <carpeta-src>, con los parches ya aplicados.
# Sale con 0 si todo pasa (o no hay CSS), 1 si hay errores y 2 si no pudo revisar
# (sin node o sin red): en ese caso no detiene nada, solo avisa.
set -uo pipefail

SRC="${1:?uso: 10-revisar-css.sh <carpeta-src> <version> <ruta.css>...}"
VER="${2:?falta la version de Chromium}"
shift 2
(( $# > 0 )) || { echo "   (ningun CSS que revisar)"; exit 0; }
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "   (no hay node/npm: no pude revisar el CSS)"
  exit 2
fi

CACHE="${KN_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/kiwi-next}/stylelint-$VER"
RAW="https://raw.githubusercontent.com/chromium/chromium/$VER"
STYLELINT="$CACHE/node_modules/stylelint/bin/stylelint.mjs"
PLUGIN="$CACHE/node_modules/@stylistic/stylelint-plugin/lib/index.js"

if [[ ! -f "$STYLELINT" || ! -f "$PLUGIN" ]]; then
  mkdir -p "$CACHE"
  curl -fsSL --retry 3 "$RAW/third_party/node/package-lock.json" -o "$CACHE/package-lock.json" \
    || { echo "   (no pude bajar el package-lock.json de Chromium $VER)"; exit 2; }
  mapfile -t VERS < <(python3 -I - "$CACHE/package-lock.json" <<'EOF'
import json, sys
p = json.load(open(sys.argv[1])).get("packages", {})
for k in ("node_modules/stylelint", "node_modules/@stylistic/stylelint-plugin"):
    print(p.get(k, {}).get("version", ""))
EOF
)
  [[ -n "${VERS[0]:-}" && -n "${VERS[1]:-}" ]] || { echo "   (no encontre las versiones de stylelint en Chromium $VER)"; exit 2; }
  # Se instala solo lo que fija ese package-lock.json: npm ci compara cada paquete con su
  # hash (integrity) y --ignore-scripts no corre programas de instalacion. Importa porque en
  # GitHub esto corre en el mismo trabajo que recibe la llave de firma.
  # Algunas direcciones (resolved) son de un servidor interno de Google que no abre desde
  # fuera: se cambian por la del registro publico de npm. Los hashes quedan igual.
  python3 -I - "$CACHE" "${VERS[@]}" <<'EOF' || { echo "   (no pude preparar el package-lock.json de Chromium $VER)"; exit 2; }
import json, re, sys
cache, stylelint, plugin = sys.argv[1:]
with open(cache + "/package.json", "w", encoding="utf-8") as f:
    json.dump({"private": True, "dependencies": {"stylelint": stylelint, "@stylistic/stylelint-plugin": plugin}}, f)
with open(cache + "/package-lock.json", encoding="utf-8") as f:
    lock = f.read()
lock = re.sub(r'("resolved": *")https?://[^"]*?/((?:@[^/"]+/)?[^/"]+/-/[^/"]+\.tgz")', r"\1https://registry.npmjs.org/\2", lock)
with open(cache + "/package-lock.json", "w", encoding="utf-8") as f:
    f.write(lock)
EOF
  ( cd "$CACHE" && npm ci --ignore-scripts --no-fund --no-audit --silent >/dev/null 2>&1 ) \
    || { echo "   (no pude instalar stylelint ${VERS[0]})"; exit 2; }
fi

# La configuracion de Chromium apunta al plugin con una ruta relativa al arbol:
# se cambia por la del plugin instalado aqui.
curl -fsSL --retry 3 "$RAW/ui/webui/resources/tools/stylelint.config_base.mjs" -o "$CACHE/base.mjs" \
  || { echo "   (no pude bajar la configuracion de stylelint de Chromium $VER)"; exit 2; }
sed -E "s#'[^']*@stylistic/stylelint-plugin/lib/index\.js'#'$PLUGIN'#" "$CACHE/base.mjs" > "$CACHE/config.mjs"
grep -qF "'$PLUGIN'" "$CACHE/config.mjs" || { echo "   (la configuracion de Chromium $VER cambio de forma)"; exit 2; }

# La compilacion revisa el CSS ya preprocesado para Android: las lineas <if expr="..."> y
# </if> quedan vacias, y tambien lo que va dentro de un <if> que no es para Android (asi
# coinciden los numeros de linea con los del error real).
preprocesar() {
  python3 -I - "$1" <<'EOF'
import re, sys
VALEN = {"is_android": True, "is_posix": True, "True": True, "true": True}
def vale(expr):
    piezas = re.findall(r"[A-Za-z_]\w*|[()]|\S", expr)
    if not all(re.fullmatch(r"[A-Za-z_]\w*|[()]", x) for x in piezas):
        return True  # una condicion rara: se revisa, por si acaso
    py = " ".join(x if x in ("and", "or", "not", "(", ")") else str(VALEN.get(x, False)) for x in piezas)
    try:
        return bool(eval(py, {"__builtins__": {}}))
    except SyntaxError:
        return True
pila = []
for linea in open(sys.argv[1], encoding="utf-8").read().split("\n"):
    if m := re.fullmatch(r'\s*<if expr="([^"]*)">\s*', linea):
        pila.append(vale(m[1]))
        linea = ""
    elif re.fullmatch(r"\s*</if>\s*", linea):
        if pila:
            pila.pop()
        linea = ""
    print(linea if all(pila) else "")
EOF
}
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
COPIAS=()
for f in "$@"; do
  [[ -f "$SRC/$f" ]] || continue
  mkdir -p "$TMP/$(dirname "$f")"
  preprocesar "$SRC/$f" | sed '$d' > "$TMP/$f"
  COPIAS+=("$f")
done
(( ${#COPIAS[@]} > 0 )) || { echo "   (ningun CSS que revisar)"; exit 0; }

if ( cd "$TMP" && node "$STYLELINT" --config "$CACHE/config.mjs" "${COPIAS[@]}" ); then
  echo "   OK  ${#COPIAS[@]} CSS pasan el revisor de estilo de Chromium $VER"
  exit 0
fi
echo "   Estos CSS no pasan el revisor de estilo de Chromium: la compilacion se detendria en lint_css."
exit 1
