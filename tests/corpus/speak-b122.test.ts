// THE b122 GATE (reference batch 122, 2026-12-12: tt-handoff/shots/b122/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b122-*). The greedy verify plan (docs/verify-plan.md): five whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker row and line
// its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Mattot+Masei 11-Jul-2026 "Shabbat afternoon (D'varim)" (Deu 1:1-11 in three), the default range,
//      Ashkenazic - Schubert                                                                          26,673 B  marks 0..697
//   2  B'har 22-May-2027 "Haftarah: Chabad" (Jer 32:6-22), the default range, Ashkenazic - Weisberg    45,947 B  marks 0..1203
//   3  Ki Teitzei 22-Aug-2026 "Shabbat" (Deu 21:10-25:19 in seven, Maftir 25:17-19), the default range,
//      Ashkenazic - Kreinces                                                                         233,802 B  marks 0..5937
//   4  Vayeilech 27-Sep-2025 "Weekday" (Deu 31:1-13 in three), the range one "-year" click back
//      (30-Nov.-2024..9-Jan.-2027), Ashkenazic - Spiro                                                36,360 B  marks 0..948
//   5  the same as 4, Ashkenazic - Weisberg                                                           36,230 B  marks 0..944
// Vayeilech 2025's Torah group lists two afternoon lines (Ashkenazim, Sephardim; both Ha'azinu) before Weekday: pinned.
// All five picks were made on 2026-12-12 (the picker shots' range); each item pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 122".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, stylesOfType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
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
const CM = 'Ashkenazic - Common Melody', KREINCES = 'Ashkenazic - Kreinces', SCHUBERT = 'Ashkenazic - Schubert';
const WEISBERG = 'Ashkenazic - Weisberg', SPIRO = 'Ashkenazic - Spiro';

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its groups. */
function rowOf(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, groups: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups };
}
function line(iso: string, label: string, text: string, cycle: Cycle = 0): SedrotOption {
  const r = rowOf(iso, label, cycle), it = r.groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const s = resolveSelection(sedrot, openTarget(r.reading, it)!);
  if (!s.ok) throw new Error(s.message);
  return s.option;
}

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  iso: string; label: string; text: string; cycle: Cycle; type: 'Torah' | 'Haftarah';
  /** every group the middle column shows: its heading, then its lines (in full; the shot may cut a long line short) */
  shown: string[][];
  neighbour: string; other: string;
  /** the local day of the pick, the range offset and the range it shows, the rows around it */
  day: string; offset: number; range: string; around: string[] };
const DEFAULT_RANGE = '22-Nov.-2025..1-Jan.-2028', MINUS_YEAR = '30-Nov.-2024..9-Jan.-2027';
const VAYEILECH_SHOWN = [['Torah readings (Vayeilech)', 'Shabbat', "Shabbat afternoon - Ashkenazim (Ha'azinu)",
  "Shabbat afternoon - Sephardim (Ha'azinu)", 'Weekday'],
['Haftarah readings (Vayeilech)', 'Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur',
  'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hashanah and Yom Kippur',
  'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kippur',
  'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hashanah and Yom Kippur']];
const VAYEILECH_AROUND = ['Fast of Gedalia 25-Sep-2025', 'Vayeilech 27-Sep-2025', 'Yom Kippur 2-Oct-2025'];
const CASES: Case[] = [
  { k: '1-mattot-masei-aft-dvarim', f: 'b122-1-mattot-masei-aft-dvarim.txt', style: SCHUBERT, bytes: 26673, last: 697, ends: 11,
    sha: '6b0fe56d2d9ede4ef7b1d4d8654db89f5c8bed29bc53fe56d2cce58d964ba263',
    tabs: ['KOHEN=DEU1:1-1:3', 'LEVI=DEU1:4-1:7', 'SHLISHI=DEU1:8-1:11'],
    iso: '2026-07-11', label: 'Mattot+Masei', text: "Shabbat afternoon (D'varim)", cycle: 0, type: 'Torah',
    shown: [['Torah readings (Mattot+Masei)', 'Shabbat', "Shabbat afternoon (D'varim)", 'Weekday'],
      ['Haftarah readings (Mattot+Masei)', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']],
    neighbour: 'Weekday', other: CM,
    day: '2026-12-12', offset: 0, range: DEFAULT_RANGE, around: ['Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026'] },
  { k: '2-bhar-haft-chabad', f: 'b122-2-bhar-haft-chabad.txt', style: WEISBERG, bytes: 45947, last: 1203, ends: 17,
    sha: '2ef0c51f313d4041ee1111c5e6e623a1a91a3e25307881513145fe1cff57c4bf',
    tabs: ['R1=JER32:6-32:22'],
    iso: '2027-05-22', label: "B'har", text: 'Haftarah: Chabad', cycle: 0, type: 'Haftarah',
    shown: [["Torah readings (B'har)", 'Shabbat', "Shabbat afternoon (B'chukotai)", 'Weekday'],
      ["Haftarah readings (B'har)", 'Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad']],
    neighbour: 'Haftarah: Most Ashkenazim and Sephardim', other: CM,
    day: '2026-12-12', offset: 0, range: DEFAULT_RANGE, around: ['Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027"] },
  { k: '3-ki-teitzei-shabbat', f: 'b122-3-ki-teitzei-shabbat.txt', style: KREINCES, bytes: 233802, last: 5937, ends: 113,
    sha: '81fe1130388352303c4962cc98911e1275f0ce6caaf9aa0e491b683f87b59cb9',
    tabs: ['KOHEN=DEU21:10-21:21', 'LEVI=DEU21:22-22:7', 'SHLISHI=DEU22:8-23:7', 'REVII=DEU23:8-23:24', 'CHAMISHI=DEU23:25-24:4',
      'SHISHI=DEU24:5-24:13', 'SHVII=DEU24:14-25:19', 'MAFTIR=DEU25:17-25:19'],
    iso: '2026-08-22', label: 'Ki Teitzei', text: 'Shabbat', cycle: 0, type: 'Torah',
    shown: [['Torah readings (Ki Teitzei)', 'Shabbat', 'Shabbat afternoon (Ki Tavo)', 'Weekday'],
      ['Haftarah readings (Ki Teitzei)', 'Haftarah', "Haftarah for 14th of Elul (with R'eh Haftarah - some congregations)"]],
    neighbour: 'Shabbat afternoon (Ki Tavo)', other: CM,
    day: '2026-12-12', offset: 0, range: DEFAULT_RANGE, around: ['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026'] },
  { k: '4-vayeilech-weekday-spiro', f: 'b122-4-vayeilech-weekday-spiro.txt', style: SPIRO, bytes: 36360, last: 948, ends: 13,
    sha: 'f7cc68ff2e554ffd9f55800bafbb59a3c0d5883f36d39ef7a9405d40599d2314',
    tabs: ['KOHEN=DEU31:1-31:3', 'LEVI=DEU31:4-31:6', 'SHLISHI=DEU31:7-31:13'],
    iso: '2025-09-27', label: 'Vayeilech', text: 'Weekday', cycle: 0, type: 'Torah', shown: VAYEILECH_SHOWN,
    neighbour: "Shabbat afternoon - Ashkenazim (Ha'azinu)", other: WEISBERG,
    day: '2026-12-12', offset: -1, range: MINUS_YEAR, around: VAYEILECH_AROUND },
  { k: '5-vayeilech-weekday-weisberg', f: 'b122-5-vayeilech-weekday-weisberg.txt', style: WEISBERG, bytes: 36230, last: 944, ends: 13,
    sha: '74cd3a37fe6ef3954a26b7233aa716a0e2eb2f7cc833eb1e4e2482c269e62c3f',
    tabs: ['KOHEN=DEU31:1-31:3', 'LEVI=DEU31:4-31:6', 'SHLISHI=DEU31:7-31:13'],
    iso: '2025-09-27', label: 'Vayeilech', text: 'Weekday', cycle: 0, type: 'Torah', shown: VAYEILECH_SHOWN,
    neighbour: "Shabbat afternoon - Sephardim (Ha'azinu)", other: SPIRO,
    day: '2026-12-12', offset: -1, range: MINUS_YEAR, around: VAYEILECH_AROUND },
];
/** what b122-4/5-picker.png show of each Haftarah line of Vayeilech: the column cuts them short */
const VAYEILECH_HAF_SHOT = ['Haftarah: Most Ashkenazim:Between Rosh Hashanah and Yom Kippur', 'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hasha',
  'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kip', 'Haftarah: Ashkenazim Hosea14:2-10;Micah7:18-20:Between Rosh Hash'];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.cycle);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style)) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b122: five whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row whose groups list the lines its picker shot shows`, () => {
      expect(rowOf(c.iso, c.label, c.cycle).groups.map((g) => [g.title, ...g.items.map((i) => i.label)])).toEqual(c.shown);
      const o = optOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
      expect(typeLabel(styleType(o.type)), c.k).toBe(c.type);
      expect(stylesOfType(styles, styleType(o.type)).map((s) => s.name.trim()), c.k).toContain(c.style);
      expect(auxType(o), c.k).toBeNull();
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the five goldens are five different strings (4 and 5 are one reading in two melodies)', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from its capture day and range offset (pinned, not the clock)', () => {
    for (const c of CASES) {
      const r = pickerRange(absFromIso(c.day), c.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`, c.k).toBe(c.range);
      // the neighbours in the left column (b122-N-picker.png), in order
      const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(c.around[1]);
      expect(i, c.k).toBeGreaterThan(0);
      expect(rs.slice(i - 1, i + 2), c.k).toEqual(c.around);
    }
    // red: items 4 and 5's row is not in the default range (it needs the one "-year" click)
    const c4 = caseOf('4-vayeilech-weekday-spiro'), d = pickerRange(absFromIso(c4.day), 0);
    expect(pickerRows(d.from, d.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`)).not.toContain(c4.around[1]);
  });
  it('Vayeilech 2025: two afternoon lines (Ashkenazim, Sephardim; both Ha\'azinu) come before Weekday, and the Haftarah lines begin as the shot shows them', () => {
    const c = caseOf('4-vayeilech-weekday-spiro'), [torah, haf] = rowOf(c.iso, c.label).groups;
    const t = torah.items.map((i) => i.label);
    expect(t.indexOf('Weekday')).toBe(3);
    expect(t.slice(1, 3).every((l) => l.startsWith('Shabbat afternoon - '))).toBe(true);
    // red: the order a plain afternoon line would give (Shabbat, afternoon, Weekday) is not ours
    expect(t).not.toEqual(['Shabbat', "Shabbat afternoon (Ha'azinu)", 'Weekday']);
    const h = haf.items.map((i) => i.label);
    expect(h.length).toBe(VAYEILECH_HAF_SHOT.length);
    h.forEach((l, n) => expect(l.startsWith(VAYEILECH_HAF_SHOT[n]), l).toBe(true));
    // both afternoon lines open Ha'azinu's first verses, not Vayeilech's: the Weekday line is the one that sings Deu 31
    for (const a of t.slice(1, 3)) expect(tabParts(line(c.iso, c.label, a)).map((p) => p.raw)[0], a).toMatch(/^DEU32:1-/);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = line(c.iso, c.label, c.neighbour, c.cycle);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // items 4 and 5: each against the other afternoon line and Vayeilech "Shabbat" too
    for (const k of ['4-vayeilech-weekday-spiro', '5-vayeilech-weekday-weisberg']) {
      const c = caseOf(k);
      for (const t of ["Shabbat afternoon - Ashkenazim (Ha'azinu)", "Shabbat afternoon - Sephardim (Ha'azinu)", 'Shabbat']) {
        const n = line(c.iso, c.label, t);
        expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${k} vs ${t}`).toBe(false);
      }
    }
    // item 1 against Mattot+Masei "Shabbat afternoon (D'varim)" in Weisberg as well
    const c1 = caseOf('1-mattot-masei-aft-dvarim'), o1 = optOf(c1);
    expect(run(c1, o1, styleOf(o1, WEISBERG)) === golden(c1.f)).toBe(false);
    // the gate's own comparison goes red on a one-byte change
    const c3 = caseOf('3-ki-teitzei-shabbat'), call = run(c3), g3 = golden(c3.f);
    const flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g3)).toBe('byte-identical');
    expect(report(flipped, g3)).not.toBe('byte-identical');
  });
}, 600000);
