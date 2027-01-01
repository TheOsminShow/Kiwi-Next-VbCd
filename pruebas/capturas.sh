#!/usr/bin/env bash
# 12-capturas.py con un adb simulado que hace de Android: la barra, el menu, los ajustes y los avisos
# que tapan la pantalla. Los nombres y los botones copian los de la r3 en un Android 15 de verdad.
# Los casos corren a la vez, cada uno en su carpeta ($T/<caso>), y al final se revisan.
source "$(dirname "$0")/util.sh"
mkdir -p "$T/bin"
export KN_LIMITE_ADB=5 KN_PAUSA=0 DATOS="$RAIZ/pruebas/datos"
unset ANDROID_SERIAL ADB

# Guarda en $ESTADO en que pantalla va y anota cada orden. CASO dice como se porta el equipo.
cat > "$T/bin/adb" <<'FIN'
#!/usr/bin/env python3
import json, os, sys, time
D, CASO, P = os.environ['ESTADO'], os.environ['CASO'], 'org.kiwinext.browser'
o = sys.argv[1:]
open(D + '/ordenes', 'a').write(' '.join(o) + '\n')
if o[0] == '-s': o = o[2:]
f = D + '/estado.json'
e = json.load(open(f)) if os.path.exists(f) else {'en': 'cerrada', 'baja': 0, 'avisos': ['notis', 'navegador', 'tira'], 'noche': 'no', 'mudo': 0, 'carga': 0, 'pinta': 0, 'estilo': {'a-tu-gusto': 'propio', 'ya-limpio': 'limpio'}.get(CASO, 'clasico'), 'negro': False}
en = 'en' if CASO == 'ingles' else 'es'
def n(texto='', id='', caja=(0, 0, 100, 50), desc='', paq=P, clic='true', lista='false', marca=None):
    return '<node text="%s" resource-id="%s" content-desc="%s" package="%s" clickable="%s" scrollable="%s" checkable="%s" checked="%s" bounds="[%d,%d][%d,%d]"/>' % (
        texto, id and P + ':id/' + id, desc, paq, clic, lista, *(str(v).lower() for v in (marca is not None, bool(marca))), *caja)
BARRA = [('extensions_menu_button', 'Extensiones', 700, 'extensiones'), ('tab_switcher_button', 'Ver 2 pestañas', 830, 'pestanas'),
         ('menu_button', 'Personalizar y controlar Google Kiwi NXT', 960, 'menu')]
if CASO != 'sin-mas': BARRA.insert(0, ('optional_toolbar_button', {'es': 'Nueva pestaña', 'en': 'New tab'}[en], 570, 'inicio'))
# En la interfaz limpia los botones bajan, menos el de extensiones, y el + tiene otro nombre.
ABAJO = e['estilo'] == 'limpio' and CASO != 'sin-barra'
if ABAJO: BARRA = [(i.replace('optional_toolbar', 'new_tab'), d, x, a) for i, d, x, a in BARRA]
CLASICO, LIMPIO = {'es': ('Clásico, como Kiwi Browser', 'Limpio: botones, menú y pestañas al alcance del pulgar'),
                   'en': ('Classic, like Kiwi Browser', 'Clean: buttons, menu and tabs within reach of your thumb')}[en]
LISTAS = {'menu': [[('Nueva pestaña', 'inicio'), ('Historial', '')], [('Descargas', ''), ({'es': 'Configuración', 'en': 'Settings'}[en], 'ajustes')]],
          'extensiones': [[('uBlock Origin', ''), ('Administrar extensiones' if en == 'es' else 'Manage extensions', 'administrar')]],
          'ajustes': [[('Buscador', ''), ('Configuración de sitios', 'mal')], [({'es': 'Diseño', 'en': 'Appearance'}[en], 'apariencia')], [('Rendimiento y batería', 'rendimiento')]],
          'apariencia': [[({'es': 'Estilo de la interfaz', 'en': 'Interface style'}[en], 'dialogo'), ({'clasico': CLASICO, 'limpio': LIMPIO}.get(e['estilo'], 'A tu gusto'), ''),
                          ({'es': 'Tema', 'en': 'Theme'}[en], 'tema')]],
          'dialogo': [[(CLASICO, 'clasico'), (LIMPIO, 'limpio')]],
          'tema': [[('Oscuro', 'mal')], [({'es': 'Negro puro', 'en': 'Pure black'}[en], 'negro')] if e['noche'] == 'yes' else [('Claro', 'mal')]],
          'rendimiento': [[('Uso del teléfono', '')]], 'administrar': [[('Extensiones', '')]]}
if CASO == 'sin-ajustes': LISTAS['menu'][1].pop()
def pantalla():
    """Cada elemento con lo que pasa al tocarlo."""
    if e['en'] == 'cerrada': return []
    if e['avisos'] and e['avisos'][0] == 'notis':
        return [(n('No, gracias' if en == 'es' else 'No thanks', 'negative_button', (200, 1500, 500, 1600)), 'quita'), (n('Continuar', 'positive_button', (600, 1500, 900, 1600)), 'mal')]
    if e['avisos'] and e['en'] == 'pagina':
        return [(n('Kiwi NXT', '', (100, 900, 900, 1000), paq='com.android.permissioncontroller'), 'mal'),
                (n('CANCEL', '', (400, 1400, 600, 1500), paq='com.android.permissioncontroller'), 'quita')]
    if e['en'] in ('pagina', 'inicio', 'pestanas'):
        extra = []
        if e['avisos']: extra.append((n('', 'message_banner', (50, 210, 1030, 460)), 'mal'))
        if e['carga']: extra.append((n('', '', (0, 200, 1080, 206), clic='false').replace('<node ', '<node class="android.widget.ProgressBar" '), ''))
        if ABAJO: extra.append((n('', 'bottom_bar_container', (0, 2000, 1080, 2154), clic='false'), ''))
        y = [2000 if ABAJO and a != 'extensiones' else 60 for _, _, _, a in BARRA]
        return [(n('', 'content', (0, 0, 1080, 2280), clic='false'), '')] + extra + [(n('', i, (x, z, x + 120, z + 140), d), a) for (i, d, x, a), z in zip(BARRA, y)]
    if e['en'] == 'leyendo': return [(n('', 'content', (0, 0, 1080, 2280), clic='false'), '')]
    pag = LISTAS[e['en']][e['baja']]
    barra = [(n('', '', (0, 200, 1080, 206), clic='false').replace('<node ', '<node class="android.widget.ProgressBar" '), '')] if e['carga'] else []
    return barra + [(n('', '', (100, 200, 1000, 2000), clic='false', lista='true'), '')] + [(n(t, '', (120, 300 + 200 * k, 900, 400 + 200 * k)), a) for k, (t, a) in enumerate(pag)] + [
        (n('', 'switchWidget', (920, 340 + 200 * k, 990, 440 + 200 * k), clic='false', marca=e['negro']), '') for k, (t, a) in enumerate(pag) if a == 'negro']
s, sale = ' '.join(o), 0
if s == 'exec-out screencap -p':
    a_medias = 'cargando' if e['carga'] else 'pintando%d-' % e['pinta'] if e['pinta'] or CASO == 'video' else ''
    e['pinta'] = e['pinta'] + 1 if CASO == 'video' else max(0, e['pinta'] - 1)
    if CASO != 'sin-captura': sys.stdout.buffer.write(b'\x89PNG\r\n\x1a\n' + (a_medias + e['en'] + str(e['baja']) + e['noche'] + str(len(e['avisos'])) + (e['estilo'] == 'limpio') * 'L' + e['negro'] * 'N').encode())
elif s == 'shell echo vivo':
    if CASO == 'mudo': time.sleep(30)
    print('' if CASO == 'ninguno' else 'vivo')
elif s == 'shell pm path ' + P: print('' if CASO == 'sin-app' else 'package:/data/app/base.apk')
elif s == 'shell pidof ' + P: print('' if e['en'] == 'cerrada' else 2500)
elif s == 'shell getprop ro.build.version.sdk': print(29 if CASO == 'viejo' else 35)
elif s.startswith('shell cmd locale set-app-locales '): pass
elif s == 'shell pidof system_server': print('' if CASO == 'sin-android' and e.get('veces') else 600)
elif s.startswith('shell uptime; '): print('MemFree: 1 kB')
elif s == "shell date '+%m-%d %H:%M:%S.000'": print('12-30 18:25:09.000')
elif s.startswith('shell logcat -d '):
    if CASO == 'se-cierra': print(open(os.environ['DATOS'] + '/registro-de-un-cierre.txt').read(), end='')
elif s == 'shell am force-stop ' + P: e.update(en='cerrada', baja=0)
elif s.startswith('shell am start '):
    e['veces'] = e.get('veces', 0) + 1
    e.update(en='cerrada' if CASO in ('se-cierra', 'sin-registro', 'sin-android') or CASO == 'una-vez' and e['veces'] == 1 else 'pagina', baja=0, carga=2, pinta=2)
elif s == 'shell cmd uimode night': print('Night mode: ' + e['noche'])
elif s.startswith('shell cmd uimode night '): e['noche'] = o[-1]
elif s.startswith('shell uiautomator dump '):
    e['mudo'] += 1; e['carga'] = max(0, e['carga'] - 1)
    if e['mudo'] % 3: print('<hierarchy>' + ''.join(x for x, _ in pantalla()) + '</hierarchy>')      # 1 de cada 3 veces no contesta
elif s.startswith('shell input swipe ') and e['avisos'] and o[5] == '0': e['avisos'].remove('tira')
elif s.startswith('shell input swipe '):
    if e['en'] == 'pagina' and CASO != 'corta': e['en'] = 'leyendo'
    elif e['en'] in LISTAS: e['baja'] = min(e['baja'] + 1, len(LISTAS[e['en']]) - 1)
elif s.startswith('shell input tap '):
    x, y = int(o[-2]), int(o[-1])
    for nodo, a in pantalla():
        x1, y1, x2, y2 = (int(v) for v in nodo.split('bounds="[')[1].split(']"')[0].replace('][', ',').split(','))
        if a and x1 <= x < x2 and y1 <= y < y2:
            if a == 'mal': open(D + '/mal', 'a').write(nodo + '\n')
            elif a == 'quita': e['avisos'].pop(0)
            elif a == 'negro': e['negro'] = e['negro'] ^ (CASO != 'sin-negro')
            elif a in ('clasico', 'limpio'): e.update(en='apariencia', baja=0, estilo=a)
            else: e.update(en=a, baja=0, carga=6 if a == 'administrar' else 0, pinta=3 if a == 'administrar' else 0)
            break
else: open(D + '/raras', 'a').write(s + '\n'); sale = 1
json.dump(e, open(f, 'w'))
sys.exit(sale)
FIN
chmod +x "$T/bin/adb"

lanzar() {  # caso, opciones...
  local d="$T/$1"; mkdir "$d"
  ( export CASO="$1" ESTADO="$d"; shift
    PATH="$T/bin:$PATH" python3 "$RAIZ/scripts/12-capturas.py" "$d/s" "$@" > "$d/log" 2>&1 < /dev/null
    echo $? > "$d/codigo" ) &
}
lanzar bien --idioma es-419 --rutas 'configuracion > Apariencia; Ajustes > rendimiento y bateria' --equipo ABC123
lanzar ingles --solo inicio,administrar,rutas,limpia-negra --rutas 'Ajustes > Apariencia'
lanzar con-rutas --solo limpia,oscuro --rutas 'Ajustes > Apariencia > Tema' --rutas-con-estilos
lanzar ya-limpio --solo limpia,oscuro
lanzar a-tu-gusto --solo limpia,oscuro
lanzar sin-negro --solo limpia-negra
lanzar sin-barra --solo limpia,oscuro
lanzar corta --solo limpia
lanzar sin-mas --solo inicio
lanzar sin-ajustes --solo ajustes,pestanas
lanzar viejo --solo pagina --idioma es
lanzar video --solo pagina
lanzar se-cierra --idioma es-419
lanzar sin-android
for c in sin-registro sin-captura; do lanzar "$c" --solo pagina; done
lanzar una-vez --solo pagina,menu
for c in ninguno sin-app mudo; do lanzar "$c"; done
lanzar mal-pedido --solo inicio,nada
wait
# --- kn-sitio.sh, con el servidor y el certificado de verdad. El "Android" abre la direccion con curl
# y confia solo en lo que le instalaron. Sin CONFIA, es un Android que no acepta el certificado.
mkdir -p "$T/android"
cat > "$T/android/sudo" <<'FIN'
#!/usr/bin/env bash
[[ "$*" == "docker exec -i redroid sh -c "* ]] || exit 9
cat > "$ESTADO/instalado.pem"; echo "${*: -1}" > "$ESTADO/instala"
FIN
cat > "$T/android/adb" <<'FIN'
#!/usr/bin/env bash
echo "$*" >> "$ESTADO/ordenes"
case "$*" in
  *" am start "*" https://cafe.example/ "*) [[ -z "${CONFIA:-}" ]] || curl -fsS --noproxy cafe.example --cacert "$ESTADO/instalado.pem" --connect-to "cafe.example:443:127.0.0.1:$((KN_PUERTO + 1))" https://cafe.example/ > "$ESTADO/pagina.html" ;;
  *) echo 8099 ;;
esac
FIN
chmod +x "$T/android"/*
sitio() {  # caso, puerto, intentos, confia
  local d="$T/$1"; mkdir "$d"
  ( export ESTADO="$d" KN_PUERTO="$2" KN_INTENTOS="$3" CONFIA="${4:-}"
    PATH="$T/android:$PATH" bash "$RAIZ/.github/scripts/kn-sitio.sh" "$d/s" es > "$d/direccion" 2> "$d/log" )
}
trap 'pkill -f "capturar.js sitio 182[0-9][0-9]" ; rm -rf "$T"' EXIT
sitio con-nombre 18210 5 si & sitio sin-nombre 18220 1 & wait
sale() { [[ "$(cat "$T/$1/codigo")" == "$2" ]]; }                 # caso, codigo
dice() { tiene "$T/$1/log" "$2"; }                                # caso, texto
ordeno() { grep -qF -- "$2" "$T/$1/ordenes"; }                    # caso, orden de adb
muestra() { [[ "$(tail -c +9 "$T/$1/s/$2.png")" == "$3" ]]; }     # caso, captura, pantalla que se veia

ok "todas las pantallas: sale con 0" sale bien 0
ok "todas las pantallas: cada captura es de la suya y sin avisos encima" eval 'muestra bien pagina pagina0no0 && muestra bien inicio inicio0no0 && muestra bien extensiones extensiones0no0 && muestra bien administrar-extensiones administrar0no0 && muestra bien pestanas pestanas0no0'
ok "toca menu_button y no extensions_menu_button" muestra bien menu menu0no0
ok "listas largas: una captura por parte, sin repetir la ultima" eval 'muestra bien menu-2 menu1no0 && [[ ! -e "$T/bien/s/menu-3.png" ]] && muestra bien ajustes-3 ajustes2no0 && [[ ! -e "$T/bien/s/ajustes-4.png" ]]'
ok "tema oscuro: 2 capturas, y deja el tema como estaba" eval 'muestra bien oscuro-pagina pagina0yes0 && muestra bien oscuro-inicio inicio0yes0 && [[ "$(grep "uimode night " "$T/bien/ordenes" | tail -n 1)" == *" no" ]]'
ok "interfaz limpia: 6 capturas con los botones abajo" eval 'muestra bien limpia-pagina pagina0no0L && muestra bien limpia-lectura leyendo0no0L && muestra bien limpia-inicio inicio0no0L && muestra bien limpia-menu menu0no0L && muestra bien limpia-menu-2 menu1no0L && muestra bien limpia-pestanas pestanas0no0L'
ok "limpia y oscura, y limpia con Negro puro" eval 'muestra bien limpia-oscura-pagina pagina0yes0L && muestra bien limpia-oscura-inicio inicio0yes0L && muestra bien limpia-negra-pagina pagina0yes0LN && muestra bien limpia-negra-inicio inicio0yes0LN'
quedo() { python3 -c 'import json, sys; e = json.load(open(sys.argv[1])); sys.exit([e["estilo"], e["negro"], e["noche"]] != [sys.argv[2], False, "no"])' "$T/$1/estado.json" "$2"; }   # caso, estilo
ok "al terminar, el estilo queda como estaba" eval 'quedo bien clasico && quedo ingles clasico && quedo con-rutas clasico && quedo ya-limpio limpio'
ok "si algo falla a medias, igual queda como estaba" eval 'quedo sin-negro clasico && quedo sin-barra clasico && quedo corta clasico'
ok "pantallas extra en cada estilo, si se pide" eval 'sale con-rutas 0 && muestra con-rutas limpia-ajustes-apariencia-tema tema0no0L && muestra con-rutas oscuro-ajustes-apariencia-tema-2 tema1yes0 && [[ ! -e "$T/bien/s/limpia-configuracion-apariencia.png" ]]'
ok "un estilo hecho a mano no se toca: lo dice y sigue" eval 'sale a-tu-gusto 1 && dice a-tu-gusto "no lo cambio" && quedo a-tu-gusto propio && muestra a-tu-gusto oscuro-pagina pagina0yes0 && [[ ! -e "$T/a-tu-gusto/s/limpia-pagina.png" ]]'
ok "Negro puro que no cambia: no lo da por bueno" eval 'sale sin-negro 1 && dice sin-negro "no cambio al tocarlo" && ! ls "$T"/sin-negro/s/limpia-negra-*.png'
ok "sin la barra de abajo: no lo da por interfaz limpia" eval 'sale sin-barra 1 && dice sin-barra "no aparecio la barra de abajo" && ! ls "$T"/sin-barra/s/limpia-*.png && muestra sin-barra oscuro-inicio inicio0yes0'
ok "pagina corta: lo dice en vez de repetir la captura" eval 'sale corta 1 && dice corta "es muy corta" && [[ ! -e "$T/corta/s/limpia-lectura.png" ]] && muestra corta limpia-menu menu0no0L'
ok "rutas: sin tildes ni mayusculas, bajando por la lista y con el nombre de cada idioma" eval 'muestra bien configuracion-apariencia apariencia0no0 && muestra bien ajustes-rendimiento-y-bateria rendimiento0no0'
ok "avisos: toca los de rechazar y nunca los otros" eval '! ls "$T"/*/mal'
ok "espera a que la pagina cargue y termine de pintar" eval '! grep -lE "cargando|pintando" "$T"/bien/s/*.png'
ok "una pagina que nunca se queda quieta: igual la captura" eval 'sale video 0 && [[ -s "$T/video/s/pagina.png" ]]'
ok "idioma: lo cambia solo en la app" ordeno bien "set-app-locales org.kiwinext.browser --user 0 --locales es-419"
ok "usa el equipo elegido en todas las ordenes" eval '! grep -qv "^-s ABC123 " "$T/bien/ordenes"'
ok "capturas.txt dice lo que salio" tiene "$T/bien/s/capturas.txt" "no falto ninguna pantalla"
ok "en ingles tambien encuentra los botones" eval 'sale ingles 0 && muestra ingles inicio inicio0no0 && muestra ingles administrar-extensiones administrar0no0 && muestra ingles ajustes-apariencia apariencia0no0 && muestra ingles limpia-negra-inicio inicio0yes0LN'
ok "sin el boton + en la barra: abre la pestana desde el menu" eval 'sale sin-mas 0 && muestra sin-mas inicio inicio0no0'
ok "una pantalla que no esta: sale con 1, lo dice y sigue con las demas" eval 'sale sin-ajustes 1 && dice sin-ajustes "FALTA  ajustes: no encontre" && muestra sin-ajustes falta-ajustes menu1no0 && muestra sin-ajustes pestanas pestanas0no0'
ok "Android viejo: avisa que el idioma no cambio" eval 'sale viejo 0 && dice viejo "Android 13" && ! ordeno viejo set-app-locales'
ok "la app se cierra al abrir: sale con 1 y lo dice" eval 'sale se-cierra 1 && dice se-cierra "se cerro al abrir"'
ok "si se cierra, dice el motivo y guarda lo que anoto Android" eval 'dice se-cierra "Fatal signal 11 (SIGSEGV)" && dice se-cierra "#00 pc 0000000005a1b2c0" && tiene "$T/se-cierra/s/cierre.txt" "Check failed: algo" && ordeno se-cierra "18:25:09.000"'
ok "de ese registro guarda solo lo del cierre" eval '! grep -qE "wifi|contrasena" "$T/se-cierra/s/cierre.txt"'
ok "si se cierra 3 veces seguidas, no intenta las demas" eval '[[ "$(grep -c "am start" "$T/se-cierra/ordenes")" == 3 ]] && dice se-cierra "FALTA  ajustes: no la intente" && [[ "$(grep -c "logcat -d" "$T/se-cierra/ordenes")" == 1 ]]'
ok "si se cierra una sola vez, sigue con las demas" eval 'sale una-vez 1 && muestra una-vez menu menu0no0'
ok "si lo que se cayo fue Android: no culpa a la app y no sigue" eval 'sale sin-android 1 && dice sin-android "FALTA  pagina: Android se reinicio" && dice sin-android "FALTA  inicio: no la intente, porque Android" && ! dice sin-android "la app se cerro" && tiene "$T/sin-android/s/cierre.txt" MemFree'
ok "si Android no anoto nada del cierre, lo dice" eval 'sale sin-registro 1 && dice sin-registro "no anoto el motivo"'
ok "Android no entrega la captura: sale con 1 y no deja un PNG malo" eval 'sale sin-captura 1 && ! ls "$T"/sin-captura/s/*.png'
ok "ningun equipo: sale con 2" eval 'sale ninguno 2 && dice ninguno "Ningun equipo contesta"'
ok "equipo que no contesta: no se queda esperando" sale mudo 2
ok "app sin instalar: sale con 2 y no abre nada" eval 'sale sin-app 2 && ! ordeno sin-app "am start"'
ok "pantalla que no existe: sale con 2 y dice cuales hay" eval 'sale mal-pedido 2 && dice mal-pedido "administrar"'
ok "pagina de prueba: abre como cafe.example con su certificado, y con las fotos dentro" eval '[[ "$(cat "$T/con-nombre/direccion")" == https://cafe.example/ ]] && tiene "$T/con-nombre/pagina.html" "Café Kiwi" && grep -q "id=\"portada\" src=\"data:image/svg" "$T/con-nombre/pagina.html" && tiene "$T/con-nombre/instala" "127.0.0.1 cafe.example"'
ok "pagina de prueba: la llave que firma se borra" eval '[[ -s "$T/con-nombre/s/ca.pem" && ! -e "$T/con-nombre/s/ca-k.pem" ]]'
ok "si Android no acepta el certificado: avisa y usa localhost" eval '[[ "$(cat "$T/sin-nombre/direccion")" == http://localhost:18220/ ]] && tiene "$T/sin-nombre/log" "::warning"'
# kn-bajar-apk.sh: un pull request tambien crea corridas de Compilar, con el APK que quiera quien lo mando.
# El numero de Capturas lo elige Osmin, pero la prueba solo vale con un APK compilado aqui. Usa el gh simulado, sin red.
mkdir -p "$T/gh" "$T/zip"; cp "$DATOS/gh-simulado" "$T/gh/gh"; echo apk > "$T/zip/KiwiNXT-arm64-smalldownload.apk"
(cd "$T/zip" && python3 -I -c 'import zipfile; zipfile.ZipFile("../gh/art_2.zip", "w").write("KiwiNXT-arm64-smalldownload.apk")')
echo '{"artifacts":[{"id":1,"name":"build-tree-arm64","expired":false},{"id":2,"name":"KiwiNXT-arm64","expired":false}]}' > "$T/gh/arts_700.json"
bajar() {  # como se lanzo la corrida 30
  rm -rf "$T/baja"; echo '{"workflow_runs":[{"run_number":31,"id":701,"event":"workflow_dispatch","head_repository":{"full_name":"dueno/repo"}},{"run_number":30,"id":700,'"$1"'}]}' > "$T/gh/lista.json"
  PATH="$T/gh:$PATH" MOCK_DIR="$T/gh" REPO=dueno/repo VERSION=30 GITHUB_OUTPUT="$T/baja.txt" bash "$RAIZ/.github/scripts/kn-bajar-apk.sh" "$T/baja" > "$T/baja.log" 2>&1
}
no_baja() { ! bajar "$1" && ! ls "$T/baja/"*.apk && tiene "$T/baja.log" "no se lanzo con Run workflow en este repositorio"; }
ok "bajar el APK de una corrida lanzada aqui: si" eval 'bajar "\"event\":\"workflow_dispatch\",\"head_repository\":{\"full_name\":\"dueno/repo\"}" && [[ -s "$T/baja/KiwiNXT-arm64-smalldownload.apk" ]]'
ok "el de un pull request de un fork: no" no_baja '"event":"pull_request","head_repository":{"full_name":"otro/repo"}'
ok "el de un pull request de este repositorio: no" no_baja '"event":"pull_request","head_repository":{"full_name":"dueno/repo"}'
ok "el de un fork borrado: no" no_baja '"event":"workflow_dispatch","head_repository":null'
ok "en ningun caso instala, desinstala ni borra datos" eval '! grep -hE "install|pm clear|logcat .*(-c|--clear)( |$)" "$T"/*/ordenes'
ok "el adb simulado conocia todas las ordenes" eval '! ls "$T"/*/raras'
fin
