// THE b64 GATE (reference batch 64, 2026-12-08: tt-handoff/shots/b64/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b64-*). Custom verse ranges: TT6 6.0.422, baseline profile, Diaspora, a fresh launch per range,
// "Ashkenazic - Common Melody" (*-style.png). Readings > Custom readings > type Torah > Rishon Edit > book, chapters,
// verses > Set > Open, the name left at its placeholder and nothing saved; one tab "Rishon"; toolbar Play:
//   1 GEN1:1-1:1      1,051 B  marks 0..22    1 verse end
//   2 GEN1:5-1:5      1,699 B  marks 0..39    1
//   3 GEN1:1-1:5      7,106 B  marks 0..180   5
//   4 GEN1:29-2:3    13,528 B  marks 0..351   6   (across a chapter end)
//   5 DEU34:10-34:12  6,234 B  marks 0..162   3   (to the end of the Torah)
// Through the classic app's path: the form's Open (core/custom openedName → customCatalog, as useCustom openReading), then
// Play with nothing selected on the one tab (readerChant, DEFAULT_PREFS). All five byte-identical at the first run, no
// engine change. The mobile range address (/read/genesis/1:1 …: mobile/reading.ts openRef, a one-slot custom reading
// through the same customCatalog) gives the same call. Results: docs/OBSERVED.md "reference batch 64".
// THE ONE-VERSE CLOSE (row 1): a range's last verse closes with END_OF_ALIYAH even when it is also its first and only
// verse. Gen 1:1 alone is NOT Gen 1:1 as it opens a longer range or B'reisheet: the two agree on marks 0..10 and part at
// mark 11 (from אֵת הַשָּׁמַיִם, after the etnachta: the closing phrase), and alone it has 23 marks, not 24.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { parseRoute } from '../../src/mobile/niceUrl';
import { openRef } from '../../src/mobile/reading';
import { DEFAULT_PROFILE } from '../../src/mobile/profile';
import { profilePrefs } from '../../src/mobile/settings';
import { tapSpan } from '../../src/mobile/tap';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody';

type Case = { k: string; f: string; range: string; url: string; bytes: number; last: number; ends: number; sha: string };
const CASES: Case[] = [
  { k: 'gen1_1', f: 'b64-1-gen1_1.txt', range: 'GEN1:1-1:1', url: '/read/genesis/1:1', bytes: 1051, last: 22, ends: 1,
    sha: '87258fb730110b47ab312044cae5e564dd79fbd9710cb2820fa835083e89d25f' },
  { k: 'gen1_5', f: 'b64-2-gen1_5.txt', range: 'GEN1:5-1:5', url: '/read/genesis/1:5', bytes: 1699, last: 39, ends: 1,
    sha: 'e7dc8af9d0bf2f09e8358604d69528236fed52c81b9841a5cb1bdcc020b33f98' },
  { k: 'gen1_1-5', f: 'b64-3-gen1_1-5.txt', range: 'GEN1:1-1:5', url: '/read/genesis/1:1-5', bytes: 7106, last: 180, ends: 5,
    sha: '546cd31f343a8c5b4fe3dad4268dbbe08d5519c6106232b0f57b681cac5fb781' },
  { k: 'gen1_29-2_3', f: 'b64-4-gen1_29-2_3.txt', range: 'GEN1:29-2:3', url: '/read/genesis/1:29-2:3', bytes: 13528, last: 351, ends: 6,
    sha: '07eebcc42036f1ea0f297b8edd6526e504f12b4e61b048538f5e8af895c5a7a0' },
  { k: 'deu34_10-12', f: 'b64-5-deu34_10-12.txt', range: 'DEU34:10-34:12', url: '/read/deuteronomy/34:10-12', bytes: 6234, last: 162, ends: 3,
    sha: '696a01890ee2df2153e5bed4f8a1ba14ceedf76a2a90df882d92369f391d69fb' },
];
/** The classic form's Open on an unnamed reading with only Rishon set (useCustom openReading). */
const classic = (range: string): SedrotOption => customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];
const styleOf = (o: SedrotOption, name = CM): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the one tab, every tab ticked. */
const play = (o: SedrotOption, style: Style = styleOf(o)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
};
/** The mobile reader at a range address: Play from the start (tapSpan 'from', nothing selected), the default profile. */
const mobile = (url: string) => {
  const route = parseRoute(url, '', '');
  if (!route.reading || route.reading.kind !== 'range') throw new Error(`${url} is not a range address`);
  const op = openRef(route.reading, sedrot, db);
  if ('error' in op) throw new Error(op.error);
  const r = readerChant(db, op.option, op.tabs[0].key, {}, tapSpan('from', null), styleOf(op.option), profilePrefs(DEFAULT_PROFILE));
  if ('error' in r) throw new Error(r.error);
  return { op, text: r.chant.text };
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const marksOf = (s: string) => [...s.matchAll(/\[:index mark (\d+)\]\s*(\[[^\]]*\])/g)].map((m) => `${m[1]} ${m[2]}`);

describe('b64: custom verse ranges in Common Melody (classic Custom readings, Torah, Rishon only, unsaved)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.range} opens one tab, Rishon, of type Torah, in ${CM}`, () => {
      const o = classic(c.range);
      expect(tabParts(o).map((t) => `${t.label} ${t.raw}`)).toEqual([`Rishon ${c.range}`]);
      expect([o.type, styleOf(o).name.trim()]).toEqual(['Torah', CM]);
    });
  }
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(5);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k} (${c.range})`, () => {
      const o = play(classic(c.range)).text, g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
    it(`the mobile range address ${c.url} opens ${c.range} and gives the same call`, () => {
      const { op, text } = mobile(c.url);
      expect(tabParts(op.option).map((t) => t.raw)).toEqual([c.range]);
      expect(text === golden(c.f)).toBe(true);
    });
  }
});

describe('b64: how a one-verse range closes (row 1)', () => {
  const alone = marksOf(golden('b64-1-gen1_1.txt'));
  const opening = marksOf(golden('b64-3-gen1_1-5.txt'));
  it("Gen 1:1 opening a range (row 3) is B'reisheet's Gen 1:1 (marks 0–23 of the 207 capture)", () => {
    const end = opening.findIndex((m) => /\.\]$/.test(m));
    expect(end).toBe(23);
    expect(opening.slice(0, 24)).toEqual(marksOf(golden('dectalk-speak-breisheet-rishon-207.txt')).slice(0, 24));
  });
  it('Gen 1:1 alone closes as a range\'s last verse: the same to mark 10, another closing phrase from mark 11, 23 marks', () => {
    expect(alone.slice(0, 11)).toEqual(opening.slice(0, 11));
    expect(alone[11]).not.toBe(opening[11]);
    expect(alone.length).toBe(23);
    // its last sung mark ends at 155 Hz, as the last verse of rows 2–4 does (each range's END_OF_ALIYAH close); row 5
    // ends the Torah (END_OF_BOOK as well) and closes at 207 Hz
    for (const c of CASES) expect(marksOf(golden(c.f)).at(-2)!.match(/(\d+)>\.\]$/)![1], c.f).toBe(c.k.startsWith('deu') ? '207' : '155');
    expect(opening[23]).not.toMatch(/155>\.\]$/); // 1:1 inside a range closes at 185 Hz
  });
  it('red: our call for Gen 1:1 opening GEN1:1-1:2 is not the one-verse capture', () => {
    const two = marksOf(play(classic('GEN1:1-1:2')).text);
    expect(two.slice(0, 23)).not.toEqual(alone);
    expect(two.slice(0, 24)).toEqual(opening.slice(0, 24));
  });
});

describe('b64: the gate goes red (it can fail)', () => {
  it('red: a golden against a neighbour style is not byte-identical', () => {
    for (const [f, range, other] of [['b64-1-gen1_1.txt', 'GEN1:1-1:1', 'Ashkenazic - Spiro'], ['b64-4-gen1_29-2_3.txt', 'GEN1:29-2:3', 'Ashkenazic - Binder'],
      ['b64-5-deu34_10-12.txt', 'DEU34:10-34:12', 'Ashkenazic - Weisberg']] as const) {
      const o = classic(range);
      expect(play(o, styleOf(o, other)).text === golden(f), `${f} vs ${other}`).toBe(false);
    }
  });
  it('red: a range one verse longer or shorter is not the capture', () => {
    expect(play(classic('GEN1:1-1:2')).text === golden('b64-1-gen1_1.txt')).toBe(false);
    expect(play(classic('GEN1:1-1:4')).text === golden('b64-3-gen1_1-5.txt')).toBe(false);
    expect(play(classic('GEN1:29-2:4')).text === golden('b64-4-gen1_29-2_3.txt')).toBe(false);
  });
});
