#!/usr/bin/env python3
"""Revisa que los enlaces locales de los .md lleven a archivos que existen."""
import os
import re
import subprocess
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(RAIZ)
docs = subprocess.run(['git', 'ls-files', '*.md'], capture_output=True, text=True, check=True).stdout.split()
total = 0
rotos = []
for doc in docs:
    with open(doc, encoding='utf-8') as f:
        texto = f.read()
    for m in re.finditer(r'\]\(([^)#\s]+)(?:#[^)]*)?\)|(?:src|href)="([^"#]+)"', texto):
        ruta = m.group(1) or m.group(2)
        # ../../releases y parecidos son paginas de GitHub, no archivos.
        if re.match(r'https?:|mailto:', ruta) or ruta.startswith('../../'):
            continue
        total += 1
        if not os.path.exists(os.path.join(os.path.dirname(doc), ruta)):
            rotos.append(f'{doc}: {ruta}')
print('\n'.join(['ROTO  ' + r for r in rotos] + [f'{total} enlaces locales, {len(rotos)} rotos']))
sys.exit(1 if rotos else 0)
