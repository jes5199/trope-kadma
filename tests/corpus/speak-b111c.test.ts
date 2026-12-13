// THE b111c GATE (reference batch 111c, 2026-12-12: tt-handoff/shots/b111c/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b111c-*). The probe tt-1t1x asked for: 2Ki 5:18 YIS:LAX- *NF)- Y:HWF71H, the data's only ketiv
// with no qere that ends in a maqaf, alone and after 5:17, in two melodies. Custom readings (as b108a): type Haftarah,
// the range in the Reading 1 slot (*-dialog.png), Open, the melody in What you hear (*-style.png), toolbar Play, one
// speak call each.
//   1  Custom 2KI5:18-5:18, Common Melody    4,152 B  marks 0..106
//   2  Custom 2KI5:18-5:18, Spiro            4,548 B  marks 0..118
//   3  Custom 2KI5:17-5:18, Common Melody    7,783 B  marks 0..203
// All three sing the word as b106 3 did: a stressed note with no phonemes, `AL A1`, then the MERCHA on `D O`, and no
// `N 'AH Y`; YIS:LAX- unsung; the next word's upbeats compressed after the MERCHA (A6: 82 245 82). The MERCHA's notes are
// the melody's own for the place (Common Melody 293 in the reading's last verse, 196 165 mid-reading in b106 3; Spiro
// 247 for 652 ms): R-KETIV-MAQAF-LEAD (units.ts joinMaqafWords; docs/EXCEPTIONS.md E40). Results: docs/OBSERVED.md
// "reference batch 111c".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { KETIV_MAQAF_LEAD, prepareVerses } from '../../src/core/melody/units';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { melodyFor } from '../../src/core/melody/events';
import { staffItems } from '../../src/core/staff/model';
import { translitLyrics } from '../../src/core/staff/translit';
import { hebrewLyrics } from '../../src/core/staff/hebrewLyrics';
import { translitMarks } from '../../src/core/staff/translitTropes';
import { readData, evidenceDir, dataDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', CHABAD = 'Ashkenazic - Chabad';

/** The classic Custom readings form's Open, unnamed, type Haftarah, only Reading 1 set (b111c-N-dialog.png). */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'haftarah', slots: { R1: range } })], db)[0].options[0];

type Case = { k: string; f: string; range: string; style: string; bytes: number; last: number; ends: number; sha: string;
  /** the mark of the ketiv's empty note */ at: number; marks: string[]; /** the next word's three upbeats */ next: string[];
  neighbour: string; other: string };
const CASES: Case[] = [
  { k: '1-2ki5-18-cm', f: 'b111c-1-custom-2ki5-18-cm.txt', range: '2KI5:18-5:18', style: CM, bytes: 4152, last: 106, ends: 1,
    sha: '335d5b02c9288e3f66bf06fa33713585a7dc89b3a7b3ae3ab137a9a68ccb40c5', at: 88, neighbour: '2KI5:19-5:19', other: CHABAD,
    marks: ["[<0,220>'<326,220><0,220> ]", '[AL<0,220>A1<326,220> ]', '[D <0,293>O <326,293> ]'],
    next: ['[L <0,220>AX<82,220> ]', '[AH<245,220>V <0,220> ]', '[DD<0,220>AX<82,220> ]'] },
  { k: '2-2ki5-18-spiro', f: 'b111c-2-custom-2ki5-18-spiro.txt', range: '2KI5:18-5:18', style: SPIRO, bytes: 4548, last: 118, ends: 1,
    sha: '03a88916d76e12064bea67fa94d84f51dc71e859a5441337c41c3f82537ad637', at: 99, neighbour: '2KI5:19-5:19', other: CM,
    marks: ["[<0,185>'<326,185><0,185> ]", '[AL<0,185>A1<326,185> ]', '[D <0,247>O <652,247> ]'],
    next: ['[L <0,247>AX<82,247> ]', '[AH<245,247>V <0,247> ]', '[DD<0,247>AX<82,247> ]'] },
  { k: '3-2ki5-17-18-cm', f: 'b111c-3-custom-2ki5-17-18-cm.txt', range: '2KI5:17-5:18', style: CM, bytes: 7783, last: 203, ends: 2,
    sha: 'fcb496af5efe27a7ce89b95f02bdabdb1b394ca9e2441fb139cec40211fd06e8', at: 185, neighbour: '2KI5:16-5:17', other: CHABAD,
    marks: ["[<0,220>'<326,220><0,220> ]", '[AL<0,220>A1<326,220> ]', '[D <0,293>O <326,293> ]'],
    next: ['[L <0,220>AX<82,220> ]', '[AH<245,220>V <0,220> ]', '[DD<0,220>AX<82,220> ]'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected: the whole call. */
const run = (c: Case, o: SedrotOption = custom(c.range), style: Style = styleOf(o, c.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const bodies = (s: string) => splitMarks(s).marks.map((m) => m.replace(/^\[:index mark \d+\]/, ''));
const off = <T,>(f: () => T): T => { KETIV_MAQAF_LEAD.on = false; try { return f(); } finally { KETIV_MAQAF_LEAD.on = true; } };

describe('b111c: 2Ki 5:18 alone and after 5:17, Common Melody and Spiro (R-KETIV-MAQAF-LEAD, E40)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse end(s))`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect((g.match(/\.\]/g) ?? []).length).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens one tab, R1=${c.range}, in ${c.style}`, () => {
      const o = custom(c.range);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual([`R1=${c.range}`]);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style);
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
    it(`${c.k}: the ketiv's stressed empty note, \`AL A1\`, the MERCHA on \`D O\` and no NAI at marks ${c.at}-${c.at + 2}; the next word's upbeats 82 245 82`, () => {
      const g = bodies(golden(c.f)), o = bodies(run(c));
      expect(g.slice(c.at, c.at + 6)).toEqual([...c.marks, ...c.next]);
      expect(o.slice(c.at, c.at + 6)).toEqual(g.slice(c.at, c.at + 6));
      expect(g[c.at - 1]).toBe('[JH<489,>-]'); // RIM.O80N's rest: YIS:LAX- sings nothing between
      expect(g.slice(c.at, c.at + 12).join('')).not.toMatch(/N <0,\d+>'?AH<\d+,\d+>Y /);
    });
  }
  it('positive control: the verse\'s first half sings a plain YIS:LA71X Y:HWF73H whole (`Y IY S | L \'AH | \'AH CH`, `AL A1 | D O | N \'AH Y`)', () => {
    const g = bodies(golden(caseOf('1-2ki5-18-cm').f));
    expect(g.slice(8, 14)).toEqual(['[Y <0,165>IY<326,165>S <0,165> ]', "[L <0,196>'AH<326,196>-] ", "['AH<489,165>CH<0,165> ]",
      '[AL<0,196>A1<326,196> ]', '[D <0,196>O <326,196> ]', "[N <0,220>'AH<489,220>Y <0,220> ]"]);
  });
  it('red: R-KETIV-MAQAF-LEAD off sings none of the three words: first difference at the empty note, three marks fewer, the next word\'s AH 326', () => {
    const o = off(() => CASES.map((c) => run(c)));
    CASES.forEach((c, i) => {
      const g = golden(c.f);
      expect(firstDiff(o[i], g)?.mark, c.k).toBe(c.at);
      expect(splitMarks(o[i]).marks.length, c.k).toBe(c.last + 1 - 3);
      expect(bodies(o[i]).slice(c.at, c.at + 3), c.k).toEqual([c.next[0], c.next[1].replace('<245,', '<326,'), c.next[2]]);
    });
    expect(KETIV_MAQAF_LEAD).toEqual({ on: true });
  });
  it('reach: over every row of readings.jsonl the rule changes the syllables of ONE word, 2Ki 5:18\'s Y:HWF71H', () => {
    const rows = fs.readFileSync(path.join(dataDir, 'readings.jsonl'), 'utf8').split('\n').filter(Boolean)
      .map((l) => JSON.parse(l) as { book: string; chapter: number; verse: number; text: string }).filter((r) => r.text.trim());
    expect(rows.length).toBeGreaterThan(12000); // the corpus is there
    const changed: string[] = [];
    let ketivNoQere = 0, words = 0;
    for (const r of rows) {
      const ws = r.text.split(' ').filter(Boolean);
      // a ketiv (`*`, or a run of them: Isa 9:6 *L:MA *R:B."H **…) with no qere (`**`) after it
      ws.forEach((w, i) => {
        if (!/^\*[^*]/.test(w) || /^\*[^*]/.test(ws[i - 1] ?? '')) return;
        let j = i + 1;
        while (/^\*[^*]/.test(ws[j] ?? '')) j++;
        if (!/^\*\*/.test(ws[j] ?? '')) ketivNoQere++;
      });
      const row = db.verse(r.book, r.chapter, r.verse);
      if (!row) continue;
      const sig = () => prepareVerses([row])[0].words.map((w) => `${w.syllables.length}:${w.syllables.map((s) => `${s.kind}${s.stressed ? "'" : ''}`).join(',')}:${w.leadEmpty ?? ''}`);
      const a = sig(), b = off(sig);
      words += a.length;
      a.forEach((x, i) => { if (x !== b[i]) changed.push(`${r.book} ${r.chapter}:${r.verse} w${i} ${ws[i]} on=${x} off=${b[i]}`); });
    }
    expect(words).toBeGreaterThan(130000); // every word of the corpus was compared
    expect(changed).toEqual(["2ki 5:18 w21 Y:HWF71H on=3:empty',chatef,full:true off=0::"]);
    expect(ketivNoQere).toBe(2); // Ruth 3:12 *)IM (no maqaf: unsung, m5-6-ruth) and 2Ki 5:18 *NF)-
  });
  it('staff (b111c-1-opened.png): a note with no lyric, then "a - do -" (the name cut before "nay", hyphen kept); the first half\'s name whole', () => {
    const row = db.verse('2ki', 5, 18)!, rows = [row];
    const events = melodyFor(rows, styleOf(custom('2KI5:18-5:18'), CM), { voiceAdj: 0, bpm: 46, endOfAliyah: true });
    const word = (items: ReturnType<typeof staffItems>, w: number) => items.flatMap((i) => (i.kind === 'note' && i.word === w && i.lyric
      ? [`${i.lyric.text}${i.lyric.bold ? '*' : ''}${i.lyric.hyphenAfter ? ' -' : ''}`] : []));
    const t = staffItems(events, rows, translitLyrics(rows), translitMarks(rows));
    expect(word(t, 3)).toEqual(['a -', 'do -', 'nay*']);
    expect(word(t, 21)).toEqual(['*', 'a -', 'do -']);
    expect(word(t, 19)).toEqual([]); // YIS:LAX-: no note
    expect(word(t, 20)).toEqual([]); // the ketiv: no note of its own
    expect(word(t, 22).slice(0, 3)).toEqual(["l' -", 'av -', "d' -"]);
    const h = staffItems(events, rows, hebrewLyrics(rows));
    expect(word(h, 21).map((x) => x.replace(/[\u0591-\u05c7]/g, ''))).toEqual(['*', 'י -', 'ה -']);
    off(() => { // the rule off: the three words have no notes, and the staff still builds
      const ev = melodyFor(rows, styleOf(custom('2KI5:18-5:18'), CM), { voiceAdj: 0, bpm: 46, endOfAliyah: true });
      expect(word(staffItems(ev, rows, translitLyrics(rows)), 21)).toEqual([]);
    });
  });
  it('red: each golden against a neighbour range, another melody, and a one-byte change is not byte-identical', () => {
    for (const c of CASES) {
      const n = custom(c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
      const o = custom(c.range), k = styleOf(o, c.other);
      expect(k.name.trim()).toBe(c.other);
      expect(run(c, o, k) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
    }
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
    const c1 = caseOf('1-2ki5-18-cm'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 1000) + (call[1000] === 'A' ? 'B' : 'A') + call.slice(1001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
