"""Formas de la marca Kiwi NXT como trazos cerrados (sin fuentes ni lineas), a partir de icono.py."""
import functools, math, os, sys
import pathops, uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(1, os.path.join(AQUI, "..", ".."))   # en el repositorio, icono.py esta en marca/
import icono as I
I.ajuste = functools.lru_cache(None)(I.ajuste)   # el ajuste es lento; se calcula una vez
TIPO = os.path.join(AQUI, "..", "09-tipografia")
VERDE, TURQUESA, AZUL, TINTA, BLANCO = I.VERDE, I.TURQUESA, I.AZUL, I.TINTA, "#FFFFFF"
PIZARRA = "#5F7B96"
ALFA_ARO = I.ARO["alfa"]


def de_svg(d, m=(1, 0, 0, 1, 0, 0)):
    p = pathops.Path()
    parse_path(d, TransformPen(p.getPen(), m))
    return p


def a_svg(p, m=(1, 0, 0, 1, 0, 0), dec=2):
    s = SVGPathPen(None, ntos=lambda v: f"{v:.{dec}f}".rstrip("0").rstrip("."))
    p.draw(TransformPen(s, m))
    return s.getCommands()


def _op(a, b, que):
    r = pathops.op(a, b, que)
    r.convertConicsToQuads(0.005)
    return r


def _kiwi():
    c, g = I.CUERPO, math.radians(I.CUERPO["giro"])
    co, se = math.cos(g), math.sin(g)
    giro = (co, se, -se, co, c["cx"] - co * c["cx"] + se * c["cy"], c["cy"] - se * c["cx"] - co * c["cy"])
    patas = de_svg(I.PATAS)
    patas.stroke(I.GROSOR_PATAS, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    patas.convertConicsToQuads(0.005)
    t = de_svg(I.elipse(c["cx"], c["cy"], c["rx"], c["ry"]), giro)
    for otra in (de_svg(I.CUELLO), de_svg(I.elipse(I.CABEZA[0], I.CABEZA[1], I.CABEZA[2], I.CABEZA[2])), de_svg(I.PICO), patas):
        t = _op(t, otra, pathops.PathOp.UNION)
    t = _op(t, de_svg(I.elipse(I.OJO[0], I.OJO[1], I.OJO[2], I.OJO[2])), pathops.PathOp.DIFFERENCE)
    a = I.ARO
    aro = _op(de_svg(I.elipse(a["cx"], a["cy"], a["r"] + a["grosor"] / 2, a["r"] + a["grosor"] / 2)),
              de_svg(I.elipse(a["cx"], a["cy"], a["r"] - a["grosor"] / 2, a["r"] - a["grosor"] / 2)), pathops.PathOp.DIFFERENCE)
    # El aro va detras: se le quita lo que tapa el kiwi (pero no lo que se ve por el ojo).
    return t, _op(aro, t, pathops.PathOp.DIFFERENCE)


KIWI, ARO = _kiwi()


def caja(*ps):
    b = [p.bounds for p in ps]
    return min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b)


def texto(t, peso, tam, x=0.0, y=0.0, tracking=0.0):
    """Texto con su kerning, ya convertido en trazos. Devuelve (Path, avance)."""
    ruta = os.path.join(TIPO, f"Poppins-{peso}.ttf")
    f = TTFont(ruta); gs = f.getGlyphSet(); orden = f.getGlyphOrder(); e = tam / f["head"].unitsPerEm
    fu = hb.Font(hb.Face(hb.Blob.from_file_path(ruta)))
    b = hb.Buffer(); b.add_str(t); b.guess_segment_properties(); hb.shape(fu, b)
    p = pathops.Path()
    for i, q in zip(b.glyph_infos, b.glyph_positions):
        gs[orden[i.codepoint]].draw(TransformPen(p.getPen(glyphSet=gs), (e, 0, 0, -e, x + q.x_offset * e, y)))
        x += q.x_advance * e + tracking
    p.simplify(fix_winding=True)
    p.convertConicsToQuads(0.005)
    return p, x


def degradado(idd, c, colores=(AZUL, TURQUESA, VERDE)):
    """Degradado a 135 grados sobre la caja c, igual que linear-gradient(135deg) de CSS."""
    x0, y0, x1, y1 = c; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; d = ((x1 - x0) + (y1 - y0)) / 4
    return (f'<linearGradient id="{idd}" gradientUnits="userSpaceOnUse" x1="{cx-d:.2f}" y1="{cy-d:.2f}" x2="{cx+d:.2f}" y2="{cy+d:.2f}">'
            f'<stop stop-color="{colores[0]}"/><stop offset="{I.MEDIO}" stop-color="{colores[1]}"/><stop offset="1" stop-color="{colores[2]}"/></linearGradient>')


def svg(cont, c, defs="", titulo="Kiwi NXT", margen=0):
    x, y, w, h = c[0] - margen, c[1] - margen, c[2] - c[0] + 2 * margen, c[3] - c[1] + 2 * margen
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x:.2f} {y:.2f} {w:.2f} {h:.2f}" width="{w:.2f}" height="{h:.2f}" role="img">'
            f'<title>{titulo}</title>{"<defs>"+defs+"</defs>" if defs else ""}{cont}</svg>\n')


def kiwi_en(alto, x, y, color, aro=True, ident="k"):
    """Kiwi suelto de `alto` unidades con su esquina en (x,y). -> (svg, defs, caja)"""
    c = caja(KIWI, ARO) if aro else KIWI.bounds
    e = alto / (c[3] - c[1]); m = (e, 0, 0, e, x - c[0] * e, y - c[1] * e)
    fin = (x, y, x + (c[2] - c[0]) * e, y + alto)
    defs = ""
    if color == "degradado":
        defs, color = degradado(ident, fin), f"url(#{ident})"
    s = f'<path fill="{color}" d="{a_svg(KIWI, m)}"/>'
    if aro:
        s = f'<path fill="{color}" fill-opacity="{ALFA_ARO}" d="{a_svg(ARO, m)}"/>' + s
    return s, defs, fin


def app_en(lado, x, y, ident="a", radio=16 / 72, aro=True, fondo=None, color=BLANCO):
    """Icono de la app (cuadrado redondeado) con la geometria oficial. -> (svg, defs, caja)"""
    k, tx, ty = I.ajuste(I.RADIO_COLOR); e = lado / 72
    px, py = I.CENTRO - tx, I.CENTRO - ty
    m = (e * k, 0, 0, e * k, x + e * (54 - 18 - px * k), y + e * (54 - 18 - py * k))
    # El degradado cubre el lienzo de 108, como en el telefono.
    g = degradado(ident, (x - 18 * e, y - 18 * e, x + 90 * e, y + 90 * e))
    s = f'<rect x="{x:.2f}" y="{y:.2f}" width="{lado:.2f}" height="{lado:.2f}" rx="{lado*radio:.2f}" fill="{fondo or f"url(#{ident})"}"/>'
    if aro:
        s += f'<path fill="{color}" fill-opacity="{ALFA_ARO}" d="{a_svg(ARO, m)}"/>'
    return s + f'<path fill="{color}" d="{a_svg(KIWI, m)}"/>', g, (x, y, x + lado, y + lado)


def nombre(tam, x, y, kiwi, nxt, browser=None, ident="n"):
    """'Kiwi NXT' con linea base en y; opcional 'Browser'. -> (svg, defs, caja)"""
    tr = -tam / 82
    a, x2 = texto("Kiwi ", "SemiBold", tam, x, y, tr)
    b, x3 = texto("NXT", "Bold", tam, x2, y, tr)
    defs = ""
    if nxt == "degradado":
        defs, nxt = degradado(ident, b.bounds), f"url(#{ident})"
    s = f'<path fill="{kiwi}" d="{a_svg(a)}"/><path fill="{nxt}" d="{a_svg(b)}"/>'; ps = [a, b]
    if browser:
        c, _ = texto("Browser", "Regular", tam * .55, x3 + tam * .25, y)
        s += f'<path fill="{browser}" d="{a_svg(c)}"/>'; ps.append(c)
    return s, defs, caja(*ps)


# version: (Kiwi, NXT, Browser, simbolo)   simbolo "app" = icono con fondo; si no, color del kiwi suelto
VERSIONES = {
    "color": (TINTA, "degradado", PIZARRA, "app"),
    "negativo": (BLANCO, "degradado", "#A9BCD0", "app"),
    "tinta": (TINTA,) * 4, "blanco": (BLANCO,) * 4, "negro": ("#000000",) * 4,
}


def isotipo(v, aro=True):
    col = {"color": "degradado", "tinta": TINTA, "blanco": BLANCO, "negro": "#000000"}[v]
    s, d, c = kiwi_en(400, 0, 0, col, aro)
    return svg(s, c, d, "Kiwi NXT, isotipo")


def logotipo(v):
    k, n, _, _ = VERSIONES[v]
    s, d, c = nombre(200, 0, 0, k, n)
    return svg(s, c, d, "Kiwi NXT, logotipo")


def imagotipo(v, forma):
    k, n, b, sim = VERSIONES[v]
    if forma in ("horizontal", "browser"):
        t, dt, ct = nombre(200, 0, 0, k, n, b if forma == "browser" else None)
        medio = -0.35 * 200      # mitad de la altura de las mayusculas
        alto = 300 if sim == "app" else 270
        s, ds, cs = (app_en(alto, 0, medio - alto / 2) if sim == "app" else kiwi_en(alto, 0, medio - alto / 2, sim, False))
        dx = cs[2] + 66 - ct[0]
        t, dt, ct = nombre(200, dx, 0, k, n, b if forma == "browser" else None)
    else:
        t, dt, ct = nombre(200, 0, 0, k, n)
        cx = (ct[0] + ct[2]) / 2; alto = 420 if sim == "app" else 400
        ancho = alto if sim == "app" else alto * (KIWI.bounds[2] - KIWI.bounds[0]) / (KIWI.bounds[3] - KIWI.bounds[1])
        y = ct[1] - 70 - alto
        s, ds, cs = (app_en(alto, cx - alto / 2, y) if sim == "app" else kiwi_en(alto, cx - ancho / 2, y, sim, False))
    c = (min(cs[0], ct[0]), min(cs[1], ct[1]), max(cs[2], ct[2]), max(cs[3], ct[3]))
    return svg(s + t, c, ds + dt, "Kiwi NXT")
