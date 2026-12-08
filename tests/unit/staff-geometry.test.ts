// Staff UI geometry (src/ui/staffGeometry.ts): step → y, stems, ledger lines, flags, and a hand-written system
// drawn into shapes (heads, slurs, lyrics, hyphens, extenders, box, current note). Independent of the core layout.
import {
  HALF, HEAD_RY, LYRIC_GAP, SP, dotPos, drawSystem, evShapes, flagCount, hasStem, headX, isOpen, itemBox, ledgerSteps, staffHighlights,
  stemLength, stemUp, stepY, systemOfEv, wordBox, REST, TROPE_ABOVE_DY, TROPE_ABOVE_ROOM, TROPE_BELOW_DY, TROPE_BELOW_ROOM, type SystemDraw,
} from '../../src/ui/staffGeometry';
import type { Glyph, StaffItem, StaffNote } from '../../src/core/staff/model';
import { HYPHEN, HYPHEN_ROOM, WORD_GAP, itemTrail, type System } from '../../src/core/staff/layout';

const g = (base: Glyph['base'], dots: 0 | 1 = 0): Glyph => ({ base, dots });
const note = (ev: number, word: number, syl: number, step: number, glyph: Glyph, extra: Partial<StaffNote> = {}): StaffNote => ({
  kind: 'note', ev, verse: 0, word, syl, step, acc: null, quarter: 0, glyph, slurToNext: false,
  lyric: { text: `w${word}s${syl}`, bold: false, hyphenAfter: false }, extender: false, ...extra,
});

describe('step → y', () => {
  it('lines: F5 (10) at 0, D5 8, B4 6, G4 4, E4 (2) at the bottom line, one space apart', () => {
    expect([10, 8, 6, 4, 2].map(stepY)).toEqual([0, SP, 2 * SP, 3 * SP, 4 * SP]);
  });
  it('a space is half a step below a line; C4 sits one space below the bottom line', () => {
    expect(stepY(9)).toBe(HALF);
    expect(stepY(0)).toBe(5 * SP);
  });
});

describe('stems, heads, flags', () => {
  it('stem up below the middle line, down from B4 upwards', () => {
    expect(stemUp(5)).toBe(true);
    expect(stemUp(6)).toBe(false);
    expect(stemUp(-3)).toBe(true);
    expect(stemUp(12)).toBe(false);
  });
  it('flags 0..4 by glyph; whole and half are open, whole has no stem', () => {
    expect((['w', 'h', 'q', 'e', 's', 't', 'f'] as const).map((b) => flagCount(g(b)))).toEqual([0, 0, 0, 1, 2, 3, 4]);
    expect(isOpen(g('w')) && isOpen(g('h')) && !isOpen(g('q'))).toBe(true);
    expect(hasStem(g('w'))).toBe(false);
    expect(hasStem(g('h'))).toBe(true);
  });
  it('stems lengthen for 3 and 4 flags', () => {
    expect(stemLength(g('s'))).toBe(stemLength(g('q')));
    expect(stemLength(g('t'))).toBe(stemLength(g('q')) + SP);
    expect(stemLength(g('f'))).toBe(stemLength(g('q')) + 2 * SP);
  });
  it('every rest glyph is a Noto Music rest (U+1D13B..U+1D141)', () => {
    for (const ch of Object.values(REST)) expect(ch.codePointAt(0)!).toBeGreaterThanOrEqual(0x1d13b);
    for (const ch of Object.values(REST)) expect(ch.codePointAt(0)!).toBeLessThanOrEqual(0x1d141);
  });
});

describe('ledger lines', () => {
  it('none inside the staff (D4 .. G5)', () => {
    for (let s = 1; s <= 11; s++) expect(ledgerSteps(s)).toEqual([]);
  });
  it('C4 one; B3 one (C4\'s line); A3 two; C3 four', () => {
    expect(ledgerSteps(0)).toEqual([0]);
    expect(ledgerSteps(-1)).toEqual([0]);
    expect(ledgerSteps(-2)).toEqual([0, -2]);
    expect(ledgerSteps(-7)).toEqual([0, -2, -4, -6]);
  });
  it('A5 one; C6 two', () => {
    expect(ledgerSteps(12)).toEqual([12]);
    expect(ledgerSteps(13)).toEqual([12]);
    expect(ledgerSteps(14)).toEqual([12, 14]);
  });
});

describe('dots', () => {
  it('a head in a space keeps its dot level; on a line the dot moves up half a space', () => {
    expect(dotPos(100, 5).y).toBe(stepY(5));
    expect(dotPos(100, 6).y).toBe(stepY(6) - HALF);
    expect(dotPos(100, 6).x).toBeGreaterThan(100);
  });
});

// "B' - rei - shit" with a melisma on rei, then an eighth rest, then "ba".
const items: StaffItem[] = [
  note(0, 0, 0, 6, g('t', 1), { lyric: { text: "B'", bold: false, hyphenAfter: true } }),
  note(1, 0, 1, 4, g('e'), { lyric: { text: 'rei', bold: true, hyphenAfter: true }, slurToNext: true }),
  note(2, 0, 1, 3, g('e'), { lyric: null, extender: true }),
  note(3, 0, 2, 0, g('q'), { lyric: { text: 'shit', bold: false, hyphenAfter: false }, acc: '#' }),
  { kind: 'rest', ev: 4, verse: 0, afterWord: 0, glyph: g('e') },
  note(5, 1, 0, 7, g('h'), { lyric: { text: 'ba', bold: false, hyphenAfter: false } }),
];
const sys: System = {
  width: 400,
  verseLabels: [{ x: 0, label: '1:1' }], bars: [],
  items: items.map((item, i) => ({ item, x: 30 + i * 40, width: 40, trail: itemTrail(items, i) })),
};
const measure = (t: string, _bold?: boolean) => t.length * 6;

describe('drawSystem (hand-written fixture)', () => {
  const d = drawSystem(sys, { measure });
  it('five staff lines, one clef, a head per note and a rest per rest', () => {
    expect(d.staffLines.length).toBe(5);
    expect(d.heads.map((h) => h.ev)).toEqual([0, 1, 2, 3, 5]);
    expect(d.rests.length).toBe(1);
    expect(d.rests[0].text).toBe(REST.e);
  });
  it('heads sit at their step and centre of their slot', () => {
    expect(d.heads[0].cy).toBe(d.top + stepY(6));
    expect(d.heads[0].cx).toBe(headX(sys.items[0]));
    // slot 30..70 less the hyphen room after it: the head centres over the lyric's part of the slot
    expect(d.heads[0].cx).toBe(30 + (40 - HYPHEN_ROOM) / 2);
    expect(d.heads[2].cx).toBe(110 + (40 - HYPHEN_ROOM) / 2); // continuation inside the word: the hyphen room after it
  });
  it('flags: 3 (t) + 1 + 1 + 0 + 0; every note here has a stem', () => {
    expect(d.flags.length).toBe(5);
    expect(d.stems.length).toBe(5);
  });
  it('the half note is open; one dot (the dotted 32nd); one ledger line (C4); one sharp', () => {
    expect(d.heads.filter((h) => h.open).map((h) => h.ev)).toEqual([5]);
    expect(d.dots.length).toBe(1);
    expect(d.ledgers.length).toBe(1);
    expect(d.ledgers[0].y1).toBe(d.top + stepY(0));
    expect(d.accidentals.map((a) => a.text)).toEqual(['♯']);
  });
  it('one slur, from rei to its continuation; extender under the continuation', () => {
    expect(d.slurs.length).toBe(1);
    expect(d.extenders.length).toBe(1);
    expect(d.extenders[0].x).toBe(d.heads[2].cx);
    expect(d.extenders[0].text).toBe('__');
  });
  it('Hebrew under music: the continuation mark is "-->" (shots/6nr/7-hebrew-under-music.png)', () => {
    const e = drawSystem(sys, { measure, extender: '-->' }).extenders;
    expect(e.map((x) => [x.text, x.x])).toEqual([['-->', d.heads[2].cx]]);
  });
  it('lyrics in order with bold; hyphens between B\'–rei and rei–shit only, between the texts', () => {
    expect(d.lyrics.map((l) => [l.text, !!l.bold])).toEqual([["B'", false], ['rei', true], ['shit', false], ['ba', false]]);
    expect(d.hyphens.length).toBe(2);
    expect(d.hyphens[0].x).toBeGreaterThan(d.heads[0].cx);
    expect(d.hyphens[0].x).toBeLessThan(d.heads[1].cx);
    // rei is sung on a melisma: its hyphen follows the syllable, before the extender (original: "ru - __ __ ach")
    expect(d.hyphens[1].x).toBe(d.heads[1].cx + measure('rei') / 2 + measure(HYPHEN) / 2);
    expect(d.hyphens[1].x).toBeLessThan(d.extenders[0].x - measure('__') / 2);
  });
  it('lyrics sit below every note\'s ink', () => {
    for (const h of d.heads) expect(d.lyrics[0].y).toBeGreaterThan(h.cy);
    for (const s of d.stems) expect(d.lyrics[0].y).toBeGreaterThan(Math.max(s.y1, s.y2));
  });
  it('the word box spans word 0\'s notes and not the rest or word 1', () => {
    const b = wordBox(d, { verse: 0, word: 0 });
    expect(b).not.toBeNull();
    expect(b!.x).toBe(30 - 2);
    expect(b!.x + b!.w).toBe(30 + 4 * 40 - WORD_GAP + 2);
  });
  it('the note box (playback) covers one item: its head and syllable, less the hyphen gap', () => {
    const b = itemBox(d, 1)!;
    expect(b.x).toBe(30 + 40 - 2);
    expect(b.x + b.w).toBe(30 + 2 * 40 - HYPHEN_ROOM + 2);
    expect(itemBox(d, 4)!.x).toBe(30 + 4 * 40 - 2); // the rest's slot during a rest
    expect(itemBox(d, 99)).toBeNull();
    expect(itemBox(d, null)).toBeNull();
  });
  it('the current event (2) is the only darker head, stem and flag', () => {
    const c = evShapes(d, 2);
    expect(c.heads.map((h) => h.ev)).toEqual([2]);
    expect(c.stems.length).toBe(1);
    expect(c.flags.length).toBe(1);
    expect(evShapes(d, 4).rests.length).toBe(1);
    expect(evShapes(d, null).heads).toEqual([]);
  });
  it('a click target per item naming its word (the rest names the word it follows)', () => {
    expect(d.hits.map((h) => `${h.verse}.${h.word}`)).toEqual(['0.0', '0.0', '0.0', '0.0', '0.0', '0.1']);
  });
  it('the verse label is drawn at the layout\'s x', () => {
    expect(d.labels).toEqual([expect.objectContaining({ text: '1:1', x: 0 })]);
  });
  it('staff lines run to the pane width when it is wider than the music', () => {
    expect(drawSystem(sys, { measure, width: 900 }).staffLines[0].x2).toBe(900);
    expect(drawSystem(sys, { measure }).staffLines[0].x2).toBe(400);
  });
  it('a qere\'s box leaves out the syllable its read prefix lent it (tt-1vl, shots/b2/2-qere-selected.png: from "tza")', () => {
    const lentSys = { ...sys, items: sys.items.map((p, i) => (i === 0 && p.item.kind === 'note' ? { ...p, item: { ...p.item, lent: true as const } } : p)) };
    const e = drawSystem(lentSys, { measure });
    expect(e.hits[0].lent).toBe(true);
    const b = wordBox(e, { verse: 0, word: 0 })!;
    expect(b.x).toBe(30 + 40 - 2); // from the second note's slot
    expect(b.x + b.w).toBe(30 + 4 * 40 - WORD_GAP + 2);
  });
  it('tropes on the transliteration (tt-jdj): each mark centred on its syllable, above or below; room made for them', () => {
    const withMarks = { ...sys, items: sys.items.map((p, i) => {
      if (p.item.kind !== 'note' || !p.item.lyric) return p;
      const marks = i === 3 ? { above: '', below: '\u0596' } : i === 5 ? { above: '\u0594', below: '' } : undefined;
      const text = i === 5 ? 'ba:' : p.item.lyric.text;
      return marks ? { ...p, item: { ...p.item, lyric: { ...p.item.lyric, text, marks } } } : p;
    }) };
    const e = drawSystem(withMarks, { measure });
    expect(d.tropes).toEqual([]);
    expect(e.tropes.map((t) => [t.text, t.y - e.lyricY])).toEqual([['\u00A0\u0596', TROPE_BELOW_DY], ['\u00A0\u0594', TROPE_ABOVE_DY]]);
    // centred on the syllable: shit's head x; ba's, less half the colon
    expect(e.tropes[0].x).toBe(e.lyrics.find((l) => l.text === 'shit')!.x);
    expect(e.tropes[1].x).toBe(e.lyrics.find((l) => l.text === 'ba:')!.x - measure(':') / 2);
    expect(e.lyricY).toBe(d.lyricY + TROPE_ABOVE_ROOM);
    expect(e.height - e.lyricY).toBe(d.height - d.lyricY + TROPE_BELOW_ROOM);
  });
  it('no word box when the current word is elsewhere or none', () => {
    expect(wordBox(d, { verse: 3, word: 0 })).toBeNull();
    expect(wordBox(d, null)).toBeNull();
  });
  it('the static drawing carries no highlight state (it is built once per layout)', () => {
    expect(JSON.stringify(drawSystem(sys, { measure }))).toBe(JSON.stringify(d));
    expect(d.evs).toEqual([0, 5]);
  });
});

describe('staffHighlights: a per-note update touches only the system(s) holding the note', () => {
  // three systems of two items each: evs 0-1, 2-3, 4-5
  const mk = (k: number): System => ({ width: 200, verseLabels: [], bars: [],
    items: [0, 1].map((j) => ({ item: note(2 * k + j, k, j, 4, g('e')), x: 40 + j * 40, width: 40, trail: 0 })) });
  const draws: SystemDraw[] = [0, 1, 2].map((k) => drawSystem(mk(k), { measure }));
  const touched = (h: ReturnType<typeof staffHighlights>) =>
    draws.map((_, i) => i).filter((i) => h.boxes[i] !== undefined || h.evs[i] !== undefined);

  it('systemOfEv finds the system by event span', () => {
    expect([0, 1, 2, 3, 4, 5, 6, null].map((e) => systemOfEv(draws, e))).toEqual([0, 0, 1, 1, 2, 2, -1, -1]);
  });
  it('playing: exactly one system gets a box and a sung note; the box is the note\'s, not the word\'s', () => {
    const h = staffHighlights(draws, 3, { verse: 0, word: 1 });
    expect(touched(h)).toEqual([1]);
    expect(h.evs[1]).toBe(3);
    expect(h.boxes[1]).toEqual(itemBox(draws[1], 3));
    expect(h.boxes[1]).not.toEqual(wordBox(draws[1], { verse: 0, word: 1 }));
    expect(h.focus).toBe(1);
  });
  it('a note change within a system leaves every other system\'s props identical (undefined)', () => {
    const a = staffHighlights(draws, 2, null), b = staffHighlights(draws, 3, null);
    for (const i of [0, 2]) { expect(a.boxes[i]).toBe(b.boxes[i]); expect(a.evs[i]).toBe(b.evs[i]); }
  });
  it('not playing: the selected word is boxed, no sung note', () => {
    const h = staffHighlights(draws, null, { verse: 0, word: 2 });
    expect(touched(h)).toEqual([2]);
    expect(h.evs).toEqual([]);
    expect(h.boxes[2]).toEqual(wordBox(draws[2], { verse: 0, word: 2 }));
  });
});

describe('unknown pitch (PITCH="")', () => {
  it('draws an x head on the middle line', () => {
    const dd = drawSystem({ width: 100, verseLabels: [], bars: [], items: [{ item: note(0, 0, 0, 6, g('q'), { unknown: true }), x: 40, width: 40, trail: 0 }] }, { measure });
    expect(dd.heads[0]).toMatchObject({ unknown: true, cy: dd.top + stepY(6) });
  });
});

// The room a slur needs is on the run's slur side (set by the run's FIRST note's stem), for every note of the run,
// the last one included: a mixed-stem melisma must not reserve room on its notes' own stem sides.
describe('slur room follows the run, not each note\'s stem', () => {
  const run = (...ns: StaffNote[]) => drawSystem({ width: 200, verseLabels: [], bars: [], items: ns.map((item, i) => ({ item, x: 30 + i * 40, width: 40, trail: 0 })) }, { measure });
  const SLUR = HEAD_RY + 14; // head half-height + the slur's room, from the head's centre
  it('mixed stems: a stem-down first note slurs ABOVE; its stem-up C4 continuation reserves nothing below', () => {
    // G5 (stem down → slur above), C4 (stem up, slurs on), D4 (stem up, the run's last note)
    const d = run(
      note(0, 0, 0, 11, g('e'), { slurToNext: true }),
      note(1, 0, 0, 0, g('e'), { lyric: null, extender: true, slurToNext: true }),
      note(2, 0, 0, 1, g('e'), { lyric: null, extender: true }),
    );
    expect(d.slurs.length).toBe(1);
    // above: G5's slur room is the highest ink (y(11) - SLUR = -19.5, past the clef's -16)
    expect(d.top).toBe(Math.ceil(SLUR - stepY(11)) + 6);
    // below: the lowest ink is C4's head (y(0) + HEAD_RY), not a slur under C4 (y(0) + SLUR)
    expect(d.lyricY - d.top).toBe(stepY(0) + HEAD_RY + LYRIC_GAP);
  });
  it('the run\'s last note reserves the slur\'s room too', () => {
    // D5 (stem down → slur above), then G5 ends the run: the slur ends over G5, so G5's room above is needed
    const d = run(
      note(0, 0, 0, 8, g('e'), { slurToNext: true }),
      note(1, 0, 0, 11, g('e'), { lyric: null, extender: true }),
    );
    expect(d.slurs.length).toBe(1);
    expect(d.top).toBe(Math.ceil(SLUR - stepY(11)) + 6);
  });
  it('the same for a run slurred below: its last, low note reserves room under it', () => {
    // G4 (stem up → slur below), then G3 ends the run
    const d = run(
      note(0, 0, 0, 4, g('e'), { slurToNext: true }),
      note(1, 0, 0, -3, g('e'), { lyric: null, extender: true }),
    );
    expect(d.lyricY - d.top).toBe(stepY(-3) + SLUR + LYRIC_GAP);
  });
  it('a slurred note with no continuation after it (a rest next) draws no slur and reserves nothing', () => {
    const d = drawSystem({ width: 200, verseLabels: [], bars: [], items: [
      { item: note(0, 0, 0, 0, g('e'), { slurToNext: true }), x: 30, width: 40, trail: 0 },
      { item: { kind: 'rest', ev: 1, verse: 0, afterWord: 0, glyph: g('e') }, x: 70, width: 40, trail: 0 },
    ] }, { measure });
    expect(d.slurs.length).toBe(0);
    expect(d.lyricY - d.top).toBe(stepY(0) + HEAD_RY + LYRIC_GAP);
  });
});

// tt-3k0: systems break inside words (m3a: "to -" ends a system, "hu" starts the next); the hyphen stays with "to".
describe('a word that runs on to the next system', () => {
  const lyr = (text: string, hyphenAfter: boolean) => ({ lyric: { text, bold: false, hyphenAfter } });
  const sysOf = (its: StaffItem[]): System => ({ width: 300, verseLabels: [], bars: [],
    items: its.map((item, i) => ({ item, x: 40 + i * 40, width: 40, trail: itemTrail(its, i) })) });
  it('"ha - y\' - tah to -" | "hu": a hyphen after "to", none reaching to another word', () => {
    const d = drawSystem(sysOf([
      note(0, 0, 0, 4, g('e'), lyr('ha', true)), note(1, 0, 1, 4, g('e'), lyr("y'", true)), note(2, 0, 2, 4, g('e'), lyr('tah', false)),
      note(3, 1, 0, 4, g('e'), lyr('to', true)),
    ]), { measure });
    expect(d.hyphens).toHaveLength(3);
    expect(d.hyphens[2].x).toBe(d.heads[3].cx + measure('to') / 2 + measure(HYPHEN) / 2);
  });
  it('a syllable whose next syllable is a later word\'s on this system still ends with its own hyphen, not midway', () => {
    // (a malformed run: "to -" then word 2's "ba"; the hyphen must not bridge the two words)
    const d = drawSystem(sysOf([note(0, 1, 0, 4, g('e'), lyr('to', true)), note(1, 2, 0, 4, g('e'), lyr('ba', false))]), { measure });
    expect(d.hyphens.map((h) => h.x)).toEqual([d.heads[0].cx + measure('to') / 2 + measure(HYPHEN) / 2]);
  });
});

// b8 8 (shots/b8/8-melisma-yom-across-break-gen1_5.png, 8-melisma-yhi-across-break-gen1_6.png, control
// 8-control-elohim-melisma-ends-in-row.png): a melisma cut by a system break has NO slur on either side; the next row
// starts with the continuation under "__". Inside a row, melismas stay slurred.
describe('a melisma cut by a system break: no slur on either side (b8 8)', () => {
  const sys = (...ns: StaffNote[]) => drawSystem({ width: 300, verseLabels: [], bars: [], items: ns.map((item, i) => ({ item, x: 30 + i * 40, width: 40, trail: 0 })) }, { measure });
  const cont = (ev: number, more = false) => note(ev, 0, 0, 4, g('e'), { lyric: null, extender: true, slurToNext: more });
  it('the row ends inside a 3-note melisma (2 notes here, 1 on the next row): no slur on either row', () => {
    expect(sys(note(0, 9, 0, 4, g('e')), note(1, 0, 0, 4, g('e'), { slurToNext: true }), cont(2, true)).slurs).toEqual([]);
    const next = sys(cont(3), note(4, 1, 0, 4, g('e')));
    expect(next.slurs).toEqual([]);
    expect(next.extenders.length).toBe(1); // the "__" under the continuation
  });
  it('the row starts inside a 3-note melisma (2 continuations on it): no slur', () => {
    expect(sys(cont(2, true), cont(3), note(4, 1, 0, 4, g('e'))).slurs).toEqual([]);
  });
  it('control: a melisma inside the row keeps its one slur ("e-lo-him __ __")', () => {
    expect(sys(note(0, 0, 0, 4, g('e'), { slurToNext: true }), cont(1, true), cont(2), note(3, 1, 0, 4, g('e'))).slurs.length).toBe(1);
  });
});

// b10 3 (shots/b10/3a-3c): Gen 1:11 "maz-ri-" cut 1 | 2 (the row ends on the "ri" note; the next row starts with two
// notes under "__ __", no slur between them or from the left edge); control 3c, Gen 1:8 "e-lo-him" + 5 continuations
// ending exactly at the row end: slurred.
describe('b10 3: a melisma cut 1 | 2, and one that ends exactly at the row end', () => {
  const sys = (...ns: StaffNote[]) => drawSystem({ width: 400, verseLabels: [], bars: [], items: ns.map((item, i) => ({ item, x: 30 + i * 40, width: 40, trail: 0 })) }, { measure });
  const cont = (ev: number, more = false) => note(ev, 0, 0, 4, g('e'), { lyric: null, extender: true, slurToNext: more });
  it('"maz-ri-" | "__ __ a": no slur on either row; two "__" on the next', () => {
    expect(sys(note(0, 0, 0, 4, g('e')), note(1, 0, 0, 4, g('e'), { slurToNext: true })).slurs).toEqual([]);
    const next = sys(cont(2, true), cont(3), note(4, 1, 0, 4, g('e')));
    expect(next.slurs).toEqual([]);
    expect(next.extenders.length).toBe(2);
  });
  it('control: "e-lo-him" + 5 continuations, the last note the row\'s last: one slur over all six', () => {
    const d = sys(note(0, 0, 0, 4, g('e')), note(1, 0, 0, 4, g('e'), { slurToNext: true }),
      cont(2, true), cont(3, true), cont(4, true), cont(5, true), cont(6));
    expect(d.slurs.length).toBe(1);
  });
});
