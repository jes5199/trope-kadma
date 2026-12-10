// THE b71 GATE (reference batch 71, 2026-12-09: tt-handoff/shots/b71/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b71-*). Batch 3 of the greedy verify plan (docs/verify-plan.md): three whole readings, one melody
// each. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults, every tab ticked (*-top.png), the melody
// set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Item 1 is opened from the Tehillim
// list, 2 and 3 from the picker line the reference's picker shot shows (rowOptions). The reference compared sizes only; this gate
// compares bytes.
//   1  Tehillim by Chapter "Tehillim Chapter 141", Sephardic - Syrian      12,828 B  marks 0..330   10 verse ends
//   2  Fast of Gedalia 14-Sep-2026 "Public Fast Day" (Exo 32:11-14, 34:1-3, 34:4-10), Common Melody
//                                                                        40,138 B  marks 0..1050  14
//   3  Nitzavim+Vayeilech 5-Sep-2026 "Shabbat" (Deu 29:9-31:30 in seven, Maftir 31:28-30), Moroccan (Idelsohn)
//                                                                       184,487 B  marks 0..4653  73
// Results: docs/OBSERVED.md "reference batch 71".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { melodyOptsFor } from '../../src/core/melody/styles';
import { melodyFor, type MelodyTrace } from '../../src/core/melody/events';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)';
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', SYRIAN = 'Sephardic - Syrian';
const tehillim = (name: string): SedrotOption => sedrot.find((r) => r.name === 'Tehillim by Chapter')!.options.find((o) => o.name === name)!;

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels and the option `text` opens. */
function lines(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const { reading, items } = lines(iso, label, cycle);
  const it = items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; o: () => SedrotOption; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[] };
const CASES: Case[] = [
  { k: '1-ps141', f: 'b71-1-ps141.txt', style: SYRIAN, bytes: 12828, last: 330, ends: 10, o: () => tehillim('Tehillim Chapter 141'),
    sha: 'ec00d823362008811daac8f801be88b52294f0bd43b7c99125791e24b3efe870', tabs: ['R1=PSA141:1-141:10'] },
  { k: '2-gedalia-torah', f: 'b71-2-gedalia-torah.txt', style: CM, bytes: 40138, last: 1050, ends: 14,
    o: () => line('2026-09-14', 'Fast of Gedalia', 'Public Fast Day'),
    sha: '4b12c86624110f116104535f01ce4102602e2f1759fb80e7fc382462ced82ba3', tabs: ['KOHEN=EXO32:11-32:14', 'LEVI=EXO34:1-34:3', 'SHLISHI=EXO34:4-34:10'] },
  { k: '3-nitzavim-vayeilech', f: 'b71-3-nitzavim-vayeilech.txt', style: IDELSOHN, bytes: 184487, last: 4653, ends: 73,
    o: () => line('2026-09-05', 'Nitzavim+Vayeilech', 'Shabbat'),
    sha: '30992e0cf0ca6451c5cc4bc358a94588ef43aa015609df5792485cbf874180ab',
    tabs: ['KOHEN=DEU29:9-29:28', 'LEVI=DEU30:1-30:6', 'SHLISHI=DEU30:7-30:14', 'REVII=DEU30:15-31:6', 'CHAMISHI=DEU31:7-31:13',
      'SHISHI=DEU31:14-31:19', 'SHVII=DEU31:20-31:30', 'MAFTIR=DEU31:28-31:30'] },
];
const KNOWN = new Set<string>();
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = c.o(), style: Style = styleOf(o, c.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const marksAt = (s: string, ks: number[]) => { const m = splitMarks(s).marks; return ks.map((k) => m[k]); };
const differing = (o: string, g: string) => {
  const a = splitMarks(o).marks, b = splitMarks(g).marks;
  return b.flatMap((m, i) => (m === a[i] ? [] : [markNo(m)]));
};

describe('b71: three whole readings, one melody each (batch 3 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs the shots show; the style is ${c.style}`, () => {
      const o = c.o();
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
    });
  }
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  for (const c of CASES.filter((x) => !KNOWN.has(x.k))) {
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('R-QAMATS-SHEWA-U (was R-QAMATS-SHEWA-PSALM, the known diff tt-wj2j): mark 206, Ps 141:6 W:/$FM:(71W., is sung `SH AH` as the golden', () => {
    const c = caseOf('1-ps141'), o = run(c), g = golden(c.f);
    expect(marksAt(g, [206])).toEqual(['[:index mark 206][SH<0,147>AH<326,147> ]']);
    expect(marksAt(o, [206])).toEqual(marksAt(g, [206]));
    expect(differing(o, g)).toEqual([]);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const [k, other] of [['2-gedalia-torah', 'Ashkenazic - Binder'], ['3-nitzavim-vayeilech', GASTER]] as const) {
      const c = caseOf(k), o = c.o();
      const s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
    // Tehillim has one style (Sephardic - Syrian): its red is the neighbour chapter
    const c1 = caseOf('1-ps141');
    expect(run(c1, tehillim('Tehillim Chapter 140')) === golden(c1.f)).toBe(false);
  });
});

// The rule this batch adds (ours = golden after it; red on the code before it: docs/OBSERVED.md "reference batch 71")
describe('b71: the rule', () => {
  const idelsohn = styles.find((x) => x.type === 'Torah' && x.name === IDELSOHN)!;
  /** the context each MUNACH of the verse's word `w` sings in Moroccan (Idelsohn), from the engine's own trace */
  const ctxOf = (book: string, ch: number, v: number, w: number) => {
    const tr: MelodyTrace = { units: [], selections: [], diag: [] };
    melodyFor(db.chapterVerses(book, ch).filter((r) => r.verse === v), idelsohn, melodyOptsFor({ voiceAdj: 0 as const }, 'Torah'), tr);
    const i = tr.units.findIndex((u) => u.word === w);
    const x = tr.selections[i]!;
    return `${x.trope} ${Object.entries(x.context.attrs).map(([a, val]) => `${a}=${val}`).join(' ')}`;
  };
  it('R-BB-ZARKA-TWICE: Deu 31:14 QF35R:B74W. before YFME82Y/KF02 (zarqa written twice) sings MUNACH DEFAULT, marks 3341-3343 as the golden', () => {
    expect(ctxOf('deu', 31, 14, 4)).toBe('MUNACH DEFAULT=TRUE');
    const c = caseOf('3-nitzavim-vayeilech');
    expect(marksAt(run(c), [3341, 3342, 3343])).toEqual(marksAt(golden(c.f), [3341, 3342, 3343]));
    expect(marksAt(golden(c.f), [3341, 3342, 3343])).toEqual(['[:index mark 3341][K <0,174>AH<326,174> ]',
      '[:index mark 3342][R <0,174>AX<82,174> ]', "[:index mark 3343][V <0,174>'U <326,174> ]"]);
  });
  it('positive control: where the zarqa is written once (02 only) MUNACH BEFORE_BEFORE=SEGOL still holds (Gen 1:7 w0, Deu 30:16 w1 in this capture)', () => {
    expect(ctxOf('gen', 1, 7, 0)).toBe('MUNACH BEFORE_BEFORE=SEGOL');
    expect(ctxOf('deu', 30, 16, 1)).toBe('MUNACH BEFORE_BEFORE=SEGOL');
  });
});
