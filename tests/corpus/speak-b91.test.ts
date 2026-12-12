// THE b91 GATE (reference batch 91, 2026-12-11: tt-handoff/shots/b91/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b91-*). The greedy verify plan (docs/verify-plan.md): seven whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker range, cycle,
// row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Vaychi 3-Jan-2026 "Haftarah" (1Ki 2:1-12), Chabad                                        31,430 B  marks 0..812
//   2  Yitro 7-Feb-2026, cycle "Triennial reading - year 1" (row first, then cycle),
//      "Shabbat Triennial year 1" (Exo 18:1-27, 8 tabs), Moroccan (Idelsohn)                    62,481 B  marks 0..1589
//   3  Tisha B'Av 23-Jul-2026 "Tisha B'Av - Shacharit" (Deu 4:25-40, 3 tabs), Propis             44,730 B  marks 0..1162
//   4  Mishpatim 6-Feb-2027, cycle "Triennial reading - year 2" (row first, then cycle),
//      "Shabbat Triennial year 2" (Exo 22:4-23:19, 8 tabs), Common Melody                       89,947 B  marks 0..2317
//   5  Yom Kippur 21-Sep-2026 "Minchah (Alt. Gates of Rep. Holiday Melody)" (Lev 19, 3 tabs),
//      Binder Hi Holiday (Mod)                                                                   32,968 B  marks 0..866
//   6  K'doshim 11-May-2024, range -2 years (2-Nov.-2023..11-Dec.-2025),
//      "Haftarah: Some Ashkenazim (EZE22:1-19)", Common Melody                                  32,736 B  marks 0..850
//   7  Bo 24-Jan-2026 "Haftarah" (Jer 46:13-28), Rosowsky                                       37,513 B  marks 0..985
// Results: docs/OBSERVED.md "reference batch 91".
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
const CHABAD = 'Ashkenazic - Chabad', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', PROPIS = 'Ashkenazic - Propis';
const CM = 'Ashkenazic - Common Melody', BINDER_HH = 'Ashkenazic - Binder Hi Holiday (Mod)', ROSOWSKY = 'Ashkenazic - Rosowsky';
const CAPTURE_DAY = absFromIso('2026-12-11');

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
  iso: string; label: string; text: string; cycle: Cycle; rowLines: string[]; partial?: boolean };
const TRI1 = ['KOHEN=EXO18:1-18:4', 'LEVI=EXO18:5-18:8', 'SHLISHI=EXO18:9-18:12', 'REVII=EXO18:13-18:16', 'CHAMISHI=EXO18:17-18:19',
  'SHISHI=EXO18:20-18:23', 'SHVII=EXO18:24-18:27', 'MAFTIR=EXO18:24-18:27'];
const TRI2 = ['KOHEN=EXO22:4-22:8', 'LEVI=EXO22:9-22:12', 'SHLISHI=EXO22:13-22:18', 'REVII=EXO22:19-22:26', 'CHAMISHI=EXO22:27-23:5',
  'SHISHI=EXO23:6-23:13', 'SHVII=EXO23:14-23:19', 'MAFTIR=EXO23:14-23:19'];
const CASES: Case[] = [
  { k: '1-vaychi-haf', f: 'b91-1-vaychi-haf.txt', style: CHABAD, bytes: 31430, last: 812, ends: 12, sha: 'aa68f0073a9f815f74a1b9bf1678d0b8fa69e53f8ff8a5be0758de12df110593',
    tabs: ['R1=1KI2:1-2:12'], iso: '2026-01-03', label: 'Vaychi', text: 'Haftarah', cycle: 0,
    rowLines: ['Shabbat', "Shabbat afternoon (Sh'mot)", 'Weekday', 'Haftarah'] },
  { k: '2-yitro-tri1', f: 'b91-2-yitro-tri1.txt', style: IDELSOHN, bytes: 62481, last: 1589, ends: 31, sha: '900a8a754672264f794b6279076d9a7c0b4cd0b40dc31c6146f31827f3781967',
    tabs: TRI1, iso: '2026-02-07', label: 'Yitro', text: 'Shabbat Triennial year 1', cycle: 1,
    rowLines: ['Shabbat Triennial year 1', 'Shabbat afternoon (Mishpatim)', 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'] },
  { k: '3-tishabav-shach', f: 'b91-3-tishabav-shach.txt', style: PROPIS, bytes: 44730, last: 1162, ends: 16, sha: 'bfb69c35a9e5c93d1cdcdd710957d397de01fe9dc42811510b51a8a4c561155a',
    tabs: ['KOHEN=DEU4:25-4:29', 'LEVI=DEU4:30-4:35', 'SHLISHI=DEU4:36-4:40'], iso: '2026-07-23', label: "Tisha B'Av", text: "Tisha B'Av - Shacharit", cycle: 0,
    rowLines: ["Tisha B'Av - Shacharit", "Tisha B'Av - Minchah", "Haftarah: Haftarat Tisha B'Av-Shacharit-Standard Melody",
      "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody", "Haftarah: Haftarat Tisha B'Av-Minchah-Ashkenazim",
      "Haftarah: Haftarat Tisha B'Av-Minchah-Sephardim", 'Eichah/Lamentations'] },
  { k: '4-mishpatim-tri2', f: 'b91-4-mishpatim-tri2.txt', style: CM, bytes: 89947, last: 2317, ends: 52, sha: '26d892be7a4b17413c353017fba5f180d2ab22c2c97fe53bbefdea3d5f013ca0',
    tabs: TRI2, iso: '2027-02-06', label: 'Mishpatim', text: 'Shabbat Triennial year 2', cycle: 2,
    rowLines: ['Shabbat Triennial year 2', "Shabbat afternoon (T'rumah)", 'Weekday', 'Haftarah: Shabbat Erev Rosh Chodesh'] },
  // The Yom Kippur list is scrolled in its shot: these are the twelve lines it shows, in order.
  { k: '5-yk-minchah-alt', f: 'b91-5-yk-minchah-alt.txt', style: BINDER_HH, bytes: 32968, last: 866, ends: 18, sha: '6e0639cded25310007ceaae218f220d9575ea8571d835bbf7b2d1e4dde2da5fc',
    tabs: ['KOHEN=LEV19:1-19:4', 'LEVI=LEV19:11-19:18', 'SHLISHI=LEV19:32-19:37'], iso: '2026-09-21', label: 'Yom Kippur',
    text: 'Minchah (Alt. Gates of Rep. Holiday Melody)', cycle: 0, partial: true,
    rowLines: ['Minchah-Standard Melody (Many Congregations)', 'Minchah-Standard Melody - Some Sephardim', 'Minchah-Holiday Melody (Some Congregations)',
      'Minchah-Standard Melody (Alt. Harlow Machzor and Lev Shalem)', 'Minchah-Standard Melody (Alt. Machzor Hadash)',
      'Minchah-Standard Melody (Mishk. Hanefesh)', 'Minchah-Standard Melody (Alt. Mishk. Hanefesh)', 'Minchah (Alt. Gates of Rep. Std Melody)',
      'Minchah (Alt. Gates of Rep. Holiday Melody)', 'Haftarah: Shacharit', 'Haftarah: Shacharit - Alternate', 'Haftarah: Minchah (Jonah)'] },
  { k: '6-kdoshim-haf-eze', f: 'b91-6-kdoshim-haf-eze.txt', style: CM, bytes: 32736, last: 850, ends: 19, sha: '2425b4e1d7ff4bd26164c619c8c3c310c86da5cebbcd9b9fd7abc6cc85cc129a',
    tabs: ['R1=EZE22:1-22:19'], iso: '2024-05-11', label: "K'doshim", text: 'Haftarah: Some Ashkenazim (EZE22:1-19)', cycle: 0,
    rowLines: ['Shabbat', 'Shabbat afternoon (Emor)', 'Weekday', 'Haftarah: Ashkenazim (EZE22:1-16)', 'Haftarah: Some Ashkenazim (EZE22:1-19)',
      'Haftarah: Sephardim,Chabad,Italian(EZE20:2-20:20)', 'Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)'] },
  { k: '7-bo-haf', f: 'b91-7-bo-haf.txt', style: ROSOWSKY, bytes: 37513, last: 985, ends: 16, sha: 'b034744be793679b84c8b4f0cd6eff11a996d60506b81720603484fc1a4928d4',
    tabs: ['R1=JER46:13-46:28'], iso: '2026-01-24', label: 'Bo', text: 'Haftarah', cycle: 0,
    rowLines: ['Shabbat', "Shabbat afternoon (B'shalach)", 'Weekday', 'Haftarah'] },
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
/** R-HAFTARAH-WORD (tt-zybq; b70, b80, b91): the shot shows this K'doshim haftarah line with no "Haftarah: " prefix. */
const ZYBQ = 'Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)';

describe('b91: seven whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
      const ls = lines(c.iso, c.label, c.cycle).items.map((i) => i.label);
      if (c.partial) { const i = ls.indexOf(c.rowLines[0]); expect(i).toBeGreaterThanOrEqual(0); expect(ls.slice(i, i + c.rowLines.length)).toEqual(c.rowLines); }
      else expect(ls).toEqual(c.rowLines);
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
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('items 2 and 4: the cycle dropdown decides the line: Annual lists "Shabbat", a triennial year lists only its own year', () => {
    expect(lines('2026-02-07', 'Yitro', 0).items.map((i) => i.label)[0]).toBe('Shabbat');
    expect(lines('2027-02-06', 'Mishpatim', 0).items.map((i) => i.label)[0]).toBe('Shabbat');
    expect(lines('2026-02-07', 'Yitro', 1).items.map((i) => i.label)).not.toContain('Shabbat Triennial year 2');
    expect(lines('2027-02-06', 'Mishpatim', 2).items.map((i) => i.label)).not.toContain('Shabbat Triennial year 3');
  });
  it("item 6 (R-HAFTARAH-WORD, tt-zybq): the Acharei-special line has no prefix, the three above keep theirs", () => {
    const ls = lines('2024-05-11', "K'doshim").items.map((i) => i.label);
    expect(ls[6]).toBe(ZYBQ);
    expect(ls.slice(3, 6).every((l) => l.startsWith('Haftarah: '))).toBe(true);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
    const r0 = pickerRange(CAPTURE_DAY, 0), rm2 = pickerRange(CAPTURE_DAY, -2);
    expect(lab(r0)).toBe('21-Nov.-2025..31-Dec.-2027');
    expect(lab(rm2)).toBe('2-Nov.-2023..11-Dec.-2025');
    const rowsOf = (r: { from: number; to: number }) => pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (rs: string[], row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    const rs0 = rowsOf(r0), rsm2 = rowsOf(rm2);
    expect(around(rs0, 'Vaychi 3-Jan-2026')).toEqual(['Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026"]);
    expect(around(rs0, 'Yitro 7-Feb-2026')).toEqual(["B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026']);
    expect(around(rs0, "Tisha B'Av 23-Jul-2026")).toEqual(["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026"]);
    expect(around(rs0, 'Mishpatim 6-Feb-2027')).toEqual(['Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027']);
    expect(around(rs0, 'Yom Kippur 21-Sep-2026')).toEqual(["Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026', "V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026"]);
    expect(around(rs0, 'Bo 24-Jan-2026')).toEqual(['Rosh Chodesh Shevat 19-Jan-2026', 'Bo 24-Jan-2026', "B'shalach 31-Jan-2026"]);
    expect(around(rsm2, "K'doshim 11-May-2024")[2]).toBe('Emor 18-May-2024');
    expect(rs0).not.toContain("K'doshim 11-May-2024");
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? IDELSOHN : CM, s = styleOf(o, other);
      if (!s || s.name.trim() !== other) continue; // a High Holiday reading lists no Common Melody of its type
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    const yk = caseOf('5-yk-minchah-alt'), ykO = optOf(yk);
    expect(run(yk, ykO, styleOf(ykO, 'Ashkenazic - Chabad High Holiday')) === golden(yk.f), 'yk vs Chabad High Holiday').toBe(false);
    for (const [k, text] of [
      ['1-vaychi-haf', 'Weekday'], ['2-yitro-tri1', 'Weekday'], ['3-tishabav-shach', "Tisha B'Av - Minchah"], ['4-mishpatim-tri2', 'Weekday'],
      ['5-yk-minchah-alt', 'Minchah (Alt. Gates of Rep. Std Melody)'], ['6-kdoshim-haf-eze', 'Haftarah: Ashkenazim (EZE22:1-16)'], ['7-bo-haf', 'Weekday']] as const) {
      const c = caseOf(k), o = line(c.iso, c.label, text, c.cycle);
      expect(run(c, o, styleOf(o, c.style)) === golden(c.f), `${k} vs ${text}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c7 = caseOf('7-bo-haf'), call = run(c7), g7 = golden(c7.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g7)).toBe('byte-identical');
    expect(report(flipped, g7)).not.toBe('byte-identical');
  });
}, 600000);
