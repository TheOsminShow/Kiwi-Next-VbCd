#!/usr/bin/env bash
# "Borrar datos al salir" y "Cerrar todas las pestañas al salir": que borren cada vez que empieza una
# sesión, aunque el proceso siga vivo, y nunca a media sesión. Saca de los 2 parches el código de
# verdad, lo compila con piezas simuladas de Android y de Chromium (datos/al-salir.*) y lo prueba.
# PARCHES=carpeta prueba otra versión: con la de antes de INFORME 10.103 tiene que fallar.
source "$(dirname "$0")/util.sh"
PARCHES="${PARCHES:-$RAIZ/patches/KiwiNext}"
for x in g++ javac; do command -v "$x" >/dev/null || { echo "Falta $x (sudo apt install g++ default-jdk-headless)"; exit 1; }; done
python3 -I - "$PARCHES" "$DATOS" "$T" <<'P' || exit 1
import os, re, sys
parches, datos, t = sys.argv[1:]
lee = lambda f: open(f, encoding='utf-8').read()
def por_archivo(parche):
    return {k.split('/')[-1]: v for k, v in
            re.findall(r'^\+\+\+ b/(\S+)\n(.*?)(?=^--- |\Z)', lee(f'{parches}/{parche}'), re.S | re.M)}
def nuevas(archivos, nombre, signos='+'):
    return '\n'.join(l[1:] for l in archivos.get(nombre, '').split('\n') if l[:1] and l[0] in signos)
pestanas, borrar = por_archivo('kiwi-cerrar-pestanas-al-salir.patch'), por_archivo('salir-borra-los-datos.patch')
textos = lee(datos + '/al-salir.java.txt')
# Lo que decide si las pestañas vuelven.
s = nuevas(pestanas, 'ChromeTabbedActivity.java', '+ ')
inicio = re.search(r'^            boolean isRecreation =.*?^                mTabModelOrchestrator\.clearState\(\);$', s, re.S | re.M).group(0)
# Lo que borra los grupos guardados.
s = nuevas(pestanas, 'StartupHelper.java', '+ ')
grupos = re.search(r'^        if \(!sRemoved.*?sRemovedGroupsFromLastSession = true;$', s, re.S | re.M).group(0)
metodo = re.search(r'^    public static void onSessionStarted\(\) \{.*?^    \}$', s, re.S | re.M)
# Quién avisa que las pestañas volvieron, y cómo llama el navegador al empezar.
avisa = lambda f: 'KiwiClearOnExit.onTabsRestored();' if 'KiwiClearOnExit.onTabsRestored();' in nuevas(borrar, f) else ''
llama = re.search(r'KiwiClearOnExit\.beforePagesLoad\((.*?)\(\) -> tasks', nuevas(borrar, 'ChromeBrowserInitializer.java')).group(1)
cambios = {'INICIO': inicio, 'GRUPOS': grupos, 'SESION': metodo.group(0) if metodo else '',
    'VENTANA': avisa('ChromeTabbedActivity.java'), 'ARCHIVADAS': avisa('ArchivedTabModelOrchestrator.java'), 'LLAMA': llama}
archivos = {}
for nombre, texto in re.findall(r'^//== (\S+)\n(.*?)(?=^//== |\Z)', textos, re.S | re.M):
    archivos[nombre] = re.sub(r'/\* \[\[(\w+)\]\] \*/', lambda m: cambios[m.group(1)], texto)
base = 'org/chromium/chrome/browser/'
archivos[base + 'browsing_data/KiwiClearOnExit.java'] = nuevas(borrar, 'KiwiClearOnExit.java')
if 'KiwiWindows.java' in pestanas:
    archivos[base + 'KiwiWindows.java'] = nuevas(pestanas, 'KiwiWindows.java')
for nombre, texto in archivos.items():
    os.makedirs(os.path.dirname(f'{t}/java/{nombre}'), exist_ok=True)
    open(f'{t}/java/{nombre}', 'w', encoding='utf-8').write(texto)
# La parte de C++.
cc = nuevas(borrar, 'browsing_data_bridge.cc')
funcion = re.search(r'^static void JNI_BrowsingDataBridge_DeleteNavigationEntriesBefore.*?^\}$', cc, re.S | re.M)
open(t + '/prueba.cc', 'w').write(lee(datos + '/al-salir.cc').replace('// [[CODIGO]]', funcion.group(0) if funcion else
    'void JNI_BrowsingDataBridge_DeleteNavigationEntriesBefore(JNIEnv*, Profile*, int64_t) {}'))
# Cada texto de la pantalla existe, tiene traducción y explica qué pasa con las pestañas.
grd, pantalla = nuevas(borrar, 'android_chrome_strings.grd'), nuevas(borrar, 'kiwi_clear_on_exit_preferences.xml')
usados = set(re.findall(r'@string/(kiwi_\w+)', pantalla))
n = grd.count('<message name="IDS_KIWI')
bien = (all(f'IDS_{u.upper()}"' in grd for u in usados) and 'kiwi_clear_on_exit_tabs_info' in usados
    and all(nuevas(borrar, f'android_chrome_strings_{i}.xtb').count('<translation ') == n for i in ('es', 'es-419')))
open(t + '/textos', 'w').write('si' if bien else 'no')
P
ok "la pantalla explica qué pasa con las pestañas, también en español" grep -qx si "$T/textos"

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
corre paginas g++ -std=c++20 -O0 -o "$T/prueba" "$T/prueba.cc" -- "$T/prueba"
mapfile -t FUENTES < <(find "$T/java" -name '*.java')
corre sesiones javac -nowarn -encoding UTF-8 -d "$T/clases" "${FUENTES[@]}" -- java -Dstdout.encoding=UTF-8 -Dsun.stdout.encoding=UTF-8 -cp "$T/clases" prueba.Prueba
fin
