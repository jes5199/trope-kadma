#!/usr/bin/env python3
"""Pixel heuristics over the font test screenshots (run scripts/fonttest-shots.ts first, per engine).

For each engine in docs/evidence/fonttest/<engine>/ it crops every cell's Hebrew block out of full.png
(rectangles from checks.json), thresholds it to an ink mask and trims it to the ink box.

1. Span probes (M6 colouring one mark): 3g (a mid-word munach in a grey <span>) vs c-plain (the same
   string as one text node), and 3f (G2: the last-letter pashta in a grey <span>) vs 3a. Gated per font
   by two controls: c-same (c-plain again) MUST match c-plain, and c-detached (the munach span made
   inline-block, which forces a separate shaping run) MUST differ. The 3f diff is weak by nature: a
   postpositive mark on the last letter lands near the same spot even when it is not shaped.
   A face whose c-detached does NOT differ (it draws the mark in the same place shaped or not) is marked
   "blind" for that face; the gate fails only if no face goes red in an engine.
2. Was the span's colour applied to the mark? Counts grey-ink pixels (grey_ink) in 3g and 3f. Gated per font:
   c-detached (a lone grey mark in its own run: always coloured) MUST count >= COLOURED, c-same MUST count
   below it.
   If a control misbehaves the gate is broken and the script exits 1.
3. Cross-engine triage: for each case x font, how much ink moves between engines (1px tolerance).
   Triage only, and dominated by line-wrap and the system column's different default faces: the human read
   of the screenshots is the evidence.

Writes docs/evidence/fonttest/diff.json. Usage: python3 -I scripts/fonttest-diff.py
"""
import json
import os
import sys
from PIL import Image, ImageChops, ImageFilter

ROOT = 'docs/evidence/fonttest'
ENGINES = [e for e in ('chromium', 'firefox', 'webkit') if os.path.exists(os.path.join(ROOT, e, 'checks.json'))]


def load(engine):
    meta = json.load(open(os.path.join(ROOT, engine, 'checks.json')))
    img = Image.open(os.path.join(ROOT, engine, 'full.png')).convert('L')
    cells, grey = {}, {}
    for r in meta['rects']:
        crop = img.crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h']))
        mask = crop.point(lambda v: 255 if v < 200 else 0)
        box = mask.getbbox()
        cells[(r['caseId'], r['fontId'])] = mask.crop(box) if box else None
        grey[(r['caseId'], r['fontId'])] = crop  # the whole Hebrew block: same layout box in every row
    return cells, grey


def grey_ink(img):
    """Mid-grey pixels (120..185) with no dark pixel (<115) in their 3x3 neighbourhood: ink drawn in the grey
    span colour (#9a9a9a). Black ink's antialiased edge pixels are mid-grey too, but always touch a dark pixel
    (strokes are wider than 1px at 48px), so this needs no alignment against a reference."""
    if img is None:
        return -1
    lo = img.filter(ImageFilter.MinFilter(3))
    return sum(1 for v, m in zip(img.getdata(), lo.getdata()) if 120 <= v <= 185 and m >= 115)


def stray(a, b):
    """(stray, ink): ink pixels in either mask with no ink within 1px in the other, and all ink; masks aligned
    at the top-right (RTL)."""
    if a is None or b is None:
        return (0, 0) if a is b else (10**6, 10**6)
    w, h = max(a.width, b.width), max(a.height, b.height)
    def pad(m):
        c = Image.new('L', (w, h), 0)
        c.paste(m, (w - m.width, 0))
        return c
    A, B = pad(a), pad(b)
    grow = ImageFilter.MaxFilter(3)
    only_a = ImageChops.subtract(A, B.filter(grow))
    only_b = ImageChops.subtract(B, A.filter(grow))
    ink = sum(1 for v in A.getdata() if v) + sum(1 for v in B.getdata() if v)
    stray = sum(1 for v in only_a.getdata() if v) + sum(1 for v in only_b.getdata() if v)
    return stray, ink


def moved(a, b):
    """Share of ink (0..1) that moved by more than 1px."""
    s, ink = stray(a, b)
    return s / max(1, ink)


SAME, DIFF = 3, 8  # span probes: stray ink pixels (a mark is ~20-80 px of ink at 30px)
out = {'span_thresholds_px': {'same_at_most': SAME, 'differs_at_least': DIFF}, 'span_probe': {}, 'cross_engine': {}}
failures = []
loaded = {e: load(e) for e in ENGINES}
data = {e: loaded[e][0] for e in ENGINES}
COLOURED = 4  # flat-grey interior pixels that count as "the span's colour was applied"
for e in ENGINES:
    cells = data[e]
    greys = loaded[e][1]
    fonts = sorted({f for (_, f) in cells})
    res = {}
    verdict = lambda v: 'same' if v <= SAME else ('DIFFERS' if v >= DIFF else 'unclear')
    for f in fonts:
        ref = cells.get(('c-plain', f))
        same, det, g = (stray(ref, cells.get((c, f)))[0] for c in ('c-same', 'c-detached', '3g'))
        f3 = stray(cells.get(('3a', f)), cells.get(('3f', f)))[0]
        if same > SAME:
            failures.append(f'{e} {f}: c-same differs from c-plain ({same}px): the span diff fires on correct state')
        col_g, col_f, col_grey, col_same = (grey_ink(greys.get((c, f))) for c in ('3g', '3f', 'c-detached', 'c-same'))
        if col_grey < COLOURED:
            failures.append(f'{e} {f}: c-detached (a lone grey mark) not seen as grey ({col_grey}px): the colour count cannot go red')
        if col_same >= COLOURED:
            failures.append(f'{e} {f}: c-same seen as recoloured ({col_same}px): the colour count fires on correct state')
        blind = det < DIFF  # this face draws the mark in the same place shaped or not: the probe can't see it
        res[f] = {'c_same': same, 'c_detached': det, 'probe_3g': g, 'verdict_3g': 'blind' if blind else verdict(g),
                  'probe_3f': f3, 'verdict_3f': 'blind' if blind else verdict(f3),
                  'grey_px_3g': col_g, 'grey_px_3f': col_f, 'grey_px_c_detached': col_grey, 'grey_px_c_same': col_same,
                  'mark_coloured_3g': col_g >= COLOURED, 'mark_coloured_3f': col_f >= COLOURED}
        print(f'{e:9} {f:7} 3g (mid-word munach span) {g:5d}px {res[f]['verdict_3g']:8} 3f (pashta span) {f3:5d}px {res[f]['verdict_3f']:8}'
              f' | grey px 3g={col_g} 3f={col_f} | controls same={same}px detached={det}px | grey px c-detached={col_grey} c-same={col_same}')
    out['span_probe'][e] = res
    if not any(r['c_detached'] >= DIFF for r in res.values()):
        failures.append(f'{e}: c-detached matched c-plain in every font: the span diff never goes red')

if len(ENGINES) > 1:
    ref = ENGINES[0]
    for other in ENGINES[1:]:
        rows = {}
        for key, m in data[ref].items():
            if key in data[other]:
                rows[f'{key[0]}|{key[1]}'] = round(moved(m, data[other][key]), 4)
        out['cross_engine'][f'{ref}-vs-{other}'] = rows
        worst = sorted(rows.items(), key=lambda kv: -kv[1])[:15]
        print(f'\n{ref} vs {other}: worst cells (share of ink moved >1px)')
        for k, v in worst:
            print(f'  {k:28} {v:.3f}')

json.dump(out, open(os.path.join(ROOT, 'diff.json'), 'w'), indent=1)
if failures:
    print('\nFAIL (gate broken)\n  ' + '\n  '.join(failures))
    sys.exit(1)
print('\nPASS: c-same stayed green everywhere; c-detached went red (fonts where it did not are marked blind);'
      ' the colour count saw the lone grey mark (c-detached) and nothing in c-same')
