"""Iconos del menu de Kiwi NXT: un solo trazo para todos, en vectores de Android de 24x24.

Estilo: linea redonda de 1.7 y, donde ayuda a reconocer el icono, un relleno suave (22 %)
de la misma tinta. No llevan color propio: el menu los pinta segun el tema (claro, oscuro
o incognito), por eso todo va en blanco.

Uso:
  python3 marca/iconos_menu.py xml CARPETA   # escribe kiwi_menu_*.xml en CARPETA
  python3 marca/iconos_menu.py vista         # HTML con todos, en claro y en oscuro
El parche patches/KiwiNext/kiwi-menu-iconos.patch lleva lo que sale de aqui (y
kiwi-menu-modo-noche.patch, la luna). Si cambias un dibujo, vuelve a generarlo.
"""
import math
import os
import sys

GROSOR = 1.7
SUAVE = 0.22


def circulo(cx, cy, r):
    return f"M{cx - r:g},{cy:g}a{r:g},{r:g} 0 1,0 {2 * r:g},0a{r:g},{r:g} 0 1,0 {-2 * r:g},0z"


def caja(x, y, w, h, r):
    return (f"M{x + r:g},{y:g}h{w - 2 * r:g}a{r:g},{r:g} 0 0,1 {r:g},{r:g}v{h - 2 * r:g}"
            f"a{r:g},{r:g} 0 0,1 {-r:g},{r:g}h{-(w - 2 * r):g}a{r:g},{r:g} 0 0,1 {-r:g},{-r:g}"
            f"v{-(h - 2 * r):g}a{r:g},{r:g} 0 0,1 {r:g},{-r:g}z")


def tuerca(cx, cy, fuera, dentro, dientes):
    """Contorno de una tuerca: cada diente es un trapecio, mas ancho en la base."""
    puntos = []
    paso = 2 * math.pi / dientes
    for i in range(dientes):
        for radio, corrido in ((dentro, -0.36), (fuera, -0.25), (fuera, 0.25), (dentro, 0.36)):
            a = (i + 0.5 + corrido) * paso
            puntos.append(f"{cx + radio * math.cos(a):.2f},{cy + radio * math.sin(a):.2f}")
    return "M" + "L".join(puntos) + "z"


# Cada icono es una lista de (tipo, trazo). Tipos: "linea", "suave" (solo relleno tenue),
# "ambos" (relleno tenue con su linea) y "punto" (relleno entero).
HOJA = "M6.5,3.5h7.5l4.5,4.5v10.5a2,2 0 0,1 -2,2h-10a2,2 0 0,1 -2,-2v-13a2,2 0 0,1 2,-2z"
LUNA = "M19.5,14.2A8,8 0 1,1 9.8,4.5A6.3,6.3 0 0,0 19.5,14.2z"
ICONOS = {
    "new_tab": [("ambos", caja(3.5, 3.5, 17, 17, 4.5)), ("linea", "M12,8.3v7.4M8.3,12h7.4")],
    "incognito": [("ambos", "M6.8,10.5l1.3,-5a1.6,1.6 0 0,1 2,-1.1l1.9,0.6l1.9,-0.6a1.6,1.6 0 0,1 2,1.1l1.3,5z"),
                  ("linea", "M3.5,10.5h17"), ("linea", circulo(7.6, 16.4, 2.9)), ("linea", circulo(16.4, 16.4, 2.9)),
                  ("linea", "M10.5,16q1.5,-1 3,0")],
    "incognito_window": [("ambos", caja(3, 4, 18, 16, 2.5)), ("linea", "M3.3,8h17.4"), ("linea", circulo(8.6, 14.2, 2.1)), ("linea", circulo(15.4, 14.2, 2.1)),
                         ("linea", "M10.8,13.9q1.2,-0.8 2.4,0")],
    # Grupos de pestanas: cada opcion lleva su dibujo, porque pueden salir juntas.
    "tab_group": [("ambos", caja(3.5, 3.5, 7, 7, 2)), ("linea", caja(13.5, 3.5, 7, 7, 2)),
                  ("linea", caja(3.5, 13.5, 7, 7, 2)), ("linea", "M17,13.8v6.4M13.8,17h6.4")],
    "tab_groups": [("ambos", caja(3.5, 3.5, 7, 7, 2)), ("linea", caja(13.5, 3.5, 7, 7, 2)),
                   ("linea", caja(3.5, 13.5, 7, 7, 2)), ("ambos", caja(13.5, 13.5, 7, 7, 2))],
    "tab_group_add": [("ambos", caja(3.5, 3.5, 7, 7, 2)), ("linea", caja(13.5, 3.5, 7, 7, 2)),
                      ("linea", caja(3.5, 13.5, 7, 7, 2)), ("linea", "M20.5,20.5l-6,-6M14.2,19.2v-5h5")],
    "tab_group_create": [("ambos", caja(7.5, 3.5, 13, 13, 3)), ("linea", "M3.5,8v9.5a3,3 0 0,0 3,3h9.5"), ("linea", "M14,7v6M11,10h6")],
    "new_window": [("ambos", "M20.5,11v-4a2.5,2.5 0 0,0 -2.5,-2.5h-12a2.5,2.5 0 0,0 -2.5,2.5v10a2.5,2.5 0 0,0 2.5,2.5h5"),
                   ("linea", "M3.8,8.8h16.4"), ("linea", "M17.3,14v6.6M14,17.3h6.6")],
    "move_window": [("ambos", "M20.5,10v-3a2.5,2.5 0 0,0 -2.5,-2.5h-12a2.5,2.5 0 0,0 -2.5,2.5v10a2.5,2.5 0 0,0 2.5,2.5h4"),
                    ("linea", "M3.8,8.8h16.4"), ("linea", "M13,16.5h7.5M17.5,13.3l3.2,3.2l-3.2,3.2")],
    "windows": [("ambos", caja(3.5, 8, 12.5, 12.5, 2.5)), ("linea", "M8,4.9a2.5,2.5 0 0,1 1.8,-1.4h8.2a2.5,2.5 0 0,1 2.5,2.5v8.2a2.5,2.5 0 0,1 -1.4,1.8"),
                ("linea", "M3.8,12h11.9")],
    "history": [("suave", circulo(12.3, 12, 8)), ("linea", "M4.6,9.4A8.2,8.2 0 1,1 4.2,13.6"), ("linea", "M4,5v4.6h4.6"),
                ("linea", "M12.3,7.6v4.6l3.1,2")],
    "delete_data": [("ambos", "M6,7.5h12l-0.9,11.2a2,2 0 0,1 -2,1.8h-6.2a2,2 0 0,1 -2,-1.8z"), ("linea", "M4,7.3h16"),
                    ("linea", "M9,7v-1.7a1.8,1.8 0 0,1 1.8,-1.8h2.4a1.8,1.8 0 0,1 1.8,1.8v1.7"), ("linea", "M10.2,11.3v5.2M13.8,11.3v5.2")],
    "home": [("ambos", "M5.5,10.2v8.3a2,2 0 0,0 2,2h9a2,2 0 0,0 2,-2v-8.3l-6.5,-6z"), ("linea", "M3.4,12l8.6,-8l8.6,8"),
             ("linea", "M10,20.3v-4.3a2,2 0 0,1 4,0v4.3")],
    "downloads": [("linea", "M12,3.6v11M7.6,10.4l4.4,4.4l4.4,-4.4"), ("ambos", "M4,15.5v2.5a2.5,2.5 0 0,0 2.5,2.5h11a2.5,2.5 0 0,0 2.5,-2.5v-2.5")],
    "bookmarks": [("ambos", "M12,3.7l2.6,5.3l5.8,0.8l-4.2,4.1l1,5.8l-5.2,-2.8l-5.2,2.8l1,-5.8l-4.2,-4.1l5.8,-0.8z")],
    "recent_tabs": [("ambos", "M11.5,17.5h-6a2,2 0 0,1 -2,-2v-9a2,2 0 0,1 2,-2h12a2,2 0 0,1 2,2v1"), ("linea", "M8.5,20.5h3"),
                    ("ambos", caja(14.5, 10.5, 6, 10, 1.6)), ("linea", "M17.2,17.9h0.6")],
    "extensions": [("ambos", "M9.2,6.5v-0.8a2.2,2.2 0 0,1 4.4,0v0.8h3.4a2,2 0 0,1 2,2v3.1h-0.7a2.2,2.2 0 0,0 0,4.4h0.7v2.5a2,2 0 0,1 -2,2h-3.2v-0.5a2.2,2.2 0 0,0 -4.4,0v0.5h-3.4a2,2 0 0,1 -2,-2v-3.2h0.6a2.2,2.2 0 0,0 0,-4.4h-0.6v-2.4a2,2 0 0,1 2,-2z")],
    "zoom": [("ambos", circulo(10.5, 10.5, 6.8)), ("linea", "M15.6,15.6l4.9,4.9"), ("linea", "M10.5,7.6v5.8M7.6,10.5h5.8")],
    "share": [("linea", "M8.4,10.7l7.2,-3.8M8.4,13.3l7.2,3.8"), ("ambos", circulo(6, 12, 2.6)), ("ambos", circulo(18, 5.8, 2.6)),
              ("ambos", circulo(18, 18.2, 2.6))],
    "save_share": [("linea", "M12,14.8v-11M7.6,8l4.4,-4.4l4.4,4.4"), ("ambos", "M4,12.5v5.5a2.5,2.5 0 0,0 2.5,2.5h11a2.5,2.5 0 0,0 2.5,-2.5v-5.5")],
    "download_page": [("ambos", HOJA), ("linea", "M13.8,3.7v4.5h4.5"), ("linea", "M11.5,10.5v6M8.9,14l2.6,2.6l2.6,-2.6")],
    "print": [("linea", "M7,8.5v-3a2,2 0 0,1 2,-2h6a2,2 0 0,1 2,2v3"), ("ambos", "M7,17h-1.5a2,2 0 0,1 -2,-2v-4.5a2,2 0 0,1 2,-2h13a2,2 0 0,1 2,2v4.5a2,2 0 0,1 -2,2h-1.5"),
              ("linea", caja(7, 13.5, 10, 7, 1.5)), ("linea", "M17,11.3h0.1")],
    "find": [("ambos", "M11,20.5h-4.5a2,2 0 0,1 -2,-2v-13a2,2 0 0,1 2,-2h7.5l4.5,4.5v2"), ("linea", circulo(15, 15.2, 3.2)), ("linea", "M17.4,17.6l3,3"),
             ("linea", "M8,8.3h3.5M8,12h2")],
    "translate": [("linea", "M3.6,6h9.4M8.3,3.8v2.2M11.2,6q-1.4,5.2 -7,8M5.6,8.6q1.8,3.6 5.6,5"),
                  ("linea", "M11.6,20.5l4.6,-10.8l4.6,10.8M13.2,17h6")],
    "reader": [("ambos", "M12,6.6q-3.2,-2 -8.5,-2v13.2q5.3,0 8.5,2z"), ("ambos", "M12,6.6q3.2,-2 8.5,-2v13.2q-5.3,0 -8.5,2z")],
    "open_with": [("ambos", "M18.5,13.5v4.5a2.5,2.5 0 0,1 -2.5,2.5h-10a2.5,2.5 0 0,1 -2.5,-2.5v-10a2.5,2.5 0 0,1 2.5,-2.5h4.5"),
                  ("linea", "M14.5,3.5h6v6M20.3,3.7l-9,9")],
    "add_to_home": [("ambos", "M18,12.5v-7a2,2 0 0,0 -2,-2h-8a2,2 0 0,0 -2,2v13a2,2 0 0,0 2,2h4"), ("linea", "M10.8,6.3h2.4"), ("linea", "M17,15v6M14,18h6")],
    "desktop_site": [("ambos", caja(3, 4, 18, 12.5, 2.5)), ("linea", "M12,16.8v3.4M8,20.4h8")],
    "settings": [("ambos", tuerca(12, 12, 9.2, 6.9, 8)), ("linea", circulo(12, 12, 2.9))],
    "site_controls": [("linea", "M3.5,7h8.3M17.2,7h3.3M3.5,17h3.3M12.2,17h8.3"), ("ambos", circulo(14.5, 7, 2.7)), ("ambos", circulo(9.5, 17, 2.7))],
    "customize": [("ambos", "M4,20l0.9,-4.2l11,-11a2.1,2.1 0 0,1 3,0l0.3,0.3a2.1,2.1 0 0,1 0,3l-11,11z"), ("linea", "M13.8,7l3.3,3.3")],
    "help": [("ambos", circulo(12, 12, 8.5)), ("linea", "M9.4,9.6a2.6,2.6 0 1,1 3.9,2.2q-1.3,0.8 -1.3,2"), ("punto", circulo(12, 16.7, 1.05))],
    "more_tools": [("ambos", "M4.5,8h15a1.5,1.5 0 0,1 1.5,1.5v8.5a2,2 0 0,1 -2,2h-14a2,2 0 0,1 -2,-2v-8.5a1.5,1.5 0 0,1 1.5,-1.5z"),
                   ("linea", "M8.5,7.8v-1.8a2,2 0 0,1 2,-2h3a2,2 0 0,1 2,2v1.8M3.2,13h5.8M15,13h5.8"), ("linea", caja(9, 11.3, 6, 3.6, 1))],
    "close_tabs": [("ambos", caja(3.5, 3.5, 17, 17, 4.5)), ("linea", "M9.2,9.2l5.6,5.6M14.8,9.2l-5.6,5.6")],
    "close_incognito": [("ambos", "M6.8,9.5l1.2,-4.6a1.6,1.6 0 0,1 2,-1.1l2,0.6l2,-0.6a1.6,1.6 0 0,1 2,1.1l1.2,4.6z"), ("linea", "M3.5,9.5h17"),
                        ("linea", "M8.9,13.8l6.2,6.2M15.1,13.8l-6.2,6.2")],
    "select_tabs": [("ambos", caja(3.5, 3.5, 17, 17, 4.5)), ("linea", "M8,12.3l2.8,2.8l5.2,-5.8")],
    "exit": [("ambos", "M14,16.5v1.5a2.5,2.5 0 0,1 -2.5,2.5h-5.5a2.5,2.5 0 0,1 -2.5,-2.5v-12a2.5,2.5 0 0,1 2.5,-2.5h5.5a2.5,2.5 0 0,1 2.5,2.5v1.5"),
             ("linea", "M9,12h11.3M17,8.5l3.5,3.5l-3.5,3.5")],
    # Va en kiwi-menu-modo-noche.patch:
    "dark_theme": [("ambos", LUNA), ("linea", "M17.3,3.6v3.4M15.6,5.3h3.4")],
}

CABECERA = """<?xml version="1.0" encoding="utf-8"?>
<!--
Copyright 2026 The Chromium Authors
Use of this source code is governed by a BSD-style license that can be
found in the LICENSE file.
-->
<!-- Kiwi NXT: generated by marca/iconos_menu.py. The menu tints it. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
"""


def xml(partes):
    salida = CABECERA
    for tipo, trazo in partes:
        salida += f'    <path\n        android:pathData="{trazo}"'
        if tipo in ("suave", "ambos"):
            salida += f'\n        android:fillColor="@android:color/white"\n        android:fillAlpha="{SUAVE}"'
        elif tipo == "punto":
            salida += '\n        android:fillColor="@android:color/white"'
        if tipo in ("linea", "ambos"):
            salida += (f'\n        android:strokeColor="@android:color/white"\n        android:strokeWidth="{GROSOR}"'
                       '\n        android:strokeLineCap="round"\n        android:strokeLineJoin="round"')
        salida += "/>\n"
    return salida + "</vector>\n"


def svg(partes):
    salida = '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">'
    for tipo, trazo in partes:
        relleno = "none" if tipo == "linea" else "currentColor"
        alfa = SUAVE if tipo in ("suave", "ambos") else 1
        linea = f'stroke="currentColor" stroke-width="{GROSOR}"' if tipo in ("linea", "ambos") else ""
        salida += f'<path d="{trazo}" fill="{relleno}" fill-opacity="{alfa}" {linea}/>'
    return salida + "</svg>"


def vista():
    def panel(fondo, tinta):
        celdas = "".join(f"<div>{svg(p)}<p>{n}</p></div>" for n, p in ICONOS.items())
        return f'<section style="background:{fondo};color:{tinta}">{celdas}</section>'
    return ("<!doctype html><meta charset=utf-8><style>body{margin:0;font:11px sans-serif;width:900px}"
            "section{display:grid;grid-template-columns:repeat(9,1fr);gap:14px 4px;padding:20px}div{text-align:center}"
            "svg{width:48px;height:48px}p{margin:4px 0 0;opacity:.7}</style>"
            + panel("#ffffff", "#474747") + panel("#1f1f1f", "#c7c7c7"))


if __name__ == "__main__":
    if sys.argv[1:2] == ["vista"]:
        print(vista())
    elif sys.argv[1:2] == ["xml"] and len(sys.argv) == 3:
        for nombre, partes in ICONOS.items():
            with open(os.path.join(sys.argv[2], f"kiwi_menu_{nombre}.xml"), "w", encoding="utf-8") as f:
                f.write(xml(partes))
    else:
        sys.exit(__doc__)
