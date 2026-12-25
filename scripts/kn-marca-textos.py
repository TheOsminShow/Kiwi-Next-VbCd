#!/usr/bin/env python3
"""Cambia "Chrome" y "Chromium" por el nombre de Kiwi NXT en los textos del navegador.

Corre dentro de la compilacion, justo despues de los parches (lo agrega
01-preparar.sh a build.sh de la base). Toca solo los archivos de textos que nombran
al navegador en Android (la lista GRDS) y TODAS sus traducciones.

Chromium identifica cada traduccion por una huella del texto en ingles. Si solo
se cambiara el ingles, el espanol y los demas idiomas quedarian sin traduccion.
Por eso, con la propia herramienta de Chromium (grit), se calcula el ID de cada
mensaje antes y despues del cambio, y se renombra en las traducciones (.xtb).

En las traducciones solo cambia los mensajes cuyo texto en ingles cambio.
No cambia (licencias y otros productos):
  "The Chromium Authors" (copyright), el enlace al "proyecto de codigo abierto
  Chromium", los nombres de la lista PROTEGIDOS (Chrome Web Store, ChromeOS,
  Chromebook, Chromecast...), y nada dentro de las etiquetas (<ph>, URLs, chrome://).

Tambien cambia los textos de la lista TEXTOS, que Kiwi NXT dice de otra forma: en ingles
y en espanol llevan la frase nueva, y los demas idiomas conservan su traduccion.

Uso: kn-marca-textos.py CARPETA_SRC "Kiwi NXT" [--probar]
  --probar: no escribe nada, solo muestra lo que cambiaria.
Es idempotente: correrlo dos veces no cambia nada la segunda vez.
"""
import os
import re
import sys

# Los .grd con el nombre del navegador que se usan en Android. Cada uno trae sus .grdp
# (por ejemplo, components_strings.grd trae los de Autofill, pagos y pestanas compartidas).
GRDS = [
    'chrome/app/chromium_strings.grd',
    'components/components_chromium_strings.grd',
    'chrome/browser/ui/android/strings/android_chrome_strings.grd',
    'chrome/app/generated_resources.grd',
    'components/components_strings.grd',
    'components/browser_ui/strings/android/browser_ui_strings.grd',
    'chrome/android/features/tab_ui/java/strings/android_chrome_tab_ui_strings.grd',
    'components/permissions/android/permissions_android_strings.grd',
    'components/privacy_sandbox_strings.grd',
    'components/webapps/browser/android/android_webapps_strings.grd',
    'extensions/strings/extensions_strings.grd',
    'ui/android/java/strings/android_ui_strings.grd',
]

# Nombres de otras cosas (tiendas, sistemas, servicios de Google y su documentacion).
PROTEGIDOS = ['The Chromium Authors', 'Chromium Authors', 'Chrome Web Store', 'Chrome Remote Desktop',
              'Chromium OS', 'Chrome OS', 'Chromebook', 'Chromecast', 'Chrome Enterprise',
              'Chrome Browser Cloud Management', 'Chrome Root Store', 'Chrome Root Program',
              'Chrome Extensions and Chrome Web Store skill', 'Chrome Extension developer documentation']

# Textos que Kiwi NXT dice de otra forma. Por cada mensaje de Chromium: la frase nueva en
# ingles ('en', la de origen) y en los idiomas que se traducen aqui. Los demas idiomas
# conservan la traduccion que ya tenian, o la de otro mensaje si se pone en 'otros'.
# Un texto de Chromium cambiado en un parche perderia la traduccion en los demas idiomas.
TEXTOS = {
    # Interruptor del menu de extensiones. Solo muestra u oculta el icono de ese menu.
    'IDS_EXTENSIONS_PIN_TO_TOOLBAR_SETTING': {
        'en': 'Show extensions icon in toolbar',
        'en-GB': 'Show extensions icon in toolbar',
        'es': 'Mostrar el icono de extensiones en la barra',
        'es-419': 'Mostrar el \u00edcono de extensiones en la barra',
    },
    # Encabezado del menu de extensiones donde no pueden funcionar. Ponia la direccion interna,
    # como chrome-native://newtab. Los demas idiomas dicen "en este sitio".
    'IDS_EXTENSIONS_MENU_SITE_SETTINGS_NOT_ALLOWED_LABEL': {
        'en': 'Extensions are not allowed on this page',
        'en-GB': 'Extensions are not allowed on this page',
        'es': 'No se permiten las extensiones en esta p\u00e1gina',
        'es-419': 'No se permiten las extensiones en esta p\u00e1gina',
        'otros': 'IDS_EXTENSIONS_MENU_SITE_SETTINGS_TOGGLE_OFF_TOOLTIP',
    },
}


def hacer_reemplazo(nombre):
    cambios = [
        (re.compile(r'\b[Uu]ngoogled[- ][Cc]hromium\b'), nombre),  # texto que agrega la base
        (re.compile(r'\bGoogle Chrome\b'), nombre),
        (re.compile(r'\bChromium\b'), nombre),
        (re.compile(r'\bChrome\b'), nombre),
    ]
    marca_tag = re.compile(r'(<ph\b[^>]*?/>|<ph\b[^>]*>.*?</ph>|<[^>]+>)', re.S)

    protegidos = re.compile('|'.join(re.escape(p) for p in sorted(PROTEGIDOS, key=len, reverse=True)))

    def en_texto(texto):
        # Las frases protegidas se apartan antes de cambiar y se devuelven igual.
        guardados = []

        def guardar(m):
            guardados.append(m.group(0))
            return '\uE000%d\uE001' % (len(guardados) - 1)

        texto = protegidos.sub(guardar, texto)
        for patron, por in cambios:
            texto = patron.sub(por, texto)
        return re.sub('\uE000(\\d+)\uE001', lambda m: guardados[int(m.group(1))], texto)

    def reemplazar(contenido):
        """Cambia solo el texto visible: no las etiquetas, ni el enlace al proyecto Chromium."""
        partes = marca_tag.split(contenido)
        salida = []
        en_enlace_chromium = False
        for i, parte in enumerate(partes):
            if i % 2 == 1:  # etiqueta
                if 'BEGIN_LINK_CHROMIUM' in parte:
                    en_enlace_chromium = True
                elif 'END_LINK_CHROMIUM' in parte:
                    en_enlace_chromium = False
                salida.append(parte)
            else:
                salida.append(parte if en_enlace_chromium else en_texto(parte))
        return ''.join(salida)

    return reemplazar


MENSAJE = re.compile(r'(<message\b[^>]*>)(.*?)(</message>)', re.S)
NOMBRE_MSJ = re.compile(r'\bname="([^"]+)"')
IDIOMA = re.compile(r'<translationbundle\b[^>]*\blang="([^"]+)"')
TRADUCCION = re.compile(r'<translation id="(\d+)">(.*?)</translation>', re.S)


def partes_de(grd):
    """El .grd y sus .grdp (<part file="...">), con rutas reales."""
    archivos = [grd]
    i = 0
    while i < len(archivos):
        texto = open(archivos[i], encoding='utf-8').read()
        for p in re.findall(r'<part\s+file="([^"]+)"', texto):
            archivos.append(os.path.normpath(os.path.join(os.path.dirname(archivos[i]), p)))
        i += 1
    return archivos


def ids_de(grd, grit_dir):
    sys.path.insert(0, grit_dir)
    from grit import grd_reader
    from grit.node import message
    raiz = grd_reader.Parse(grd, skip_validation_checks=True)
    ids = []
    for nodo in raiz.Preorder():
        if isinstance(nodo, message.MessageNode):
            cliques = nodo.GetCliques()
            ids.append((nodo.attrs.get('name'), cliques[0].GetId() if cliques else None))
    xtbs = []
    for nodo in raiz.Preorder():
        if nodo.name == 'file' and nodo.attrs.get('path', '').endswith('.xtb'):
            xtbs.append(os.path.normpath(os.path.join(os.path.dirname(grd), nodo.attrs['path'])))
    return ids, xtbs


def procesar(src, nombre, probar):
    grit_dir = os.path.join(src, 'tools', 'grit')
    reemplazar = hacer_reemplazo(nombre)
    total_msj = total_trad = 0
    hallados = set()
    for rel in GRDS:
        grd = os.path.join(src, rel)
        if not os.path.exists(grd):
            print('  (no existe: %s)' % rel)
            continue
        originales = {}
        try:
            n_msj, n_trad = procesar_grd(rel, grd, grit_dir, reemplazar, originales, hallados)
        except Exception as e:  # nunca romper la compilacion: se deja como estaba
            for archivo, texto in originales.items():
                open(archivo, 'w', encoding='utf-8').write(texto)
            print('  AVISO: %s quedo sin cambiar (%s: %s)' % (rel, type(e).__name__, e))
            continue
        total_msj += n_msj
        total_trad += n_trad
        if probar:
            for archivo, texto in originales.items():
                open(archivo, 'w', encoding='utf-8').write(texto)
    for falta in sorted(set(TEXTOS) - hallados):
        print('  AVISO: Chromium ya no trae el texto %s: revisa la lista TEXTOS.' % falta)
    print('  Total: %d mensajes y %d traducciones con el nombre %s%s' % (
        total_msj, total_trad, nombre, ' (prueba: no se escribio nada)' if probar else ''))


def procesar_grd(rel, grd, grit_dir, reemplazar, originales, hallados):
    if True:
        antes, xtbs = ids_de(grd, grit_dir)
        for archivo in partes_de(grd):
            texto = open(archivo, encoding='utf-8').read()

            def cambiar_mensaje(m):
                nombre_msj = NOMBRE_MSJ.search(m.group(1))
                propio = TEXTOS.get(nombre_msj.group(1)) if nombre_msj else None
                if propio:
                    if m.group(2).strip() == propio['en']:
                        return m.group(0)
                    return m.group(1) + '\n        ' + propio['en'] + '\n      ' + m.group(3)
                return m.group(1) + reemplazar(m.group(2)) + m.group(3)

            nuevo = MENSAJE.sub(cambiar_mensaje, texto)
            if nuevo != texto:
                originales[archivo] = texto
                open(archivo, 'w', encoding='utf-8').write(nuevo)
        despues, _ = ids_de(grd, grit_dir)
        if len(antes) != len(despues):
            raise SystemExit('ERROR: %s cambio de estructura (%d -> %d mensajes)' % (rel, len(antes), len(despues)))
        mapa = {}
        for (n1, a), (n2, d) in zip(antes, despues):
            if n1 != n2:
                raise SystemExit('ERROR: %s: el orden de mensajes no coincide (%s / %s)' % (rel, n1, n2))
            if a and d and a != d and n1 not in TEXTOS:
                mapa[a] = d
        # Los de TEXTOS van aparte: su traduccion se escribe, no solo se renombra.
        nuevos = dict(despues)
        viejos = dict(antes)
        propios = [(viejos[n], nuevos[n], TEXTOS[n]) for n in TEXTOS if viejos.get(n) and nuevos.get(n)]
        n_msj = len(mapa) + sum(a != d for a, d, _ in propios)
        trad = 0
        faltan = 0
        for xtb in xtbs:
            if not os.path.exists(xtb):
                faltan += 1
                continue
            texto = open(xtb, encoding='utf-8').read()
            vistos = set()

            def cambiar(m):
                nonlocal trad
                ident, contenido = m.group(1), m.group(2)
                nuevo_id = mapa.get(ident, ident)
                if nuevo_id != ident:
                    trad += 1
                if nuevo_id in vistos:
                    return ''  # dos mensajes quedaron iguales: basta una traduccion
                vistos.add(nuevo_id)
                # Solo se cambian las traducciones de mensajes cuyo ingles cambio: asi lo
                # protegido (copyright "The Chromium Authors") queda igual en todo idioma.
                if nuevo_id == ident:
                    return m.group(0)
                return '<translation id="%s">%s</translation>' % (nuevo_id, reemplazar(contenido))

            nuevo = TRADUCCION.sub(cambiar, texto)
            traducido = dict(TRADUCCION.findall(texto)) if propios else {}
            for id_antes, id_nuevo, frases in propios:
                # La frase de Kiwi NXT, o la traduccion que ya habia en ese idioma. Si no hay
                # ninguna, sale en ingles.
                frase = frases.get(IDIOMA.search(texto).group(1))
                if frase is None:
                    frase = traducido.get(viejos.get(frases['otros']) if 'otros' in frases else id_antes)
                linea = '<translation id="%s">%s</translation>' % (id_nuevo, frase)
                if frase is None or linea in nuevo:
                    continue
                # Fuera la traduccion anterior, si ningun otro mensaje la usa.
                sobran = {id_nuevo} | ({id_antes} - set(nuevos.values()))
                nuevo = TRADUCCION.sub(lambda m: '' if m.group(1) in sobran else m.group(0), nuevo)
                nuevo = nuevo.replace('</translationbundle>', linea + '\n</translationbundle>')
                trad += 1
            if nuevo != texto:
                originales[xtb] = texto
                open(xtb, 'w', encoding='utf-8').write(nuevo)
        print('  %-62s %4d mensajes, %5d traducciones en %d idiomas%s' % (
            rel, n_msj, trad, len(xtbs) - faltan, (' (faltan %d .xtb)' % faltan) if faltan else ''))
        hallados.update(n for n in TEXTOS if n in viejos)
        return n_msj, trad


if __name__ == '__main__':
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    print('== Kiwi NXT: nombre del navegador en sus textos')
    procesar(sys.argv[1], sys.argv[2], '--probar' in sys.argv[3:])
