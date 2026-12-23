"""Prepares the gothic lettering. Needs: pip install fonttools brotli

The two faces are Jacquard 12 and Jacquard 24 (SIL Open Font License, see
assets/fonts/OFL.txt). Their capital O reads as a V to modern eyes, which will
not do for a boss called Old Belfry, so it is drawn afresh here. The rest is
left alone, apart from hinting and alphabets the game does not use.

Font pixels land on interface pixels at 21 (Gothic 12) and 43 (Gothic 24).
"""
from pathlib import Path
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from outline import outline

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'assets' / 'fonts'

SMALL = """
....#####...
..##.#####..
.##..#..###.
###..#...##.
###.##...###
###..#...###
###.##...###
###..#...###
.##..#...##.
.###....##..
..########..
....####....
"""

LARGE = """
.......##########.......
.....###..##########....
....###...############..
...###....####...######.
..####....####.....####.
..###.....####.....#####
.####.....####......####
.###......####......####
####..########......####
####..########......####
####......####......####
####......####......####
####..########......####
####..########......####
####......####......####
####......####......####
####......####......####
####......####......###.
#####.....####......###.
.####.....####.....###..
.#####............###...
..######.........###....
...################.....
.....############.......
.......########.........
"""


def build(source, name, grid, drawing):
    font = TTFont(HERE / 'upstream' / source)
    rows = drawing.strip().split('\n')
    pen = TTGlyphPen(None)
    for loop in outline({(x, y) for y, row in enumerate(rows) for x, c in enumerate(row) if c == '#'}):
        points = [((x + 1) * grid, (len(rows) - y) * grid) for x, y in loop]
        pen.moveTo(points[0])
        for p in points[1:]:
            pen.lineTo(p)
        pen.closePath()
    o = font.getBestCmap()[ord('O')]
    font['glyf'][o] = pen.glyph()
    font['hmtx'][o] = ((len(rows[0]) + 2) * grid, grid)

    options = subset.Options(hinting=False, name_IDs=['*'], notdef_outline=True)
    cut = subset.Subsetter(options)
    cut.populate(unicodes=[*range(0x20, 0x7f), *range(0xa0, 0x100), 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026])
    cut.subset(font)
    font.flavor = 'woff2'
    font.save(OUT / name)


build('jacquard-12.woff2', 'gothic-12.woff2', 60, SMALL)
build('jacquard-24.woff2', 'gothic-24.woff2', 30, LARGE)
print('fonts written to', OUT)
