"""Genera todo el kit de marca de Kiwi NXT. Uso: python3 generar.py && node render.js
Necesita: pip install fonttools skia-pathops uharfbuzz   y Playwright (Node).
Las formas salen de icono.py, el mismo archivo que dibuja el icono del navegador."""
import json, os, pathlib, re
import formas as F, icono as I, iconos_menu as M

R = pathlib.Path(F.AQUI).parent
TMP = R / "fuente" / "_html"; TMP.mkdir(exist_ok=True)
VE, TQ, AZ, TI = F.VERDE, F.TURQUESA, F.AZUL, F.TINTA
trabajos = []        # lo que saca render.js


def escribir(rel, t):
    if rel.endswith(".svg"):   # ids propios por archivo: se pueden pegar varios SVG en la misma pagina
        t = re.sub(r'(id="|url\(#)(\w)(?=["\)])', lambda m: f"{m[1]}{pathlib.Path(rel).stem}-{m[2]}", t)
    p = R / rel; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(t, encoding="utf-8")


def png(svg_rel, png_rel, ancho=None, alto=None):
    trabajos.append(dict(svg=svg_rel, png=png_rel, ancho=ancho, alto=alto))


def logo(carpeta, nom, s, ancho):
    escribir(f"{carpeta}/svg/{nom}.svg", s)
    png(f"{carpeta}/svg/{nom}.svg", f"{carpeta}/png/{nom}.png", ancho)


# 1 a 3. Isotipo, logotipo, imagotipos
for v in ("color", "tinta", "blanco", "negro"):
    if v != "negro":
        logo("01-isotipo", f"kiwi-nxt-isotipo-{v}", F.isotipo(v), 1200)
    logo("01-isotipo", f"kiwi-nxt-isotipo-simple-{v}", F.isotipo(v, False), 1200)
for v in F.VERSIONES:
    logo("02-logotipo", f"kiwi-nxt-logotipo-{v}", F.logotipo(v), 2000)
    logo("03-imagotipo", f"kiwi-nxt-horizontal-{v}", F.imagotipo(v, "horizontal"), 2400)
    logo("03-imagotipo", f"kiwi-nxt-horizontal-browser-{v}", F.imagotipo(v, "browser"), 2400)
    logo("03-imagotipo", f"kiwi-nxt-vertical-{v}", F.imagotipo(v, "vertical"), 1600)

# 4. Icono de la app
C = "04-icono-app"
def app(radio, aro=True):
    s, d, c = F.app_en(512, 0, 0, radio=radio, aro=aro)
    return F.svg(s, c, d, "Kiwi NXT, icono")
for nom, radio in (("redondeado", 16 / 72), ("cuadrado", 0), ("circulo", .5)):
    escribir(f"{C}/svg/kiwi-nxt-icono-{nom}.svg", app(radio))
    for t in ((1024, 512, 192) if nom != "circulo" else (512,)):
        png(f"{C}/svg/kiwi-nxt-icono-{nom}.svg", f"{C}/png/kiwi-nxt-icono-{nom}-{t}.png", t)
escribir(f"{C}/svg/kiwi-nxt-favicon.svg", app(16 / 72, False))
for t in (16, 32, 48, 180):
    png(f"{C}/svg/kiwi-nxt-favicon.svg", f"{C}/favicon/favicon-{t}.png", t)
escribir(f"{C}/android/ic_launcher.xml", I.ic_launcher())
b = F.KIWI.bounds; e = 20 / max(b[2] - b[0], b[3] - b[1])
m = (e, 0, 0, e, 12 - e * (b[0] + b[2]) / 2, 12 - e * (b[1] + b[3]) / 2)
d = F.a_svg(F.KIWI, m, 3)
escribir(f"{C}/android/ic_notificacion.xml", f'''<?xml version="1.0" encoding="utf-8"?>
<!-- Kiwi NXT: silueta para la barra de estado. Android la pinta de un solo color. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp"
    android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="@android:color/white" android:pathData="{d}"/>
</vector>
''')
escribir(f"{C}/svg/kiwi-nxt-notificacion.svg", f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path fill="#fff" d="{d}"/></svg>\n')
png(f"{C}/svg/kiwi-nxt-notificacion.svg", f"{C}/png/kiwi-nxt-notificacion-96.png", 96)

# 5. Iconos del menu y de los pilares
NOMBRES = dict(new_tab="Nueva pestaña", incognito="Incógnito", incognito_window="Ventana incógnita", tab_group="Nuevo grupo", tab_groups="Grupos", tab_group_add="Agregar a grupo",
    tab_group_create="Crear grupo", new_window="Nueva ventana", move_window="Mover ventana", windows="Ventanas", history="Historial", delete_data="Borrar datos", home="Inicio",
    downloads="Descargas", bookmarks="Marcadores", recent_tabs="Recientes", extensions="Extensiones", zoom="Zoom", share="Compartir", save_share="Guardar",
    download_page="Guardar página", print="Imprimir", find="Buscar", translate="Traducir", reader="Lectura", open_with="Abrir con", add_to_home="Agregar a inicio",
    desktop_site="Sitio de PC", settings="Configuración", site_controls="Controles del sitio", customize="Personalizar", help="Ayuda", more_tools="Más herramientas",
    close_tabs="Cerrar pestañas", close_incognito="Cerrar incógnito", select_tabs="Seleccionar", exit="Salir", dark_theme="Tema oscuro")
assert set(NOMBRES) == set(M.ICONOS), set(NOMBRES) ^ set(M.ICONOS)
for viejo in (R / "05-iconos/menu").glob("*.svg"):   # los que ya no estan en iconos_menu.py
    viejo.unlink()
for n, partes in M.ICONOS.items():
    escribir(f"05-iconos/menu/{n}.svg", M.svg(partes).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" color="#10263F" ', 1) + "\n")
for n, d in I.ICONOS.items():
    escribir(f"05-iconos/pilares/{n}.svg", f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path fill="{TI}" d="{d}"/></svg>\n')

# 6. Patron
def mini(x, y, alto, aro):
    return F.kiwi_en(alto, x, y, TI, False)[0] if not aro else f'<circle cx="{x}" cy="{y}" r="{alto}" fill="none" stroke="{TI}" stroke-width="3"/>'
pat = mini(50, 55, 90, 0) + mini(210, 215, 90, 0) + mini(260, 100, 34, 1) + mini(100, 260, 34, 1)
def patron(fondo, color, op):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320"><rect width="320" height="320" fill="{fondo}"/>'
            f'<g opacity="{op}">{pat.replace(TI, color)}</g></svg>\n')
for n, a in (("claro", ("#F1F8FB", AZ, .16)), ("oscuro", (TI, TQ, .16))):
    escribir(f"07-fondos/svg/kiwi-nxt-patron-{n}.svg", patron(*a))
    png(f"07-fondos/svg/kiwi-nxt-patron-{n}.svg", f"07-fondos/png/kiwi-nxt-patron-{n}.png", 1280)

# 8. Colores
COL = [("azul", "Azul", AZ, "Viene de Kiwi Browser. Botones"), ("turquesa", "Turquesa", TQ, "Une los dos, brillos y detalles"), ("verde", "Verde Kiwi", VE, "Viene de Kiwi Browser (Dev)"),
       ("tinta", "Tinta", TI, "Títulos, siluetas y fondo oscuro"),
       ("blanco", "Blanco", "#FFFFFF", "Kiwi del icono y fondos"), ("nube", "Nube", "#F1F8FB", "Fondo claro"), ("menta", "Menta", "#E3F4F1", "Fondo claro con color"),
       ("grafito", "Grafito", "#2B3A4D", "Texto corrido"), ("pizarra", "Pizarra", "#5F7B96", "Texto secundario grande"), ("petroleo", "Petróleo", "#0E4A5C", "Texto de etiquetas"),
       ("error", "Error", "#C62828", "Rojo de los avisos del DevKit"), ("exito", "Éxito", "#2E7D32", "Verde de los avisos del DevKit")]
escribir("08-colores/colores.css", ":root {\n" + "".join(f"  --kn-{k}: {h};\n" for k, _, h, _ in COL) +
         f"  --kn-degradado: linear-gradient(135deg, {AZ}, {TQ} {I.MEDIO:.0%}, {VE});\n  --kn-aro: {I.ARO['alfa']};\n  --kn-radio-tarjeta: 22px;\n  --kn-radio-boton: 10px;\n  --kn-tipografia: Poppins, system-ui, sans-serif;\n}}\n")
escribir("08-colores/colores.json", json.dumps({k: dict(nombre=n, hex=h, uso=u) for k, n, h, u in COL}, ensure_ascii=False, indent=2) + "\n")
escribir("08-colores/colores-android.xml", '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n' + "".join(f'    <color name="kn_{k}">{h}</color>\n' for k, _, h, _ in COL) + "</resources>\n")
escribir("08-colores/kiwi-nxt.gpl", "GIMP Palette\nName: Kiwi NXT\nColumns: 3\n#\n" + "".join(f"{int(h[1:3],16):3d} {int(h[3:5],16):3d} {int(h[5:],16):3d}\t{n}\n" for _, n, h, _ in COL))

# ---- Paginas HTML (redes, fondos, manual) ----
FUENTE = "".join(f"@font-face{{font-family:Poppins;font-weight:{w};src:url(../../09-tipografia/Poppins-{n}.ttf)}}" for w, n in ((400, "Regular"), (500, "Medium"), (600, "SemiBold"), (700, "Bold")))
DEG = f"linear-gradient(135deg,{AZ},{TQ} {I.MEDIO:.0%},{VE})"
def pagina(nom, cuerpo, css=""):
    (TMP / f"{nom}.html").write_text(f'<!doctype html><html lang="es"><meta charset="utf-8"><title>Kiwi NXT: manual de marca</title><style>{FUENTE}*{{box-sizing:border-box}}body{{margin:0;font-family:Poppins;color:{TI}}}{css}</style>{cuerpo}', encoding="utf-8")
def aro(x, y, r, g, color, a=I.ARO["alfa"]):
    return f'<i style="position:absolute;left:{x-r}px;top:{y-r}px;width:{2*r}px;height:{2*r}px;border-radius:50%;border:{g}px solid {color};opacity:{a}"></i>'
def img(rel, estilo):
    return f'<img src="../../{rel}" style="{estilo}" alt="">'
ISO = "01-isotipo/svg/kiwi-nxt-isotipo-simple-{}.svg"
HOR = "03-imagotipo/svg/kiwi-nxt-horizontal-{}.svg"
VER = "03-imagotipo/svg/kiwi-nxt-vertical-{}.svg"
CLARO = "linear-gradient(135deg,#FFFFFF,#F1F8FB 55%,#E3F4F1)"
LEMA = I.TEXTOS["es"]["lema"]

def pieza(nom, w, h, fondo, cuerpo):
    pagina(nom, f'<div style="position:relative;width:{w}px;height:{h}px;overflow:hidden;background:{fondo}">{cuerpo}</div>')
    carpeta = "07-fondos/png" if nom.startswith("fondo") else "06-redes"
    trabajos.append(dict(html=nom, png=f"{carpeta}/kiwi-nxt-{nom}.png", ancho=w, alto=h))

def kiwi_aro(x, y, alto, color, caro):
    """Kiwi suelto con su aro a escala, para piezas grandes. (x,y) = esquina del kiwi."""
    b = F.KIWI.bounds; e = alto / (b[3] - b[1]); a = I.ARO
    return aro(x + (a["cx"] - b[0]) * e, y + (a["cy"] - b[1]) * e, (a["r"] + a["grosor"] / 2) * e, a["grosor"] * e, caro) + img(ISO.format(color), f"position:absolute;left:{x}px;top:{y}px;height:{alto}px")

pieza("avatar-1024", 1024, 1024, "none", img(f"{C}/svg/kiwi-nxt-icono-cuadrado.svg", "width:1024px;height:1024px;display:block"))
pieza("publicacion-1080x1080", 1080, 1080, DEG, kiwi_aro(250, 430, 700, "blanco", "#fff") +
      f'<div style="position:absolute;left:80px;top:178px;width:900px;font-weight:600;font-size:76px;line-height:1.12;letter-spacing:-1.5px;color:{TI}">Extensiones de Chrome en Android, sin recortes</div>' + img("02-logotipo/svg/kiwi-nxt-logotipo-tinta.svg", "position:absolute;left:80px;top:84px;height:50px"))
pieza("historia-1080x1920", 1080, 1920, TI, kiwi_aro(60, 850, 880, "color", TQ) +
      f'<div style="position:absolute;left:90px;top:270px;width:900px;color:#fff;font-weight:600;font-size:88px;line-height:1.12;letter-spacing:-1.5px">Extensiones de Chrome en Android, sin recortes</div>' + img("02-logotipo/svg/kiwi-nxt-logotipo-negativo.svg", "position:absolute;left:90px;top:150px;height:54px"))
pieza("portada-1500x500", 1500, 500, CLARO, kiwi_aro(840, 40, 560, "color", AZ) + img(HOR.format("color"), "position:absolute;left:90px;top:90px;height:130px") +
      f'<div style="position:absolute;left:90px;top:250px;font-size:27px;color:#2B3A4D">{LEMA}</div>')
pieza("destacado-play-1024x500", 1024, 500, DEG, kiwi_aro(474, 70, 480, "blanco", "#fff") + f'<div style="position:absolute;left:64px;top:140px;width:390px">' + img("02-logotipo/svg/kiwi-nxt-logotipo-tinta.svg", "height:62px;display:block") +
      f'<div style="margin-top:28px;font-size:30px;line-height:1.35;font-weight:500">{LEMA}</div></div>')
pieza("fondo-telefono-claro-1440x2960", 1440, 2960, "linear-gradient(160deg,#FFFFFF,#F1F8FB 45%,#CFEFEA)", kiwi_aro(90, 1560, 1150, "color", AZ))
pieza("fondo-telefono-oscuro-1440x2960", 1440, 2960, f"linear-gradient(160deg,{TI},#0B1A2C)", kiwi_aro(90, 1560, 1150, "color", TQ))
pieza("fondo-escritorio-2560x1440", 2560, 1440, DEG, kiwi_aro(1050, 330, 1300, "blanco", "#fff"))

# ---- Manual ----
def lum(h):
    v = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]; v = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]
def con(a, b):
    a, b = sorted((lum(a), lum(b)), reverse=True); return (a + .05) / (b + .05)
def rgb(h): return " ".join(str(int(h[i:i+2], 16)) for i in (1, 3, 5))
P = []
def pag(titulo, intro, cuerpo, clase=""):
    P.append(f'<section class="{clase}"><h2>{titulo}</h2>' + (f'<p class="intro">{intro}</p>' if intro else "") + f'<div class="c">{cuerpo}</div><footer><span>Kiwi NXT, manual de marca</span><span>{len(P)+1}</span></footer></section>')
def marco(rel, alto, fondo="#fff", pie="", extra=""):
    return f'<figure><div class="m {extra}" style="background:{fondo}">{img(rel, f"height:{alto}px")}</div>' + (f"<figcaption>{pie}</figcaption>" if pie else "") + "</figure>"

P.append(f'<section class="portada" style="background:{DEG}">{kiwi_aro(700, 180, 780, "blanco", "#fff")}<h1>Manual<br>de marca</h1>{img("02-logotipo/svg/kiwi-nxt-logotipo-tinta.svg", "position:absolute;left:90px;top:90px;height:58px")}<p>Logos, iconos y línea gráfica<br>Diciembre de 2026</p></section>')
pag("Qué dice la marca", "Kiwi NXT es un navegador para Android hecho para que las extensiones de Chrome funcionen en el teléfono como en la computadora.",
    f'<div class="dos"><div><h3>Lema</h3><p class="grande">{LEMA}</p><p>En inglés: Chrome extensions on Android, no compromises.</p></div><div><h3>Los tres pilares</h3><ol><li><b>Extensiones sin recortes.</b> MV2 y MV3, desde un .zip o un .crx.</li><li><b>Liviano.</b> Sin servicios de Google corriendo de fondo.</li><li><b>Protegido desde el inicio.</b> uBlock Origin ya viene instalado.</li></ol></div>'
    f'<div><h3>El símbolo</h3><p>Un kiwi de perfil con un halo: en este proyecto, Kiwi está canonizado. El aro también recuerda al globo del logo original.</p></div><div><h3>Los colores</h3><p>El degradado une a los dos Kiwi: el azul de Kiwi Browser, liviano para cualquier teléfono, y el verde de Kiwi Browser (Dev), para quien desarrolla y prueba.</p></div><div><h3>El nombre</h3><p>Se escribe <b>Kiwi NXT</b>: “Kiwi” con mayúscula inicial y “NXT” todo en mayúsculas. El nombre largo es Kiwi NXT Browser.</p></div></div>')
pag("Las piezas del logo", "Cada pieza tiene su momento. Si dudas, usa el imagotipo horizontal.",
    '<div class="g3">' + marco("01-isotipo/svg/kiwi-nxt-isotipo-color.svg", 170, pie="<b>Isotipo.</b> El kiwi solo, donde el nombre ya se lee cerca.") + marco("02-logotipo/svg/kiwi-nxt-logotipo-color.svg", 66, pie="<b>Logotipo.</b> El nombre solo, en encabezados y pies.") +
    marco(f"{C}/svg/kiwi-nxt-icono-redondeado.svg", 180, pie="<b>Icono de la app.</b> En el teléfono, tiendas y perfiles.") + marco(HOR.format("color"), 92, pie="<b>Imagotipo horizontal.</b> La versión principal.") +
    marco(VER.format("color"), 176, pie="<b>Imagotipo vertical.</b> Espacios cuadrados o centrados.") + marco("03-imagotipo/svg/kiwi-nxt-horizontal-browser-color.svg", 74, pie="<b>Con “Browser”.</b> Cuando aún no conocen el proyecto.") + '</div>')
# espacio: X = altura de la K
hs = F.imagotipo("color", "horizontal"); vb = [float(x) for x in re.search(r'viewBox="([^"]+)"', hs)[1].split()]
esc = 190 / vb[3]; capk = F.texto("K", "SemiBold", 200)[0].bounds; X = (capk[3] - capk[1]) * esc / 2
W = vb[2] * esc
X0 = f'<i class="x" style="width:{X:.1f}px;height:{X:.1f}px;'
pag("Espacio y tamaño mínimo", "X es la mitad de la altura de la K. Deja al menos una X libre por cada lado del logo.",
    f'<div class="esp"><div class="zona" style="padding:{X:.1f}px">{X0}left:0;top:50%;margin-top:-{X/2:.1f}px">X</i>{X0}right:0;top:50%;margin-top:-{X/2:.1f}px">X</i>{X0}top:0;left:50%;margin-left:-{X/2:.1f}px">X</i>{X0}bottom:0;left:50%;margin-left:-{X/2:.1f}px">X</i>{img(HOR.format("color"), f"height:190px;width:{W:.1f}px;display:block;outline:1.5px solid {AZ}")}</div></div>'
    '<div class="g4 min">' + "".join(f'<figure><div class="m bajo">{img(r, f"width:{a}px")}</div><figcaption><b>{t}</b><br>{x}</figcaption></figure>' for r, a, t, x in (
        (HOR.format("color"), 120, "Horizontal", "120 px o 30 mm de ancho"), (VER.format("color"), 72, "Vertical", "72 px o 18 mm de ancho"),
        ("01-isotipo/svg/kiwi-nxt-isotipo-color.svg", 48, "Isotipo con aro", "48 px o 12 mm de ancho"), (f"{C}/svg/kiwi-nxt-favicon.svg", 16, "Icono sin aro", "16 px. Bajo 48 px, siempre sin aro"))) + '</div>')
pag("Versiones de color", "A color siempre que se pueda. Las de una tinta son para sellos, grabados, bordado o fondos difíciles, y van sin aro.",
    '<div class="g3">' + marco(HOR.format("color"), 92, pie="<b>color</b>, sobre blanco o Nube") + marco(HOR.format("negativo"), 92, TI, "<b>negativo</b>, sobre Tinta o negro") + marco(HOR.format("blanco"), 92, AZ, "<b>blanco</b>, sobre azul o fotos oscuras") +
    marco(HOR.format("tinta"), 92, pie="<b>tinta</b>, una sola tinta sobre claro") + marco(HOR.format("negro"), 92, pie="<b>negro</b>, fax, sellos y láser") + marco(HOR.format("tinta"), 92, DEG, "<b>tinta</b>, sobre el degradado") + '</div>')
def mal(cont, pie, fondo="#fff"):
    return f'<figure><div class="m mal" style="background:{fondo}">{cont}</div><figcaption>{pie}</figcaption></figure>'
H = HOR.format("color")
pag("Lo que no se hace", "",
    '<div class="g3">' + mal(img(H, "height:84px;transform:scale(.8,1.9)"), "No lo estires ni lo aplastes.") + mal(img(H, "height:84px;filter:hue-rotate(150deg)"), "No le cambies los colores.") + mal(img(H, "height:84px;transform:rotate(-14deg)"), "No lo inclines.") +
    mal(img(H, "height:84px"), "No pongas la versión a color sobre fondos medios.", "#3F83B5") + mal(img("01-isotipo/svg/kiwi-nxt-isotipo-color.svg", "height:170px;transform:scaleX(-1)"), "No voltees el kiwi: siempre mira a la derecha.") +
    mal(img(H, "height:84px;filter:drop-shadow(0 0 1px #000) drop-shadow(8px 10px 5px #0009)"), "No agregues contornos ni sombras duras.") + '</div>')
def muestra(k, n, h, u, cl=""):
    t = "#fff" if con(h, "#fff" * 1 if False else "#FFFFFF") > 3.2 else TI
    return f'<div class="col {cl}" style="background:{h};color:{t}"><b>{n}</b><span>{h}<br>RGB {rgb(h)}</span><em>{u}</em></div>'
pares = [(TI, "#FFFFFF"), ("#2B3A4D", "#F1F8FB"), ("#0E4A5C", "#E3F4F1"), ("#FFFFFF", TI), (TI, TQ), ("#FFFFFF", AZ), ("#5F7B96", "#FFFFFF"), (AZ, "#FFFFFF"), ("#FFFFFF", TQ)]
def veredicto(r): return "Cualquier texto" if r >= 4.5 else "Solo títulos grandes" if r >= 3 else "No para texto"
pag("Colores", "", f'<div class="prim">{"".join(muestra(*c) for c in COL[:4])}<div class="col" style="background:{DEG}"><b>Degradado</b><span>Azul, Turquesa, Verde<br>135 grados, medio en {I.MEDIO*100:.0f}</span><em>Solo en ese sentido</em></div></div><div class="sec">{"".join(muestra(*c) for c in COL[4:])}</div>'
    f'<h3 style="margin:26px 0 12px">Qué texto se lee sobre qué fondo</h3><div class="pares">{"".join(f"<div><span style=background:{b};color:{a}>Aa</span><small><b>{con(a,b):.1f}:1</b><br>{veredicto(con(a,b))}</small></div>" for a, b in pares)}</div>', "densa")
pag("Tipografía", "Poppins para todo lo que lleva la marca. Es gratis, con licencia abierta (OFL), y viene en el kit. Dentro del navegador se usa la fuente del sistema.",
    f'<div class="tipo"><div class="aa">Aa</div><div><p style="font-weight:600;font-size:64px;letter-spacing:-1px;line-height:1.1">Título, SemiBold 600</p><p style="font-weight:500;font-size:36px">Subtítulo, Medium 500</p><p style="font-size:26px;color:#2B3A4D;line-height:1.5">Texto corrido, Regular 400, con interlínea de 1.45. ABCDEFGHIJKLMNÑOPQRSTUVWXYZ abcdefghijklmnñopqrstuvwxyz 0123456789 áéíóúü ¿? ¡!</p><p style="font-weight:700;font-size:30px">Bold 700 se guarda para “NXT” y cifras.</p></div></div>'
    '<div class="g3 notas"><p><b>Títulos</b> con el espaciado un poco cerrado, cerca de −1 %.</p><p><b>Alineación</b> a la izquierda. Centrado solo con el imagotipo vertical.</p><p><b>Mayúsculas</b> solo en NXT y en siglas como MV3.</p></div>')
P.append(f'<section><h2>Línea gráfica</h2><p class="intro">Cuatro recursos bastan para que una pieza se sienta de Kiwi NXT.</p><div class="c g4 lg">'
    f'<figure><div class="m rec" style="background:{DEG}">{kiwi_aro(-80, 120, 330, "blanco", "#fff")}</div><figcaption><b>Kiwi grande y cortado.</b> Puede salirse por abajo o por la izquierda. La cabeza y el pico van completos.</figcaption></figure>'
    f'<figure><div class="m rec" style="background:{TI}">{aro(250, 130, 190, 15, TQ)}</div><figcaption><b>El aro.</b> Uno por pieza, fino (8 % de su radio) y al 40 % de opacidad.</figcaption></figure>'
    f'<figure><div class="m rec" style="background:{CLARO}"><div class="tj"><div class="ic">{img("05-iconos/pilares/extension.svg", "width:30px;filter:brightness(0) invert(1)")}</div><b>Extensiones</b><p>Tarjeta blanca, esquinas de 22 px.</p><span>MV2 y MV3</span></div></div><figcaption><b>Tarjetas y etiquetas.</b> Icono blanco sobre degradado, sombra suave de Tinta.</figcaption></figure>'
    f'<figure><div class="m rec" style="background:url(../../07-fondos/svg/kiwi-nxt-patron-claro.svg) 0 0/190px"></div><figcaption><b>Patrón.</b> Para fondos, empaques o stickers. Nunca detrás de texto.</figcaption></figure>'
    f'</div><footer><span>Kiwi NXT, manual de marca</span><span>{len(P)+1}</span></footer></section>')
P.append("")  # se llena abajo
def masc(m, nom, tema=None):
    k, tx, ty = I.ajuste(I.RADIO_MONO if tema else I.RADIO_COLOR); px, py = 54 - tx, 54 - ty; mm = (k, 0, 0, k, 54 - px * k, 54 - py * k); i = f"mk{len(nom)}{m}{'t' if tema else ''}"
    fondo, tin = tema or (f"url(#g{i})", "#fff")
    return (f'<figure><svg viewBox="18 18 72 72" width="176" height="176"><defs>{F.degradado("g"+i,(0,0,108,108))}<clipPath id="{i}">{I.MASCARAS[m]}</clipPath></defs><g clip-path="url(#{i})"><rect width="108" height="108" fill="{fondo}"/><path fill="{tin}" fill-opacity="{I.ARO["alfa"]}" d="{F.a_svg(F.ARO,mm)}"/><path fill="{tin}" d="{F.a_svg(F.KIWI,mm)}"/></g></svg><figcaption>{nom}</figcaption></figure>')
P.pop()
pag("Icono de la app", "Android recorta el icono según el teléfono. El kiwi y su aro caben siempre en la zona segura, así que ninguna forma los corta.",
    '<div class="masc">' + masc("circulo", "Pixel") + masc("squircle", "Samsung One UI") + masc("cuadrado", "Xiaomi HyperOS") + masc("gota", "Otros launchers") + masc("circulo", "Con tema, claro", ("#D9E4F7", "#1F3A63")) + masc("circulo", "Con tema, noche", ("#2A3240", "#B7CCF0")) + '</div>'
    f'<div class="g3 peq"><figure><div class="m bajo" style="gap:26px">{"".join(img(f"{C}/svg/kiwi-nxt-favicon.svg", f"width:{t}px") for t in (48, 32, 16))}</div><figcaption><b>Favicon.</b> 48, 32 y 16 px, sin aro.</figcaption></figure><figure><div class="m bajo" style="background:{TI};gap:18px;color:#fff;font-size:22px">12:40 {img(f"{C}/svg/kiwi-nxt-notificacion.svg", "width:28px")}</div><figcaption><b>Notificación.</b> Silueta blanca para la barra de estado.</figcaption></figure><figure><div class="m bajo">{img(f"{C}/svg/kiwi-nxt-icono-cuadrado.svg", "width:110px")}</div><figcaption><b>Cuadrado completo.</b> Para tiendas y perfiles que recortan solos.</figcaption></figure></div>')
pag("Iconos del menú", f"{len(M.ICONOS)} iconos en una cuadrícula de 24. Línea redonda de 1.7 y relleno de la misma tinta al 22 %. Toman el color del tema, nunca llevan degradado.",
    '<div class="menu">' + "".join(f'<div>{M.svg(M.ICONOS[n])}<span>{t}</span></div>' for n, t in NOMBRES.items()) + '</div>', "densa")
RD = "06-redes/kiwi-nxt-{}.png"
def ap(rel, h, pie): return f'<figure>{img(rel, f"height:{h}px;border-radius:14px;display:block")}<figcaption>{pie}</figcaption></figure>'
pag("Aplicaciones", "Piezas listas para subir, incluidas en el kit.",
    '<div class="apl">' + ap(RD.format("historia-1080x1920"), 560, "Historia") + ap("07-fondos/png/kiwi-nxt-fondo-telefono-claro-1440x2960.png", 560, "Fondo de teléfono") +
    '<div class="pila"><div>' + ap(RD.format("portada-1500x500"), 238, "Portada de perfil") + '</div><div class="fila">' + ap(RD.format("publicacion-1080x1080"), 240, "Publicación") + ap(RD.format("destacado-play-1024x500"), 240, "Imagen destacada") + '</div></div></div>', "densa")
pag("Qué archivo usar", "", '<table>' + "".join(f"<tr><td>{a}</td><td><b>{b}</b></td></tr>" for a, b in (
    ("Encabezado de una web o un README", "03-imagotipo: horizontal-color o negativo"), ("Foto de perfil", "06-redes: avatar-1024"), ("Icono en una tienda", "04-icono-app: cuadrado-512 o 1024"),
    ("Icono de una pestaña web", "04-icono-app/favicon: favicon.ico"), ("Camiseta, sello o grabado", "Versión tinta, blanco o negro, en SVG"), ("Imprenta grande", "SVG a color, y pide una prueba de color antes"),
    ("Interfaz del navegador", "05-iconos/menu, en SVG"), ("Código (CSS, Android, GIMP)", "08-colores"))) + '</table><p class="fin">SVG para todo lo que se imprime o se agranda: las letras ya son trazos, no hace falta instalar la fuente. PNG con fondo transparente para lo demás.<br>El nombre y el logo identifican al proyecto oficial. Los forks usan los suyos.</p>')
CSS = f"""@page{{size:1600px 900px;margin:0}}section{{position:relative;width:1600px;height:900px;overflow:hidden;padding:70px 90px;background:#F6FAFC;break-after:page}}section:last-child{{break-after:auto}}
h1{{position:absolute;left:90px;bottom:200px;margin:0;font-size:120px;line-height:1.02;letter-spacing:-3px;font-weight:600}}.portada p{{position:absolute;left:90px;bottom:66px;margin:0;font-size:26px;line-height:1.5;font-weight:500}}
h2{{margin:0;font-size:52px;font-weight:600;letter-spacing:-1px;line-height:1.15}}h3{{margin:0 0 10px;font-size:26px;font-weight:600}}.intro{{margin:12px 0 0;font-size:23px;line-height:1.45;color:#2B3A4D;max-width:1180px}}.c{{margin-top:34px}}.densa .c{{margin-top:24px}}
footer{{position:absolute;left:90px;right:90px;bottom:30px;display:flex;justify-content:space-between;font-size:16px;color:#5F7B96}}
figure{{margin:0}}figcaption{{margin-top:12px;font-size:18px;line-height:1.4;color:#2B3A4D}}figcaption b{{color:{TI};font-weight:600}}
.g3{{display:grid;grid-template-columns:repeat(3,1fr);gap:26px 30px}}.g4{{display:grid;grid-template-columns:repeat(4,1fr);gap:26px}}
.m{{height:234px;border-radius:22px;border:1px solid rgba(16,38,63,.1);display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;background:#fff}}.bajo{{height:150px}}
.mal::after{{content:"";position:absolute;left:18px;top:18px;width:30px;height:30px;border-radius:50%;background:#C62828 linear-gradient(#fff,#fff) center/16px 4px no-repeat;transform:rotate(45deg)}}
.dos{{display:grid;grid-template-columns:1fr 1fr;gap:24px 80px;font-size:21.5px;line-height:1.45;color:#2B3A4D}}.dos h3{{color:{TI}}}.dos p{{margin:0 0 10px}}.dos .grande{{font-size:42px;font-weight:600;line-height:1.2;color:{TI};letter-spacing:-.5px}}ol{{margin:0;padding-left:28px}}li{{margin-bottom:8px}}
.esp{{display:flex;justify-content:center;margin-bottom:34px}}.zona{{position:relative;background:#E3F4F1;border:1.5px dashed {AZ}}}.zona img{{background:#fff}}.x{{position:absolute;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:600;font-size:20px;background:rgba(47,127,214,.18);color:{TI}}}
.prim{{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}}.sec{{display:grid;grid-template-columns:repeat(8,1fr);gap:12px;margin-top:16px}}.col{{border-radius:22px;padding:20px;height:226px;display:flex;flex-direction:column;border:1px solid rgba(16,38,63,.1);font-size:18px;line-height:1.4}}.col b{{font-size:26px;font-weight:600}}.col em{{font-style:normal;margin-top:auto}}.sec .col{{height:204px;padding:15px;font-size:15.5px;border-radius:16px}}.sec .col b{{font-size:20px}}
.pares{{display:grid;grid-template-columns:repeat(9,1fr);gap:12px}}.pares span{{display:flex;align-items:center;justify-content:center;height:62px;border-radius:12px;font-size:28px;font-weight:600;border:1px solid rgba(16,38,63,.12)}}.pares small{{display:block;margin-top:7px;font-size:15.5px;line-height:1.35;color:#2B3A4D}}
.tipo{{display:grid;grid-template-columns:400px 1fr;gap:50px;align-items:center}}.aa{{font-size:290px;font-weight:600;letter-spacing:-10px;line-height:1.1}}.tipo p{{margin:0 0 14px}}.notas{{margin-top:26px;font-size:21px;line-height:1.45}}.notas p{{margin:0}}
.lg .m{{height:420px}}.lg .rec{{display:block}}.lg figcaption{{font-size:20px}}.tj{{position:absolute;left:36px;top:70px;right:36px;background:#fff;border-radius:22px;padding:26px;box-shadow:0 14px 34px rgba(16,38,63,.1);font-size:19px;line-height:1.45;border:1px solid rgba(16,38,63,.08)}}.tj b{{font-size:24px;font-weight:600}}.tj p{{margin:8px 0 16px}}.tj span{{font-size:16px;color:#0E4A5C;background:#DDF6F2;border:1px solid #BFD6F0;border-radius:99px;padding:5px 13px}}.ic{{width:58px;height:58px;border-radius:16px;background:{DEG};display:flex;align-items:center;justify-content:center;margin-bottom:16px}}
.masc{{display:flex;justify-content:space-between;text-align:center;margin-bottom:34px}}
.menu{{display:grid;grid-template-columns:repeat(10,1fr);gap:28px 8px;text-align:center}}.menu svg{{width:62px;height:62px}}.menu span{{display:block;font-size:16px;margin-top:6px;color:#2B3A4D}}
.apl{{display:flex;gap:30px;align-items:flex-start}}.pila{{display:flex;flex-direction:column;gap:14px}}.fila{{display:flex;gap:22px}}.pila img{{max-width:none}}.apl figcaption{{margin-top:8px}}
table{{border-collapse:collapse;width:100%;font-size:24px}}td{{padding:14px 0;border-bottom:1px solid rgba(16,38,63,.14)}}td b{{font-weight:600}}.fin{{font-size:21px;line-height:1.5;color:#2B3A4D;margin:26px 0 0}}"""
pagina("manual", "".join(P), CSS)
(TMP / "trabajos.json").write_text(json.dumps(trabajos))
print(len(trabajos), "imagenes,", len(P), "paginas")
