# Arma un archivo que crean nuestros parches, con todos los cambios puestos en orden.
#   archivo-final.py carpeta-de-parches ruta/en/chromium [parche que se deja fuera...]
import os, re, subprocess, sys, tempfile
parches, ruta, fuera = sys.argv[1], sys.argv[2], sys.argv[3:]
orden = sorted(n for n in os.listdir(parches) if n.endswith('.patch'))
orden += [l.strip() for l in open(f'{parches}/series', encoding='utf-8') if l.strip() and not l.startswith('#')]
with tempfile.TemporaryDirectory() as d:
    for n in orden:
        if n in fuera or not os.path.exists(f'{parches}/{n}'):
            continue
        texto = open(f'{parches}/{n}', encoding='utf-8').read()
        m = re.search(r'^--- \S+\n\+\+\+ b/' + re.escape(ruta) + r'\n.*?(?=^--- \S+\n\+\+\+ |\Z)', texto, re.S | re.M)
        if m:
            r = subprocess.run(['patch', '-p1', '-s', '-d', d], input=m.group(0), text=True, capture_output=True)
            if r.returncode:
                sys.exit(f'{n}: {r.stdout}{r.stderr}')
    if not os.path.exists(f'{d}/{ruta}'):
        sys.exit(f'Ningún parche crea {ruta}')
    print(open(f'{d}/{ruta}', encoding='utf-8').read())
