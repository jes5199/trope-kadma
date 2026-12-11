// THE qa5 GATE (reference batch qa5, 2026-12-10: tt-handoff/shots/qa5/README.txt, SHA256SUMS verified; copy in
// tests/fixtures/golden/qa5-1-psa25.txt). TT6 6.0.422 under Wine, a fresh launch, defaults. Select reading > Tehillim >
// Tehillim by Chapter > "Tehillim Chapter 25" (Details PSA25:1-25:22, qa5-1-picker.png), Open, melody "Sephardic - Syrian"
// (the default and only Tehillim style, qa5-1-style.png), one tab "Ch. 25", toolbar Play from the first word to the end:
// 21,523 B, marks 0..550, 22 verse ends.
//
// The question (tt-wbom): does Ps 25:1, where it OPENS the reading, sing as it does inside the "Tehillim by Book > Book 1"
// capture (ps-book1.txt, 25:1 at marks 9801..)? No: the original sings the empty note of a one-word first stich
// (R-PSALM-EMPTY-SYL, units.ts joinEmptyStich: `[<0,147>'<326,147><0,147> ]` at mark 5, after the stich's rest) only at
// the call's start, as our call does. So the by-Chapter openings of 25, 26, 27, 28, 34, 35, 37, 98, 103, 138 and 144 are
// right to differ from the by-Book captures; the reading-start rule is verified on a whole chapter Play.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { joinEmptyStich } from '../../src/core/melody/units';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const RAW = readData('readings.jsonl');
const db = parseReadings(RAW);
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const SYRIAN = 'Sephardic - Syrian';
const tehillim = (name: string): SedrotOption => sedrot.flatMap((r) => r.options).find((o) => o.type === 'Tehillim' && o.name === name)!;
const ps25 = () => tehillim('Tehillim Chapter 25');
const run = (o: SedrotOption, d = db) => {
  const st = chosenStyle(styles, styleType(o.type), undefined)!;
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), st, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), body(m)] as const));
const F = 'qa5-1-psa25.txt';
/** Ps 25:1 inside ps-book1.txt: mark 9800 is the rest after 24:10, 25:1 runs 9801..9817 (its verse end) */
const BOOK1_AT = 9801;
const EMPTY = "[<0,147>'<326,147><0,147> ]";

describe('qa5: Tehillim by Chapter 25, Sephardic - Syrian, played whole', () => {
  it("positive control: qa5-1-psa25.txt is the door's file (21,523 B, marks 0–550, 22 verse ends)", () => {
    const g = golden(F), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g)]).toEqual(['a01154a92c5c683b9b4258c1093ff366c9bc4e2341b3e338b8dd2ca3eef35cb5', 21523]);
    expect([markNo(m[0]), markNo(m.at(-1)!), m.length]).toEqual([0, 550, 551]);
    expect((g.match(/\.\]/g) ?? []).length).toBe(22);
  });
  it('positive control: the option opens one tab PSA25:1-25:22 in Syrian, the Tehillim default', () => {
    expect(tabParts(ps25()).map((t) => t.raw)).toEqual(['PSA25:1-25:22']);
    expect(chosenStyle(styles, styleType(ps25().type), undefined)!.name.trim()).toBe(SYRIAN);
  });
  it('BYTE GATE: qa5-1-psa25', () => {
    const o = run(ps25()), g = golden(F);
    expect(firstDiff(o, g)?.report ?? 'byte-identical').toBe('byte-identical');
    expect(o).toBe(g);
  });
  it("the finding (golden against golden): 25:1 opening the reading has the empty note at mark 5; inside Book 1 it has none", () => {
    const q = byMark(golden(F)), b = byMark(golden('ps-book1.txt'));
    // positive control: the two agree on the first stich (L:/DFWI83D, marks 0-4) and Book 1's 25:1 starts where we say
    expect([0, 1, 2, 3, 4].map((k) => q.get(k))).toEqual([0, 1, 2, 3, 4].map((k) => b.get(BOOK1_AT + k)));
    expect(b.get(BOOK1_AT - 1)).toBe('[JH<1304,>-]');
    expect(q.get(5)).toBe(EMPTY);
    expect(b.get(BOOK1_AT + 5)).toBe('[JH<10,>EY<326,147> ]');
    // after it the opening's marks are Book 1's one mark later, through the verse end
    for (let k = 5; k <= 16; k++) expect(q.get(k + 1), `mark ${k + 1}`).toBe(b.get(BOOK1_AT + k));
    expect(q.get(17)!.endsWith('.]')).toBe(true);
  });
  it('red (R-PSALM-EMPTY-SYL out): with 25:1\'s bare `=` taken from the data, the call loses the empty note and is red at mark 5', () => {
    const head = '"book": "psa", "chapter": 25, "verse": 1,';
    const line = RAW.split('\n').find((l) => l.includes(head))!;
    expect(line, 'Ps 25:1 in the data').toBeTruthy();
    const words = (JSON.parse(line) as { text: string }).text.split(/\s+/);
    expect(words[1]).toBe('=');
    expect(joinEmptyStich(words.map(tokenizeWord))[2][0]).toMatchObject({ t: 'delim', lead: true });
    const raw = RAW.split('\n').map((l) => (l === line ? l.replace(/ = /, ' ') : l)).join('\n');
    expect(raw).not.toBe(RAW);
    const o = run(ps25(), parseReadings(raw));
    expect(firstDiff(o, golden(F))?.mark).toBe(5);
    expect(byMark(o).get(5)).not.toBe(EMPTY);
  });
});
