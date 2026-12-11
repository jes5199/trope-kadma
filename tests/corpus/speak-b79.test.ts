// THE b79 GATE (reference batch 79, 2026-12-10: tt-handoff/shots/b79/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b79-*). Batch 2 of the greedy verify plan (docs/verify-plan.md): nine whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, All Readings, the default range 20-Nov.-2025..30-Dec.-2027,
// a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to
// the end. Each is opened from the picker row and line its *-picker.png shows (rowOptions, Details = our tabs).
//   1  B'shalach 31-Jan-2026 "Shabbat afternoon (Yitro)" (Exo 18:1-12 in three), Propis           26,329 B  marks 0..683  12 verse ends
//   2  Nasso 30-May-2026 "Shabbat afternoon (B'ha'alotcha)" (Num 8:1-14 in three), Binder Mod 2   25,345 B  marks 0..651  14
//   3  Bo 24-Jan-2026 "Shabbat afternoon (B'shalach)" (Exo 13:17-14:8 in three), Kreinces         28,927 B  marks 0..744  14
//   4  T'tzaveh 28-Feb-2026 "Shabbat afternoon (Ki Tissa)" (Exo 30:11-21 in three), Rosowsky      23,224 B  marks 0..603  11
//   5  Chukkat+Balak 27-Jun-2026 "Haftarah" (Mic 5:6-6:8), Eliot Vogel                           31,731 B  marks 0..829  17
//   6  Noach 17-Oct-2026 "Shabbat afternoon (Lech L'Cha)" (Gen 12:1-13 in three), Common Melody   27,864 B  marks 0..722  13
//   7  B'har+B'chukotai 9-May-2026 "Haftarah" (Jer 16:19-17:14), Chabad                           32,380 B  marks 0..841  17
//   8  Shoftim 15-Aug-2026 "Shabbat afternoon (Ki Teitzei)" (Deu 21:10-21 in three), Common Melody 28,584 B  marks 0..755  12
//   9  Lech L'cha 24-Oct-2026 "Shabbat afternoon (Vayeira)" (Gen 18:1-14 in three), Common Melody 28,040 B  marks 0..731  14
// Results: docs/OBSERVED.md "reference batch 79".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings, type ReadingsDb } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const RAW = readData('readings.jsonl');
const db = parseReadings(RAW);
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)';
const CM = 'Ashkenazic - Common Melody', PROPIS = 'Ashkenazic - Propis', BINDER2 = 'Ashkenazic - Binder Mod 2';
const KREINCES = 'Ashkenazic - Kreinces', ROSOWSKY = 'Ashkenazic - Rosowsky', VOGEL = 'Ashkenazic - Eliot Vogel';
const CHABAD = 'Ashkenazic - Chabad';
const CAPTURE_DAY = absFromIso('2026-12-10');

/** The row `label` on `iso` in `locale`, All readings, Annual: its line labels and the option `text` opens. */
function lines(iso: string, label: string, locale: Locale) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1800, c + 400, locale, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, locale).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string, locale: Locale): SedrotOption {
  const { reading, items } = lines(iso, label, locale);
  const it = items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; iso: string; label: string; text: string; style: string; bytes: number;
  last: number; ends: number; sha: string; tabs: string[]; rowLines: string[] };
const CASES: Case[] = [
  { k: '1-bshalach-pm', f: 'b79-1-bshalach-pm.txt', iso: '2026-01-31', label: "B'shalach",
    text: 'Shabbat afternoon (Yitro)', style: PROPIS, bytes: 26329, last: 683, ends: 12,
    sha: 'f95daaf06bd6ede8b7eda7ccd1807d9c60bce541646e7fe66261c76466b34302',
    tabs: ['KOHEN=EXO18:1-18:4', 'LEVI=EXO18:5-18:8', 'SHLISHI=EXO18:9-18:12'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Yitro)', 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'] },
  { k: '2-nasso-pm', f: 'b79-2-nasso-pm.txt', iso: '2026-05-30', label: 'Nasso',
    text: "Shabbat afternoon (B'ha'alotcha)", style: BINDER2, bytes: 25345, last: 651, ends: 14,
    sha: '8d5cdc30c767799b073db401efc29452a48ebdf8a261ecfc9521f91b83159d85',
    tabs: ['KOHEN=NUM8:1-8:4', 'LEVI=NUM8:5-8:9', 'SHLISHI=NUM8:10-8:14'],
    rowLines: ['Shabbat', "Shabbat afternoon (B'ha'alotcha)", 'Weekday (Num 4:21-4:33)', 'Weekday (Num 4:21-4:37)', 'Haftarah'] },
  { k: '3-bo-pm', f: 'b79-3-bo-pm.txt', iso: '2026-01-24', label: 'Bo',
    text: "Shabbat afternoon (B'shalach)", style: KREINCES, bytes: 28927, last: 744, ends: 14,
    sha: 'a4ff8421fa2d2ce895c4d19f340872a00f773b070f633ca6b632943cc6e26d06',
    tabs: ['KOHEN=EXO13:17-13:22', 'LEVI=EXO14:1-14:4', 'SHLISHI=EXO14:5-14:8'],
    rowLines: ['Shabbat', "Shabbat afternoon (B'shalach)", 'Weekday', 'Haftarah'] },
  { k: '4-ttzaveh-pm', f: 'b79-4-ttzaveh-pm.txt', iso: '2026-02-28', label: "T'tzaveh",
    text: 'Shabbat afternoon (Ki Tissa)', style: ROSOWSKY, bytes: 23224, last: 603, ends: 11,
    sha: 'a215da1dd446459a34d1425b0423df4ecf60a7b6919867bf24810e8b1731f012',
    tabs: ['KOHEN=EXO30:11-30:13', 'LEVI=EXO30:14-30:16', 'SHLISHI=EXO30:17-30:21'],
    rowLines: ['Shabbat Zachor', 'Shabbat afternoon (Ki Tissa)', 'Weekday', 'Haftarah: Shabbat Zachor: Ashkenazim',
      'Haftarah: Shabbat Zachor: Sephardim'] },
  { k: '5-chukkat-balak-haf', f: 'b79-5-chukkat-balak-haf.txt', iso: '2026-06-27', label: 'Chukkat+Balak',
    text: 'Haftarah', style: VOGEL, bytes: 31731, last: 829, ends: 17,
    sha: '42201d85a9648ccd4fba0968ac3caea166ae42a0e9685e0e9a11c343027ba262',
    tabs: ['R1=MIC5:6-6:8'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Pinchas)', 'Weekday', 'Haftarah'] },
  { k: '6-noach-pm', f: 'b79-6-noach-pm.txt', iso: '2026-10-17', label: 'Noach',
    text: "Shabbat afternoon (Lech L'Cha)", style: CM, bytes: 27864, last: 722, ends: 13,
    sha: '02fedb5d2fcc690adce1eb11adddfebabb2d5f42dc602c3eaa6ee6b432b3259a',
    tabs: ['KOHEN=GEN12:1-12:3', 'LEVI=GEN12:4-12:9', 'SHLISHI=GEN12:10-12:13'],
    rowLines: ['Shabbat', "Shabbat afternoon (Lech L'Cha)", 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'] },
  { k: '7-bhar-bchukotai-haf', f: 'b79-7-bhar-bchukotai-haf.txt', iso: '2026-05-09', label: "B'har+B'chukotai",
    text: 'Haftarah', style: CHABAD, bytes: 32380, last: 841, ends: 17,
    sha: '4b7d8876d954268c33bb1d53789f30642eb8bde6b9eea27abbe8d127467d2e3d',
    tabs: ['R1=JER16:19-17:14'],
    rowLines: ['Shabbat', "Shabbat afternoon (B'midbar)", 'Weekday', 'Haftarah'] },
  { k: '8-shoftim-pm', f: 'b79-8-shoftim-pm.txt', iso: '2026-08-15', label: 'Shoftim',
    text: 'Shabbat afternoon (Ki Teitzei)', style: CM, bytes: 28584, last: 755, ends: 12,
    sha: '88fe1e048b5722f07dd488f820e0a16e38249d892328c48cbe5ccebc4b274bbc',
    tabs: ['KOHEN=DEU21:10-21:14', 'LEVI=DEU21:15-21:17', 'SHLISHI=DEU21:18-21:21'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Ki Teitzei)', 'Weekday', 'Haftarah'] },
  { k: '9-lech-lcha-pm', f: 'b79-9-lech-lcha-pm.txt', iso: '2026-10-24', label: "Lech L'cha",
    text: 'Shabbat afternoon (Vayeira)', style: CM, bytes: 28040, last: 731, ends: 14,
    sha: '811351a2a5d02027f4039ed80ee0850525c33008eebf27cd00187cfd12488d4a',
    tabs: ['KOHEN=GEN18:1-18:5', 'LEVI=GEN18:6-18:8', 'SHLISHI=GEN18:9-18:14'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayeira)', 'Weekday', 'Haftarah'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, 'diaspora');
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style), d: ReadingsDb = db) => {
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** The picker shots cut long labels at the list's edge (and trim a trailing space): a shown line is the label or its start. */
const shownAs = (ours: string[], shot: string[]) =>
  ours.length === shot.length && ours.every((l, i) => l.trimEnd() === shot[i] || l.startsWith(shot[i]));

describe('b79: nine whole readings, each in its melody (batch 2 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k}'s row lists the lines its picker shot shows and opens the tabs its Details show`, () => {
      const ours = lines(c.iso, c.label, 'diaspora').items.map((i) => i.label);
      expect(shownAs(ours, c.rowLines), ours.join(' | ')).toBe(true);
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
  it('positive control: the nine goldens are nine different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the rows around each pick in the default range from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('20-Nov.-2025..30-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((r) => `${r.label} ${r.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("B'shalach 31-Jan-2026")).toEqual(['Bo 24-Jan-2026', "B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026']);
    expect(around('Nasso 30-May-2026')).toEqual(['Shavuot 22-May-2026/23-May-2026', 'Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026"]);
    expect(around('Bo 24-Jan-2026')).toEqual(['Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"]);
    expect(around("T'tzaveh 28-Feb-2026")).toEqual(["T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026", 'Fast of Esther 2-Mar-2026']);
    expect(around('Chukkat+Balak 27-Jun-2026')).toEqual(['Korach 20-Jun-2026', 'Chukkat+Balak 27-Jun-2026', 'Fast of Tammuz 2-Jul-2026']);
    expect(around('Noach 17-Oct-2026')).toEqual(['Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026"]);
    expect(around("B'har+B'chukotai 9-May-2026")).toEqual(['Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026"]);
    expect(around('Shoftim 15-Aug-2026')).toEqual(['Rosh Chodesh Elul 13-Aug-2026/14-Aug-2026', 'Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026']);
    expect(around("Lech L'cha 24-Oct-2026")).toEqual(['Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026']);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? GASTER : CM, s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    // the three Common Melody pm captures: a neighbour Ashkenazic melody too
    for (const k of ['6-noach-pm', '8-shoftim-pm', '9-lech-lcha-pm']) {
      const c = caseOf(k), o = optOf(c);
      expect(run(c, o, styleOf(o, PROPIS)) === golden(c.f), `${k} vs Propis`).toBe(false);
    }
    // a neighbour line: the Weekday reading of the same row
    for (const k of ['1-bshalach-pm', '3-bo-pm', '6-noach-pm', '8-shoftim-pm']) {
      const c = caseOf(k);
      expect(run(c, line(c.iso, c.label, 'Weekday', 'diaspora')) === golden(c.f), `${k} vs Weekday`).toBe(false);
    }
    const c6 = caseOf('6-noach-pm');
    expect(run(c6, line(c6.iso, c6.label, 'Haftarah: Most Ashkenazim', 'diaspora'), styleOf(optOf(c6), CM)) === golden(c6.f)).toBe(false);
  });
}, 300000);
