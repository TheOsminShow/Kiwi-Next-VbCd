#!/usr/bin/env python3
"""Pone al dia el uBlock Origin que viene incluido en Kiwi NXT.

Busca la version estable mas nueva de uBlock Origin (las etiquetas X.Y.Z de
github.com/gorhill/uBlock; las de prueba, como 1.77.5rc4, no cuentan), baja su
uBlock0_<version>.chromium.zip de los releases, revisa que sea uBlock Origin MV2
de verdad, lo deja en extensiones/ublock-origin.zip y regenera el parche de las
extensiones incluidas con scripts/07-extensiones-incluidas.py.

El navegador no actualiza solo el codigo de uBlock Origin (va instalado como
extension .zip, sin direccion de actualizacion); sus listas de filtros si se
actualizan solas. Por eso cada version nueva de Kiwi NXT trae el uBlock Origin
mas nuevo que haya al compilar, y quien ya lo tenga lo recibe al instalar encima.

Uso:
  ./scripts/08-actualizar-ublock.py              # a la ultima estable, si es mas nueva
  ./scripts/08-actualizar-ublock.py 1.78.0       # a una version concreta
  ./scripts/08-actualizar-ublock.py --revisar    # solo dice si hay una mas nueva (no cambia nada)

En GitHub Actions deja en $GITHUB_OUTPUT: actual, nueva y cambio (si o no).
Lo usa el flujo .github/workflows/actualizar-ublock.yml.
"""
import io
import json
import os
import re
import subprocess
import sys
import urllib.request
import zipfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = os.path.join(RAIZ, 'extensiones')
ZIP = os.path.join(EXT, 'ublock-origin.zip')
CONF = os.path.join(EXT, 'incluidas.json')
README = os.path.join(EXT, 'README.md')
REPO = 'https://github.com/gorhill/uBlock'
ASSET = REPO + '/releases/download/{v}/uBlock0_{v}.chromium.zip'
MAXIMO = 40 * 1024 * 1024  # un zip mas grande que esto no es uBlock Origin


def fallar(texto):
    print('ERROR: ' + texto, file=sys.stderr)
    sys.exit(1)


def clave(version):
    return tuple(int(p) for p in version.split('.'))


def ultima_estable():
    salida = subprocess.run(['git', 'ls-remote', '--tags', REPO], capture_output=True, text=True, timeout=120)
    if salida.returncode:
        fallar('no pude leer las etiquetas de ' + REPO + ': ' + salida.stderr.strip())
    versiones = set(re.findall(r'refs/tags/(\d+\.\d+\.\d+)$', salida.stdout, re.M))
    if not versiones:
        fallar('no encontre versiones estables de uBlock Origin')
    return max(versiones, key=clave)


def leer_manifest(datos):
    """Devuelve el manifest.json del zip (en la raiz o dentro de una sola carpeta)."""
    with zipfile.ZipFile(io.BytesIO(datos)) as z:
        nombres = [n for n in z.namelist() if n.endswith('manifest.json') and n.count('/') <= 1]
        if len(nombres) != 1:
            fallar('el zip no tiene un solo manifest.json')
        return json.loads(z.read(nombres[0]).decode('utf-8-sig'))


def version_actual():
    with open(ZIP, 'rb') as f:
        return str(leer_manifest(f.read())['version'])


def salida_actions(**valores):
    ruta = os.environ.get('GITHUB_OUTPUT')
    if ruta:
        with open(ruta, 'a', encoding='utf-8') as f:
            for k, v in valores.items():
                f.write('%s=%s\n' % (k, v))


def bajar(version):
    url = ASSET.format(v=version)
    print('Bajando ' + url)
    pedido = urllib.request.Request(url, headers={'User-Agent': 'kiwi-nxt-actualizar-ublock'})
    with urllib.request.urlopen(pedido, timeout=180) as r:
        datos = r.read(MAXIMO + 1)
    if len(datos) > MAXIMO:
        fallar('el zip pesa mas de %d MB' % (MAXIMO // 1024 // 1024))
    m = leer_manifest(datos)
    if m.get('name') != 'uBlock Origin' or m.get('manifest_version') != 2 or str(m.get('version')) != version:
        fallar('el zip no es uBlock Origin %s MV2 (dice: %s %s, MV%s)' % (version, m.get('name'), m.get('version'), m.get('manifest_version')))
    return datos, m


def main():
    args = sys.argv[1:]
    actual = version_actual()
    pedida = next((a for a in args if not a.startswith('-')), None)
    if pedida and not re.fullmatch(r'\d+\.\d+\.\d+', pedida):
        fallar('escribe una version estable, por ejemplo 1.78.0')
    nueva = pedida or ultima_estable()
    print('uBlock Origin incluido: %s. Ultima estable: %s.' % (actual, nueva))

    if '--revisar' in args:
        hay = clave(nueva) > clave(actual)
        salida_actions(actual=actual, nueva=nueva, cambio='si' if hay else 'no')
        print('Hay una version nueva: corre ./scripts/08-actualizar-ublock.py' if hay else 'Esta al dia.')
        return
    if not pedida and clave(nueva) <= clave(actual):
        salida_actions(actual=actual, nueva=nueva, cambio='no')
        print('No hay nada que actualizar.')
        return

    datos, m_nuevo = bajar(nueva)
    with open(ZIP, 'rb') as f:
        m_viejo = leer_manifest(f.read())
    # Avisos para quien revise el cambio: permisos nuevos o minimo de Chromium mas alto.
    for campo in ('permissions', 'optional_permissions', 'host_permissions'):
        antes, despues = set(m_viejo.get(campo) or []), set(m_nuevo.get(campo) or [])
        if despues - antes:
            print('AVISO: %s nuevos: %s' % (campo, ', '.join(sorted(despues - antes))))
    print('Pide Chromium %s o mas nuevo.' % m_nuevo.get('minimum_chrome_version', '?'))

    with open(ZIP, 'wb') as f:
        f.write(datos)
    conf = json.load(open(CONF, encoding='utf-8'))
    for e in conf['extensiones']:
        if e.get('zip') == 'ublock-origin.zip':
            e['origen'] = ASSET.format(v=nueva)
    with open(CONF, 'w', encoding='utf-8') as f:
        f.write(json.dumps(conf, ensure_ascii=False, indent=2) + '\n')
    texto = open(README, encoding='utf-8').read()
    texto = re.sub(r'\| uBlock Origin \| [0-9.]+ \|', '| uBlock Origin | %s |' % nueva, texto)
    texto = re.sub(r'uBlock0_[0-9.]+\.chromium\.zip` de sus releases', 'uBlock0_%s.chromium.zip` de sus releases' % nueva, texto)
    with open(README, 'w', encoding='utf-8') as f:
        f.write(texto)

    subprocess.run([sys.executable, os.path.join(RAIZ, 'scripts', '07-extensiones-incluidas.py')], check=True)
    salida_actions(actual=actual, nueva=nueva, cambio='si')
    print('Listo: uBlock Origin %s -> %s. Sube extensiones/ y el parche de datos.' % (actual, nueva))


if __name__ == '__main__':
    main()
