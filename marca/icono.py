"""Logo de Kiwi NXT: una sola geometria para todo (vectores de Android, SVG y vistas previas).

El kiwi se ajusta solo para quedar DENTRO de la zona segura de los iconos adaptables
(circulo de radio 33 en el lienzo de 108x108): asi ninguna mascara lo corta, sea el
circulo de Material You, el squircle de One UI, el cuadrado redondeado de MIUI/HyperOS
o la gota de otros launchers. La capa monocroma (iconos con tema de Android 13+ y
One UI 6+) va un poco mas chica, como piden los iconos con tema.

Uso:
  python3 marca/icono.py medidas            # cuanto ocupa el kiwi (debe ser < 33)
  python3 marca/icono.py ic_launcher        # XML completo para el parche de marca
  python3 marca/icono.py svg                # icono completo en SVG (marca/kiwi-nxt-icono.svg)
  python3 marca/icono.py svg-mono           # silueta monocroma en SVG
  python3 marca/icono.py vista              # HTML: el icono en cada mascara y tema
Los PNG se sacan de ahi con marca/renderizar.js. El banner, la vista para redes, los pilares y las
capturas del README los hace marca/repositorio.js con el kit de marca.
"""
import math
import pathlib
import sys

VP = 108                      # lienzo de un icono adaptable de Android (dp)
CENTRO = 54
ZONA_SEGURA = 33              # todo launcher muestra al menos este circulo
RADIO_COLOR = 32.0            # el kiwi (con su aro) llega hasta aqui: margen de 1 a la zona segura
RADIO_MONO = 26.0             # la silueta de los iconos con tema, mas chica
# El degradado junta los dos Kiwi: el azul de Kiwi Browser y el verde de Kiwi Browser (Dev),
# unidos por el turquesa.
VERDE, TURQUESA, AZUL = "#76DB93", "#38BDB8", "#2F7FD6"
MEDIO = 0.6                   # donde va el turquesa: mas de 0.5 deja mas azul
TINTA = "#10263F"             # texto y silueta oscura

# --- Dibujo del kiwi (el mismo de siempre), en coordenadas del lienzo de 108 ---
CUERPO = dict(cx=47, cy=58, rx=21, ry=16.5, giro=-14)
CABEZA = (65, 43.5, 8)
OJO = (67.3, 41.6, 2.0)
CUELLO = "M56.5,47C59.5,44.2 63.5,45.2 66.8,49.4L68.6,50.6C65.2,54.2 62,56.6 59,58.2L52.6,51.2z"
PICO = "M71,45.2Q78.5,50.5 81.2,68.8Q76.2,54.5 69.6,49.4z"
PATAS = "M41.5,72L39.6,81M39.6,81L35.8,82.6M39.6,81L43.2,82.6M50.5,73.2L50.8,82.2M50.8,82.2L47.2,83.8M50.8,82.2L54.4,83.8"
GROSOR_PATAS = 2.2
# Aro (halo) alrededor de la cabeza y el cuello, en referencia al globo terraqueo
# del logo original de Kiwi Browser. Fino y translucido; va detras del kiwi (asoma por
# encima, al frente y detras de la cabeza).
ARO = dict(cx=62.6, cy=46.2, r=13.2, grosor=1.1, alfa=0.4)


def elipse(cx, cy, rx, ry):
    return f"M{cx - rx:.2f},{cy:.2f}a{rx},{ry} 0 1,0 {2 * rx},0a{rx},{ry} 0 1,0 {-2 * rx},0z"


def puntos_del_kiwi():
    """Puntos del borde del dibujo (con el grosor de las patas) para medirlo."""
    pts = []
    g = math.radians(CUERPO["giro"])
    for i in range(720):
        t = i / 720 * 2 * math.pi
        x0, y0 = CUERPO["rx"] * math.cos(t), CUERPO["ry"] * math.sin(t)
        pts.append((CUERPO["cx"] + x0 * math.cos(g) - y0 * math.sin(g), CUERPO["cy"] + x0 * math.sin(g) + y0 * math.cos(g)))
        pts.append((CABEZA[0] + CABEZA[2] * math.cos(t), CABEZA[1] + CABEZA[2] * math.sin(t)))
    pts += [(81.2, 68.8), (78.5, 50.5), (71, 45.2)]
    ra = ARO["r"] + ARO["grosor"] / 2
    pts += [(ARO["cx"] + ra * math.cos(a / 90 * math.pi), ARO["cy"] + ra * math.sin(a / 90 * math.pi)) for a in range(180)]
    r = GROSOR_PATAS / 2
    for x, y in [(39.6, 81), (35.8, 82.6), (43.2, 82.6), (50.8, 82.2), (47.2, 83.8), (54.4, 83.8), (41.5, 72), (50.5, 73.2)]:
        pts += [(x + r * math.cos(a / 8 * math.pi), y + r * math.sin(a / 8 * math.pi)) for a in range(16)]
    return pts


def ajuste(radio):
    """Escala y desplazamiento que dejan todo el kiwi dentro de `radio` alrededor del centro."""
    pts = puntos_del_kiwi()
    # Centro del circulo minimo (aproximado buscando en una rejilla fina).
    mejor = None
    for i in range(-80, 81):
        for j in range(-80, 81):
            cx, cy = 54 + i * 0.1, 56 + j * 0.1
            rmax = max(math.hypot(x - cx, y - cy) for x, y in pts[::6])
            if mejor is None or rmax < mejor[0]:
                mejor = (rmax, cx, cy)
    rmax, cx, cy = mejor
    rmax = max(math.hypot(x - cx, y - cy) for x, y in pts)
    escala = radio / rmax
    return escala, CENTRO - cx, CENTRO - cy   # escala alrededor de (cx,cy) y luego llevar al centro


def medidas():
    for nombre, radio in (("color", RADIO_COLOR), ("monocromo", RADIO_MONO)):
        s, tx, ty = ajuste(radio)
        pts = [transformar(p, s, tx, ty) for p in puntos_del_kiwi()]
        r = max(math.hypot(x - CENTRO, y - CENTRO) for x, y in pts)
        print(f"{nombre:9s} escala {s:.3f}  llega a {r:.1f} del centro (zona segura {ZONA_SEGURA})")
    pts = puntos_del_kiwi()
    print(f"antes     llegaba a {max(math.hypot(x - CENTRO, y - CENTRO) for x, y in pts):.1f}")


def transformar(p, s, tx, ty):
    # Igual que el grupo de Android: escalar alrededor del pivote (centro - desplazamiento) y trasladar.
    px, py = CENTRO - tx, CENTRO - ty
    return (px + (p[0] - px) * s + tx, py + (p[1] - py) * s + ty)


# --- Salidas ---
def xml_kiwi(color, radio, sangria):
    s, tx, ty = ajuste(radio)
    i = sangria
    cuerpo = elipse(CUERPO["cx"], CUERPO["cy"], CUERPO["rx"], CUERPO["ry"])
    cabeza = elipse(CABEZA[0], CABEZA[1], CABEZA[2], CABEZA[2]) + elipse(OJO[0], OJO[1], OJO[2], OJO[2])
    return "\n".join([
        f'{i}<vector android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">',
        f'{i}    <group android:pivotX="{CENTRO - tx:.3f}" android:pivotY="{CENTRO - ty:.3f}" android:scaleX="{s:.4f}" android:scaleY="{s:.4f}" android:translateX="{tx:.3f}" android:translateY="{ty:.3f}">',
        f'{i}        <path android:pathData="{elipse(ARO["cx"], ARO["cy"], ARO["r"], ARO["r"])}" android:strokeColor="{color}" android:strokeAlpha="{ARO["alfa"]}" android:strokeWidth="{ARO["grosor"]}"/>',
        f'{i}        <group android:rotation="{CUERPO["giro"]}" android:pivotX="{CUERPO["cx"]}" android:pivotY="{CUERPO["cy"]}">',
        f'{i}            <path android:pathData="{cuerpo}" android:fillColor="{color}"/>',
        f'{i}        </group>',
        f'{i}        <path android:pathData="{CUELLO}" android:fillColor="{color}"/>',
        f'{i}        <path android:pathData="{cabeza}" android:fillColor="{color}" android:fillType="evenOdd"/>',
        f'{i}        <path android:pathData="{PICO}" android:fillColor="{color}"/>',
        f'{i}        <path android:pathData="{PATAS}" android:strokeColor="{color}" android:strokeWidth="{GROSOR_PATAS}" android:strokeLineCap="round" android:strokeLineJoin="round"/>',
        f'{i}    </group>',
        f'{i}</vector>',
    ])


def ic_launcher():
    """Archivo completo res_base/drawable/ic_launcher.xml (y ic_launcher_round.xml)."""
    return f'''<?xml version="1.0" encoding="utf-8"?>
<!--
Copyright 2018 The Chromium Authors
Use of this source code is governed by a BSD-style license that can be
found in the LICENSE file.
-->

<!-- Kiwi NXT: icono propio (kiwi blanco sobre degradado azul-turquesa-verde) en vector.
     Generado por marca/icono.py: el kiwi queda dentro de la zona segura (radio 33),
     asi ninguna mascara lo corta (Material You, One UI, MIUI/HyperOS...).
     La capa monocroma es para los iconos con tema (Android 13+, One UI 6+). -->
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt">
    <background>
        <aapt:attr name="android:drawable">
            <shape android:shape="rectangle">
                <gradient
                    android:angle="315"
                    android:startColor="#FF{AZUL[1:]}"
                    android:centerColor="#FF{TURQUESA[1:]}"
                    android:centerX="{MEDIO}"
                    android:endColor="#FF{VERDE[1:]}"/>
            </shape>
        </aapt:attr>
    </background>
    <foreground>
        <aapt:attr name="android:drawable">
{xml_kiwi("#FFFFFF", RADIO_COLOR, "            ")}
        </aapt:attr>
    </foreground>
    <monochrome>
        <aapt:attr name="android:drawable">
{xml_kiwi("#000000", RADIO_MONO, "            ")}
        </aapt:attr>
    </monochrome>
</adaptive-icon>
'''


def svg_kiwi(color, radio):
    s, tx, ty = ajuste(radio)
    px, py = CENTRO - tx, CENTRO - ty
    cuerpo = elipse(CUERPO["cx"], CUERPO["cy"], CUERPO["rx"], CUERPO["ry"])
    cabeza = elipse(CABEZA[0], CABEZA[1], CABEZA[2], CABEZA[2]) + elipse(OJO[0], OJO[1], OJO[2], OJO[2])
    return (f'<g transform="translate({tx + px:.3f} {ty + py:.3f}) scale({s:.4f}) translate({-px:.3f} {-py:.3f})">'
            f'<circle cx="{ARO["cx"]}" cy="{ARO["cy"]}" r="{ARO["r"]}" fill="none" stroke="{color}" stroke-opacity="{ARO["alfa"]}" stroke-width="{ARO["grosor"]}"/>'
            f'<path d="{cuerpo}" fill="{color}" transform="rotate({CUERPO["giro"]} {CUERPO["cx"]} {CUERPO["cy"]})"/>'
            f'<path d="{CUELLO}" fill="{color}"/>'
            f'<path d="{cabeza}" fill="{color}" fill-rule="evenodd"/>'
            f'<path d="{PICO}" fill="{color}"/>'
            f'<path d="{PATAS}" fill="none" stroke="{color}" stroke-width="{GROSOR_PATAS}" stroke-linecap="round" stroke-linejoin="round"/>'
            '</g>')


DEGRADADO = (f'<linearGradient id="kiwiG" x1="0" y1="0" x2="1" y2="1">'
             f'<stop offset="0" stop-color="{AZUL}"/><stop offset="{MEDIO}" stop-color="{TURQUESA}"/><stop offset="1" stop-color="{VERDE}"/></linearGradient>')


def svg_icono(redondeo=24):
    """Icono completo (fondo + kiwi), cuadrado redondeado: para README, tiendas y redes."""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72" width="512" height="512">'
            f'<defs>{DEGRADADO}<clipPath id="kiwiC"><rect x="18" y="18" width="72" height="72" rx="{redondeo * 72 / 108:.2f}"/></clipPath></defs>'
            f'<g clip-path="url(#kiwiC)"><rect width="108" height="108" fill="url(#kiwiG)"/>{svg_kiwi("#FFFFFF", RADIO_COLOR)}</g></svg>')


def svg_mono():
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72" width="512" height="512">'
            f'{svg_kiwi(TINTA, RADIO_COLOR)}</svg>')


MASCARAS = {
    "circulo": '<circle cx="54" cy="54" r="36"/>',
    "squircle": '<path d="M54,18C84,18 90,24 90,54C90,84 84,90 54,90C24,90 18,84 18,54C18,24 24,18 54,18z"/>',
    "cuadrado": '<rect x="18" y="18" width="72" height="72" rx="17"/>',
    "gota": '<path d="M54,18H90V54A36,36 0 1,1 54,18z"/>',
    "zona": '<circle cx="54" cy="54" r="33"/>',
}


def tesela(mascara, etiqueta, tema=None, guia=False):
    """Un icono como lo pinta el launcher: color, o tema (fondo + silueta)."""
    if tema:
        fondo = f'<rect width="108" height="108" fill="{tema[0]}"/>'
        kiwi = svg_kiwi(tema[1], RADIO_MONO)
    else:
        fondo = '<rect width="108" height="108" fill="url(#kiwiG)"/>'
        kiwi = svg_kiwi("#FFFFFF", RADIO_COLOR)
    extra = ('<circle cx="54" cy="54" r="33" fill="none" stroke="#E53935" stroke-width="0.7" stroke-dasharray="2 1.4"/>' if guia else '')
    idm = f"m{mascara}{abs(hash((etiqueta, str(tema)))) % 100000}"
    return (f'<figure><svg viewBox="18 18 72 72" width="190" height="190"><defs>{DEGRADADO}<clipPath id="{idm}">{MASCARAS[mascara]}</clipPath></defs>'
            f'<g clip-path="url(#{idm})">{fondo}{kiwi}</g>{extra}</svg><figcaption>{etiqueta}</figcaption></figure>')


POPPINS = (pathlib.Path(__file__).resolve().parent / "kit/09-tipografia").as_uri() + "/Poppins-{}.ttf"


def html(cuerpo, ancho, alto, fondo="#F3F5F8"):
    return ('<!DOCTYPE html><html><head><meta charset="utf-8"><style>'
            f'@font-face{{font-family:Poppins;src:url({POPPINS.format("Regular")})}}@font-face{{font-family:Poppins;font-weight:600;src:url({POPPINS.format("SemiBold")})}}'
            f'html,body{{margin:0}}body{{width:{ancho}px;height:{alto}px;background:{fondo};font-family:Poppins,sans-serif;overflow:hidden}}'
            'figure{margin:0;text-align:center}figcaption{margin-top:10px;color:#2B3A4D;font-size:15px;line-height:1.3}</style></head>'
            f'<body>{cuerpo}</body></html>')


def vista():
    claro = ("#D9E4F7", "#1F3A63")       # Material You claro
    oscuro = ("#2A3240", "#B7CCF0")      # Material You oscuro
    oneui = ("#E9EEF8", "#3A5A96")       # One UI con tema
    filas = [
        ("Con color", [tesela("circulo", "Círculo<br>Material You / Pixel"), tesela("squircle", "Squircle<br>One UI (Samsung)"),
                       tesela("cuadrado", "Cuadrado redondeado<br>MIUI / HyperOS"), tesela("gota", "Gota<br>otros launchers"),
                       tesela("zona", "Zona segura<br>(lo mínimo visible)", guia=True)]),
        ("Con tema", [tesela("circulo", "Material You claro<br>Android 13+", claro), tesela("circulo", "Material You oscuro<br>Android 13+", oscuro),
                      tesela("squircle", "One UI 6+<br>iconos con tema", oneui), tesela("cuadrado", "HyperOS<br>con tema", ("#EEF0F4", "#2B3A4D"))]),
    ]
    partes = []
    for titulo, teselas in filas:
        partes.append(f'<h2 style="margin:0 0 14px;font:600 20px Poppins;color:{TINTA}">{titulo}</h2>'
                      f'<div style="display:flex;gap:26px;margin-bottom:26px">{"".join(teselas)}</div>')
    return html('<div style="padding:28px 32px">' + "".join(partes) + "</div>", 1180, 640)


TEXTOS = {
    "es": {"lema": "Extensiones de Chrome en Android, sin recortes"},
    "en": {"lema": "Chrome extensions on Android, no compromises"},
}

# Iconos de los pilares: trazos de Material Icons (Google, licencia Apache 2.0), en un cuadro de 24.
ICONOS = {
    "extension": "M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 "
                 "2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 "
                 "2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z",
    "hoja": "M6.05 8.05c-2.73 2.73-2.73 7.15-.02 9.88 1.47-3.4 4.09-6.24 7.36-7.93-2.77 2.34-4.71 5.61-5.39 "
            "9.32 2.6 1.23 5.8.78 7.95-1.37C19.43 14.47 20 4 20 4S9.53 4.57 6.05 8.05z",
    "escudo": "M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z",
}


if __name__ == "__main__":
    que = sys.argv[1] if len(sys.argv) > 1 else "medidas"
    if que == "medidas":
        medidas()
    elif que == "ic_launcher":
        print(ic_launcher(), end="")
    elif que == "svg":
        print(svg_icono())
    elif que == "svg-mono":
        print(svg_mono())
    elif que == "vista":
        print(vista())
    else:
        sys.exit("No conozco: " + que)
