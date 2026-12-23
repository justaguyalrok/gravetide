"""Turns font.txt into the web font. Needs: pip install fonttools brotli

One font pixel is 100 units and the em is 10 pixels, so at font-size: 10px one
font pixel is exactly one CSS pixel.
"""
import sys
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from outline import outline

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'assets' / 'fonts'
U, EM, ASC, DESC = 100, 1000, 800, 300
BASE = 7  # rows above the baseline


def load(bold):
    glyphs = {}
    for line in (HERE / 'font.txt').read_text(encoding='utf8').splitlines():
        if not line or line.startswith('# '):
            continue
        own = len(line) > 3 and line[0] == '!' and line[3] == ' '  # drawn for the bold alone
        if own:
            if not bold:
                continue
            line = line[1:]
        head, rows = line.split(' ', 1)
        cells = set()
        width = 0
        for j, row in enumerate(rows.split('/')):
            width = max(width, len(row))
            for i, c in enumerate(row):
                if c == '#':
                    cells.add((i, int(head[1]) + j))
        if bold and not own:
            cells |= {(x + 1, y) for x, y in cells}
            width += 1
        glyphs[head[0]] = (cells, width)
    return glyphs


def build(name, style, weight, bold):
    src = load(bold)
    order, cmap, pens, metrics = ['.notdef', 'space'], {32: 'space', 160: 'space'}, {}, {}
    empty = TTGlyphPen(None)
    pens['.notdef'] = pens['space'] = empty.glyph()
    metrics['.notdef'] = metrics['space'] = (3 * U, 0)
    for ch, (cells, width) in src.items():
        gname = f'uni{ord(ch):04X}'
        pen = TTGlyphPen(None)
        for loop in outline(cells):
            pts = [(x * U, (BASE - y) * U) for x, y in loop]
            pen.moveTo(pts[0])
            for p in pts[1:]:
                pen.lineTo(p)
            pen.closePath()
        order.append(gname)
        cmap[ord(ch)] = gname
        pens[gname] = pen.glyph()
        metrics[gname] = ((width + 1) * U, min((x for x, _ in cells), default=0) * U)
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(pens)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=ASC, descent=-DESC)
    fb.setupNameTable({'familyName': name, 'styleName': style})
    fb.setupOS2(sTypoAscender=ASC, sTypoDescender=-DESC, usWinAscent=ASC, usWinDescent=DESC, usWeightClass=weight, sxHeight=500, sCapHeight=700)
    fb.setupPost()
    fb.font.flavor = 'woff2'
    OUT.mkdir(parents=True, exist_ok=True)
    fb.save(OUT / f'keeper-{style.lower()}.woff2')


build('Keeper', 'Regular', 400, False)
build('Keeper', 'Bold', 700, True)
print('fonts written to', OUT)
