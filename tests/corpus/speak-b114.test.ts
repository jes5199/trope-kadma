// THE b114 GATE (reference batch 114, 2026-12-12: tt-handoff/shots/b114/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b114-*). The greedy verify plan (docs/verify-plan.md): three whole triennial readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov-2025..1-Jan-2028), a fresh
// launch per capture, the row selected first and then the cycle dropdown (*-picker.png), defaults (Accent blank), every
// tab ticked (*-top.png), toolbar Play from Rishon w1 to the end, one speak call. Details = our tabs.
//   1  Ki Tissa 27-Feb-2027 "Shabbat Triennial year 1" (Exo 30:11-31:17 in seven, Maftir 31:15-17), Spiro    92,559 B  marks 0..2372
//   2  Ki Tissa 27-Feb-2027 "Shabbat Triennial year 2" (Exo 31:18-33:11 in seven, Maftir 33:9-11), Hungarian  118,735 B  marks 0..3041
//      (the first Hungarian capture in Exodus)
//   3  Ki Teitzei 22-Aug-2026 "Shabbat Triennial year 1" (Deu 21:10-23:7 in seven, Maftir 23:4-7), Chabad    125,545 B  marks 0..3247
// All picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 114".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', HUNGARIAN = 'Ashkenazic - Hungarian';
const CHABAD = 'Ashkenazic - Chabad';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels. */
function lines(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const l = lines(iso, label, cycle), it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; cycle: Cycle; /** the lines the shot shows */ rowLines: string[];
  neighbour: string; other: string; /** the local day of the pick, the range it shows, the rows around it */ day: string; range: string; around: string[] };
const KT = { iso: '2027-02-27', label: 'Ki Tissa', day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028',
  around: ["T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027'] };
const ktLines = (y: number) => [`Shabbat Triennial year ${y}`, 'Shabbat afternoon (Vayakhel)', 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'];
const CASES: Case[] = [
  { k: '1-kitissa-tri1', f: 'b114-1-kitissa-tri1.txt', style: SPIRO, bytes: 92559, last: 2372, ends: 48,
    sha: 'c38312246e57886501aef2be229c4bc5039e5c98faccc30a71ffd5b50f4da128',
    tabs: ['KOHEN=EXO30:11-30:13', 'LEVI=EXO30:14-30:16', 'SHLISHI=EXO30:17-30:21', 'REVII=EXO30:22-30:33', 'CHAMISHI=EXO30:34-30:38',
      'SHISHI=EXO31:1-31:11', 'SHVII=EXO31:12-31:17', 'MAFTIR=EXO31:15-31:17'],
    ...KT, text: 'Shabbat Triennial year 1', cycle: 1, rowLines: ktLines(1), neighbour: 'Weekday', other: CM },
  { k: '2-kitissa-tri2', f: 'b114-2-kitissa-tri2.txt', style: HUNGARIAN, bytes: 118735, last: 3041, ends: 50,
    sha: '7ba1a160c8d21c3709150f6306ea4902af42f46d8bad086d1bea51ea350301b4',
    tabs: ['KOHEN=EXO31:18-32:6', 'LEVI=EXO32:7-32:11', 'SHLISHI=EXO32:12-32:14', 'REVII=EXO32:15-32:24', 'CHAMISHI=EXO32:25-32:29',
      'SHISHI=EXO32:30-33:6', 'SHVII=EXO33:7-33:11', 'MAFTIR=EXO33:9-33:11'],
    ...KT, text: 'Shabbat Triennial year 2', cycle: 2, rowLines: ktLines(2), neighbour: 'Weekday', other: CM },
  { k: '3-kiteitzei-tri1', f: 'b114-3-kiteitzei-tri1.txt', style: CHABAD, bytes: 125545, last: 3247, ends: 54,
    sha: '02602af017386841eaa497ae961e44753467431c0765a84a3087784632716ad6',
    tabs: ['KOHEN=DEU21:10-21:14', 'LEVI=DEU21:15-21:17', 'SHLISHI=DEU21:18-21:21', 'REVII=DEU21:22-22:7', 'CHAMISHI=DEU22:8-22:12',
      'SHISHI=DEU22:13-22:29', 'SHVII=DEU23:1-23:7', 'MAFTIR=DEU23:4-23:7'],
    iso: '2026-08-22', label: 'Ki Teitzei', text: 'Shabbat Triennial year 1', cycle: 1,
    rowLines: ['Shabbat Triennial year 1', 'Shabbat afternoon (Ki Tavo)', 'Weekday', 'Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"],
    neighbour: 'Weekday', other: CM,
    day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
describe('b114: three whole triennial readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing exactly the lines its picker shot shows`, () => {
      expect(lines(c.iso, c.label, c.cycle).items.map((i) => i.label)).toEqual(c.rowLines);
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
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its own capture day (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r0 = pickerRange(absFromIso(c.day), 0);
      expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`, c.k).toBe(c.range);
      const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
      const i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
  });
  it('the cycle dropdown: in Annual the same rows offer no triennial line (the pick needed the dropdown on its year)', () => {
    for (const c of CASES) {
      expect(lines(c.iso, c.label, 0).items.map((i) => i.label), c.k).not.toContain(c.text);
      expect(lines(c.iso, c.label, c.cycle).items.map((i) => i.label), c.k).toContain(c.text);
    }
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.other, s = styleOf(o, other);
      expect(s.name.trim(), c.k).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-kitissa-tri1'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);
