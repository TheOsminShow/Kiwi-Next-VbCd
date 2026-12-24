#!/usr/bin/env python3
"""Kiwi NXT: arma un informe corto de por que se detuvo la compilacion en el servidor.

Lee el registro completo (miles de lineas) y deja en un solo archivo lo que hace falta
para corregir: en que parte iba, que archivos fallaron, el mensaje exacto de cada error
y que parche nuestro toca ese archivo.

Lo corre compilar-todo.sh cuando algo falla. windows/4-bajar-errores.bat lo vuelve a
correr y lo baja a tu PC; sirve tambien con la compilacion a medias.

  python3 errores.py [--registro ARCHIVO] [--uca CARPETA] [--salida ARCHIVO]
"""
import argparse
import os
import re
import sys
import time

MAX_GRUPOS = 60    # errores distintos con detalle
MAX_LINEAS = 45    # lineas de detalle por error
MAX_ANCHO = 600    # las ordenes de clang ocupan miles de letras por linea

PASO = re.compile(r"^\[(\d+)/(\d+)\] (.*)")
FALLO = re.compile(r"^FAILED: (?:\[code=-?\d+\] )?(.*)")
ERROR_CC = re.compile(r"^(?:\.\./\.\./)?([^\s:]+):(\d+)(?::\d+)?: (?:fatal )?error: (.*)")
SIMBOLO = re.compile(r"undefined (?:hidden |protected )?symbol: (.*)")
RUTA = re.compile(r"(?:\.\./\.\./)?((?:[\w.+-]+/)+[\w.+-]+\."
                  r"(?:cc|cpp|c|h|java|kt|ts|js|css|html|mojom|gni?|grdp?|xml|xtb|py|json5?|idl|pbf?|proto))\b")

# Partes por las que pasa el registro, en orden. La ultima que aparece es donde iba.
PARTES = [
    ("Preparar la base (parches y flags de Kiwi NXT)", re.compile(r"^== 1/5 Clonando")),
    ("Descarga de Chromium", re.compile(r"^== 2/4 |^Cloning into 'ungoogled-chromium'")),
    ("Paquetes de npm", re.compile(r"^Step 1: Downloading dependencies listed in packages")),
    ("Descarga del compilador de Google", re.compile(r"^Downloading \S+clang-llvmorg")),
    ("Poner los parches", re.compile(r"Applying patches from ")),
    ("Configurar la compilacion (gn gen)", re.compile(r"^ERROR at //|^Done\. Made \d+ targets")),
    ("Paquetes de Ubuntu para Chromium", re.compile(r"^== 3/4 ")),
    ("Compilacion", re.compile(r"^== 4/4 |^\[\d+/\d+\] |=== resuming verified build")),
    ("Armar los APK", re.compile(r"^output: out/Default, arch:|6/6  Resultado")),
]

# Problemas del servidor, no del codigo. Van primero en el informe.
SERVIDOR = [
    (re.compile(r"No space left on device"), "El disco del servidor se lleno."),
    (re.compile(r"\bKilled\b|signal 9\b|SIGKILL|[Oo]ut of memory|std::bad_alloc"),
     "Falto memoria RAM: Linux detuvo un programa."),
    (re.compile(r"Could not resolve host|Connection timed out|early EOF|RPC failed|HTTP Error 5\d\d"),
     "Hubo un corte de red durante una descarga."),
]


def tipo(salidas, orden, texto):
    """En que parte de la compilacion cae un paso de ninja."""
    s, o = salidas, orden
    if re.search(r"\.(o|obj|pcm)\b", s) and "clang" in o:
        return "C++ (motor del navegador)"
    if "ld.lld" in texto or re.search(r"\blib[\w.]+\.so\b", s) or "gcc_solink_wrapper" in o:
        return "Union final de las librerias (link)"
    if re.search(r"compile_java|turbine|errorprone|compile_kt|javac", o + s):
        return "Java (interfaz de Android)"
    if re.search(r"proguard\.py|/r8|dex\.py", o):
        return "Reducir el Java (R8 y dex)"
    if re.search(r"lint_css|stylelint|eslint", o + texto):
        return "Revisor de estilo de las paginas internas"
    if re.search(r"ts_library|tsc|rollup|html_to_wrapper|css_to_wrapper|bundle_js", o):
        return "Paginas internas (chrome://)"
    if re.search(r"compile_resources|aapt2|grit|\.grd|prepare_resources|xtb", o):
        return "Textos, imagenes y recursos de Android"
    if re.search(r"apkbuilder|create_app_bundle|finalize_apk|zipalign|apksigner|bundletool", o):
        return "Armar los APK"
    if re.search(r"rustc", o):
        return "Rust"
    if re.search(r"mojom|proto|jni_generator|json_schema|generate|gen_", o):
        return "Codigo que se genera solo (mojo, JNI, protobuf)"
    return "Otro paso"


def leer_parches(uca, proyecto):
    """archivo de Chromium -> parches que lo tocan; y el texto que cambia cada parche."""
    toca, cambia = {}, {}
    adaptados = set()
    adelanto = os.path.join(proyecto, "patches", "adelanto")
    for raiz, _, archivos in os.walk(adelanto):
        for a in archivos:
            if a.endswith(".patch"):
                corta = os.path.relpath(os.path.join(raiz, a), adelanto)
                adaptados.add(corta.split(os.sep, 1)[-1])
    for carpeta, quien in ((os.path.join(uca, "ungoogled-chromium", "patches"), "ungoogled-chromium"),
                           (os.path.join(uca, "patches"), "base de Android")):
        try:
            serie = open(os.path.join(carpeta, "series"), encoding="utf-8").read().splitlines()
        except OSError:
            continue
        for p in serie:
            p = p.split(" #")[0].strip()
            if not p or p.startswith("#"):
                continue
            nombre = f"{p} ({quien})"
            if p.startswith("KiwiNext/"):
                nombre = f"{p} (nuestro)"
            elif quien == "base de Android" and p in adaptados:
                nombre = f"{p} (base de Android, adaptado por nosotros)"
            try:
                texto = open(os.path.join(carpeta, p), encoding="utf-8", errors="replace").read()
            except OSError:
                continue
            for f in set(re.findall(r"^(?:\+\+\+ b|--- a)/(\S+)", texto, re.M)):
                toca.setdefault(f, []).append(nombre)
            cambia[nombre] = "\n".join(l for l in texto.splitlines()
                                       if l[:1] in "+-" and l[:3] not in ("+++", "---"))
    return toca, cambia


def ultima_corrida(lineas):
    inicio = 0
    for i, l in enumerate(lineas):
        if l.startswith("Registro de esta corrida:"):
            inicio = i
    return lineas[inicio:]


def bloques(lineas):
    """Cada paso de ninja que fallo: (que hacia, salidas, orden, texto del error)."""
    fallos, i, haciendo = [], 0, ""
    while i < len(lineas):
        m = PASO.match(lineas[i])
        if m:
            haciendo = m.group(3)
        m = FALLO.match(lineas[i])
        if not m:
            i += 1
            continue
        salidas, orden, texto = m.group(1).strip(), "", []
        i += 1
        if i < len(lineas):
            orden = lineas[i]
            i += 1
        while i < len(lineas) and not (PASO.match(lineas[i]) or FALLO.match(lineas[i])
                                       or lineas[i].startswith("ninja: ")):
            texto.append(lineas[i])
            i += 1
        fallos.append((haciendo, salidas, orden, texto))
    return fallos


def archivos_de(texto):
    vistos = []
    for l in texto:
        for f in RUTA.findall(l):
            f = re.sub(r"^(?:\.\./)+", "", f)
            if f not in vistos:
                vistos.append(f)
    return vistos


def principales(texto):
    """Los mensajes que importan de un paso que fallo, sin repetir."""
    salen = []
    for l in texto:
        m = ERROR_CC.match(l)
        s = SIMBOLO.search(l)
        if m:
            salen.append(f"{re.sub(r'^(?:[.][.]/)+', '', m.group(1))}:{m.group(2)}: {m.group(3)}")
        elif s:
            salen.append(f"falta el simbolo: {s.group(1)}")
        elif re.match(r"\s*(?:\w+\.)*\w*(?:Error|Exception|FAILURE)\b.*:", l) or re.match(r"(?:ld\.lld|error|ERROR|Error)\b.*: ", l):
            salen.append(l.strip())
    if not salen:
        salen = [l.strip() for l in texto if l.strip()][-3:]
    return list(dict.fromkeys(salen))


def culpables(texto, toca, cambia):
    """Parches que tocan los archivos del error, y donde se nombra un simbolo que falta."""
    salen = []
    for f in archivos_de(texto):
        for p in toca.get(f, []):
            salen.append(f"{f}: {p}")
    for l in texto:
        s = SIMBOLO.search(l)
        if not s:
            continue
        nombre = re.findall(r"[A-Za-z_]\w{4,}", s.group(1).split("(")[0])
        if nombre:
            for p, t in cambia.items():
                if re.search(rf"\b{re.escape(nombre[-1])}\b", t):
                    salen.append(f"nombra {nombre[-1]}: {p}")
    # Primero los nuestros: es lo que mas cambia y lo mas probable.
    salen.sort(key=lambda q: 0 if "(nuestro)" in q else 1 if "adaptado" in q else 2 if "base de Android" in q else 3)
    return list(dict.fromkeys(salen))


def corta(l):
    return l if len(l) <= MAX_ANCHO else l[:MAX_ANCHO] + " [...]"


def equipo(uca):
    datos = [f"{os.cpu_count()} nucleos"]
    try:
        kb = int(re.search(r"MemTotal:\s+(\d+)", open("/proc/meminfo").read()).group(1))
        datos.append(f"{kb // 1024 // 1024} GB de RAM")
    except (OSError, AttributeError):
        pass
    donde = uca
    while donde and not os.path.exists(donde):
        donde = os.path.dirname(donde)
    v = os.statvfs(donde or "/")
    datos.append(f"{v.f_bavail * v.f_frsize // 1024 ** 3} GB libres en disco")
    return ", ".join(datos)


def informe(lineas, uca, proyecto):
    toca, cambia = leer_parches(uca, proyecto)
    fallos = bloques(lineas)
    sale = ["KIWI NXT: INFORME DE ERRORES", time.strftime("Hecho el %Y-%m-%d %H:%M UTC", time.gmtime())]
    try:
        cfg = open(os.path.join(uca, ".build_config"), encoding="utf-8").read()
        sale.append("Chromium " + re.search(r"^chromium_version=(.*)", cfg, re.M).group(1))
    except (OSError, AttributeError):
        pass
    sale.append("Servidor: " + equipo(uca))

    parte, desde = "Antes de empezar", 0
    for i, l in enumerate(lineas):
        for nombre, marca in PARTES:
            if marca.search(l):
                if nombre != parte:
                    parte, desde = nombre, i
                break
    hechos = [(int(m.group(1)), int(m.group(2))) for m in map(PASO.match, lineas) if m]
    termino = any(l.startswith("ninja: build stopped") for l in lineas)
    fatal = [l for l in lineas if l.startswith("[ERROR]")]
    exito = any("LISTO." in l and "esta compilado" in l for l in lineas)

    sale += ["", "DONDE SE DETUVO" if (fatal or termino) else
             "TERMINO BIEN" if exito else "LA COMPILACION SIGUE: esto es lo que lleva"]
    sale.append(f"  Parte: {parte}")
    if hechos:
        total = max(m for _, m in hechos)
        n = max(a for a, m in hechos if m == total)
        sale.append(f"  Avance: paso {n} de {total} de esta corrida ({100 * n // max(total, 1)} %)")
    if fallos:
        cuenta = {}
        for _, s, o, t in fallos:
            k = tipo(s, o, "\n".join(t))
            cuenta[k] = cuenta.get(k, 0) + 1
        sale.append(f"  Fallaron {len(fallos)} pasos:")
        sale += [f"    {n:>4}  {k}" for k, n in sorted(cuenta.items(), key=lambda x: -x[1])]

    todo = "\n".join(lineas[desde:])
    avisos = [que for marca, que in SERVIDOR if marca.search(todo)] if (fatal or fallos) else []
    if avisos:
        sale += ["", "OJO: puede ser del servidor y no del codigo"] + ["  " + a for a in avisos]

    grupos = {}
    for haciendo, s, o, t in fallos:
        clave = tuple(principales(t)[:1]) or (s,)
        grupos.setdefault(clave, []).append((haciendo, s, o, t))
    # Lo que fallo en mas pasos va primero: suele ser la causa de lo demas.
    orden = sorted(grupos.values(), key=lambda g: -len(g))

    if orden:
        sale += ["", f"RESUMEN: {len(orden)} errores distintos"]
        for i, g in enumerate(orden[:MAX_GRUPOS], 1):
            _, s, o, t = g[0]
            veces = f" (en {len(g)} pasos)" if len(g) > 1 else ""
            sale.append(f"{i:>3}. {tipo(s, o, chr(10).join(t))}{veces}")
            sale += ["     " + corta(l) for l in principales(t)[:4]]
            quien = culpables(t, toca, cambia)
            sale += ["     Parche: " + q for q in quien[:4]] or ["     Parche: ninguno toca los archivos del mensaje"]
        if len(orden) > MAX_GRUPOS:
            sale.append(f"     ... y {len(orden) - MAX_GRUPOS} errores distintos mas")
    elif not exito:
        # Sin pasos de ninja: fallo la descarga, un parche o gn. Se buscan sus mensajes.
        marca = re.compile(r"returned non-zero exit|FAILED|^ERROR at //|^fatal:|^FATAL|^error:|"
                           r"[Ee]rror:|can't find file|No pude|\[FALTA\]|\[ERROR\]")
        hallados = [i for i, l in enumerate(lineas) if marca.search(l) and i >= desde]
        if hallados:
            sale += ["", "MENSAJES DE ERROR"]
            puestas = set()
            for i in hallados[:25]:
                for j in range(i, min(i + 8, len(lineas))):
                    if j not in puestas:
                        puestas.add(j)
                        sale.append("  " + corta(lineas[j]))
            ultimo = re.findall(r"/patches/([^\s'\"]+\.patch)", "\n".join(lineas[j] for j in sorted(puestas)))
            if ultimo:
                sale.append(f"  El parche que no entro: {ultimo[-1]}")
            quien = culpables([lineas[j] for j in sorted(puestas)], toca, cambia)
            sale += ["  Parche: " + q for q in quien[:8]]
    resumen = len(sale)

    if orden:
        sale += ["", "DETALLE"]
        for i, g in enumerate(orden[:MAX_GRUPOS], 1):
            haciendo, s, o, t = g[0]
            sale += ["", f"--- {i}. {corta(s)}", f"    ({corta(haciendo)})"]
            utiles = [corta(l) for l in t]
            if len(utiles) > MAX_LINEAS:
                utiles = utiles[:MAX_LINEAS - 10] + [f"[... {len(utiles) - MAX_LINEAS} lineas ...]"] + utiles[-10:]
            sale += utiles
            sale += [f"    Tambien: {corta(x[1])}" for x in g[1:6]]
    sale += ["", "ULTIMAS LINEAS DEL REGISTRO"]
    sale += [corta(l) for l in lineas if l.strip() and "Skipping non-existent" not in l][-60:]
    return sale, resumen


def main():
    casa = os.path.expanduser("~")
    aqui = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    trabajo = os.environ.get("KN_WORKDIR", os.path.join(casa, "kiwi-next-work"))
    p = argparse.ArgumentParser()
    p.add_argument("--registro", default=os.path.join(casa, "kiwi-next-registro.txt"))
    p.add_argument("--uca", default=os.path.join(trabajo, "uca"))
    p.add_argument("--salida", default=os.path.join(casa, "kiwi-next-errores.txt"))
    a = p.parse_args()
    try:
        crudo = open(a.registro, encoding="utf-8", errors="replace").read()
    except OSError:
        print("Todavia no hay registro: la compilacion no ha empezado.")
        return 1
    crudo = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", crudo).replace("\r\n", "\n").replace("\r", "\n")
    lineas, resumen = informe(ultima_corrida(crudo.split("\n")), a.uca, aqui)
    texto = "\n".join(lineas) + "\n"
    # Las ordenes que firman el APK llevan la contrasena de la llave: fuera del informe.
    try:
        clave = open(os.path.join(os.path.dirname(a.uca), "uc_keystore", "keystore_pass"), encoding="utf-8").read().strip()
    except OSError:
        clave = ""
    if clave:
        texto = texto.replace(clave, "[contrasena]")
    with open(a.salida, "w", encoding="utf-8") as f:
        f.write(texto)
    print("\n".join(texto.split("\n")[:min(resumen, 45)]))
    print(f"\nInforme completo: {a.salida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
