#!/usr/bin/env bash
# "Descargar con otra app": que no salte el proxy, que las cookies solo vayan a la app aprobada y
# que lo que viaja sin cifrar se quede aqui. Saca del parche el codigo de verdad, lo compila con
# piezas simuladas de Android y de Chromium (datos/otra-app.*) y lo prueba.
# PARCHE=archivo prueba otra version del parche: con la de antes de INFORME 10.102 tiene que fallar.
source "$(dirname "$0")/util.sh"
PARCHE="${PARCHE:-$RAIZ/patches/KiwiNext/kiwi-usar-otra-app-para-descargar.patch}"
for x in g++ javac; do command -v "$x" >/dev/null || { echo "Falta $x (sudo apt install g++ default-jdk-headless)"; exit 1; }; done
mkdir -p "$T/java"
python3 -I - "$PARCHE" "$DATOS" "$T" <<'P' || exit 1
import os, re, sys
parche, datos, t = sys.argv[1:]
lee = lambda f: open(f, encoding='utf-8').read()
por_archivo = dict(re.findall(r'^\+\+\+ b/(\S+)\n(.*?)(?=^--- |\Z)', lee(parche), re.S | re.M))
def nuevas(nombre, signos='+'):
    hay = [v for k, v in por_archivo.items() if k.endswith('/' + nombre)]
    return '\n'.join(l[1:] for l in hay[0].split('\n') if l[:1] and l[0] in signos)
cc = nuevas('kiwi_external_download.cc')
open(t + '/prueba.cc', 'w').write(lee(datos + '/otra-app.cc').replace('// [[CODIGO]]', cc[cc.index('namespace kiwi {'):]))
# De la pantalla de Ajustes, lo que agrega el parche: claves, la funcion que la pinta y los cambios.
s = nuevas('DownloadSettings.java')
claves = '\n'.join(re.findall(r'^    public static final String PREF_KIWI.*;$', s, re.M))
con_contexto = nuevas('DownloadSettings.java', '+ ')
pinta = re.search(r'^    private void updateKiwiDownloadApp\(\) \{.*?^    \}$', con_contexto, re.S | re.M).group(0)
cambios = re.search(r'^        \} else if \(PREF_KIWI.*?(?=^        \}$)', con_contexto, re.S | re.M).group(0)
ajustes = (claves + '\n' + pinta.replace('private ', '', 1) +
    '\nboolean onPreferenceChange(Preference preference, Object newValue) {\n if (false) {\n' + cambios + '\n }\n return true;\n}')
java = nuevas('KiwiExternalDownload.java')
llaves = '\n'.join(re.findall(r'^    public static final String KIWI_.*;$', nuevas('ChromePreferenceKeys.java'), re.M))
# Un numero para cada texto, tambien los que una version vieja del parche no tiene.
textos = sorted(set(re.findall(r'R\.string\.(\w+)', java + s + lee(datos + '/otra-app.java.txt'))))
base = 'org/chromium/chrome/browser/'
archivos = {
    base + 'download/KiwiExternalDownload.java': java,
    base + 'preferences/ChromePreferenceKeys.java': 'package org.chromium.chrome.browser.preferences;\npublic class ChromePreferenceKeys {\n' + llaves + '\n}',
    base + 'download/R.java': 'package org.chromium.chrome.browser.download;\npublic class R { public static class string {' +
        ''.join(f' public static final int {n} = {i};' for i, n in enumerate(textos, 1)) + ' }\n public static class style { public static final int ThemeOverlay_BrowserUI_AlertDialog = 0; } }',
}
for nombre, texto in re.findall(r'^//== (\S+)\n(.*?)(?=^//== |\Z)', lee(datos + '/otra-app.java.txt'), re.S | re.M):
    archivos[nombre] = texto.replace('// [[AJUSTES]]', ajustes)
for nombre, texto in archivos.items():
    os.makedirs(os.path.dirname(f'{t}/java/{nombre}'), exist_ok=True)
    open(f'{t}/java/{nombre}', 'w', encoding='utf-8').write(texto)
# Cada texto que usa el codigo existe, y tiene su traduccion.
grd = nuevas('android_chrome_strings.grd')
faltan = [n for n in set(re.findall(r'[@R]\.?string[./](kiwi_\w+)', lee(parche))) if f'IDS_{n.upper()}"' not in grd]
n = grd.count('<message name="IDS_KIWI')
bien = not faltan and all(nuevas(f'android_chrome_strings_{i}.xtb').count('<translation ') == n for i in ('es', 'es-419'))
open(t + '/textos', 'w').write('si' if bien else 'no ' + ' '.join(faltan))
P
ok "los textos existen y están en español" grep -qx si "$T/textos"

# corre NOMBRE COMPILAR... -- EJECUTAR...
corre() {
  local nombre="$1" compila=(); shift
  while [[ "$1" != -- ]]; do compila+=("$1"); shift; done; shift
  if ! "${compila[@]}" > "$T/$nombre.txt" 2>&1; then
    MAL=$((MAL+1)); echo "FALLA $nombre no compila"; head -n 30 "$T/$nombre.txt"; return
  fi
  if ! "$@" > "$T/$nombre.txt" 2> "$T/$nombre.err"; then
    MAL=$((MAL+1)); echo "FALLA $nombre se detuvo"; tail -n 8 "$T/$nombre.err"
  fi
  grep -E '^(PASA|FALLA)' "$T/$nombre.txt"
  BIEN=$((BIEN + $(grep -c '^PASA ' "$T/$nombre.txt"))); MAL=$((MAL + $(grep -c '^FALLA' "$T/$nombre.txt")))
}
corre navegador g++ -std=c++20 -O0 -o "$T/prueba" "$T/prueba.cc" -- "$T/prueba"
mapfile -t FUENTES < <(find "$T/java" -name '*.java')
corre pantalla javac -nowarn -encoding UTF-8 -d "$T/clases" "${FUENTES[@]}" -- java -cp "$T/clases" org.chromium.chrome.browser.download.Prueba
fin
