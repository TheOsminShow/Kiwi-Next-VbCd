#!/usr/bin/env bash
# Lo que el navegador dice y permite en su propia interfaz: que buscar actualizaciones pase por el proxy,
# que el reproductor con gestos no le diga a la página que la tocaron, y que el panel lateral y la píldora
# de lectura digan de quién es cada página. Saca de los parches el código de verdad y lo compila con
# piezas simuladas de Android y de Chromium (datos/interfaz.*).
# PARCHES=carpeta prueba otra versión: con la de antes de INFORME 10.107 tiene que fallar.
source "$(dirname "$0")/util.sh"
PARCHES="${PARCHES:-$RAIZ/patches/KiwiNext}"
for x in g++ javac; do command -v "$x" >/dev/null || { echo "Falta $x (sudo apt install g++ default-jdk-headless)"; exit 1; }; done
python3 -I - "$PARCHES" "$DATOS" "$T" <<'P' || exit 1
import os, re, sys
parches, datos, t = sys.argv[1:]
lee = lambda f: open(f, encoding='utf-8').read()
def por_archivo(nombre):  # {archivo: lo que agrega el parche}
    return {k.split('/')[-1]: '\n'.join(l[1:] for l in v.split('\n') if l[:1] == '+') for k, v in
            re.findall(r'^\+\+\+ b/(\S+)\n(.*?)(?=^--- (?:a/|/dev/null)|\Z)', lee(f'{parches}/{nombre}'), re.S | re.M)}
def saca(patron, texto, falta=None):
    m = re.search(patron, texto or '', re.S | re.M)
    if not m and falta is None:
        sys.exit('No encuentro en los parches: ' + patron)
    return m.group(1) if m else falta
pildora = por_archivo('kiwi-pildora-al-leer.patch')['KiwiReadingPill.java']
panel = por_archivo('kiwi-tira-lateral-de-pestanas.patch')['KiwiTabPanel.java']
video = por_archivo('reproductor-con-gestos.patch')
act = por_archivo('kiwi-buscar-actualizaciones.patch')
def metodo(firma, texto, falta=None):
    return saca(r'^(    ' + firma + r'.*?^    \}\n)', texto, falta)
cambios = {
    'NOMBRE': metodo(r'public static String getSiteName\(', pildora, ''),
    'PUEDE': metodo(r'private boolean canShow\(', pildora),
    'ICONO': metodo(r'private @Nullable Drawable getSecurityIcon\(', pildora),
    'TEXTO_PILDORA': saca(r'^(        String site =.*?;\n)        view\.setText\(site\);', pildora),
    'CREA': saca(r'^(        private TextView createText\(.*?^        \}\n)', panel),
    'LINEAS': saca(r'^(            mTitle = createText\(.*?)            LinearLayout texts', panel),
    'UNE': saca(r'^(            GURL url = tab\.getUrl\(\);.*?View\.GONE\);\n)', panel),
    'TOMA': metodo(r'private void take\(', video['KiwiPlayer.java']),
    'CORRE': metodo(r'private void run\(', video['KiwiPlayer.java']) + metodo(r'private void runInFrame\(', video['KiwiPlayer.java']),
}
llena = lambda s: re.sub(r'/\* \[\[(\w+)\]\] \*/', lambda m: cambios[m.group(1)], s)
archivos = {n: llena(x) for n, x in re.findall(r'^//== (\S+)\n(.*?)(?=^//== |\Z)', lee(datos + '/interfaz.java.txt'), re.S | re.M)}
archivos['org/chromium/chrome/browser/omaha/KiwiUpdateChecker.java'] = act['KiwiUpdateChecker.java']
for nombre, texto in archivos.items():
    os.makedirs(os.path.dirname(f'{t}/java/{nombre}'), exist_ok=True)
    open(f'{t}/java/{nombre}', 'w', encoding='utf-8').write(texto)
cuerpo = lambda s: '\n'.join(l for l in s.split('\n') if not l.startswith('#include'))
cc = lee(datos + '/interfaz.cc')
cc = cc.replace('/* [[RED]] */', cuerpo(act.get('kiwi_update_download.cc', '')))
cc = cc.replace('/* [[PANTALLA]] */', saca(r'^(void LocalFrameMojoHandler::JavaScriptExecuteRequestToEnterFullscreen\(.*?^\}\n)', video.get('local_frame_mojo_handler.cc'), ''))
cc = f"#define HAY_RED {int('kiwi_update_download.cc' in act)}\n#define HAY_PANTALLA {int('local_frame_mojo_handler.cc' in video)}\n" + cc
open(t + '/prueba.cc', 'w', encoding='utf-8').write(cc)
P
corre() {  # nombre, compilar... -- correr...
  local nombre="$1" compila=(); shift
  while [[ "$1" != -- ]]; do compila+=("$1"); shift; done; shift
  if ! "${compila[@]}" > "$T/$nombre.txt" 2>&1; then
    MAL=$((MAL+1)); echo "FALLA $nombre no compila"; head -n 40 "$T/$nombre.txt"; return
  fi
  if ! "$@" > "$T/$nombre.txt" 2> "$T/$nombre.err"; then
    MAL=$((MAL+1)); echo "FALLA $nombre se detuvo"; tail -n 8 "$T/$nombre.err"
  fi
  grep -E '^(PASA|FALLA)' "$T/$nombre.txt"
  BIEN=$((BIEN + $(grep -c '^PASA ' "$T/$nombre.txt"))); MAL=$((MAL + $(grep -c '^FALLA' "$T/$nombre.txt")))
}
corre navegador g++ -std=c++20 -O0 -o "$T/prueba" "$T/prueba.cc" -- "$T/prueba"
mapfile -t FUENTES < <(find "$T/java" -name '*.java')
corre interfaz javac -nowarn -encoding UTF-8 -d "$T/clases" "${FUENTES[@]}" -- java -Dstdout.encoding=UTF-8 -Dsun.stdout.encoding=UTF-8 -cp "$T/clases" prueba.Prueba
fin
