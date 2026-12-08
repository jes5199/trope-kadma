// M3 gate 1: layout. Systems filled item by item (a word may run on), verse label slots, widths (bead tt-3k0).
import {
  layoutSystems, itemBody, itemTrail, itemWidth, CLEF_WIDTH, HYPHEN_ROOM, LABEL_SLOT, NOTE_MIN, REST_MIN, REST_TRAIL, WORD_GAP,
  type System,
} from '../../src/core/staff/layout';
import type { StaffItem, StaffNote, StaffRest } from '../../src/core/staff/model';
import type { ReadingRow } from '../../src/core/readings';

const row = (chapter: number, verse: number): ReadingRow =>
  ({ idx: 0, book: 'gen', chapter, verse, alt_idx: null, alt_tag: null, length: 0, text: '', xlat: '' });
const measure = (t: string) => t.length * 10; // 10 px per char
let ev = 0;
const n = (verse: number, word: number, syl: number, text: string | null, hyphenAfter = false): StaffNote => ({
  kind: 'note', ev: ev++, verse, word, syl, step: 4, acc: null, quarter: 0, glyph: { base: 'q', dots: 0 },
  slurToNext: false, lyric: text === null ? null : { text, bold: false, hyphenAfter }, extender: text === null,
});
const r = (verse: number, afterWord: number): StaffRest => ({ kind: 'rest', ev: ev++, verse, afterWord, glyph: { base: 'e', dots: 0 } });

describe('item body and trail', () => {
  it('body: the glyph\'s minimum or the lyric (or "__") when wider, centred on the head', () => {
    expect(itemBody(n(0, 0, 0, 'a'), measure)).toBe(NOTE_MIN.q);
    expect(itemBody(n(0, 0, 0, 'abcde'), measure)).toBe(50);
    expect(itemBody(n(0, 0, 0, null), measure)).toBe(20);
    expect(itemBody(r(0, 0), measure)).toBe(REST_MIN.e);
  });
  it('trail: hyphen room inside a word, the word gap after it, a rest\'s tail', () => {
    const its = [n(0, 0, 0, 'ab', true), n(0, 0, 1, 'cd'), r(0, 0), n(0, 1, 0, 'ef')];
    expect(its.map((_, i) => itemTrail(its, i))).toEqual([HYPHEN_ROOM, WORD_GAP, REST_TRAIL, WORD_GAP]);
    expect(itemWidth(its, 0, measure)).toBe(20 + HYPHEN_ROOM);
  });
  it('a melisma\'s notes: hyphen room after a hyphenated syllable ("ru - __ __ ach"), word gaps after a word\'s last ("yar __ __")', () => {
    const mid = [n(0, 0, 0, 'ru', true), n(0, 0, 0, null), n(0, 0, 0, null), n(0, 0, 1, 'ach')];
    expect(mid.map((_, i) => itemTrail(mid, i))).toEqual([HYPHEN_ROOM, HYPHEN_ROOM, HYPHEN_ROOM, WORD_GAP]);
    const end = [n(0, 0, 0, 'yar'), n(0, 0, 0, null), n(0, 0, 0, null), r(0, 0)];
    expect(end.map((_, i) => itemTrail(end, i))).toEqual([WORD_GAP, WORD_GAP, WORD_GAP, REST_TRAIL]);
  });
});

describe('layoutSystems', () => {
  // verse 0: word 0 = 3 syllables (one melisma) + rest; word 1; verse 1: word 0, word 1
  const items: StaffItem[] = [
    n(0, 0, 0, 'aaaa', true), n(0, 0, 1, 'bbbb', true), n(0, 0, 1, null), n(0, 0, 2, 'cccc'), r(0, 0),
    n(0, 1, 0, 'dddd'),
    n(1, 0, 0, 'eeee'), n(1, 1, 0, 'ffff', true), n(1, 1, 1, 'gggg'),
  ];
  const rows = [row(1, 1), row(1, 2)];
  const flat = (s: System[]) => s.flatMap((x) => x.items.map((p) => p.item));

  it('decor labels: false (the prayers staff, tef21 demo-shabbat-avot.png) draws no verse labels and keeps no room for them', () => {
    const s = layoutSystems(items, rows, 10_000, measure, { bars: new Map(), end: null, marker: null, labels: false });
    expect(s[0].verseLabels).toEqual([]);
    expect(s[0].items[0].x).toBe(CLEF_WIDTH);
  });
  it('everything fits on one wide system; label slots before each verse; slots contiguous', () => {
    const s = layoutSystems(items, rows, 10_000, measure);
    expect(s).toHaveLength(1);
    expect(flat(s)).toEqual(items);
    expect(s[0].verseLabels.map((l) => l.label)).toEqual(['1:1', '1:2']);
    expect(s[0].verseLabels[0].x).toBe(CLEF_WIDTH);
    // m3a/m3c: the label's left to the first body is LABEL_SLOT whatever the label
    expect(s[0].items[0].x).toBe(CLEF_WIDTH + LABEL_SLOT);
    const v2 = s[0].items.find((p) => p.item.verse === 1)!;
    expect(s[0].verseLabels[1].x + LABEL_SLOT).toBe(v2.x);
    s[0].items.forEach((p, i) => {
      expect(p.trail).toBe(itemTrail(items, i));
      expect(p.width).toBe(itemWidth(items, i, measure));
      if (i) expect(p.x).toBeGreaterThanOrEqual(s[0].items[i - 1].x + s[0].items[i - 1].width);
    });
  });

  it('narrow: systems fill item by item, so a word runs on to the next system (m3a "to -" / "hu"); nothing lost', () => {
    let inWord = 0;
    for (const w of [150, 200, 250, 300, 400, 500]) {
      const s = layoutSystems(items, rows, w, measure);
      expect(flat(s), `width ${w}`).toEqual(items);
      for (let k = 1; k < s.length; k++) {
        const prev = s[k - 1], first = s[k].items[0];
        const lead = s[k].verseLabels[0]?.x === CLEF_WIDTH ? first.x - CLEF_WIDTH : 0;
        expect(prev.width + lead + first.width, `width ${w}, break ${k}: the item would not have fitted`).toBeGreaterThan(w);
        const a = prev.items.at(-1)!.item, b = first.item;
        if (a.kind === 'note' && b.kind === 'note' && a.verse === b.verse && a.word === b.word) inWord++;
      }
      for (const sys of s) if (sys.items.length > 1) expect(sys.width, `width ${w}`).toBeLessThanOrEqual(w);
    }
    expect(inWord).toBeGreaterThan(0);
  });

  it('a verse label never ends a system: it travels with its verse\'s first item', () => {
    for (const w of [100, 150, 200, 250, 300]) {
      const s = layoutSystems(items, rows, w, measure);
      for (const sys of s) for (const l of sys.verseLabels) {
        const next = sys.items.find((p) => p.x === l.x + LABEL_SLOT);
        expect(next, `width ${w} ${l.label}`).toBeDefined();
        const r0 = rows[next!.item.verse];
        expect(`${r0.chapter}:${r0.verse}`).toBe(l.label);
        expect(items.findIndex((i) => i.verse === next!.item.verse)).toBe(items.indexOf(next!.item));
      }
      expect(s.flatMap((x) => x.verseLabels.map((l) => l.label))).toEqual(['1:1', '1:2']);
    }
  });

  it('an item wider than the system is placed alone', () => {
    const s = layoutSystems(items, rows, 50, measure);
    expect(flat(s)).toEqual(items);
    expect(s.every((x) => x.items.length === 1)).toBe(true);
  });
});
