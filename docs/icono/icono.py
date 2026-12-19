"""Kiwi Next icon: one geometry, three outputs (Android vector XML, SVG preview, monochrome).

Uso: python3 docs/icono/icono.py html > vista.html   (vista previa)
     python3 docs/icono/icono.py fg | mono             (XML para el parche de branding)
"""
import math, sys
VP = 108
TEAL, BLUE = "#4FD8C4", "#2F7FD6"

def ellipse(cx, cy, rx, ry):
    return f"M{cx-rx:.2f},{cy:.2f}a{rx},{ry} 0 1,0 {2*rx},0a{rx},{ry} 0 1,0 {-2*rx},0z"

# Shapes in the 108x108 adaptive-icon viewport (safe zone: circle r=33 around 54,54)
BODY = dict(d=ellipse(47, 58, 21, 16.5), rot=(-14, 47, 58))
HEAD = ellipse(65, 43.5, 8, 8) + ellipse(67.3, 41.6, 2.0, 2.0)     # eye = hole (evenOdd)
NECK = "M56.5,47C59.5,44.2 63.5,45.2 66.8,49.4L68.6,50.6C65.2,54.2 62,56.6 59,58.2L52.6,51.2z"
BEAK = "M71,45.2Q78.5,50.5 81.2,68.8Q76.2,54.5 69.6,49.4z"
LEGS = "M41.5,72L39.6,81M39.6,81L35.8,82.6M39.6,81L43.2,82.6M50.5,73.2L50.8,82.2M50.8,82.2L47.2,83.8M50.8,82.2L54.4,83.8"
RING = "M54,25a29,29 0 1,0 0.01,0z"   # faint "globe" orbit, foreground only

def vector_xml(color, with_ring, indent="        "):
    i = indent
    out = [f'{i}<vector android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">']
    if with_ring:
        out.append(f'{i}    <path android:pathData="{RING}" android:strokeColor="{color}" android:strokeAlpha="0.22" android:strokeWidth="1.6"/>')
    r, px, py = BODY["rot"]
    out.append(f'{i}    <group android:rotation="{r}" android:pivotX="{px}" android:pivotY="{py}">')
    out.append(f'{i}        <path android:pathData="{BODY["d"]}" android:fillColor="{color}"/>')
    out.append(f'{i}    </group>')
    out.append(f'{i}    <path android:pathData="{NECK}" android:fillColor="{color}"/>')
    out.append(f'{i}    <path android:pathData="{HEAD}" android:fillColor="{color}" android:fillType="evenOdd"/>')
    out.append(f'{i}    <path android:pathData="{BEAK}" android:fillColor="{color}"/>')
    out.append(f'{i}    <path android:pathData="{LEGS}" android:strokeColor="{color}" android:strokeWidth="2.2" android:strokeLineCap="round" android:strokeLineJoin="round"/>')
    out.append(f'{i}</vector>')
    return "\n".join(out)

def svg_glyph(color, with_ring):
    r, px, py = BODY["rot"]
    ring = f'<path d="{RING}" fill="none" stroke="{color}" stroke-opacity="0.22" stroke-width="1.6"/>' if with_ring else ""
    return (ring +
        f'<path d="{BODY["d"]}" fill="{color}" transform="rotate({r} {px} {py})"/>'
        f'<path d="{NECK}" fill="{color}"/>'
        f'<path d="{HEAD}" fill="{color}" fill-rule="evenodd"/>'
        f'<path d="{BEAK}" fill="{color}"/>'
        f'<path d="{LEGS}" fill="none" stroke="{color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>')

def preview_html():
    grad = f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{TEAL}"/><stop offset="1" stop-color="{BLUE}"/></linearGradient></defs>'
    def tile(mask, mono=False, label=""):
        bg = '<rect width="108" height="108" fill="#D7E3F5"/>' if mono else '<rect width="108" height="108" fill="url(#g)"/>'
        glyph = svg_glyph("#1E3A5F" if mono else "#FFFFFF", not mono)
        clip = {"circle": '<circle cx="54" cy="54" r="36"/>',
                "squircle": '<path d="M54,18C84,18 90,24 90,54C90,84 84,90 54,90C24,90 18,84 18,54C18,24 24,18 54,18z"/>',
                "rounded": '<rect x="18" y="18" width="72" height="72" rx="16"/>'}[mask]
        return (f'<figure><svg viewBox="18 18 72 72" width="220" height="220">{grad}'
                f'<clipPath id="c{mask}{mono}">{clip}</clipPath><g clip-path="url(#c{mask}{mono})">{bg}{glyph}</g></svg>'
                f'<figcaption>{label}</figcaption></figure>')
    tiles = [tile("circle", label="Círculo"), tile("squircle", label="Squircle (One UI)"),
             tile("rounded", label="Cuadrado redondeado"), tile("squircle", True, "Tema Android 13+")]
    return ('<html><body style="margin:0;background:#f2f2f2;font-family:sans-serif">'
            '<div style="display:flex;gap:28px;padding:28px">' + "".join(tiles) + '</div>'
            '<style>figure{margin:0;text-align:center}figcaption{margin-top:8px;color:#333;font-size:15px}</style>'
            '</body></html>')

if __name__ == "__main__":
    what = sys.argv[1]
    if what == "html": print(preview_html())
    elif what == "fg": print(vector_xml("#FFFFFF", True))
    elif what == "mono": print(vector_xml("#000000", False))
