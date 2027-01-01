#!/usr/bin/env python3
"""Prepara las extensiones que vienen incluidas en Kiwi NXT y genera su parche.

Lee extensiones/incluidas.json. Por cada extension:
  1. Toma su carpeta (extensiones/<carpeta>) o su zip (extensiones/<zip>).
  2. Le pone la "key" fija en el manifest: asi su ID nunca cambia.
  3. Si se pide, quita los scripts "nomodule" (copias es5 que solo cargan
     navegadores viejos; Chromium ya no las usa).
  4. Agrega archivos (licencia, aviso).
  5. Si se pide, le aplica los cambios de Kiwi NXT (extensiones/cambios/*.patch) y
     le agrega los permisos que necesitan.
  6. La empaca en .zip y la guarda en base64 en
     patches/KiwiNext/kiwi-extensiones-incluidas-datos.patch, que crea
     chrome/browser/extensions/kiwi_extensiones_incluidas_datos.cc.
Tambien escribe extensiones/kiwi-tienda/ublock.json: lo que la Tienda le pone a un uBlock
Origin bajado de GitHub (la misma key, los mismos cambios y el mismo aviso).
El codigo que las instala esta en kiwi-extensiones-incluidas.patch.

Uso:
  ./scripts/07-extensiones-incluidas.py              # regenera el parche
  ./scripts/07-extensiones-incluidas.py --revisar    # solo revisa que este al dia
  ./scripts/07-extensiones-incluidas.py --sacar DIR  # deja las extensiones listas en DIR
                                                     # (DIR/<id>/ y DIR/<id>.zip) para probarlas

Para incluir una version nueva de Tamper Dev: reemplaza extensiones/tamper-dev-mv3.zip
y corre este script. Para el DevKit basta con correrlo despues de cambiar su carpeta.
"""
import base64
import hashlib
import io
import json
import os
import posixpath
import re
import subprocess
import sys
import tempfile
import zipfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = os.path.join(RAIZ, 'extensiones')
PARCHE = os.path.join(RAIZ, 'patches', 'KiwiNext', 'kiwi-extensiones-incluidas-datos.patch')
DESTINO = 'chrome/browser/extensions/kiwi_extensiones_incluidas_datos.cc'
UBLOCK_EN_TIENDA = os.path.join(EXT, 'kiwi-tienda', 'ublock.json')
ANCHO = 72  # caracteres de base64 por linea del .cc (cabe en 80 columnas)
FECHA = (1980, 1, 1, 0, 0, 0)  # fija: el zip sale igual cada vez


def fallar(texto):
    print('ERROR: ' + texto, file=sys.stderr)
    sys.exit(1)


def id_de_llave(llave):
    """ID de extension de Chromium: SHA-256 de la llave publica, 32 letras a-p."""
    der = base64.b64decode(llave)
    return ''.join(chr(ord('a') + int(c, 16)) for c in hashlib.sha256(der).hexdigest()[:32])


def leer_archivos(conf):
    """Devuelve {ruta dentro de la extension: bytes}."""
    archivos = {}
    if 'carpeta' in conf:
        base = os.path.join(EXT, conf['carpeta'])
        for actual, carpetas, nombres in os.walk(base):
            carpetas[:] = sorted(c for c in carpetas if not c.startswith('.'))
            for n in sorted(nombres):
                if n.startswith('.'):
                    continue
                ruta = os.path.join(actual, n)
                archivos[os.path.relpath(ruta, base).replace(os.sep, '/')] = open(ruta, 'rb').read()
    else:
        with zipfile.ZipFile(os.path.join(EXT, conf['zip'])) as z:
            for info in z.infolist():
                if not info.is_dir():
                    archivos[info.filename] = z.read(info)
        # Zips con todo dentro de una sola carpeta (como acepta Kiwi): se quita la carpeta.
        if 'manifest.json' not in archivos:
            raices = {r.split('/', 1)[0] for r in archivos}
            if len(raices) == 1 and (raices.pop() + '/manifest.json') in archivos:
                archivos = {r.split('/', 1)[1]: d for r, d in archivos.items()}
    if 'manifest.json' not in archivos:
        fallar(conf['nombre'] + ': no tiene manifest.json')
    return archivos


def quitar_nomodule(archivos):
    """Quita los archivos que solo cargan <script nomodule> (navegadores sin modulos)."""
    quitados = []
    for ruta, datos in list(archivos.items()):
        if not ruta.endswith('.html'):
            continue
        for etiqueta in re.findall(rb'<script\b[^>]*>', datos):
            if not re.search(rb'\bnomodule\b', etiqueta):
                continue
            m = re.search(rb'\bsrc\s*=\s*["\']?([^"\'\s>]+)', etiqueta)
            if not m:
                continue
            src = m.group(1).decode()
            objetivo = src.lstrip('/') if src.startswith('/') else posixpath.normpath(posixpath.join(posixpath.dirname(ruta), src))
            if archivos.pop(objetivo, None) is not None:
                quitados.append(objetivo)
    return quitados


def aplicar_cambios(nombre, archivos, parches):
    """Aplica los parches de extensiones/cambios/. Tienen que entrar exactos: si no, se detiene."""
    with tempfile.TemporaryDirectory() as tmp:
        for parche in parches:
            texto = open(os.path.join(EXT, 'cambios', parche), encoding='utf-8').read()
            rutas = re.findall(r'^\+\+\+ b/(\S+)', texto, re.M)
            for ruta in rutas:
                if ruta in archivos:
                    destino = os.path.join(tmp, *ruta.split('/'))
                    os.makedirs(os.path.dirname(destino), exist_ok=True)
                    open(destino, 'wb').write(archivos[ruta])
            r = subprocess.run(['patch', '-p1', '-F0', '--no-backup-if-mismatch', '-d', tmp],
                               input=texto.encode(), capture_output=True)
            if r.returncode:
                fallar('%s: el cambio extensiones/cambios/%s no entra en esta version. Hay que adaptarlo.\n%s' % (
                    nombre, parche, (r.stdout + r.stderr).decode(errors='replace').strip()))
            for ruta in rutas:
                archivos[ruta] = open(os.path.join(tmp, *ruta.split('/')), 'rb').read()


def huella_de_cambios(conf):
    """Cambia cuando cambia algo de lo que Kiwi NXT le agrega: asi llega tambien a quien ya
    tiene esa misma version. Vacia si la extension va sin cambios de codigo."""
    if not conf.get('cambios'):
        return ''
    h = hashlib.sha256(json.dumps(conf.get('permisos', [])).encode())
    for parche in conf['cambios']:
        h.update(open(os.path.join(EXT, 'cambios', parche), 'rb').read())
    return h.hexdigest()[:12]


def ublock_para_la_tienda(conf):
    u = next(c for c in conf['extensiones'] if c['nombre'] == 'uBlock Origin')
    leer = lambda *ruta: open(os.path.join(EXT, *ruta), encoding='utf-8', newline='').read()
    return json.dumps({
        '_leeme': 'Generado por scripts/07-extensiones-incluidas.py: no editar a mano.',
        'key': u['key'],
        'permisos': u.get('permisos', []),
        'cambios': {c: leer('cambios', c) for c in u.get('cambios', [])},
        'agregar': {d: leer(o) for d, o in u.get('agregar', {}).items()},
    }, ensure_ascii=False, indent=2) + '\n'


def preparar(conf):
    archivos = leer_archivos(conf)
    try:
        manifest = json.loads(archivos['manifest.json'].decode('utf-8-sig'))
    except ValueError as e:
        fallar(conf['nombre'] + ': manifest.json no es JSON valido: ' + str(e))
    llave = conf['key']
    if manifest.get('key') not in (None, llave):
        fallar(conf['nombre'] + ': su manifest ya trae otra "key" distinta a la de incluidas.json')
    cambio = manifest.get('key') != llave
    if cambio:
        nuevo = {}
        for k, v in manifest.items():
            nuevo[k] = v
            if k == 'version':
                nuevo['key'] = llave
        manifest = nuevo
    faltan = [p for p in conf.get('permisos', []) if p not in manifest.get('permissions', [])]
    if faltan:
        manifest['permissions'] = manifest.get('permissions', []) + faltan
    if cambio or faltan:
        archivos['manifest.json'] = (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode()
    for k in ('name', 'version', 'manifest_version'):
        if k not in manifest:
            fallar(conf['nombre'] + ': al manifest le falta "' + k + '"')
    if not re.fullmatch(r'\d+(\.\d+){0,3}', str(manifest['version'])):
        fallar(conf['nombre'] + ': version no valida: ' + str(manifest['version']))
    quitados = quitar_nomodule(archivos) if conf.get('quitar_nomodule') else []
    aplicar_cambios(conf['nombre'], archivos, conf.get('cambios', []))
    for destino, origen in conf.get('agregar', {}).items():
        archivos[destino] = open(os.path.join(EXT, origen), 'rb').read()
    return {
        'nombre': conf['nombre'],
        'id': id_de_llave(llave),
        'version': str(manifest['version']),
        'cambios': huella_de_cambios(conf),
        'archivos': archivos,
        'quitados': quitados,
    }


def empacar(archivos):
    salida = io.BytesIO()
    with zipfile.ZipFile(salida, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for ruta in sorted(archivos):
            info = zipfile.ZipInfo(ruta, FECHA)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, archivos[ruta])
    return salida.getvalue()


def generar_cc(extensiones):
    l = [
        '// Kiwi NXT. Use of this source code is governed by a',
        '// BSD-style license that can be found in the LICENSE file.',
        '',
        '// Generado por scripts/07-extensiones-incluidas.py a partir de',
        '// extensiones/incluidas.json. No editar a mano.',
        '',
        '#include <array>',
        '#include <string>',
        '#include <string_view>',
        '#include <vector>',
        '',
        '#include "chrome/browser/extensions/kiwi_extensiones_incluidas.h"',
        '',
        'namespace extensions::kiwi {',
        '',
        'namespace {',
        '',
        'template <size_t N>',
        'std::string Unir(const std::array<const char*, N>& trozos) {',
        '  std::string texto;',
        '  texto.reserve(N * %d);' % ANCHO,
        '  for (const char* trozo : trozos) {',
        '    texto.append(trozo);',
        '  }',
        '  return texto;',
        '}',
        '',
    ]
    for i, e in enumerate(extensiones):
        b64 = base64.b64encode(e['zip']).decode()
        trozos = [b64[j:j + ANCHO] for j in range(0, len(b64), ANCHO)]
        l.append('// %s %s: zip de %d bytes con %d archivos.' % (e['nombre'], e['version'], len(e['zip']), len(e['archivos'])))
        l.append('constexpr std::array<const char*, %d> kZip%d = {{' % (len(trozos), i))
        l.extend('    "%s",' % t for t in trozos)
        l.append('}};')
        l.append('')
    l += ['}  // namespace', '', 'std::vector<ExtensionIncluida> ExtensionesIncluidas() {', '  return {']
    for e in extensiones:
        l.append('      {"%s", "%s", "%s",\n       "%s"},' % (e['id'], e['version'], e['nombre'].replace('"', '\\"'), e['cambios']))
    l += ['  };', '}', '', 'std::string ZipBase64DeExtensionIncluida(std::string_view id) {']
    for i, e in enumerate(extensiones):
        l += ['  if (id == "%s") {' % e['id'], '    return Unir(kZip%d);' % i, '  }']
    l += ['  return std::string();', '}', '', '}  // namespace extensions::kiwi', '']
    return '\n'.join(l)


def generar_parche(extensiones):
    cc = generar_cc(extensiones).split('\n')[:-1]
    resumen = ', '.join('%s %s' % (e['nombre'], e['version']) for e in extensiones)
    cabecera = [
        'description: Kiwi NXT - datos de las extensiones incluidas (%s). '
        'Generado por scripts/07-extensiones-incluidas.py: no editar a mano.' % resumen,
        'author: Kiwi NXT',
        '',
        '---',
        '--- /dev/null',
        '+++ b/' + DESTINO,
        '@@ -0,0 +1,%d @@' % len(cc),
    ]
    return '\n'.join(cabecera + ['+' + x for x in cc]) + '\n'


def leer_parche_actual():
    """Saca del parche guardado: {id: (version, cambios, {ruta: bytes})}."""
    if not os.path.exists(PARCHE):
        return None
    texto = open(PARCHE, encoding='utf-8').read()
    lineas = [x[1:] for x in texto.split('\n') if x.startswith('+') and not x.startswith('+++')]
    cc = '\n'.join(lineas)
    zips = {}
    for m in re.finditer(r'constexpr std::array<const char\*, \d+> kZip(\d+) = \{\{\n(.*?)\n\}\};', cc, re.S):
        b64 = ''.join(re.findall(r'"([A-Za-z0-9+/=]*)"', m.group(2)))
        zips[int(m.group(1))] = base64.b64decode(b64)
    lista = re.findall(r'\{"([a-p]{32})", "([^"]*)", "(?:[^"\\]|\\.)*",\s+"([0-9a-f]*)"\},', cc)
    ids_zip = re.findall(r'if \(id == "([a-p]{32})"\) \{\n    return Unir\(kZip(\d+)\);', cc)
    resultado = {}
    for ident, n in ids_zip:
        version, cambios = next(((v, c) for i, v, c in lista if i == ident), ('?', '?'))
        with zipfile.ZipFile(io.BytesIO(zips[int(n)])) as z:
            resultado[ident] = (version, cambios, {i.filename: z.read(i) for i in z.infolist()})
    return resultado


def main():
    args = sys.argv[1:]
    conf = json.load(open(os.path.join(EXT, 'incluidas.json'), encoding='utf-8'))
    para_tienda = ublock_para_la_tienda(conf)
    tienda_al_dia = os.path.exists(UBLOCK_EN_TIENDA) and open(UBLOCK_EN_TIENDA, encoding='utf-8', newline='').read() == para_tienda
    if not tienda_al_dia and not args:
        open(UBLOCK_EN_TIENDA, 'w', encoding='utf-8', newline='').write(para_tienda)
        print('Escrito ' + os.path.relpath(UBLOCK_EN_TIENDA, RAIZ) + ': rehaz tambien kiwi-tienda.zip')
    extensiones = [preparar(c) for c in conf['extensiones']]
    ids = [e['id'] for e in extensiones]
    if len(set(ids)) != len(ids):
        fallar('dos extensiones tienen la misma "key"')
    for e in extensiones:
        e['zip'] = empacar(e['archivos'])
        print('%-16s %-8s %s  %3d archivos, zip de %6.1f KB%s' % (
            e['nombre'], e['version'], e['id'], len(e['archivos']), len(e['zip']) / 1024,
            ('  (quitados %d archivos nomodule)' % len(e['quitados'])) if e['quitados'] else ''))

    if args[:1] == ['--revisar']:
        actual = leer_parche_actual()
        if actual is None:
            fallar('falta ' + os.path.relpath(PARCHE, RAIZ))
        problemas = []
        if not tienda_al_dia:
            problemas.append('kiwi-tienda/ublock.json no tiene los cambios de uBlock Origin de hoy')
        if sorted(actual) != sorted(ids):
            problemas.append('la lista de extensiones cambio')
        for e in extensiones:
            if e['id'] not in actual:
                continue
            version, cambios, archivos = actual[e['id']]
            if version != e['version']:
                problemas.append('%s: el parche tiene la version %s y la extension la %s' % (e['nombre'], version, e['version']))
            if cambios != e['cambios']:
                problemas.append('%s: cambio algo en extensiones/cambios/ o en sus permisos' % e['nombre'])
            if archivos != e['archivos']:
                distintos = sorted(set(archivos) ^ set(e['archivos']) | {r for r in archivos if r in e['archivos'] and archivos[r] != e['archivos'][r]})
                problemas.append('%s: cambiaron %d archivo(s), por ejemplo %s' % (e['nombre'], len(distintos), ', '.join(distintos[:3])))
        if problemas:
            print('\nEl parche de extensiones incluidas NO esta al dia:')
            for p in problemas:
                print('  - ' + p)
            print('Corre ./scripts/07-extensiones-incluidas.py y sube el parche nuevo.')
            sys.exit(1)
        print('El parche de extensiones incluidas esta al dia.')
        return

    if args[:1] == ['--sacar']:
        if len(args) < 2:
            fallar('falta la carpeta: --sacar DIR')
        for e in extensiones:
            carpeta = os.path.join(args[1], e['id'])
            for ruta, datos in e['archivos'].items():
                destino = os.path.join(carpeta, *ruta.split('/'))
                os.makedirs(os.path.dirname(destino), exist_ok=True)
                open(destino, 'wb').write(datos)
            open(os.path.join(args[1], e['id'] + '.zip'), 'wb').write(e['zip'])
        print('Extensiones listas en ' + args[1])
        return

    parche = generar_parche(extensiones)
    open(PARCHE, 'w', encoding='utf-8').write(parche)
    print('Escrito %s (%.0f KB)' % (os.path.relpath(PARCHE, RAIZ), len(parche) / 1024))


if __name__ == '__main__':
    main()
