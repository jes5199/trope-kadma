// THE b90 GATE (reference batch 90, 2026-12-11: tt-handoff/shots/b90/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b90-*). Batch 10 of the greedy verify plan (docs/verify-plan.md): five whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank),
// every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker
// range, cycle, row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Vaychi 3-Jan-2026 "Shabbat" (Gen 47:28-50:26, 8 tabs), Moroccan (Idelsohn)               168,794 B  marks 0..4231  89 verse ends
//   2  Tehillim > Tehillim by Chapter > "Tehillim Chapter 103" (Ps 103:1-22), Syrian               22,919 B  marks 0..583   22
//   3  B'reisheet 14-Oct-2028, range +1 year (12-Sept.-2026..21-Oct.-2028),
//      "Haftarah: Sephardim, Chabad and Frankfurt a.M." (Isa 42:5-21), Schubert                     30,952 B  marks 0..808   17
//   4  Mishpatim 6-Feb-2027, cycle "Triennial reading - year 3" (row first, then cycle),
//      "Shabbat Triennial year 3" (Exo 23:20-24:18, 8 tabs), Common Melody                          77,834 B  marks 0..2012  36
//   5  Vayeishev 13-Dec-2025 "Haftarah" (Amos 2:6-3:8), Spiro                                      36,998 B  marks 0..961   19
// Results: docs/OBSERVED.md "reference batch 90".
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
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', SYRIAN = 'Sephardic - Syrian', SCHUBERT = 'Ashkenazic - Schubert';
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels. */
function lines(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
/** Tehillim only: the row `label`, its lines. */
function tLines(label: string) {
  const row = pickerRows(CAPTURE_DAY - 400, CAPTURE_DAY + 400, 'diaspora', 'tehillim').find((x) => x.label === label);
  if (!row) throw new Error(`no ${label} row`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
}
function open(l: ReturnType<typeof lines>, text: string): SedrotOption {
  const it = l.items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(l.reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
const line = (iso: string, label: string, text: string, cycle: Cycle = 0) => open(lines(iso, label, cycle), text);
const psalm = (text: string) => open(tLines('Tehillim by Chapter'), text);

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  pick?: { iso: string; label: string; text: string; cycle: Cycle; rowLines: string[] }; psalm?: string };
const CASES: Case[] = [
  { k: '1-vaychi', f: 'b90-1-vaychi.txt', style: IDELSOHN, bytes: 168794, last: 4231, ends: 89,
    sha: '6ee7bd90f5dff033db2ec47b185e98346fd2dcd49339edf5ac34ed926523fbd2',
    tabs: ['KOHEN=GEN47:28-48:9', 'LEVI=GEN48:10-48:16', 'SHLISHI=GEN48:17-48:22', 'REVII=GEN49:1-49:18', 'CHAMISHI=GEN49:19-49:26',
      'SHISHI=GEN49:27-50:20', 'SHVII=GEN50:21-50:26', 'MAFTIR=GEN50:23-50:26'],
    pick: { iso: '2026-01-03', label: 'Vaychi', text: 'Shabbat', cycle: 0,
      rowLines: ['Shabbat', "Shabbat afternoon (Sh'mot)", 'Weekday', 'Haftarah'] } },
  { k: '2-ps103', f: 'b90-2-ps103.txt', style: SYRIAN, bytes: 22919, last: 583, ends: 22,
    sha: 'b8b18c33e9ed9f51ea1e7bda9e92882ef99729a9f3c7edce90dfd86a3311eec2', tabs: ['R1=PSA103:1-103:22'], psalm: 'Tehillim Chapter 103' },
  { k: '3-breisheet-haf', f: 'b90-3-breisheet-haf.txt', style: SCHUBERT, bytes: 30952, last: 808, ends: 17,
    sha: 'd52bb91a4ba1b8623d97c57082df780fbcd87488ece7e2df639911d5ee00c678', tabs: ['R1=ISA42:5-42:21'],
    pick: { iso: '2028-10-14', label: "B'reisheet", text: 'Haftarah: Sephardim, Chabad and Frankfurt a.M.', cycle: 0,
      rowLines: ['Shabbat', 'Shabbat - Shishi at v5:1', 'Shabbat afternoon (Noach)', 'Weekday', 'Haftarah: Most Ashkenazim',
        'Haftarah: Sephardim, Chabad and Frankfurt a.M.'] } },
  { k: '4-mishpatim-tri3', f: 'b90-4-mishpatim-tri3.txt', style: CM, bytes: 77834, last: 2012, ends: 36,
    sha: 'a1a10c20ee8812a5b3ac94fe875cffd54591cc769e54774025e10a5c41cb3dd5',
    tabs: ['KOHEN=EXO23:20-23:25', 'LEVI=EXO23:26-23:30', 'SHLISHI=EXO23:31-23:33', 'REVII=EXO24:1-24:6', 'CHAMISHI=EXO24:7-24:11',
      'SHISHI=EXO24:12-24:14', 'SHVII=EXO24:15-24:18', 'MAFTIR=EXO24:15-24:18'],
    pick: { iso: '2027-02-06', label: 'Mishpatim', text: 'Shabbat Triennial year 3', cycle: 3,
      rowLines: ['Shabbat Triennial year 3', "Shabbat afternoon (T'rumah)", 'Weekday', 'Haftarah: Shabbat Erev Rosh Chodesh'] } },
  { k: '5-vayeishev-haf', f: 'b90-5-vayeishev-haf.txt', style: SPIRO, bytes: 36998, last: 961, ends: 19,
    sha: '5be16f509d87f7e70ff26bbbb62eb1b7bb504e735a39f8bb569c318a04f39a8e', tabs: ['R1=AMO2:6-3:8'],
    pick: { iso: '2025-12-13', label: 'Vayeishev', text: 'Haftarah', cycle: 0,
      rowLines: ['Shabbat', 'Shabbat afternoon (Mikeitz)', 'Weekday', 'Haftarah'] } },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.pick ? line(c.pick.iso, c.pick.label, c.pick.text, c.pick.cycle) : psalm(c.psalm!));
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

describe('b90: five whole readings, each in its melody (batch 10 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show${c.pick ? ', from a row listing exactly the lines its picker shot shows' : ''}`, () => {
      if (c.pick) expect(lines(c.pick.iso, c.pick.label, c.pick.cycle).items.map((i) => i.label)).toEqual(c.pick.rowLines);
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('item 2: Tehillim by Chapter lists Chapters 103..116 in order (b90-2-picker.png)', () => {
    const ls = tLines('Tehillim by Chapter').items.map((i) => i.label);
    const i = ls.indexOf('Tehillim Chapter 103');
    expect(ls.slice(i, i + 14)).toEqual(Array.from({ length: 14 }, (_, k) => `Tehillim Chapter ${103 + k}`));
  });
  it('item 4: the cycle dropdown decides the line: Annual lists "Shabbat", year 3 lists "Shabbat Triennial year 3"', () => {
    expect(lines('2027-02-06', 'Mishpatim', 0).items.map((i) => i.label)[0]).toBe('Shabbat');
    expect(lines('2027-02-06', 'Mishpatim', 3).items.map((i) => i.label)).not.toContain('Shabbat');
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const lab = (r: { from: number; to: number }) => `${rangeLabel(r.from)}..${rangeLabel(r.to)}`;
    const r0 = pickerRange(CAPTURE_DAY, 0), r1 = pickerRange(CAPTURE_DAY, 1);
    expect(lab(r0)).toBe('21-Nov.-2025..31-Dec.-2027');
    expect(lab(r1)).toBe('12-Sept.-2026..21-Oct.-2028');
    const rowsOf = (r: { from: number; to: number }) => pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (rs: string[], row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    const rs0 = rowsOf(r0), rs1 = rowsOf(r1);
    expect(around(rs0, 'Vaychi 3-Jan-2026')).toEqual(['Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026"]);
    expect(around(rs0, 'Mishpatim 6-Feb-2027')).toEqual(['Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027']);
    expect(around(rs0, 'Vayeishev 13-Dec-2025')[0]).toBe('Vayishlach 6-Dec-2025');
    // B'reisheet 14-Oct-2028 is in the +1 year range only. The list ENDS at Rosh Chodesh Heshvan (b90-3-picker.png,
    // scrolled to the bottom, as b66 saw): Noach 21-Oct-2028, a Shabbat on the range's last day, is not listed
    // (R-RANGE-END-FIRST-DAY, tt-well).
    expect(rs1.slice(-3)).toEqual(['Simchat Torah 13-Oct-2028', "B'reisheet 14-Oct-2028", 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028']);
    expect(rs0).not.toContain("B'reisheet 14-Oct-2028");
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      if (c.psalm) continue;
      const o = optOf(c), other = c.style === CM ? IDELSOHN : CM, s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    for (const [k, iso, label, text, cycle] of [
      ['1-vaychi', '2026-01-03', 'Vaychi', 'Weekday', 0],
      ['3-breisheet-haf', '2028-10-14', "B'reisheet", 'Haftarah: Most Ashkenazim', 0],
      ['4-mishpatim-tri3', '2027-02-06', 'Mishpatim', 'Shabbat', 0],
      ['5-vayeishev-haf', '2025-12-13', 'Vayeishev', 'Weekday', 0]] as const) {
      const c = caseOf(k), o = line(iso, label, text, cycle as Cycle);
      expect(run(c, o, styleOf(o, c.style)) === golden(c.f), `${k} vs ${text}`).toBe(false);
    }
    const c2 = caseOf('2-ps103');
    for (const other of ['Tehillim Chapter 102', 'Tehillim Chapter 104']) {
      const o = psalm(other);
      expect(run(c2, o, styleOf(o, SYRIAN)) === golden(c2.f), `ps103 vs ${other}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const call = run(c2), g2 = golden(c2.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g2)).toBe('byte-identical');
    expect(report(flipped, g2)).not.toBe('byte-identical');
  });
}, 600000);
