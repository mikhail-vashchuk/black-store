#!/usr/bin/env python3
"""Монограма BLACK STORE (BS у розімкненому кільці) — за логотипом Армена з Telegram.
Літери — контури шрифту Italiana (SIL Open Font License, @fontsource/italiana), переведені в координати 1000×1000.
Запуск: python3 brand/build_mono.py <шлях до italiana-latin-400-normal.woff2>  → brand/mono.json"""
import json, math, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

def glyph_path(font, ch, H, x0, ytop):
    gs = font.getGlyphSet(); g = font.getBestCmap()[ord(ch)]
    b = BoundsPen(gs); gs[g].draw(b); x_min, y_min, x_max, y_max = b.bounds
    s = H / (y_max - max(y_min, 0))
    # шрифт: y вгору; SVG: y вниз
    pen = SVGPathPen(gs, ntos=lambda v: ('%.1f' % v).rstrip('0').rstrip('.'))
    gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x0 - x_min * s, ytop + y_max * s)))
    return pen.getCommands(), [round(x0), round(ytop), round(x0 + (x_max - x_min) * s), round(ytop + (y_max - y_min) * s)]

def ring(cx, cy, r, a_from, a_to):
    p = lambda a: (cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)))
    (x0, y0), (x1, y1) = p(a_from), p(a_to)
    return 'M%.1f %.1fA%d %d 0 1 1 %.1f %.1f' % (x0, y0, r, r, x1, y1)

if __name__ == '__main__':
    f = TTFont(sys.argv[1])
    P = dict(HB=470, bx=262, by=246, HS=462, sx=414, sy=470, gap=(54, 118))
    if len(sys.argv) > 2: P.update(json.loads(sys.argv[2]))
    B, bb = glyph_path(f, 'B', P['HB'], P['bx'], P['by'])
    S, sb = glyph_path(f, 'S', P['HS'], P['sx'], P['sy'])
    out = {'B': B, 'S': S, 'ring': ring(500, 500, 440, P['gap'][1], P['gap'][0]), 'bboxB': bb, 'bboxS': sb, 'params': P}
    json.dump(out, open(sys.argv[3] if len(sys.argv) > 3 else 'brand/mono.json', 'w'))
    print('B', len(B), 'S', len(S), bb, sb)
