"""WLC scan for the centred dalet/resh faces (docs/UNICODE-DISPLAY.md, "Put vowels under stems of Dalet and Resh").

Shapes every distinct WLC word that has ר/ד plus a point with HarfBuzz in Ezra SIL (stock) and in a centred face, and
counts: words that change, vowels under ר/ד that move (by the full shift of their class, or clamped) or stay (by base
glyph), any other glyph that moves (should be 0), and pairs of marks below that come closer than min(GAP, their gap in
Ezra) (should be 0; run it on a build with DR_GAP = -100000 for the positive control).

Usage: local/venv/bin/python -I scripts/scan-dr-wlc.py [CENTRED.ttf] [--tokens]
  WLC_DIR (default <repo>/local/wlc, then the main checkout's local/wlc): the OSHB morphhb *.xml (scripts/fetch-wlc.sh).
"""
import collections
import glob
import os
import re
import sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'public/fonts/SILEOT.ttf')
args = [a for a in sys.argv[1:] if not a.startswith('--')]
CEN = args[0] if args else os.path.join(ROOT, 'public/fonts/TTHebrewCentred.ttf')
TOKENS = '--tokens' in sys.argv
WLC = os.environ.get('WLC_DIR') or next((d for d in [os.path.join(ROOT, 'local/wlc'),
                                                     os.path.join(ROOT.split('/.claude/worktrees/')[0], 'local/wlc')]
                                         if os.path.isdir(d)), None)
DR = {'dalet', 'resh', 'daletdagesh', 'reshdagesh', 'daletrafe'}
GAP = 60  # DR_GAP in scripts/build-ink-fonts.py


def shaper(path):
    font = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
    tt = TTFont(path)
    order, gs = tt.getGlyphOrder(), tt.getGlyphSet()
    cache = {}

    def ink(n):
        if n not in cache:
            p = BoundsPen(gs)
            gs[n].draw(p)
            cache[n] = p.bounds
        return cache[n]

    def shape(text):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(font, buf, {})
        x, out = 0, []
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            n = order[info.codepoint]
            b = ink(n)
            gx, gy = x + pos.x_offset, pos.y_offset
            out.append((n, info.cluster, (gx + b[0], gy + b[1], gx + b[2], gy + b[3]) if b else None))
            x += pos.x_advance
        return out
    return shape


stock_font = TTFont(SRC)
st = stock_font['GPOS'].table.LookupList.Lookup[1].SubTable[0]
CLS = dict(zip(st.MarkCoverage.glyphs, [r.Class for r in st.MarkArray.MarkRecord]))
GDEF = stock_font['GDEF'].table.GlyphClassDef.classDefs
stock, cen = shaper(SRC), shaper(CEN)

files = sorted(glob.glob(os.path.join(WLC, '*.xml'))) if WLC else []
words, seen = [], set()
for fn in files:
    book = os.path.basename(fn)[:-4]
    for m in re.finditer(r'<w [^>]*>(.*?)</w>', open(fn, encoding='utf8').read()):
        t = re.sub(r'<[^>]+>', '', m.group(1)).replace('/', '')
        if re.search('[דר][֑-ׇ]', t) and (TOKENS or t not in seen):
            seen.add(t)
            words.append((book, t))
if not words:
    sys.exit(f'no WLC words read from {WLC!r} ({len(files)} files): the corpus is empty, the scan proves nothing')

cnt = collections.Counter()
stay = collections.Counter()
shifts = {}  # (base, class) -> Counter of dx
examples = collections.defaultdict(list)
close = []
for book, t in words:
    a, b = stock(t), cen(t)
    if [g[:2] for g in a] != [g[:2] for g in b]:
        sys.exit(f'{book} {t}: the centred face shapes other glyphs')
    cnt['words'] += 1
    bases = {c: n for n, c, _ in a if GDEF.get(n) != 3}
    changed = False
    for (n, c, ia), (_, _, ib) in zip(a, b):
        if ia is None:
            continue
        dx = ib[0] - ia[0]
        changed = changed or dx != 0
        base = bases.get(c) if bases.get(c) in DR else None
        if n in CLS and base:
            if dx:
                shifts.setdefault((base, CLS[n]), collections.Counter())[dx] += 1
            else:
                stay[base] += 1
                examples['stays under ' + base].append(f'{book} {t}')
        elif dx:
            cnt['other glyphs moved'] += 1
            examples['other glyph moved'].append(f'{book} {t} {n}')
        if n == 'dagesh' and base:
            examples['separate dagesh glyph on ר/ד'].append(f'{book} {t}')
    cnt['words changed'] += changed
    if re.search('[דר][^א-ת]*֚', t):
        examples['yetiv on ר/ד'].append(f'{book} {t}')
    lo_a = [g for g in a if g[2] and g[2][3] <= 0]
    lo_b = [g for g in b if g[2] and g[2][3] <= 0]
    for i in range(len(lo_b)):
        for j in range(i + 1, len(lo_b)):
            def gap(p, q):
                return max(p[0], q[0]) - min(p[2], q[2])
            ga, gb = gap(lo_a[i][2], lo_a[j][2]), gap(lo_b[i][2], lo_b[j][2])
            if gb < min(GAP, ga):
                close.append(f'{book} {t} {lo_b[i][0]}/{lo_b[j][0]} {ga}->{gb}')

moved = sum(sum(v.values()) for v in shifts.values())
full = sum(v[min(v)] for v in shifts.values())
clamped = sorted({x for v in shifts.values() for x in v if x != min(v)})
print(f'{len(files)} WLC files, {"tokens" if TOKENS else "distinct words"}; centred face {os.path.relpath(CEN, ROOT)}')
print(dict(cnt))
print(f'vowels under ר/ד: {moved} move ({full} by the full shift, {moved - full} clamped'
      + (f', {clamped[0]} to {clamped[-1]} units' if clamped else '') + f'); {sum(stay.values())} stay {dict(stay)}')
print('full shift by (base, class): ' + ', '.join(f'{k[0]}/{k[1]} {min(v)} ({v[min(v)]} of {sum(v.values())})'
                                                  for k, v in sorted(shifts.items())))
print(f'pairs of marks below closer than min({GAP}, Ezra\'s gap): {len(close)}', close[:10])
for k, v in examples.items():
    print(f'{k}: {len(v)}', v[:20])
