// M5 Z: staff decorations (src/core/staff/decor.ts → layout → geometry). Barlines at the text's row breaks (Psalms
// only), the end double bar, the red section marker, and one slur per melisma run (tt-3k0). Hand-written fixtures;
// the corpus check (real Psalm 150 / Esther / Isaiah / Genesis) is tests/corpus/staff-decor.test.ts.
import { lineBreakBars, partMarker, staffDecor, NO_DECOR } from '../../src/core/staff/decor';
import { layoutSystems, labelWidth, BAR_SPACE, BAR_INSET, CLEF_WIDTH, END_BAR_SHIFT, END_BAR_SPACE, DOUBLE_GAP } from '../../src/core/staff/layout';
import { drawSystem, stepY, HEAD_RY, MARKER_RISE } from '../../src/ui/staffGeometry';
import type { StaffItem, StaffNote, StaffRest } from '../../src/core/staff/model';
import type { ReadingRow } from '../../src/core/readings';

const row = (verse: number, text: string): ReadingRow =>
  ({ idx: 0, book: 'psa', chapter: 150, verse, alt_idx: null, alt_tag: null, length: 0, text, xlat: '' });
const measure = (t: string) => t.length * 10;
let ev = 0;
const n = (verse: number, word: number, syl: number, text: string | null, extra: Partial<StaffNote> = {}): StaffNote => ({
  kind: 'note', ev: ev++, verse, word, syl, step: 4, acc: null, quarter: 0, glyph: { base: 'q', dots: 0 },
  slurToNext: false, lyric: text === null ? null : { text, bold: false, hyphenAfter: false }, extender: text === null, ...extra,
});
const r = (verse: number, afterWord: number): StaffRest => ({ kind: 'rest', ev: ev++, verse, afterWord, glyph: { base: 'e', dots: 0 } });

// Two verses shaped like Ps 150:1 and 150:2: "A B? = C D? = = E F00?" / "G H? = I J00?" (`=` gap words are not sung).
const rows = [row(1, 'A B? = C D? = = E F00? '), row(2, 'G H? = I J00? ')];
const items: StaffItem[] = [
  n(0, 0, 0, 'a'), n(0, 1, 0, 'b'), r(0, 1), // row break after B → bar before C
  n(0, 3, 0, 'c'), n(0, 4, 0, 'd'), r(0, 4), // break after D
  n(0, 7, 0, 'e'), r(0, 7), n(0, 8, 0, 'f'), r(0, 8), // E's rest: no break (no `?` on E); break after F (verse end)
  n(1, 0, 0, 'g'), n(1, 1, 0, 'h'), r(1, 1), // break after H
  n(1, 3, 0, 'i'), n(1, 4, 0, 'j'), r(1, 4), // last: the end bar, not a bar
];
const LAST = { last: true }, MID = { last: false };
const idx = (pred: (it: StaffItem) => boolean) => items.findIndex(pred);
const first = (v: number, w: number) => idx((it) => it.kind === 'note' && it.verse === v && it.word === w);

describe('barline rule: a bar before the first item after a text row break (`?`)', () => {
  it('bars before C, E, G, I; not before the rest that closes a row, not inside a row, not at the very end', () => {
    expect([...lineBreakBars(items, rows)]).toEqual([first(0, 3), first(0, 7), first(1, 0), first(1, 3)]);
  });
  it('a disjunctive rest inside a row (after E) gets no bar', () => {
    expect(lineBreakBars(items, rows).has(first(0, 8))).toBe(false);
  });
  it('a `?` on a word that is not sung (a gap word) still breaks the row', () => {
    const rs = [row(1, 'A = ? B')];
    const its: StaffItem[] = [n(0, 0, 0, 'a'), n(0, 3, 0, 'b')];
    expect([...lineBreakBars(its, rs)]).toEqual([1]);
  });
  it('only Psalms (Tehillim) draw them; Torah, Esther, Haftarah none (R-BAR)', () => {
    const part = { key: 'R1', label: 'Ch. 150' };
    const ps = staffDecor(items, rows, 'Tehillim', part, LAST);
    expect([...ps.bars.entries()]).toEqual([...lineBreakBars(items, rows)].map((i) => [i, 'single']));
    for (const t of ['Torah', 'Maftir', 'Esther', 'Haftarah']) expect(staffDecor(items, rows, t, part, LAST).bars.size, t).toBe(0);
  });
});

describe('the end bar (tt-c57): only where the whole reading ends', () => {
  const part = { key: 'R1', label: 'Ch. 1' };
  it('the reading\'s last tab ends with a double bar, every type', () => {
    for (const t of ['Tehillim', 'Torah', 'Esther', 'Haftarah', 'Eichah']) expect(staffDecor(items, rows, t, part, LAST).end, t).toBe('double');
  });
  it('a tab the reading runs on past gets no end bar (Esther 1:22, Sheini 2:19, RC haftarah Section 1), Psalms too', () => {
    for (const t of ['Tehillim', 'Torah', 'Esther', 'Haftarah', 'Eichah']) expect(staffDecor(items, rows, t, part, MID).end, t).toBeNull();
  });
  it('R-EOB-NO-BAR (door b55): a Torah book\'s end with the Maftir following (Lev 27:34 Sh\'vi\'i) has none', () => {
    expect(staffDecor(items, rows, 'Torah', { key: 'SHVII', label: "Sh'vi'i" }, { last: false, endOfBook: true }).end).toBeNull();
    expect(staffDecor(items, rows, 'Torah', { key: 'MAFTIR', label: 'Maftir' }, { last: true, endOfBook: true }).end).toBe('double');
  });
  it('no items: no end bar', () => {
    expect(staffDecor([], rows, 'Torah', part, LAST).end).toBeNull();
  });
});

describe('a folded repeat (tt-p91, Eichah 5:21 after 5:22): R-REPEAT-RUN-ON (door b58), its key over it on the same system', () => {
  const at = first(1, 0); // the "repeat" starts at verse row 1
  const decor = staffDecor(items, rows, 'Eichah', { key: 'R1.5', label: 'Ch. 5' }, { last: true, again: { at, marker: 'R2' } });
  it('decor: a marker (no break) at the repeat\'s first item, the end double bar, no marker on the tab (a later chapter)', () => {
    expect(decor.breaks).toBeUndefined();
    expect([...(decor.markers ?? new Map()).entries()]).toEqual([[at, 'R2']]);
    expect(decor.end).toBe('double');
    expect(decor.marker).toBeNull();
  });
  it('layout: on a wide pane the repeat runs on, "R2" over its verse label mid-system; no bar at the seam', () => {
    const s = layoutSystems(items, rows, 100_000, measure, decor);
    expect(s).toHaveLength(1);
    const l = s[0].verseLabels.find((x) => x.marker === 'R2')!;
    expect(l).toMatchObject({ label: '150:2', marker: 'R2' });
    expect(l.x).toBeGreaterThan(CLEF_WIDTH);
    expect(s[0].bars.map((b) => b.kind)).toEqual(['double']);
  });
  it('Psalms: no row-break bar at the repeat\'s start', () => {
    const d = staffDecor(items, rows, 'Tehillim', { key: 'R1', label: 'Ch. 150' }, { last: true, again: { at, marker: 'R2' } });
    expect(lineBreakBars(items, rows).has(at)).toBe(true);
    expect(d.bars.has(at)).toBe(false);
  });
});

describe('section marker', () => {
  it('an R section shows its key ("R1"); a later "Ch. N" tab of it shows none', () => {
    expect(partMarker({ key: 'R1', label: 'Ch. 150' })).toBe('R1');
    expect(partMarker({ key: 'R1', label: 'Section 1' })).toBe('R1');
    expect(partMarker({ key: 'R2', label: 'Reading 2' })).toBe('R2');
    expect(partMarker({ key: 'R1.2', label: 'Ch. 2' })).toBeNull();
  });
  it('an aliyah shows its name, except Rishon (m3a: no marker over Gen 1:1; p23: "Sheini" over 2:4)', () => {
    expect(partMarker({ key: 'KOHEN', label: 'Rishon' })).toBeNull();
    expect(partMarker({ key: 'LEVI', label: 'Sheini' })).toBe('Sheini');
    expect(partMarker({ key: 'MAFTIR', label: 'Maftir' })).toBe('Maftir');
    expect(partMarker({ key: 'CHATANBEREISHEETBARA', label: 'Chatan Bereisheet Bara' })).toBe('ChatanBereisheetBara'); // OBSERVED batch 7
    expect(partMarker({ key: 'CHATANHATORAH', label: 'Chatan HaTorah' })).toBe('ChatanHaTorah');
  });
});

describe('layout with decorations', () => {
  const decor = staffDecor(items, rows, 'Tehillim', { key: 'R1', label: 'Ch. 150' }, LAST);
  const flat = (s: ReturnType<typeof layoutSystems>) => s.flatMap((x) => x.items.map((p) => p.item));

  it('wide: one system; a bar BAR_INSET into a BAR_SPACE before each barred item (and before its verse label)', () => {
    const s = layoutSystems(items, rows, 100_000, measure, decor);
    expect(s).toHaveLength(1);
    expect(flat(s)).toEqual(items);
    const singles = s[0].bars.filter((b) => b.kind === 'single');
    expect(singles).toHaveLength(4);
    for (const b of singles) {
      const next = s[0].items.find((p) => p.x > b.x)!;
      const label = s[0].verseLabels.find((l) => l.x > b.x && l.x < next.x);
      expect(b.x + BAR_SPACE - BAR_INSET).toBe(label ? label.x : next.x);
      expect(decor.bars.has(items.indexOf(next.item))).toBe(true);
    }
  });
  it('the end: one double bar after the last item\'s body, in its trail (m3c: hard after the closing rest), counted in the width', () => {
    const s = layoutSystems(items, rows, 100_000, measure, decor);
    const last = s[0].items.at(-1)!;
    const end = s[0].bars.filter((b) => b.kind === 'double');
    expect(end).toHaveLength(1);
    expect(end[0].x).toBe(last.x + last.width + END_BAR_SHIFT);
    expect(end[0].x).toBeGreaterThan(last.x + (last.width - last.trail) / 2); // past the closing rest's centre
    expect(end[0].x + DOUBLE_GAP).toBeLessThan(last.x + last.width + END_BAR_SPACE);
    expect(s[0].width).toBe(last.x + last.width + END_BAR_SPACE);
  });
  it('a row that ends a system: its bar opens the next system, right after the clef', () => {
    let hit = false;
    for (const w of [80, 120, 160, 200, 260]) {
      const s = layoutSystems(items, rows, w, measure, decor);
      expect(flat(s)).toEqual(items);
      expect(s.flatMap((x) => x.bars).length, `width ${w}`).toBe(5);
      for (const sys of s.slice(1)) {
        if (!decor.bars.has(items.indexOf(sys.items[0].item))) continue;
        hit = true;
        expect(sys.bars[0].x, `width ${w}`).toBe(CLEF_WIDTH + BAR_INSET);
      }
    }
    expect(hit).toBe(true);
  });
  it('the marker rides on the first verse label only', () => {
    const s = layoutSystems(items, rows, 100_000, measure, decor);
    expect(s[0].verseLabels.map((l) => l.marker)).toEqual(['R1', undefined]);
    expect(s[0].verseLabels[0].x).toBe(CLEF_WIDTH);
    expect(s[0].items[0].x).toBe(CLEF_WIDTH + labelWidth('150:1', measure));
  });
  it('no decorations: no bars, no marker, the old widths', () => {
    const a = layoutSystems(items, rows, 100_000, measure);
    const b = layoutSystems(items, rows, 100_000, measure, NO_DECOR);
    expect(a).toEqual(b);
    expect(a[0].bars).toEqual([]);
    expect(a[0].verseLabels.every((l) => l.marker === undefined)).toBe(true);
  });
});

describe('drawing: barlines, the double bar, the marker', () => {
  const decor = staffDecor(items, rows, 'Tehillim', { key: 'R1', label: 'Ch. 150' }, LAST);
  const [sys] = layoutSystems(items, rows, 100_000, measure, decor);
  const d = drawSystem(sys, { measure });
  it('a stroke per single bar, two for the double, from the top staff line to the bottom one', () => {
    expect(d.barlines).toHaveLength(4 + 2);
    for (const l of d.barlines) { expect(l.x1).toBe(l.x2); expect(l.y1).toBe(d.top); expect(l.y2).toBe(d.top + stepY(2)); }
    const [a, b] = d.barlines.slice(-2);
    expect(b.x1 - a.x1).toBe(DOUBLE_GAP);
  });
  it('"R1" in the marker layer, left-aligned with "150:1", MARKER_RISE above the lyric line', () => {
    expect(d.markers).toEqual([{ x: sys.verseLabels[0].x, y: d.lyricY - MARKER_RISE, text: 'R1', anchor: 'start' }]);
    expect(d.labels[0].x).toBe(d.markers[0].x);
  });
});

describe('one slur per melisma run (tt-3k0)', () => {
  // PAZER-like: "me" sung on six notes (five extenders), then "set"
  const run = (step: number): StaffItem[] => [
    n(0, 0, 0, 'me', { step, slurToNext: true }),
    ...[1, 2, 3, 4].map(() => n(0, 0, 0, null, { step, slurToNext: true })),
    n(0, 0, 0, null, { step }),
    n(0, 0, 1, 'set', { step }),
  ];
  const draw = (its: StaffItem[]) => drawSystem({ width: 600, verseLabels: [], bars: [],
    items: its.map((item, i) => ({ item, x: 40 + i * 40, width: 40, trail: 0 })) }, { measure });

  it('six notes, five extenders, ONE slur from the first head to the last', () => {
    const d = draw(run(5));
    expect(d.extenders).toHaveLength(5);
    expect(d.slurs).toHaveLength(1);
    const m = /^M(\S+) (\S+) Q\S+ \S+ (\S+) (\S+)$/.exec(d.slurs[0])!;
    expect(Number(m[1])).toBe(d.heads[0].cx + 1);
    expect(Number(m[3])).toBe(d.heads[5].cx - 1);
  });
  it('two runs → two slurs (not one per pair of notes)', () => {
    const d = draw([...run(5), ...run(5).map((it) => ({ ...it, word: 1 }))]);
    expect(d.slurs).toHaveLength(2);
  });
  it('under the heads when the stems go up (A4), over them when they go down (C5)', () => {
    const lo = draw(run(5)), hi = draw(run(7));
    const y = (p: string) => Number(/^M\S+ (\S+)/.exec(p)![1]);
    expect(y(lo.slurs[0])).toBe(lo.heads[0].cy + HEAD_RY + 2);
    expect(y(hi.slurs[0])).toBe(hi.heads[0].cy - HEAD_RY - 2);
  });
});
