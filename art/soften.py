# Ferns end in ragged tips instead of a straight cut. Run once after art/world.mjs.
import json, math, sys
from pathlib import Path
from PIL import Image
A = Path(__file__).resolve().parent.parent / 'assets'; P = json.loads((A / 'world.json').read_text())['props']
for sheet, q in (('props', 86), ('props-rim', 74), ('props-glow', 80)):
    im = Image.open(A / f'{sheet}.webp').convert('RGBA'); px = im.load()
    for n in ('fern1', 'fern2', 'fern3'):
        x0, y0, w, h = map(int, P[n][:4])
        for i in range(w):
            u = abs(i / w * 2 - 1); foot = 6 + 26 * u ** 1.5 + 7 * math.sin(i * .55) + 5 * math.sin(i * .23 + 1)  # the outer fronds lift off the ground
            for j in range(max(0, h - 52), h):
                k = min(1, max(0, (h - foot - j) / 9 + .5)); r, g, b, a = px[x0 + i, y0 + j]; px[x0 + i, y0 + j] = (r, g, b, round(a * k))
    im.save(A / f'{sheet}.webp', 'WEBP', quality=q, method=6, alpha_quality=95); print(sheet, (A / f'{sheet}.webp').stat().st_size)
