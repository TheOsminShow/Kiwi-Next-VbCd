#!/usr/bin/env python3
"""Toma capturas de Kiwi NXT en el equipo que adb tenga conectado: un emulador, redroid o un telefono.

La app tiene que estar instalada (scripts/11-probar-apk.sh). Abre cada pantalla, quita los avisos que
la tapen y guarda un PNG. Si una no sale, lo dice y sigue con la siguiente.

Uso: python3 scripts/12-capturas.py <carpeta> [opciones]
  --rutas "A > B; A > C"  pantallas extra: lo que hay que tocar desde el menu, con el texto que se ve.
                          Ejemplo: "Ajustes > Apariencia; Ajustes > Rendimiento y bateria"
  --solo inicio,limpia    solo esas pantallas o estilos. Pantallas: pagina, inicio, menu, extensiones,
                          administrar, pestanas, ajustes (y "rutas"). Estilos: limpia, limpia-oscura,
                          limpia-negra, oscuro
  --rutas-con-estilos     toma las pantallas extra tambien en cada estilo
  --idioma es-419         pone la app en ese idioma (Android 13 o mas nuevo)
  --sitio URL             la pagina que se ve de fondo (https://example.com/)
  --equipo SERIE          que equipo usar, si hay varios
  --paquete NOMBRE        otra app hecha con estos parches

Los estilos se ponen con toques, en Ajustes > Apariencia, y al final quedan como estaban: "limpia" es la
interfaz limpia, con los botones abajo, y "negra" es Negro puro.

Cierra y abre la app varias veces, y deja abiertas algunas pestanas. En tu telefono de diario, mejor no.
Deja capturas.txt con lo que salio y lo que falto. Si la app se cierra, deja tambien lo que Android anoto
del primer cierre (cierre.txt), y al tercero seguido ya no intenta las demas pantallas. Sale con 0 si salieron todas, 1 si falto alguna
y 2 si no se pudo empezar.
"""
import argparse
import os
import re
import shlex
import shutil
import subprocess
import sys
import time
import unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path

LIMITE = float(os.environ.get('KN_LIMITE_ADB', 60))
PAUSA = float(os.environ.get('KN_PAUSA', 1))       # las pruebas la ponen en 0
NUEVA = ('Nueva pestaña', 'New tab')
AJUSTES = ('Configuración', 'Ajustes', 'Settings')
ADMINISTRAR = ('Administrar extensiones', 'Gestionar extensiones', 'Manage extensions')
APARIENCIA = ('Apariencia', 'Diseño', 'Aspecto', 'Appearance')
TEMA = ('Tema', 'Theme')
ESTILO = ('Estilo de la interfaz', 'Interface style')
CLASICO = ('Clásico, como Kiwi Browser', 'Classic, like Kiwi Browser')
LIMPIO = ('Limpio: botones, menú y pestañas al alcance del pulgar',
          'Clean: buttons, menu and tabs within reach of your thumb')
NEGRO = ('Negro puro', 'Pure black')
# Una misma pantalla cambia de nombre con el idioma: en las rutas sirve cualquiera de estos.
IGUALES = (AJUSTES, APARIENCIA, TEMA, ('Rendimiento y batería', 'Performance and battery'), ESTILO, NEGRO)
NO_GRACIAS = ('No, gracias', 'No thanks', 'Ahora no', 'Not now', 'Entendido', 'Got it', 'Esperar', 'Wait')


class Falta(Exception):
    """Una pantalla que no se pudo abrir. El texto dice por que."""


class SeCerro(Falta):
    """La app se cerro sola."""


class SinAndroid(SeCerro):
    """Lo que se cayo fue Android, y con el la app."""


# Quien escribe en el registro de Android cuando una app se cierra, y los renglones que dicen el motivo.
DEL_CIERRE = re.compile(r'^\S+ \S+ +\d+ +\d+ [VDIWEF] (AndroidRuntime|DEBUG|libc|chromium|ActivityManager|Watchdog|Zygote|lmkd|cr_\S*) *: ')
MOTIVO = re.compile(r'FATAL|Process: |Fatal signal|Abort message|Caused by: |: \s+at |#0[0-7] pc')


def simple(texto):
    """Sin tildes, sin mayusculas y con espacios normales: 'Configuracion' encuentra 'Configuración'."""
    sin = ''.join(c for c in unicodedata.normalize('NFKD', texto) if not unicodedata.combining(c))
    return ' '.join(sin.lower().split())


def archivo(texto):
    return re.sub('[^a-z0-9]+', '-', simple(texto)).strip('-')[:80]


class Equipo:
    def __init__(self, serie, paquete):
        self.adb = os.environ.get('ADB') or shutil.which('adb')
        if not self.adb:
            sys.exit(sale(2, 'No encuentro adb. En Ubuntu: sudo apt install adb.'))
        self.serie, self.paquete = (['-s', serie] if serie else []), paquete

    def pide(self, *orden):
        """La salida de adb en bytes, o vacio si no contesto a tiempo."""
        try:
            return subprocess.run([self.adb, *self.serie, *orden], stdin=subprocess.DEVNULL,
                                  stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=LIMITE).stdout
        except subprocess.TimeoutExpired:
            return b''

    def shell(self, *orden):
        return self.pide('shell', *orden).decode('utf-8', 'replace').replace('\r', '')

    def viva(self):
        return bool(self.shell('pidof', self.paquete).strip())

    def sistema(self):
        """El proceso central de Android. Si cambia o no esta, Android se reinicio o dejo de funcionar."""
        return self.shell('pidof', 'system_server').strip()

    def ahora(self):
        return self.shell("date '+%m-%d %H:%M:%S.000'").strip()

    def cierre(self, desde, archivo):
        """Guarda lo que Android anoto desde esa hora sobre el cierre. Devuelve los renglones con el motivo."""
        registro = self.shell('logcat', '-d', '-v', 'threadtime', '-b', 'main', '-b', 'system', '-b', 'crash',
                              '-T', shlex.quote(desde)).splitlines()
        suyos = list(dict.fromkeys(r for r in registro if DEL_CIERRE.match(r)))[:1500]
        equipo = self.shell('uptime; head -n 3 /proc/meminfo; df /data')     # por si se quedo sin memoria o sin espacio
        archivo.write_text('\n'.join(suyos) + '\n\n' + equipo, encoding='utf-8')
        return [r[:220] for r in suyos if MOTIVO.search(r)][:14]

    def nodos(self):
        """Lo que hay en la pantalla. Con algo en movimiento, uiautomator a veces no contesta."""
        for _ in range(4):
            texto = self.shell('uiautomator dump /data/local/tmp/kn.xml >/dev/null 2>&1; '
                               'cat /data/local/tmp/kn.xml; rm -f /data/local/tmp/kn.xml')
            try:
                return [n.attrib for n in ET.fromstring(texto).iter('node')]
            except ET.ParseError:
                time.sleep(PAUSA)
        return []

    def toca(self, nodo):
        x1, y1, x2, y2 = caja(nodo)
        self.shell('input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
        time.sleep(2 * PAUSA)


def caja(nodo):
    return [int(n) for n in re.findall(r'-?\d+', nodo.get('bounds', ''))][:4] or [0, 0, 0, 0]


def area(c):
    return (c[2] - c[0]) * (c[3] - c[1])


def por_id(nodos, nombre):
    """El nombre va completo: 'menu_button' no es 'extensions_menu_button'."""
    return next((n for n in nodos if n.get('resource-id', '').endswith(':id/' + nombre)), None)


def por_texto(nodos, textos):
    """El primero que diga justo eso, a la vista o para los lectores de pantalla."""
    buscados = {simple(t) for t in textos}
    return next((n for n in nodos if buscados & {simple(n.get('text', '')), simple(n.get('content-desc', ''))}), None)


def quita_avisos(eq):
    """Los de Android (permisos, navegador predeterminado) y los de la app (notificaciones, novedades)."""
    for _ in range(4):
        nodos = eq.nodos()
        tira = por_id(nodos, 'message_banner')              # la tira de arriba se quita con el dedo, hacia arriba
        if tira:
            x1, y1, x2, y2 = caja(tira)
            x = str((x1 + x2) // 2)
            eq.shell('input', 'swipe', x, str((y1 + y2) // 2), x, '0', '150')
            time.sleep(2 * PAUSA)
            continue
        if any('permissioncontroller' in n.get('package', '') for n in nodos):
            boton = (por_id(nodos, 'permission_deny_button') or por_id(nodos, 'button2')
                     or por_texto(nodos, ('Cancel', 'Cancelar')))
        else:
            boton = por_texto([n for n in nodos if n.get('clickable') == 'true'], NO_GRACIAS)
        if not boton:
            return nodos
        eq.toca(boton)
    return eq.nodos()


def espera_carga(eq):
    """Hasta que se vaya la barra de avance de la pagina, y unos segundos mas para que termine de pintar."""
    for _ in range(20):
        time.sleep(2 * PAUSA)
        if not any(n.get('class') == 'android.widget.ProgressBar' for n in eq.nodos()):
            break
    time.sleep(2 * PAUSA)


def baja(eq, nodos):
    """Sube el contenido con el dedo dentro de la lista mas grande. Dice si algo cambio."""
    listas = [caja(n) for n in nodos if n.get('scrollable') == 'true']
    if not listas:
        return False, nodos
    x1, y1, x2, y2 = max(listas, key=area)
    x, alto = str((x1 + x2) // 2), y2 - y1
    eq.shell('input', 'swipe', x, str(y1 + alto * 8 // 10), x, str(y1 + alto * 3 // 10), '500')
    time.sleep(PAUSA)
    nuevos = eq.nodos()
    return huella(nuevos) != huella(nodos), nuevos


def huella(nodos):
    return [(n.get('text'), n.get('content-desc'), n.get('bounds')) for n in nodos
            if 'systemui' not in n.get('package', '')]


def halla(eq, textos):
    """El elemento que dice eso, bajando por la lista si hace falta, y lo que hay en la pantalla."""
    nodos = eq.nodos()
    for _ in range(12):
        nodo = por_texto(nodos, textos)
        if nodo:
            return nodo, nodos
        sigue, nodos = baja(eq, nodos)
        if not sigue:
            break
    raise Falta('no encontre "%s"' % textos[0])


def busca(eq, textos):
    eq.toca(halla(eq, textos)[0])


def encendido(eq, textos):
    """Si el interruptor de esa fila esta encendido. En la lista va despues de su titulo."""
    titulo, nodos = halla(eq, textos)
    for n in nodos[nodos.index(titulo):]:
        if n.get('checkable') == 'true':
            return n.get('checked') == 'true'
    raise Falta('no vi el interruptor de "%s"' % textos[0])


class Capturas:
    def __init__(self, eq, carpeta, sitio):
        self.eq, self.carpeta, self.sitio, self.hechas = eq, carpeta, sitio, 0
        self.estilo, self.antes, self.desde, self.sistema = '', {}, '', eq.sistema()

    def cierre(self, texto):
        if self.eq.sistema() != self.sistema:
            return SinAndroid('Android se reinicio o dejo de funcionar, y no se sabe si por la app')
        return SeCerro(texto)

    def foto(self, nombre):
        nombre = '-'.join(filter(None, (self.estilo, nombre)))
        datos = self.quieta()
        if not datos.startswith(b'\x89PNG'):
            raise Falta('Android no entrego la captura')
        if not self.eq.viva():
            raise self.cierre('la app se cerro')
        (self.carpeta / (nombre + '.png')).write_bytes(datos)
        self.hechas += 1

    def quieta(self, iguales=2):
        """La captura, cuando la pantalla ya no cambia. Si nunca se queda quieta, la ultima."""
        datos, seguidas, limite = b'', 0, time.monotonic() + 45
        for _ in range(20):
            nueva = self.eq.pide('exec-out', 'screencap', '-p')
            seguidas = seguidas + 1 if nueva == datos else 1
            datos = nueva
            if seguidas >= iguales or time.monotonic() > limite:
                break
            time.sleep(PAUSA)
        return datos

    def larga(self, nombre, partes=5):
        """Una captura por pantalla, hasta llegar al final de la lista."""
        quita_avisos(self.eq)
        self.foto(nombre)
        nodos = self.eq.nodos()
        for n in range(2, partes + 1):
            sigue, nodos = baja(self.eq, nodos)
            if not sigue:
                break
            self.foto('%s-%d' % (nombre, n))

    def abre(self, espera=20):
        """Empieza de cero, con la pagina de prueba a la vista."""
        eq = self.eq
        eq.shell('am', 'force-stop', eq.paquete)
        time.sleep(PAUSA)
        self.desde = eq.ahora()
        # Con el nombre de la app, Chromium reusa la misma pestana en vez de abrir otra.
        eq.shell('am', 'start', '-a', 'android.intent.action.VIEW', '-d', shlex.quote(self.sitio),
                 '--es', 'com.android.browser.application_id', eq.paquete, eq.paquete)
        sin_app = 0
        for _ in range(espera):
            time.sleep(PAUSA)
            nodos = quita_avisos(eq)
            sin_app = 0 if eq.viva() else sin_app + 1
            if sin_app == 5:                                # un equipo lento tarda en arrancarla, pero no tanto
                break
            if por_id(nodos, 'menu_button'):
                espera_carga(eq)
                nodos = quita_avisos(eq)
                if 'limpia' in self.estilo and not por_id(nodos, 'bottom_bar_container'):
                    raise Falta('no aparecio la barra de abajo')
                return nodos
        raise self.cierre('la app se cerro al abrir') if sin_app else Falta('la barra del navegador no aparecio')

    def boton(self, nombre):
        nodo = por_id(self.abre(), nombre)
        if not nodo:
            raise Falta('no esta el boton ' + nombre)
        self.eq.toca(nodo)

    # --- Las pantallas de siempre ---
    def pagina(self):
        self.abre()
        self.foto('pagina')

    def inicio(self):
        nodos = self.abre()                                 # el + esta arriba, o abajo en la interfaz limpia
        nodo = por_texto([n for n in nodos if n.get('resource-id')], NUEVA)
        if nodo:
            self.eq.toca(nodo)
        else:
            self.boton('menu_button')
            busca(self.eq, NUEVA)
        time.sleep(3 * PAUSA)
        quita_avisos(self.eq)
        self.foto('inicio')

    def menu(self):
        self.boton('menu_button')
        self.larga('menu', 3)

    def extensiones(self):
        self.boton('extensions_menu_button')
        self.larga('extensiones', 2)

    def administrar(self):
        self.boton('extensions_menu_button')
        busca(self.eq, ADMINISTRAR)
        time.sleep(5 * PAUSA)                               # la primera vez tarda en cargar
        espera_carga(self.eq)
        self.quieta(4)
        self.larga('administrar-extensiones', 2)

    def pestanas(self):
        self.boton('tab_switcher_button')
        quita_avisos(self.eq)
        self.foto('pestanas')

    def ajustes(self):
        self.boton('menu_button')
        busca(self.eq, AJUSTES)
        self.larga('ajustes', 6)

    def lectura(self):
        """Bajando por la pagina: las barras se esconden y queda el nombre del sitio."""
        x1, y1, x2, y2 = max(map(caja, self.abre()), key=area, default=(0, 0, 0, 0))
        antes, x, alto = self.quieta(), str((x1 + x2) // 2), y2 - y1
        self.eq.shell('input', 'swipe', x, str(y1 + alto * 7 // 10), x, str(y1 + alto * 3 // 10), '300')
        time.sleep(2 * PAUSA)
        if self.quieta() == antes:
            raise Falta('la pagina no se movio: es muy corta')
        self.foto('lectura')

    # --- Los estilos ---
    def pon(self, estilo):
        """Deja puesto ese estilo. Con '' todo queda como estaba al empezar."""
        self.estilo, quiere, falta = '', ESTILOS[estilo][0] if estilo else (), None
        for que in ('negro', 'limpia', 'noche'):            # Negro puro solo sale en la lista con el tema oscuro
            if que in self.antes and que not in quiere:
                try:
                    getattr(self, 'pon_' + que)(self.antes[que])
                except Falta as e:                          # los demas igual vuelven a su lugar
                    falta = falta or e
                del self.antes[que]
        if falta:
            raise falta
        for que in ('noche', 'limpia', 'negro'):
            if que in quiere and que not in self.antes:
                getattr(self, 'pon_' + que)(True)
        self.estilo = estilo

    def pon_noche(self, si):
        self.antes.setdefault('noche', 'yes' in self.eq.shell('cmd', 'uimode', 'night'))
        self.eq.shell('cmd', 'uimode', 'night', 'yes' if si else 'no')

    def pon_limpia(self, si):
        self.toques(AJUSTES, APARIENCIA)
        _, nodos = halla(self.eq, ESTILO)
        esta = bool(por_texto(nodos, LIMPIO))
        if not esta and not por_texto(nodos, CLASICO):      # "A tu gusto": al volver se perderia
            raise Falta('"%s" no dice Clasico ni Limpio, y no lo cambio' % ESTILO[0])
        self.antes.setdefault('limpia', esta)
        if esta != si:
            busca(self.eq, ESTILO)
            busca(self.eq, LIMPIO if si else CLASICO)
            halla(self.eq, LIMPIO if si else CLASICO)       # la lista ya lo dice

    def pon_negro(self, si):
        self.toques(AJUSTES, APARIENCIA, TEMA)
        esta = encendido(self.eq, NEGRO)
        self.antes.setdefault('negro', esta)
        if esta != si:
            busca(self.eq, NEGRO)
            if encendido(self.eq, NEGRO) != si:
                raise Falta('"%s" no cambio al tocarlo' % NEGRO[0])

    def toques(self, *pasos):
        self.boton('menu_button')
        for textos in pasos:
            busca(self.eq, textos)

    def ruta(self, pasos):
        self.toques(*((p, *next((g for g in IGUALES if simple(p) in map(simple, g)), ())) for p in pasos))
        self.larga(archivo('-'.join(pasos)))


PANTALLAS = ('pagina', 'inicio', 'menu', 'extensiones', 'administrar', 'pestanas', 'ajustes')
# Cada estilo: que hay que poner y que pantallas cambian con el. En este orden se tocan menos ajustes.
ESTILOS = {
    'limpia': (('limpia',), ('pagina', 'lectura', 'inicio', 'menu', 'pestanas')),
    'limpia-oscura': (('noche', 'limpia'), ('pagina', 'inicio')),
    'limpia-negra': (('noche', 'limpia', 'negro'), ('pagina', 'inicio')),
    'oscuro': (('noche',), ('pagina', 'inicio')),
}


def sale(codigo, texto):
    print(texto, file=sys.stderr)
    return codigo


def main():
    p = argparse.ArgumentParser(usage='python3 scripts/12-capturas.py <carpeta> [opciones]',
                                description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('carpeta', type=Path)
    p.add_argument('--rutas', default='')
    p.add_argument('--rutas-con-estilos', action='store_true')
    p.add_argument('--solo', default='')
    p.add_argument('--idioma', default='')
    p.add_argument('--sitio', default='https://example.com/')
    p.add_argument('--equipo', default=os.environ.get('ANDROID_SERIAL', ''))
    p.add_argument('--paquete', default='org.kiwinext.browser')
    o = p.parse_args()

    solo = [s.strip() for s in o.solo.split(',') if s.strip()] or [*PANTALLAS, 'rutas', *ESTILOS]
    raras = [s for s in solo if s not in (*PANTALLAS, 'rutas', *ESTILOS)]
    if raras:
        return sale(2, 'No conozco: %s. Hay: %s' % (', '.join(raras), ', '.join((*PANTALLAS, 'rutas', *ESTILOS))))
    rutas = [r for r in ([x.strip() for x in ruta.split('>') if x.strip()] for ruta in o.rutas.split(';')) if r]

    eq = Equipo(o.equipo, o.paquete)
    if eq.shell('echo', 'vivo').strip() != 'vivo':
        return sale(2, 'Ningun equipo contesta, o hay varios (elige uno con --equipo). Revisa con: adb devices')
    if 'package:' not in eq.shell('pm', 'path', o.paquete):
        return sale(2, '%s no esta instalada. Instalala antes con scripts/11-probar-apk.sh' % o.paquete)
    o.carpeta.mkdir(parents=True, exist_ok=True)

    notas = []
    if o.idioma:
        if int(eq.shell('getprop', 'ro.build.version.sdk').strip() or 0) >= 33:
            eq.shell('cmd', 'locale', 'set-app-locales', o.paquete, '--user', '0', '--locales', shlex.quote(o.idioma))
        else:
            notas.append('AVISO  El idioma no se cambio: hace falta Android 13 o mas nuevo.')

    for nota in notas:
        print(nota, flush=True)
    c, faltan, tareas, cierres, anotado, porque = Capturas(eq, o.carpeta, o.sitio), 0, 0, 0, False, ''

    def hace(nombre, tarea, siempre=False):
        """Corre una tarea y anota como salio. Si algo falta, sigue con lo demas."""
        nonlocal faltan, tareas, cierres, anotado, porque
        tareas += 1
        antes, inicio, motivo = c.hechas, time.monotonic(), []
        try:
            if cierres >= 3 and not siempre:
                raise Falta('no la intente, porque ' + porque)
            tarea()
            cierres = 0
            cuantas = '%d en ' % (c.hechas - antes) if c.hechas > antes else ''
            linea = 'BIEN   %s: %s%.0f segundos' % (nombre, cuantas, time.monotonic() - inicio)
        except Falta as e:
            faltan += 1
            linea = 'FALTA  %s: %s' % (nombre, e)
            c.estilo = ''
            if isinstance(e, SeCerro):
                cierres += 3 if isinstance(e, SinAndroid) else 1
                porque = 'Android dejo de funcionar' if isinstance(e, SinAndroid) else 'la app se cierra cada vez'
                if not anotado:
                    anotado = True
                    time.sleep(2 * PAUSA)                   # lo que Android tarda en escribirlo
                    motivo = eq.cierre(c.desde, o.carpeta / 'cierre.txt') or ['Android no anoto el motivo.']
            try:                                            # lo que habia en la pantalla, para entenderlo
                c.foto('falta-' + archivo(nombre))
            except Falta:
                pass
        for nota in (linea, *('       ' + m for m in motivo)):
            notas.append(nota)
            print(nota, flush=True)
        return linea.startswith('BIEN')

    def recorre(nombres, con_rutas, antes=''):
        for n in nombres:
            c.estilo = antes
            hace(' '.join(filter(None, (antes, n))), getattr(c, n))
        for r in rutas if con_rutas else ():
            c.estilo = antes
            hace(' '.join(filter(None, (antes, ' > '.join(r)))), lambda r=r: c.ruta(r))

    try:
        recorre([n for n in PANTALLAS if n in solo], 'rutas' in solo)
        for estilo in [e for e in ESTILOS if e in solo]:
            if hace('poner el estilo ' + estilo, lambda e=estilo: c.pon(e)):
                recorre(ESTILOS[estilo][1], o.rutas_con_estilos, estilo)
    finally:
        if c.antes:
            hace('dejar el estilo como estaba', lambda: c.pon(''), siempre=True)
    notas.append('RESULTADO: %d capturas, %s' % (c.hechas, 'faltaron %d pantallas' % faltan if faltan else 'no falto ninguna pantalla'))
    print(notas[-1])
    (o.carpeta / 'capturas.txt').write_text('\n'.join(notas) + '\n', encoding='utf-8')
    return 1 if faltan or not tareas else 0


if __name__ == '__main__':
    sys.exit(main())
