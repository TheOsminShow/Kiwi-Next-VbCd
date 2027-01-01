#!/usr/bin/env bash
# Instalar y manejar extensiones: que un archivo no entre sin preguntar, que una extensión ajena no
# ocupe en silencio el lugar de otra, incluida o no, que el aviso de depuración solo se esconda con las
# nuestras, que sus ventanas digan lo mismo que Chrome y que ningún botón de Almacenamiento mienta.
# Aplica los parches al código de Chromium, saca las funciones de verdad y las compila con piezas
# simuladas (datos/instalar-extensiones.cc). El contenido de las extensiones incluidas es el real.
# PARCHES=carpeta prueba otra versión: con la de antes de INFORME 10.111 tiene que fallar.
source "$(dirname "$0")/util.sh"
# shellcheck source=../config.env
source "$RAIZ/config.env"
PARCHES="${PARCHES:-$RAIZ/patches/KiwiNext}"
for x in g++ patch; do command -v "$x" >/dev/null || { echo "Falta $x (sudo apt install $x)"; exit 1; }; done

DP=chrome/browser/extensions/api/developer_private/developer_private_functions.cc
UI=extensions/browser/unpacked_installer.cc
IP=extensions/browser/install_prompt_data.cc
EH=extensions/browser/extension_host.cc
UA=components/embedder_support/user_agent_utils.cc
DB=chrome/browser/extensions/api/debugger/debugger_api.cc
MS=chrome/android/java/src/org/chromium/chrome/browser/site_settings/ManageSpaceActivity.java
LX=chrome/android/java/res/layout/manage_space_activity.xml
for f in "$DP" "$UI" "$IP" "$EH" "$UA" "$DB" "$MS" "$LX"; do
  c="$CACHE_PRUEBAS/$KN_CHROMIUM/$f"
  if [[ ! -s "$c" ]]; then
    mkdir -p "$(dirname "$c")"
    curl -fsSL --retry 3 -o "$c.$$" "https://raw.githubusercontent.com/chromium/chromium/$KN_CHROMIUM/$f" || { echo "No pude bajar $f"; exit 1; }
    mv "$c.$$" "$c"
  fi
  mkdir -p "$T/src/$(dirname "$f")"; cp "$c" "$T/src/$f"
done
python3 "$RAIZ/scripts/07-extensiones-incluidas.py" --sacar "$T/incluidas" > /dev/null || exit 1
python3 -I - "$PARCHES" "$DATOS" "$T" "$RAIZ" <<'P' || exit 1
import glob, json, os, re, subprocess, sys, zipfile
parches, datos, t, raiz = sys.argv[1:]
lee = lambda f: open(f, encoding='utf-8').read()
# Los parches que tocan esos archivos, en el orden en que entran.
nuestros = [os.path.relpath(os.path.join(d, f), t + '/src') for d, _, fs in os.walk(t + '/src') for f in fs]
orden = (sorted(glob.glob(raiz + '/patches/adelanto/*/Extensions/android-extensions-support.patch'))
         + sorted(glob.glob(raiz + '/patches/adelanto/*/Extensions/Ultimatum/load-crx.patch'))
         + sorted(glob.glob(parches + '/*.patch')))
nuevos = {}
for p in orden:
    partes = re.findall(r'^--- \S+\n\+\+\+ b/(\S+)\n(.*?)(?=^--- \S+\n\+\+\+ |\Z)', lee(p), re.S | re.M)
    for archivo, cuerpo in partes:
        if 'kiwi_preguntar_al_instalar' in archivo:
            nuevos[archivo.split('/')[-1]] = '\n'.join(l[1:] for l in cuerpo.split('\n') if l[:1] == '+')
        if archivo in nuestros:
            r = subprocess.run(['patch', '-p1', '-s', '--batch', '-d', t + '/src'], text=True, capture_output=True,
                               input=f'--- a/{archivo}\n+++ b/{archivo}\n{cuerpo}')
            if r.returncode:
                sys.exit(f'{p} no entra en {archivo}: {r.stdout}')
def funcion(archivo, nombre, falta=None):
    m = re.search(r'^(?:[\w:<>]+(?: |\n))?' + re.escape(nombre) + r'\(.*?^\}$', lee(f'{t}/src/{archivo}'), re.S | re.M)
    if not m and falta is None:
        sys.exit('No encuentro ' + nombre)
    return m.group(0) + '\n' if m else falta
DP = 'chrome/browser/extensions/api/developer_private/developer_private_functions.cc'
UI, IP = 'extensions/browser/unpacked_installer.cc', 'extensions/browser/install_prompt_data.cc'
sin_incluir = lambda s: re.sub(r'^#(?:include .*|ifndef .*|define .*|endif.*)$', '', s, flags=re.M)
U, C, A = ('DeveloperPrivate' + n + 'Function::' for n in ('LoadUnpacked', 'LoadCRX', 'InstallDroppedFile'))
hay = bool(nuevos)
titulo = funcion(IP, 'InstallPromptData::GetDialogTitle')
titulo = titulo[:titulo.index('  int id = -1;')] + '  return u"Añadir " + base::UTF8ToUTF16(extension_->name());\n}\n'
codigo = {
    'HAY': f'#define HAY_PREGUNTA {int(hay)}',
    'INSTALADOR': funcion(UI, 'UnpackedInstaller::OnInstallChecksComplete') + funcion(UI, 'UnpackedInstaller::OnConfirmed', ''),
    'TITULO': titulo,
    'PREGUNTAR': ''.join(sin_incluir(nuevos[k]) for k in sorted(nuevos, reverse=True)),
    'FUNCIONES': ''.join([funcion(DP, U + 'StartFileLoad'), funcion(DP, U + 'OnLoadComplete'),
        funcion(DP, C + 'FileSelected'), funcion(DP, C + 'StartFileLoad'), funcion(DP, C + 'StartZipLoad'),
        funcion(DP, C + 'OnInstallDone', ''), funcion(DP, A + 'Run')]),
}
# El aviso de depuración: la decisión de Attach() tal como está.
db = lee(t + '/src/chrome/browser/extensions/api/debugger/debugger_api.cc')
decide = re.search(r'^bool KiwiHides\w+\(.*?^\}$', db, re.S | re.M)
rama = re.search(r'if \(!suppress_warning\) \{\n#if BUILDFLAG\(IS_ANDROID\)\n(.*?)#else', db, re.S).group(1)
codigo['DEPURACION'] = (decide.group(0) if decide else '') + f'\nvoid Depurador::Avisar() {{\n{rama}}}\n'
# Cómo se presentan las ventanas, y cómo lo hace Chrome en Android.
popup = re.search(r'constexpr char \w+\[\] = ("[^"]*");', lee(t + '/src/extensions/browser/extension_host.cc')).group(1)
chrome = re.search(r'is_xr\(\)\) \{.*?\}\n  return ("Linux; Android[^"]*");',
                   lee(t + '/src/components/embedder_support/user_agent_utils.cc'), re.S).group(1)
open(t + '/ventanas', 'w').write('igual' if popup == chrome else f'{popup} en vez de {chrome}')
cc = re.sub(r'^// \[\[(\w+)\]\]$', lambda m: codigo[m.group(1)], lee(datos + '/instalar-extensiones.cc'), flags=re.M)
open(t + '/prueba.cc', 'w', encoding='utf-8').write(cc)
# Almacenamiento: cada botón de la pantalla hace algo, y no queda ninguna llamada apagada.
ms, lx = (lee(f'{t}/src/{f}') for f in (
    'chrome/android/java/src/org/chromium/chrome/browser/site_settings/ManageSpaceActivity.java',
    'chrome/android/java/res/layout/manage_space_activity.xml'))
botones = re.findall(r'<Button\s+android:id="@\+id/(\w+)"', lx)
usados = set(re.findall(r'R\.id\.(\w+)', ms))
existen = set(re.findall(r'@\+id/(\w+)', lx))
open(t + '/botones', 'w').write('bien' if 'clear_all_data' in botones and set(botones) <= usados <= existen
    and not re.search(r'^\s*//.*\);$', ms, re.M) else 'mal')
# Carpetas que se hacen pasar por un archivo .zip ya abierto.
ids = {c['nombre']: i for i in os.listdir(t + '/incluidas') if os.path.isdir(f'{t}/incluidas/{i}')
       for c in json.load(open(raiz + '/extensiones/incluidas.json'))['extensiones']
       if json.load(open(f'{t}/incluidas/{i}/manifest.json', encoding='utf-8-sig')).get('key') == c['key']}
with open(t + '/lista', 'w') as f:
    for nombre, i in sorted(ids.items()):
        print(i, nombre, sep='\t', file=f)
for z in ('kiwi-devkit', 'kiwi-proxy', 'kiwi-tienda'):
    zipfile.ZipFile(f'{raiz}/extensiones/{z}.zip').extractall(f'{t}/archivos/{z}.zip')
P
ok "las ventanas de las extensiones dicen lo mismo que Chrome en Android" grep -qx igual "$T/ventanas"
ok "en Almacenamiento, cada botón hace lo que dice" grep -qx bien "$T/botones"
if ! g++ -std=c++20 -O0 -o "$T/prueba" "$T/prueba.cc" > "$T/compila.txt" 2>&1; then
  ok "el código compila" false; grep -m 20 -E 'error|nota' "$T/compila.txt"; fin; exit 1
fi
mkdir -p "$T/perfil"
if ! "$T/prueba" "$T" > "$T/salida.txt" 2> "$T/err.txt"; then ok "la prueba llega al final" false; tail -n 5 "$T/err.txt"; fi
grep -E '^(PASA|FALLA)' "$T/salida.txt"
BIEN=$((BIEN + $(grep -c '^PASA ' "$T/salida.txt"))); MAL=$((MAL + $(grep -c '^FALLA' "$T/salida.txt")))
fin
