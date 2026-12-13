// THE b106 GATE (reference batch 106, 2026-12-11: tt-handoff/shots/b106/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b106-*). The greedy verify plan (docs/verify-plan.md): four whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs), one speak call. Item 2 was picked in the range +1 year.
//   1  Eikev 1-Aug-2026 "Haftarah" (Isa 49:14-51:3), Common Melody                                       58,859 B  marks 0..1513
//   2  Chukkat 1-Jul-2028 "Haftarah" (Jud 11:1-33), Spiro                                              82,770 B  marks 0..2128
//   3  Tazria 10-Apr-2027 "Haftarah" (2Ki 4:42-5:19), Common Melody                                    61,415 B  marks 0..1584
//   4  Sh'mot 10-Jan-2026 "Shabbat" (Exo 1:1-6:1 in seven, Maftir 5:22-6:1), Moroccan (Idelsohn)       253,961 B  marks 0..6361
// Results: docs/OBSERVED.md "reference batch 106".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { NAME_PREFIX_MAQAF } from '../../src/core/syllables/syllabify';
import { KETIV_MAQAF_LEAD } from '../../src/core/melody/units';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody', CHABAD = 'Ashkenazic - Chabad';
const SPIRO = 'Ashkenazic - Spiro';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, Annual cycle: its line labels. */
function lines(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string): SedrotOption {
  const l = lines(iso, label), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; /** the lines the shot shows */ rowLines: string[]; neighbour: string; other: string };
const CASES: Case[] = [
  { k: '1-eikev-haf', f: 'b106-1-eikev-haf.txt', style: CM, bytes: 58859, last: 1513, ends: 27,
    sha: 'd2a6145e4629a815248c2e8d87c277741c103afd0a042d31f60f07bf6103897c', tabs: ['R1=ISA49:14-51:3'], iso: '2026-08-01', label: 'Eikev',
    text: 'Haftarah', rowLines: ['Shabbat', "Shabbat afternoon (R'eh)", 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CHABAD },
  { k: '2-chukkat-haf', f: 'b106-2-chukkat-haf.txt', style: SPIRO, bytes: 82770, last: 2128, ends: 33,
    sha: 'f951c88c3e41f1a744ab0961283b11d4a9b7351d3904df90a6dad6d86983498e', tabs: ['R1=JUD11:1-11:33'], iso: '2028-07-01', label: 'Chukkat',
    text: 'Haftarah', rowLines: ['Shabbat', 'Shabbat afternoon (Balak)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM },
  { k: '3-tazria-haf', f: 'b106-3-tazria-haf.txt', style: CM, bytes: 61415, last: 1584, ends: 22,
    sha: '74b687106098c9245faa8248d1016f146a1fba3c1975fc93a1fe640e02d74151', tabs: ['R1=2KI4:42-5:19'], iso: '2027-04-10', label: 'Tazria',
    text: 'Haftarah', rowLines: ['Shabbat', "Shabbat afternoon (M'tzora)", 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CHABAD },
  { k: '4-shmot-shabbat', f: 'b106-4-shmot-shabbat.txt', style: IDELSOHN, bytes: 253961, last: 6361, ends: 127,
    sha: '9143eed81c4441a6b15ca716a50fbda8fa3067b599d9c81001878c70aacac7b0',
    tabs: ['KOHEN=EXO1:1-1:17', 'LEVI=EXO1:18-2:10', 'SHLISHI=EXO2:11-2:25', 'REVII=EXO3:1-3:15', 'CHAMISHI=EXO3:16-4:17',
      'SHISHI=EXO4:18-4:31', 'SHVII=EXO5:1-6:1', 'MAFTIR=EXO5:22-6:1'], iso: '2026-01-10', label: "Sh'mot", text: 'Shabbat',
    rowLines: ['Shabbat', "Shabbat afternoon (Va'eira)", 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'], neighbour: 'Weekday', other: CM },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case, text = c.text) => line(c.iso, c.label, text);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
/** Mark contents without their numbers (a span of the string can then be compared across a shift). */
const bodies = (s: string) => splitMarks(s).marks.map((m) => m.replace(/^\[:index mark \d+\]/, ''));
/**
 * 2Ki 5:18 YIS:LAX- *NF)- Y:HWF71H, the data's only ketiv with no qere that ends in a maqaf (was the reading's known
 * diff, tt-1t1x): R-KETIV-MAQAF-LEAD (units.ts joinMaqafWords, docs/EXCEPTIONS.md E40; the verse alone in two melodies
 * is speak-b111c). The golden's four marks, then the next word's upbeats after the MERCHA (A6: 82 245); with the rule
 * off we sing none of the three words and the upbeats 82 326.
 */
const KL = { k: '3-tazria-haf', at: 1542, off: ['[L <0,196>AX<82,196> ]', '[AH<326,196>V <0,196> ]'],
  golden: ["[<0,165>'<326,165><0,165> ]", '[AL<0,165>A1<326,165> ]', '[D <0,196>O <326,196>-] ', '[O <489,165> ]', '[L <0,196>AX<82,196> ]', '[AH<245,196>V <0,196> ]'] };
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b106: four whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing exactly the lines its picker shot shows`, () => {
      expect(lines(c.iso, c.label).items.map((i) => i.label)).toEqual(c.rowLines);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it(`R-KETIV-MAQAF-LEAD: 2Ki 5:18 *NF)- Y:HWF71H sings a stressed empty note, \`AL A1\`, the MERCHA's two notes on \`D O\` and no NAI (marks ${KL.at}-${KL.at + 3}); red with the rule off`, () => {
    const c = caseOf(KL.k), g = golden(c.f);
    expect(bodies(g).slice(KL.at, KL.at + KL.golden.length)).toEqual(KL.golden);
    expect(bodies(run(c)).slice(KL.at, KL.at + KL.golden.length)).toEqual(KL.golden);
    KETIV_MAQAF_LEAD.on = false;
    try {
      const off = run(c), o = bodies(off), gb = bodies(g);
      expect(report(off, g)).toMatch(new RegExp(`^first differing mark: ${KL.at} `));
      expect(o.slice(KL.at, KL.at + KL.off.length)).toEqual(KL.off);
      // …and nothing else: equal before the word, and after the next word's two upbeats
      expect(o.slice(0, KL.at)).toEqual(gb.slice(0, KL.at));
      expect(o.slice(KL.at + KL.off.length)).toEqual(gb.slice(KL.at + KL.golden.length));
      expect(o.length).toBe(gb.length - 4);
    } finally { KETIV_MAQAF_LEAD.on = true; }
    expect(KETIV_MAQAF_LEAD).toEqual({ on: true });
  });
  it('R-NAME-PREFIX-MAQAF: 2Ki 5:17 )IM-LA/YHWF75H sings `L AH | AL A1 | D O | N \'AH` as the golden (marks 1447-1451); red with the rule off', () => {
    const c = caseOf(KL.k), g = golden(c.f);
    expect(bodies(g).slice(1448, 1452)).toEqual(['[L <0,247>AH<245,247> ]', '[AL<0,247>A1<245,247> ]', '[D <0,247>O <245,247> ]', "[N <0,196>'AH<326,196>-] "]);
    expect(bodies(run(c)).slice(1447, 1452)).toEqual(bodies(g).slice(1447, 1452));
    NAME_PREFIX_MAQAF.on = false;
    try {
      const off = run(c);
      expect(report(off, g)).toMatch(/^first differing mark: 1447 /);
      expect(bodies(off).slice(1448, 1450)).toEqual(['[L <0,247>A1<326,247> ]', '[D <0,247>O <326,247> ]']);
    } finally { NAME_PREFIX_MAQAF.on = true; }
  });
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0), r1 = pickerRange(CAPTURE_DAY, 1);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    expect(`${rangeLabel(r1.from)}..${rangeLabel(r1.to)}`).toBe('12-Sept.-2026..21-Oct.-2028');
    const rows = (r: { from: number; to: number }) => pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (rs: string[], row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    const a = rows(r0), b = rows(r1);
    expect(around(a, 'Eikev 1-Aug-2026')).toEqual(["Va'etchanan 25-Jul-2026", 'Eikev 1-Aug-2026', "R'eh 8-Aug-2026"]);
    expect(around(b, 'Chukkat 1-Jul-2028')).toEqual(['Rosh Chodesh Tammuz 24-Jun-2028/25-Jun-2028', 'Chukkat 1-Jul-2028', 'Balak 8-Jul-2028']);
    expect(around(a, 'Tazria 10-Apr-2027')).toEqual(['Rosh Chodesh Nisan 8-Apr-2027', 'Tazria 10-Apr-2027', "M'tzora 17-Apr-2027"]);
    expect(around(a, "Sh'mot 10-Jan-2026")).toEqual(['Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026"]);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = optOf(c, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-eikev-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);

