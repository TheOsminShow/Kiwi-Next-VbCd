#!/usr/bin/env bash
# 12-capturas.py con un adb simulado que hace de Android: la barra, el menu, los ajustes y los avisos
# que tapan la pantalla. Los nombres y los botones copian los de la r3 en un Android 15 de verdad.
# Los casos corren a la vez, cada uno en su carpeta ($T/<caso>), y al final se revisan.
source "$(dirname "$0")/util.sh"
mkdir -p "$T/bin"
export KN_LIMITE_ADB=5 KN_PAUSA=0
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
e = json.load(open(f)) if os.path.exists(f) else {'en': 'cerrada', 'baja': 0, 'avisos': ['notis', 'navegador', 'tira'], 'noche': 'no', 'mudo': 0, 'carga': 0, 'pinta': 0}
en = 'en' if CASO == 'ingles' else 'es'
def n(texto='', id='', caja=(0, 0, 100, 50), desc='', paq=P, clic='true', lista='false'):
    return '<node text="%s" resource-id="%s" content-desc="%s" package="%s" clickable="%s" scrollable="%s" bounds="[%d,%d][%d,%d]"/>' % (texto, id and P + ':id/' + id, desc, paq, clic, lista, *caja)
BARRA = [('extensions_menu_button', 'Extensiones', 700, 'extensiones'), ('tab_switcher_button', 'Ver 2 pestañas', 830, 'pestanas'),
         ('menu_button', 'Personalizar y controlar Google Kiwi NXT', 960, 'menu')]
if CASO != 'sin-mas': BARRA.insert(0, ('optional_toolbar_button', {'es': 'Nueva pestaña', 'en': 'New tab'}[en], 570, 'inicio'))
LISTAS = {'menu': [[('Nueva pestaña', 'inicio'), ('Historial', '')], [('Descargas', ''), ({'es': 'Configuración', 'en': 'Settings'}[en], 'ajustes')]],
          'extensiones': [[('uBlock Origin', ''), ('Administrar extensiones' if en == 'es' else 'Manage extensions', 'administrar')]],
          'ajustes': [[('Buscador', ''), ('Configuración de sitios', 'mal')], [({'es': 'Diseño', 'en': 'Appearance'}[en], 'apariencia')], [('Rendimiento y batería', 'rendimiento')]],
          'apariencia': [[('Tema', '')]], 'rendimiento': [[('Uso del teléfono', '')]], 'administrar': [[('Extensiones', '')]]}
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
        return extra + [(n('', i, (x, 60, x + 120, 200), d), a) for i, d, x, a in BARRA]
    pag = LISTAS[e['en']][e['baja']]
    barra = [(n('', '', (0, 200, 1080, 206), clic='false').replace('<node ', '<node class="android.widget.ProgressBar" '), '')] if e['carga'] else []
    return barra + [(n('', '', (100, 200, 1000, 2000), clic='false', lista='true'), '')] + [(n(t, '', (120, 300 + 200 * k, 900, 400 + 200 * k)), a) for k, (t, a) in enumerate(pag)]
s, sale = ' '.join(o), 0
if s == 'exec-out screencap -p':
    a_medias = 'cargando' if e['carga'] else 'pintando%d-' % e['pinta'] if e['pinta'] or CASO == 'video' else ''
    e['pinta'] = e['pinta'] + 1 if CASO == 'video' else max(0, e['pinta'] - 1)
    if CASO != 'sin-captura': sys.stdout.buffer.write(b'\x89PNG\r\n\x1a\n' + (a_medias + e['en'] + str(e['baja']) + e['noche'] + str(len(e['avisos']))).encode())
elif s == 'shell echo vivo':
    if CASO == 'mudo': time.sleep(30)
    print('' if CASO == 'ninguno' else 'vivo')
elif s == 'shell pm path ' + P: print('' if CASO == 'sin-app' else 'package:/data/app/base.apk')
elif s == 'shell pidof ' + P: print('' if e['en'] == 'cerrada' else 2500)
elif s == 'shell getprop ro.build.version.sdk': print(29 if CASO == 'viejo' else 35)
elif s.startswith('shell cmd locale set-app-locales '): pass
elif s == 'shell am force-stop ' + P: e.update(en='cerrada', baja=0)
elif s.startswith('shell am start '): e.update(en='cerrada' if CASO == 'se-cierra' else 'pagina', baja=0, carga=2, pinta=2)
elif s == 'shell cmd uimode night': print('Night mode: ' + e['noche'])
elif s.startswith('shell cmd uimode night '): e['noche'] = o[-1]
elif s.startswith('shell uiautomator dump '):
    e['mudo'] += 1; e['carga'] = max(0, e['carga'] - 1)
    if e['mudo'] % 3: print('<hierarchy>' + ''.join(x for x, _ in pantalla()) + '</hierarchy>')      # 1 de cada 3 veces no contesta
elif s.startswith('shell input swipe ') and e['avisos'] and o[5] == '0': e['avisos'].remove('tira')
elif s.startswith('shell input swipe '):
    if e['en'] in LISTAS: e['baja'] = min(e['baja'] + 1, len(LISTAS[e['en']]) - 1)
elif s.startswith('shell input tap '):
    x, y = int(o[-2]), int(o[-1])
    for nodo, a in pantalla():
        x1, y1, x2, y2 = (int(v) for v in nodo.split('bounds="[')[1].split(']"')[0].replace('][', ',').split(','))
        if a and x1 <= x < x2 and y1 <= y < y2:
            if a == 'mal': open(D + '/mal', 'a').write(nodo + '\n')
            elif a == 'quita': e['avisos'].pop(0)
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
lanzar ingles --solo inicio,administrar,rutas --rutas 'Ajustes > Apariencia'
lanzar sin-mas --solo inicio
lanzar sin-ajustes --solo ajustes,pestanas
lanzar viejo --solo pagina --idioma es
lanzar video --solo pagina
for c in se-cierra sin-captura; do lanzar "$c" --solo pagina; done
for c in ninguno sin-app mudo; do lanzar "$c"; done
lanzar mal-pedido --solo inicio,nada
wait
sale() { [[ "$(cat "$T/$1/codigo")" == "$2" ]]; }                 # caso, codigo
dice() { tiene "$T/$1/log" "$2"; }                                # caso, texto
ordeno() { grep -qF -- "$2" "$T/$1/ordenes"; }                    # caso, orden de adb
muestra() { [[ "$(tail -c +9 "$T/$1/s/$2.png")" == "$3" ]]; }     # caso, captura, pantalla que se veia

ok "todas las pantallas: sale con 0" sale bien 0
ok "todas las pantallas: cada captura es de la suya y sin avisos encima" eval 'muestra bien pagina pagina0no0 && muestra bien inicio inicio0no0 && muestra bien extensiones extensiones0no0 && muestra bien administrar-extensiones administrar0no0 && muestra bien pestanas pestanas0no0'
ok "toca menu_button y no extensions_menu_button" muestra bien menu menu0no0
ok "listas largas: una captura por parte, sin repetir la ultima" eval 'muestra bien menu-2 menu1no0 && [[ ! -e "$T/bien/s/menu-3.png" ]] && muestra bien ajustes-3 ajustes2no0 && [[ ! -e "$T/bien/s/ajustes-4.png" ]]'
ok "tema oscuro: 2 capturas, y deja el tema como estaba" eval 'muestra bien oscuro-pagina pagina0yes0 && muestra bien oscuro-inicio inicio0yes0 && [[ "$(grep "uimode night " "$T/bien/ordenes" | tail -n 1)" == *" no" ]]'
ok "rutas: sin tildes ni mayusculas, bajando por la lista y con el nombre de cada idioma" eval 'muestra bien configuracion-apariencia apariencia0no0 && muestra bien ajustes-rendimiento-y-bateria rendimiento0no0'
ok "avisos: toca los de rechazar y nunca los otros" eval '! ls "$T"/*/mal'
ok "espera a que la pagina cargue y termine de pintar" eval '! grep -lE "cargando|pintando" "$T"/bien/s/*.png'
ok "una pagina que nunca se queda quieta: igual la captura" eval 'sale video 0 && [[ -s "$T/video/s/pagina.png" ]]'
ok "idioma: lo cambia solo en la app" ordeno bien "set-app-locales org.kiwinext.browser --user 0 --locales es-419"
ok "usa el equipo elegido en todas las ordenes" eval '! grep -qv "^-s ABC123 " "$T/bien/ordenes"'
ok "capturas.txt dice lo que salio" tiene "$T/bien/s/capturas.txt" "no falto ninguna pantalla"
ok "en ingles tambien encuentra los botones" eval 'sale ingles 0 && muestra ingles inicio inicio0no0 && muestra ingles administrar-extensiones administrar0no0 && muestra ingles ajustes-apariencia apariencia0no0'
ok "sin el boton + en la barra: abre la pestana desde el menu" eval 'sale sin-mas 0 && muestra sin-mas inicio inicio0no0'
ok "una pantalla que no esta: sale con 1, lo dice y sigue con las demas" eval 'sale sin-ajustes 1 && dice sin-ajustes "FALTA  ajustes: no encontre" && muestra sin-ajustes falta-ajustes menu1no0 && muestra sin-ajustes pestanas pestanas0no0'
ok "Android viejo: avisa que el idioma no cambio" eval 'sale viejo 0 && dice viejo "Android 13" && ! ordeno viejo set-app-locales'
ok "la app se cierra al abrir: sale con 1 y lo dice" eval 'sale se-cierra 1 && dice se-cierra "se cerro al abrir"'
ok "Android no entrega la captura: sale con 1 y no deja un PNG malo" eval 'sale sin-captura 1 && ! ls "$T"/sin-captura/s/*.png'
ok "ningun equipo: sale con 2" eval 'sale ninguno 2 && dice ninguno "Ningun equipo contesta"'
ok "equipo que no contesta: no se queda esperando" sale mudo 2
ok "app sin instalar: sale con 2 y no abre nada" eval 'sale sin-app 2 && ! ordeno sin-app "am start"'
ok "pantalla que no existe: sale con 2 y dice cuales hay" eval 'sale mal-pedido 2 && dice mal-pedido "administrar"'
ok "en ningun caso instala, desinstala ni borra datos" eval '! grep -hE "install|pm clear|logcat" "$T"/*/ordenes'
ok "el adb simulado conocia todas las ordenes" eval '! ls "$T"/*/raras'
fin
