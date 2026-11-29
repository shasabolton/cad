"""Paint a Santa hat and beard over the talking-head drawing.

Source pixels are copied unchanged. Only the overlay covers them, and the
mouth is punched back out so the original lips and jaw slot stay intact.
"""

from PIL import Image, ImageDraw

SRC = r"C:\Users\user\.cursor\projects\c-Users-user-Documents-code-talkingHeadMaker\assets\image-ac0a5cc5-0431-46f3-bfc9-c257c3fbc616.png"
OUT = r"c:\Users\user\Documents\code\talkingHeadMaker\santa-overlay.png"

SCALE = 4
PAD_BOTTOM = 78
INK = (25, 25, 25, 255)
RED = (196, 30, 44, 255)
WHITE = (255, 255, 255, 255)
STROKE = 2.55 * SCALE


def qcurve(a, b, c, n=32):
    pts = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        pts.append(
            (
                u * u * a[0] + 2 * u * t * b[0] + t * t * c[0],
                u * u * a[1] + 2 * u * t * b[1] + t * t * c[1],
            )
        )
    return pts


def chain(parts):
    pts = []
    for seg in parts:
        pts.extend(seg if not pts else seg[1:])
    return pts


def S(pts):
    return [(x * SCALE, y * SCALE) for x, y in pts]


def fill(draw, pts, color):
    draw.polygon(S(pts), fill=color)


def stroke(draw, pts, width=STROKE, closed=False):
    p = S(pts)
    if closed:
        p = p + [p[0]]
    draw.line(p, fill=INK, width=int(round(width)), joint="curve")


def ellipse(draw, box, color):
    draw.ellipse([c * SCALE for c in box], fill=color)


def punch(layer, pts):
    mask = Image.new("L", layer.size, 0)
    ImageDraw.Draw(mask).polygon(S(pts), fill=255)
    alpha = layer.getchannel("A")
    alpha = Image.composite(Image.new("L", layer.size, 0), alpha, mask)
    layer.putalpha(alpha)
    return layer


def rounded_rect(x0, y0, x1, y1, r, n=8):
    def arc(cx, cy, a0, a1):
        pts = []
        for i in range(n + 1):
            t = a0 + (a1 - a0) * i / n
            pts.append((cx + r * __import__("math").cos(t), cy + r * __import__("math").sin(t)))
        return pts

    import math

    # clockwise from top-left corner
    return chain(
        [
            arc(x0 + r, y0 + r, math.pi, math.pi * 1.5),
            arc(x1 - r, y0 + r, math.pi * 1.5, math.pi * 2),
            arc(x1 - r, y1 - r, 0, math.pi * 0.5),
            arc(x0 + r, y1 - r, math.pi * 0.5, math.pi),
        ]
    )


def main():
    src = Image.open(SRC).convert("RGBA")
    w, h = src.size
    H = h + PAD_BOTTOM

    layer = Image.new("RGBA", (w * SCALE, H * SCALE), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # Shared edge between the red cone and the top of the fur.
    # Red never crosses below this curve, so it cannot peek under the brim.
    brim_top = qcurve((170, 126), (300, 156), (428, 106))
    cone = chain(
        [
            qcurve((170, 126), (164, 70), (214, 34)),
            qcurve((214, 34), (310, 6), (400, 18)),
            qcurve((400, 18), (490, 34), (558, 46)),
            qcurve((558, 46), (576, 62), (558, 80)),
            qcurve((558, 80), (490, 86), (428, 106)),
            list(reversed(brim_top)),
        ]
    )
    fill(d, cone, RED)
    stroke(
        d,
        chain(
            [
                qcurve((170, 126), (164, 70), (214, 34)),
                qcurve((214, 34), (310, 6), (400, 18)),
                qcurve((400, 18), (490, 34), (558, 46)),
                qcurve((558, 46), (576, 62), (558, 80)),
                qcurve((558, 80), (490, 86), (428, 106)),
            ]
        ),
    )

    # Pompon sits over the cone tip.
    ellipse(d, (508, 26, 576, 94), INK)
    ellipse(d, (513, 31, 571, 89), WHITE)

    # Fur brim with rounded ends, drawn over the base of the cone.
    brim = chain(
        [
            brim_top,
            qcurve((428, 106), (456, 114), (458, 142)),
            qcurve((458, 142), (448, 162), (424, 166)),
            list(reversed(qcurve((146, 178), (300, 214), (424, 166)))),
            qcurve((146, 178), (128, 162), (134, 138)),
            qcurve((134, 138), (144, 120), (170, 126)),
        ]
    )
    fill(d, brim, WHITE)
    stroke(d, brim, closed=True)

    # Full beard: one rounded mass from cheek to cheek.
    # Top edge tucks under the nose; the mouth is opened afterward.
    beard = chain(
        [
            qcurve((168, 508), (118, 545), (108, 610)),
            qcurve((108, 610), (128, 690), (196, 742)),
            qcurve((196, 742), (296, 768), (400, 742)),
            qcurve((400, 742), (468, 690), (488, 610)),
            qcurve((488, 610), (478, 545), (428, 508)),
            qcurve((428, 508), (370, 534), (296, 546)),
            qcurve((296, 546), (222, 534), (168, 508)),
        ]
    )
    fill(d, beard, WHITE)
    stroke(d, beard, closed=True)

    # Open the original mouth. No extra frame — the source lines are the edge.
    hole = rounded_rect(204, 528, 392, 702, 12)
    layer = punch(layer, hole)
    d = ImageDraw.Draw(layer)

    # Mustache, one piece, ends curling down onto the beard.
    mustache = chain(
        [
            qcurve((296, 504), (250, 494), (214, 514)),
            qcurve((214, 514), (186, 532), (196, 556)),
            qcurve((196, 556), (230, 566), (268, 546)),
            qcurve((268, 546), (286, 538), (296, 532)),
            qcurve((296, 532), (306, 538), (324, 546)),
            qcurve((324, 546), (362, 566), (396, 556)),
            qcurve((396, 556), (406, 532), (378, 514)),
            qcurve((378, 514), (342, 494), (296, 504)),
        ]
    )
    fill(d, mustache, WHITE)
    stroke(d, mustache, closed=True)

    overlay = layer.resize((w, H), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (w, H), (255, 255, 255, 255))
    canvas.paste(src, (0, 0))
    out = Image.alpha_composite(canvas, overlay)
    out.save(OUT)
    print("wrote", OUT, out.size)


if __name__ == "__main__":
    main()
