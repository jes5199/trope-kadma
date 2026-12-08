"""Builds the ink-layer fonts (bead tt-1wg; docs/UNICODE-DISPLAY.md G2, "Ink fonts") from public/fonts/SILEOT.ttf.

Each output is Ezra SIL 2.51 with some glyph OUTLINES emptied and nothing else changed that shapes text: cmap, GDEF,
GSUB, GPOS, hmtx, hhea, OS/2, hdmx, LTSH and VDMX are copied byte for byte (tests/unit/ink-fonts.test.ts checks it), so
a word set in any of them shapes, spaces and positions every glyph exactly as in Ezra SIL; only which glyphs leave ink
differs. A coloured word is drawn as the full word in each, stacked (ui/paint.ts inkLayers), so the layers register at
any size, by construction.

  TTInkLetters.ttf  every glyph but the accents (U+0591-05AF) and meteg (U+05BD): letters, vowels, dagesh, dots, signs
  TTInkMarks.ttf    only the accents and meteg
  TTInkMeteg.ttf    only meteg (a cluster whose meteg is coloured apart from its accent)

The accent glyphs are those cmap'd from U+0591-05AF, closed under the GSUB substitutions that output them (the
check below fails if a substitution makes an accent glyph that is not in the set, or a ligature mixes an accent with
anything inked but a hataf+meteg, which is drawn with the letters).

The CENTRED variants (bead tt-0id, "Put vowels under stems of Dalet and Resh" unticked, used only for the pointed
column of the "STaM:Left<|>Tropes:Right" font: door batch 15): the same four faces (the text face and the three ink
fonts) with one change to GPOS (tt-kkp, door batch 16): lookups appended to Ezra's, the last of them contextual and run
last in 'mark', that move only the vowel below dalet, resh and their dagesh/rafe forms left so its ink is centred on the
letter's ink (Ezra's own anchors put it under the right-hand stem, as the original does ticked and in its default font).
A meteg or lower accent that Ezra hangs on that vowel is moved back, so every mark but the vowel stays where Ezra puts
it; where Ezra sets that mark beside the vowel on the left, the vowel moves only as far as keeps DR_GAP units between
them. A vowel under a dalet or resh with a dagesh does not move (door batch 20; the resh VERIFIED by batch 52). Ezra's own lookups and every other table are the
stock ones (checked below); HarfBuzz (uharfbuzz 0.57.0 in local/venv) shapes test words in both fonts into
tests/fixtures/dr-centred-shaping.json for tests/unit/dalet-resh.test.ts.

  TTHebrewCentred.ttf      the text face, centred
  TTInkLettersCentred.ttf  TTInkMarksCentred.ttf  TTInkMetegCentred.ttf   the ink fonts, centred

OFL 1.1: a modified version may not use the Reserved Font Names "SIL" and "Ezra", so the families are renamed; the
copyright and licence records are kept. Usage: local/venv/bin/python -I scripts/build-ink-fonts.py
"""
import hashlib
import io
import json
import os
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib.tables import otTables
from fontTools.misc.xmlWriter import XMLWriter
from fontTools.otlLib import builder as otl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'public/fonts/SILEOT.ttf')
OUT = os.path.join(ROOT, 'public/fonts')


def accent_glyphs(f):
    cmap = f.getBestCmap()
    acc = {cmap[c] for c in range(0x591, 0x5B0) if c in cmap}
    meteg = cmap[0x5BD]
    marks = acc | {meteg}
    # closure check: every substitution output that comes from an accent is an accent glyph
    for lk in f['GSUB'].table.LookupList.Lookup:
        for st in lk.SubTable:
            t = type(st).__name__
            if t == 'SingleSubst':
                for a, b in st.mapping.items():
                    if (a in marks) != (b in marks):
                        sys.exit(f'single subst {a} -> {b} crosses the accent set')
            elif t == 'MultipleSubst':
                for a, seq in st.mapping.items():
                    if a in marks and any(g not in marks and 'space' not in g for g in seq):
                        sys.exit(f'multiple subst {a} -> {seq} makes an inked non-accent')
            elif t == 'LigatureSubst':
                for first, ligs in st.ligatures.items():
                    for lg in ligs:
                        comps = [first] + lg.Component
                        if lg.LigGlyph in marks:
                            continue  # e.g. holam + accent -> accent, dotted circle + accent -> accent
                        if any(c in acc for c in comps):
                            sys.exit(f'ligature {comps} -> {lg.LigGlyph} swallows an accent')
                        # hataf + meteg -> one glyph: drawn with the letters (its meteg is never coloured apart; ui/paint.ts)
    return acc, meteg


# tt-0id / tt-kkp: the letters whose vowel below is centred, and the mark that stands for each vowel class of lookup 1
# (the class's vowel is centred by its ink: class 0 sheva/hiriq, 1 tsere/segol/patah/qamats/qubuts, 2 hataf,
# 3 hataf+meteg).
DR_BASES = ['dalet', 'resh', 'daletrafe']
# reference batch 20 (shots/b20): the original keeps the vowel still under a dalet with a dagesh (Deut 1:2, 2:1, 1:36, 1:19),
# with or without a yetiv, and moves it under one without (Deut 1:1). No rule names these, so their vowels keep Ezra's
# place. (b16's yetiv rule is gone: its only witness, Deut 1:19, has a dagesh.) Both b20 inferences VERIFIED by reference
# batch 52 (shots/b52): reshdagesh keeps its vowel too (Ps 52:5 w2 רָּ֣ע: the qamats stays), and a yetiv on a resh
# without a dagesh does not keep the vowel still (Deut 15:5 w1 and 4:6 w15 רַ֚ק: the patah moves 3 px, the yetiv stays).
DR_STILL = ['daletdagesh', 'reshdagesh']
DR_LOOKUP = 1        # Ezra's mark-to-base lookup for a vowel alone below its letter (its anchors give each class's shift)
DR_ATTACH = 19       # Ezra's mark-to-mark lookup that hangs meteg, a lower accent, dehi or yetiv on the vowel before it
DR_GAP = 60          # a moved vowel keeps at least this much (font units) between its ink and a mark hung on it
DR_CLASS_REF = {0: 'sheva', 1: 'qamats', 2: 'hatafpatah', 3: 'hatafpatahmeteg'}


def centre_dalet_resh(f, stock):
    """Appends to f's GPOS one contextual lookup, run last in 'mark', that moves the vowel below dalet/resh (and their
    dagesh/rafe forms) left by a SinglePos x placement, so that it is centred on the letter's ink; a mark that Ezra hangs
    on that vowel (lookup 19) gets the opposite placement, so it stays where Ezra puts it. Where Ezra sets such a mark
    beside the vowel on the left (meteg, munah, merkha...), the vowel moves only as far as keeps DR_GAP between them. A
    vowel under DR_STILL (a dagesh) does not move: no rule names those bases. Ezra's own lookups are not changed.
    Ink is measured in `stock` (Ezra, every outline there). Returns the full shifts {(base, class): dx} and the index of
    the new lookup."""
    gs = stock.getGlyphSet()

    def ink(g):
        p = BoundsPen(gs)
        gs[g].draw(p)
        return p.bounds

    gm = f.getReverseGlyphMap()
    gpos = f['GPOS'].table
    lk = gpos.LookupList.Lookup[DR_LOOKUP]
    if lk.LookupType != 4 or len(lk.SubTable) != 1:
        sys.exit(f'GPOS lookup {DR_LOOKUP} is not the one mark-to-base subtable this was written for')
    st = lk.SubTable[0]
    marks = dict(zip(st.MarkCoverage.glyphs, st.MarkArray.MarkRecord))
    classes = {}
    for g, mr in marks.items():
        classes.setdefault(mr.Class, set()).add(g)
    if set(classes) != set(DR_CLASS_REF) or any(DR_CLASS_REF[c] not in classes[c] for c in DR_CLASS_REF):
        sys.exit(f'lookup {DR_LOOKUP} mark classes are not the expected vowel classes: {classes}')
    vowels = sorted(marks)
    shifts = {}
    for base in DR_BASES:
        b = ink(base)
        centre = (b[0] + b[2]) / 2
        rec = st.BaseArray.BaseRecord[st.BaseCoverage.glyphs.index(base)]
        for cls, a in enumerate(rec.BaseAnchor):
            ref = DR_CLASS_REF[cls]
            m = ink(ref)
            shifts[(base, cls)] = round(centre - (m[0] + m[2]) / 2 + marks[ref].MarkAnchor.XCoordinate) - a.XCoordinate
    mm = gpos.LookupList.Lookup[DR_ATTACH]
    if mm.LookupType != 6 or len(mm.SubTable) != 1:
        sys.exit(f'GPOS lookup {DR_ATTACH} is not the one mark-to-mark subtable this was written for')
    mm = mm.SubTable[0]
    m1 = dict(zip(mm.Mark1Coverage.glyphs, mm.Mark1Array.MarkRecord))
    m2 = dict(zip(mm.Mark2Coverage.glyphs, mm.Mark2Array.Mark2Record))
    hung = sorted(m1)
    if not {'yetiv', 'meteg'} <= set(m1) or not set(vowels) <= set(m2):
        sys.exit(f'lookup {DR_ATTACH} does not hang yetiv and meteg on every vowel')
    if set(DR_BASES) & set(DR_STILL) or not set(DR_BASES + DR_STILL) <= set(st.BaseCoverage.glyphs):
        sys.exit(f'DR_BASES {DR_BASES} and DR_STILL {DR_STILL} must be disjoint bases of lookup {DR_LOOKUP}')

    def room(v, n):
        """The ink gap between vowel v and mark n hung on it, n on the left (inf if n lies to the right)."""
        dx = m2[v].Mark2Anchor[m1[n].Class].XCoordinate - m1[n].MarkAnchor.XCoordinate
        bv, bn = ink(v), ink(n)
        if (bn[0] + bn[2]) / 2 + dx >= (bv[0] + bv[2]) / 2:
            return float('inf')
        return bv[0] - (bn[2] + dx)

    gdef = f['GDEF'].table.GlyphClassDef.classDefs
    below = sorted(g for g in f.getGlyphOrder() if gdef.get(g) == 3 and ink(g) and ink(g)[3] < 0)
    single = {}

    def place(dx, glyphs):
        """The index of a SinglePos lookup that adds dx to the x placement of `glyphs` (one lookup per value)."""
        if (dx, tuple(glyphs)) not in single:
            sub = otl.buildSinglePosSubtable({g: otl.buildValue({'XPlacement': dx}) for g in glyphs}, gm)
            gpos.LookupList.Lookup.append(otl.buildLookup([sub], flags=0))
            single[(dx, tuple(glyphs))] = len(gpos.LookupList.Lookup) - 1
        return single[(dx, tuple(glyphs))]

    def chain(back, inp, ahead, recs):
        c = otTables.ChainContextPos()
        c.Format = 3
        c.BacktrackGlyphCount, c.BacktrackCoverage = len(back), [otl.buildCoverage(x, gm) for x in back]
        c.InputGlyphCount, c.InputCoverage = len(inp), [otl.buildCoverage(x, gm) for x in inp]
        c.LookAheadGlyphCount, c.LookAheadCoverage = len(ahead), [otl.buildCoverage(x, gm) for x in ahead]
        c.PosLookupRecord = []
        for i, li in recs:
            r = otTables.PosLookupRecord()
            r.SequenceIndex, r.LookupListIndex = i, li
            c.PosLookupRecord.append(r)
        c.PosCount = len(c.PosLookupRecord)
        return c

    # The rules, the first that matches wins: (1) a vowel with a mark hung on it (meteg, an accent below, dehi, yetiv):
    # the vowel moves (clamped by DR_GAP) and the mark back; (2) a vowel with any other mark below after it: no move
    # (none in the WLC); (3) a vowel alone: the full shift. A vowel under DR_STILL matches none of them.
    groups = {}
    for (base, cls), dx in shifts.items():
        groups.setdefault((cls, dx), []).append(base)
    pairs, alone = [], []
    for (cls, dx), bases in sorted(groups.items()):
        if dx >= 0:
            sys.exit(f'{bases} class {cls}: the centred vowel is not left of the stock one ({dx})')
        same = {}  # vowels of the class with the same clamped shift for every hung mark share their rules
        for v in sorted(classes[cls]):
            by = {}
            for n in hung:
                by.setdefault(min(0, max(dx, -(room(v, n) - DR_GAP))), []).append(n)
            same.setdefault(tuple((s, tuple(ns)) for s, ns in sorted(by.items())), []).append(v)
        for by, vs in same.items():
            for s, ns in by:
                pairs.append(chain([bases], [vs, list(ns)], [], [(0, place(s, vowels)), (1, place(-s, hung))] if s else []))
        alone.append(chain([bases], [sorted(classes[cls])], [below], []))
        alone.append(chain([bases], [sorted(classes[cls])], [], [(0, place(dx, vowels))]))
    gpos.LookupList.Lookup.append(otl.buildLookup(pairs + alone, flags=0))
    gpos.LookupList.LookupCount = len(gpos.LookupList.Lookup)
    ctx = gpos.LookupList.LookupCount - 1
    for fr in gpos.FeatureList.FeatureRecord:
        if fr.FeatureTag == 'mark' and ctx not in fr.Feature.LookupListIndex:  # a Feature may be shared by records
            fr.Feature.LookupListIndex.append(ctx)
            fr.Feature.LookupCount = len(fr.Feature.LookupListIndex)
    return shifts, ctx


def check_gpos_appended(path, ctx):
    """The built GPOS is Ezra's with lookups appended and the last one added at the end of every 'mark' feature, nothing
    else: the script list and every stock lookup decompile to the same XML, and each feature keeps its stock lookups."""
    def xml(obj, font):
        w = XMLWriter(io.StringIO())
        obj.toXML(w, font)
        return w.file.getvalue()
    sf, bf = TTFont(SRC), TTFont(path)
    a, b = sf['GPOS'].table, bf['GPOS'].table
    n = len(a.LookupList.Lookup)
    if xml(a.ScriptList, sf) != xml(b.ScriptList, bf):
        sys.exit(f'{path}: GPOS script list differs')
    if len(b.LookupList.Lookup) != ctx + 1 or ctx < n:
        sys.exit(f'{path}: {len(b.LookupList.Lookup)} lookups, the new one at {ctx}, Ezra has {n}')
    for i in range(n):
        if xml(a.LookupList.Lookup[i], sf) != xml(b.LookupList.Lookup[i], bf):
            sys.exit(f'{path}: GPOS lookup {i} differs from Ezra\'s')
    fa, fb = a.FeatureList.FeatureRecord, b.FeatureList.FeatureRecord
    if [r.FeatureTag for r in fa] != [r.FeatureTag for r in fb]:
        sys.exit(f'{path}: GPOS features differ')
    for x, y in zip(fa, fb):
        want = list(x.Feature.LookupListIndex) + ([ctx] if x.FeatureTag == 'mark' else [])
        if list(y.Feature.LookupListIndex) != want:
            sys.exit(f'{path}: feature {x.FeatureTag} lookups {list(y.Feature.LookupListIndex)}, want {want}')


# tt-kkp: words shaped with HarfBuzz in Ezra SIL and in the centred face, for tests/unit/dalet-resh.test.ts
FIXTURE = os.path.join(ROOT, 'tests/fixtures/dr-centred-shaping.json')
FIXTURE_WORDS = {
    'resh qamats': 'רָ',
    'dalet qamats': 'דָ',
    'Gen 1:1 bara': 'בָּרָ֣א',
    'Gen 1:1 haarets': 'הָאָ֖רֶץ',
    'Lev 10:6 rasheichem': 'רָֽאשֵׁיכֶ֥ם',
    'Ps 10:2 rasha': 'רָ֭שָׁע',
    'Deut 1:19 derech': 'דֶּ֚רֶךְ',
    # reference batch 20 (shots/b20), the words as the app renders them from readings.jsonl
    'Deut 1:1 vedi': 'וְדִ֥י',
    'Deut 1:2 derech': 'דֶּ֖רֶךְ',
    'Deut 2:1 derech': 'דֶּ֣רֶךְ',
    'Deut 1:36 darach': 'דָּֽרַךְ־בָּ֖הּ',
    'Deut 2:10 verav': 'וְרַ֛ב',
    'Deut 2:24 rash': 'רָ֑שׁ',
    'Deut 3:19 rak': 'רַ֠ק',
    'Gen 16:13 roi': 'רֳאִ֑י',
    # reference batch 52 (shots/b52): the two b20 inferences, observed (rendered from readings.jsonl)
    'Deut 15:5 rak': 'רַ֚ק',
    'Deut 4:6 rak': 'רַ֚ק',
    'Ps 52:5 ra': 'רָּ֣ע',
}
FIXTURE_FONTS = ['SILEOT.ttf', 'TTHebrewCentred.ttf', 'TTInkLettersCentred.ttf', 'TTInkMarksCentred.ttf', 'TTInkMetegCentred.ttf']


def shaper(path):
    """shape(text) -> [(glyph, cluster, ink x range or None, below the baseline)] in visual order (HarfBuzz)."""
    import uharfbuzz as hb  # uharfbuzz 0.57.0 in local/venv
    font = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
    tt = TTFont(path)
    order, gs = tt.getGlyphOrder(), tt.getGlyphSet()

    def shape(text):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(font, buf, {})
        x, out = 0, []
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            name = order[info.codepoint]
            p = BoundsPen(gs)
            gs[name].draw(p)
            b = p.bounds
            gx = x + pos.x_offset
            out.append((name, info.cluster, [gx + b[0], gx + b[2]] if b else None, bool(b and b[3] < 0)))
            x += pos.x_advance
        return out
    return shape


def write_fixture():
    stock, cen = shaper(SRC), shaper(os.path.join(OUT, 'TTHebrewCentred.ttf'))
    words = {}
    for key, text in FIXTURE_WORDS.items():
        a, b = stock(text), cen(text)
        if [g[:2] for g in a] != [g[:2] for g in b]:
            sys.exit(f'{key}: the centred face shapes other glyphs')
        words[key] = {'text': text, 'glyphs': [{'name': x[0], 'cluster': x[1], 'stock': x[2], 'centred': y[2], 'below': x[3]}
                                               for x, y in zip(a, b) if x[2]]}
    fonts = {f: hashlib.sha256(open(os.path.join(OUT, f), 'rb').read()).hexdigest() for f in FIXTURE_FONTS}
    with open(FIXTURE, 'w', encoding='utf8') as fh:
        json.dump({'note': 'Written by scripts/build-ink-fonts.py with HarfBuzz: ink x ranges in font units, in Ezra SIL '
                   '(stock) and TT Hebrew Centred (centred), visual order. Read by tests/unit/dalet-resh.test.ts.',
                   'gap': DR_GAP, 'fonts': fonts, 'words': words}, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    print(f'{os.path.relpath(FIXTURE, ROOT)} written')


def build(keep, family, filename, note, centred=False):
    f = TTFont(SRC, recalcBBoxes=False, recalcTimestamp=False)
    glyf = f['glyf']
    for name in f.getGlyphOrder():
        if not keep(name):
            glyf[name] = Glyph()  # no contours, no instructions; the advance (hmtx) is untouched
    if centred:
        shifts, ctx = centre_dalet_resh(f, TTFont(SRC))
    name = f['name']
    kept = {0, 7, 13, 14}  # copyright, trademark, licence, licence URL
    name.names = [n for n in name.names if n.nameID in kept]
    ps = family.replace(' ', '')
    what = f'with outlines removed: {note}' if note else 'with its outlines'
    desc = (f'Ezra SIL 2.51 {what}. ' + ('A GPOS lookup added that centres the vowel below dalet and resh; other shaping '
            'tables unchanged. ' if centred else 'Shaping tables unchanged. ')
            + 'Built by scripts/build-ink-fonts.py for TropeTrainer' + (' ink layers.' if note else '.'))
    for nid, val in {1: family, 2: 'Regular', 3: f'{ps}-Regular; derived from Ezra SIL 2.51', 4: family,
                     5: 'Version 2.51; tt-ink 1', 6: f'{ps}-Regular', 10: desc}.items():
        name.setName(val, nid, 3, 1, 0x409)
        name.setName(val, nid, 1, 0, 0)
    path = os.path.join(OUT, filename)
    f.save(path)
    print(f'{filename}: {os.path.getsize(path)} bytes')
    if centred:
        check_gpos_appended(path, ctx)
    if centred and filename == 'TTHebrewCentred.ttf':
        print(f'  GPOS lookups {len(TTFont(SRC)["GPOS"].table.LookupList.Lookup)}-{ctx} added; full shifts:')
        for (base, cls), dx in shifts.items():
            print(f'  {base} class {cls} ({DR_CLASS_REF[cls]}): {dx}')


def main():
    f = TTFont(SRC)
    acc, meteg = accent_glyphs(f)
    marks = acc | {meteg}
    build(lambda g: g not in marks, 'TT Ink Letters', 'TTInkLetters.ttf', 'the accents and meteg')
    build(lambda g: g in marks, 'TT Ink Marks', 'TTInkMarks.ttf', 'all but the accents and meteg')
    build(lambda g: g == meteg, 'TT Ink Meteg', 'TTInkMeteg.ttf', 'all but meteg')
    # tt-0id: the centred variants (the default; Ezra's stock anchors when "Put vowels under stems" is ticked)
    build(lambda g: True, 'TT Hebrew Centred', 'TTHebrewCentred.ttf', None, centred=True)
    build(lambda g: g not in marks, 'TT Ink Letters Centred', 'TTInkLettersCentred.ttf', 'the accents and meteg', centred=True)
    build(lambda g: g in marks, 'TT Ink Marks Centred', 'TTInkMarksCentred.ttf', 'all but the accents and meteg', centred=True)
    build(lambda g: g == meteg, 'TT Ink Meteg Centred', 'TTInkMetegCentred.ttf', 'all but meteg', centred=True)
    write_fixture()


if __name__ == '__main__':
    main()
