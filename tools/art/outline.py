"""Pixels to outlines, for the font builders."""


def outline(cells):
    """Walks the edge of each filled region so no seams appear between pixels."""
    edges = {}
    for x, y in cells:
        for a, b, n in (((x, y), (x + 1, y), (x, y - 1)), ((x + 1, y), (x + 1, y + 1), (x + 1, y)),
                        ((x + 1, y + 1), (x, y + 1), (x, y + 1)), ((x, y + 1), (x, y), (x - 1, y))):
            if n not in cells:
                edges.setdefault(a, []).append(b)
    loops = []
    while edges:
        start = next(iter(edges))
        loop, at, came = [start], start, None
        while True:
            outs = edges[at]
            pick = 0
            if len(outs) > 1 and came:  # at a corner touch, keep hugging the same region
                turn = lambda b: (at[0] - came[0]) * (b[1] - at[1]) - (at[1] - came[1]) * (b[0] - at[0])
                pick = max(range(len(outs)), key=lambda i: turn(outs[i]))
            nxt = outs.pop(pick)
            if not outs:
                del edges[at]
            came, at = at, nxt
            if at == start:
                break
            loop.append(at)
        slim = [p for i, p in enumerate(loop)
                if (p[0] - loop[i - 1][0]) * (loop[(i + 1) % len(loop)][1] - p[1]) != (p[1] - loop[i - 1][1]) * (loop[(i + 1) % len(loop)][0] - p[0])]
        loops.append(slim)
    return loops
