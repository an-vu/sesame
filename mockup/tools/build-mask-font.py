#!/usr/bin/env python3
"""Build fonts/receipt-mask.woff: a one-glyph font that draws password dots as asterisks.

Browsers only mask passwords with dots, circles or squares. The receipt pages give
password fields this font first, so the dots browsers use (U+2022, U+25CF) show as *.
The asterisk is drawn here from three crossing bars, so it borrows no other font.

    pip install fonttools
    python mockup/tools/build-mask-font.py
"""
import math
import os

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

UPM, ADVANCE = 1000, 600
CENTER_X, CENTER_Y = 300, 330  # sits around the middle of lowercase letters
ARM, BAR = 250, 92             # half-length of each bar, and its thickness (bold, like the typed values)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts', 'receipt-mask.woff')


def asterisk():
    pen = TTGlyphPen(None)
    for degrees in (90, 30, 150):  # six arms: one vertical bar and two diagonals
        a = math.radians(degrees)
        dx, dy = math.cos(a), math.sin(a)       # along the bar
        nx, ny = -dy * BAR / 2, dx * BAR / 2    # across it
        corners = [(-ARM, -1), (ARM, -1), (ARM, 1), (-ARM, 1)]
        points = [(round(CENTER_X + dx * t + nx * s), round(CENTER_Y + dy * t + ny * s)) for t, s in corners]
        pen.moveTo(points[0])
        for p in points[1:]:
            pen.lineTo(p)
        pen.closePath()
    return pen.glyph()


def empty():
    return TTGlyphPen(None).glyph()


fb = FontBuilder(UPM, isTTF=True)
fb.setupGlyphOrder(['.notdef', 'asterisk'])
fb.setupCharacterMap({0x2022: 'asterisk', 0x25CF: 'asterisk', 0x002A: 'asterisk'})
fb.setupGlyf({'.notdef': empty(), 'asterisk': asterisk()})
fb.setupHorizontalMetrics({'.notdef': (ADVANCE, 0), 'asterisk': (ADVANCE, 0)})
fb.setupHorizontalHeader(ascent=800, descent=-200)
fb.setupNameTable({'familyName': 'Receipt Mask', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200)
fb.setupPost()
fb.font.flavor = 'woff'
fb.save(OUT)
print('wrote', os.path.normpath(OUT), os.path.getsize(OUT), 'bytes')
