import { renderVerse } from '../../src/core/notation/render';
import { parseReadings } from '../../src/core/readings';
import { layoutLines, stichographic, verseTropes, type LaidVerse } from '../../src/ui/layout';
import { infoVerses, wordInfo } from '../../src/ui/wordInfo';
import { StatusBar } from '../../src/ui/StatusBar';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const gen = (v: number): LaidVerse => {
  const row = db.verse('gen', 1, v)!;
  return { chapter: 1, verse: v, words: renderVerse(row.text, { book: 'gen' }) };
};
const lineWords = (lines: ReturnType<typeof layoutLines>) => lines.map((l) => l.map((p) => p.key));

describe('layoutLines', () => {
  it('breaks Gen 1:1-2 at the original line breaks (7 words, then 8)', () => {
    const lines = layoutLines([gen(1), gen(2)], true);
    // genesis-trope-highlighting.png: line 1 = all of 1:1; line 2 = 1:2 up to וְר֣וּחַ.
    expect(lines[0].length).toBe(7);
    expect(lines[0].every((p) => p.verse === 0)).toBe(true);
    expect(lines[1][0].vn).toBe('2');
    expect(lines[1].length).toBe(8);
    expect(lines[1].at(-1)!.segments.map((s) => s.text).join('')).toBe(gen(2).words[7].hebrew);
    expect(lines[0][0].vn).toBe('1:1');
  });
  it('flows as one line with breaks off', () => {
    const lines = layoutLines([gen(1), gen(2)], false);
    expect(lines).toHaveLength(1);
    expect(lines[0].length).toBe(7 + gen(2).words.length);
  });
  it('splits a word whose break falls inside a maqaf compound into two pieces with one key', () => {
    const w: LaidVerse = { chapter: 1, verse: 1, words: renderVerse('):ELOHI92YM (AL-?P.:N"74Y HA/M.F75YIM00', {}) };
    expect(w.words[1].segments.some((s) => s.t === 'break')).toBe(true);
    const lines = layoutLines([w], true);
    expect(lineWords(lines)).toEqual([['0.0', '0.1'], ['0.1', '0.2']]);
    expect(lineWords(layoutLines([w], false))).toEqual([['0.0', '0.1', '0.2']]);
  });
  it('gives word 2 of Gen 1:1 the trope MUNACH', () => {
    expect(verseTropes(gen(1).words, false)[1]?.name).toBe('MUNACH');
  });
  it('groups a ketiv as a superscript on its qere (1KI 1:27): no slot, no click target', () => {
    const row = db.verse('1ki', 1, 27)!;
    const words = renderVerse(row.text, { book: '1ki' });
    const v: LaidVerse = { chapter: 1, verse: 27, words };
    const ki = words.findIndex((w) => w.segments.some((s) => s.kq === 'ketiv'));
    const qi = words.findIndex((w) => w.segments.some((s) => s.kq === 'qere'));
    expect(ki).toBeGreaterThanOrEqual(0);
    expect(qi).toBe(ki + 1);
    const pieces = layoutLines([v], false)[0];
    // One fewer drawn word than the verse has (the ketiv-only part takes no slot of its own).
    const drawn = words.filter((w) => !w.para && w.hebrew !== '').length;
    expect(pieces.length).toBe(drawn);
    const q = pieces.find((p) => p.word === qi)!;
    expect(q.ketiv?.length).toBeGreaterThan(0);
    expect(q.ketiv!.every((s) => s.kq === 'ketiv')).toBe(true);
    expect(q.segments.every((s) => s.kq === 'qere')).toBe(true);
    // The ketiv text is gone from the word that carried it (`)E75T-` keeps its maqaf).
    const host = pieces.find((p) => p.word === ki)!;
    expect(host.segments.some((s) => s.kq === 'ketiv')).toBe(false);
    expect(host.ketiv).toBeUndefined();
    // Clicking the qere gives its own trope.
    expect(verseTropes(words, false)[qi]?.name).toBe('ZAKEF_KATON');
  });
});

// M5 Task Y.

describe('Tehillim stichographic layout (tt-4lr)', () => {
  const psa = (ch: number, v: number): LaidVerse => {
    const row = db.verse('psa', ch, v)!;
    return { chapter: ch, verse: v, words: renderVerse(row.text, { book: 'psa' }) };
  };
  const leadingGaps = (line: ReturnType<typeof layoutLines>[number]) => {
    let n = 0;
    for (const p of line) { if (p.segments.every((s) => s.t === 'gap')) n++; else break; }
    return n;
  };
  it('applies to Psalms with line breaks on, and only there', () => {
    expect(stichographic('psa', true)).toBe(true);
    expect(stichographic('psa', false)).toBe(false);
    expect(stichographic('gen', true)).toBe(false);
    expect(stichographic('est', true)).toBe(false);
  });
  it('Ps 150:1 is three rows indented 0, 1, 2 gaps, as in m3c-psalm150-staff.png; the "|" is the paseq on row 1', () => {
    const lines = layoutLines([psa(150, 1)], true);
    expect(lines.map(leadingGaps)).toEqual([0, 1, 2]);
    expect(lines.map((l) => l.filter((p) => p.segments.some((s) => s.t === 'letter')).length)).toEqual([2, 2, 3]);
    expect(lines[0].at(-1)!.segments.some((s) => s.t === 'paseq')).toBe(true);
    expect(lines.slice(1).flat().some((p) => p.segments.some((s) => s.t === 'paseq'))).toBe(false);
    expect(lines[0][0].vn).toBe('150:1');
  });
});

describe('status bar book code by reading type (OBSERVED batch 3)', () => {
  it.each([['psa', 150, 1, '(PSA 150:1)'], ['est', 1, 1, '(EST 1:1)'], ['isa', 54, 1, '(ISA 54:1)'], ['gen', 1, 1, '(GEN 1:1)']] as const)(
    '%s %i:%i -> %s', (book, ch, v, want) => {
      const w = wordInfo(book, infoVerses([db.verse(book, ch, v)!], book, false), 0, 0)!;
      const text = String((StatusBar({ word: w, tradition: 'ASHKENAZ', names: null }) as { props: { children: unknown } }).props.children);
      expect(text.startsWith(`${want}  Trope: `)).toBe(true);
    });
});
