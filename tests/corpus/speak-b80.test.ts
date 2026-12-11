// THE b80 GATE (reference batch 80, 2026-12-10: tt-handoff/shots/b80/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b80-*). Batch 2 of the greedy verify plan (docs/verify-plan.md): eight whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, All Readings, a fresh launch per capture, defaults
// (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each catalogue reading is
// opened from the picker row, range, cycle and line its *-picker.png shows (rowOptions, Details = our tabs).
//   1  B'ha'alotcha 6-Jun-2026 "Shabbat afternoon (Sh'lach)" (Num 13:1-20 in three), Common Melody   26,981 B  marks 0..703   20 verse ends
//   2  Vaychi 3-Jan-2026 "Shabbat afternoon (Sh'mot)" (Exo 1:1-17 in three), Common Melody           28,438 B  marks 0..740   17
//   3  B'reisheet 10-Oct-2026 "Shabbat afternoon (Noach)" (Gen 6:9-22 in three), Common Melody       30,351 B  marks 0..800   14
//      (the list's THIRD line: B'reisheet also offers "Shabbat - Shishi at v5:1")
//   4  Custom haftarah, Reading 1 = ISA42:5-42:7, nothing else (b80-4-dialog.png), Spiro            6,958 B  marks 0..181    3
//      (a stand-in for "Demo - Haftarah / Demo - B'reisheet Haftarah", the same range: no list of the activated
//      original offers the Demo readings; the Custom dialog's Haftarah type took a verse range here)
//   5  K'doshim 11-May-2024, range -2 year (2-Nov.-2023..11-Dec.-2025), cycle "Triennial reading - year 3",
//      "Shabbat Triennial year 3" (Lev 19:23-20:27 in seven, Maftir 20:25-27), Moroccan (Idelsohn) 87,504 B  marks 0..2202  45
//   6  Tol'dot 22-Nov-2025 "Shabbat afternoon (Vayeitzei)" (Gen 28:10-22 in three), Landau            30,058 B  marks 0..785   13
//   7  Va'eira 17-Jan-2026 "Shabbat afternoon (Bo)" (Exo 10:1-11 in three), Common Melody            31,189 B  marks 0..817   11
//   8  Ha'azinu 4-Oct-2025, range -1 year (20-Nov.-2024..30-Dec.-2026), "Haftarah" (2Sa 22:1-51), Common Melody
//                                                                                                     56,515 B  marks 0..1452  51
// Item 8 differed at the first run (marks 684-686, 2Sa 22:23, 245 for 326): fixed by R-KETIV-GAP-A6-ALL-BOOKS (events.ts).
// Results: docs/OBSERVED.md "reference batch 80".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, FILTERS, type Cycle } from '../../src/core/calendar/picker';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { openRef } from '../../src/mobile/reading';
import { KETIV_A6_ALL_BOOKS } from '../../src/core/melody/events';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', LANDAU = 'Ashkenazic - Landau';
const CAPTURE_DAY = absFromIso('2026-12-10');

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
/** The classic Custom readings form's Open, unnamed, type Haftarah, only Reading 1 set (b80-4-dialog.png). */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'haftarah', slots: { R1: range } })], db)[0].options[0];
const demoHaftarah = () => sedrot.find((r) => r.name === 'Demo - Haftarah')!.options.find((o) => o.name === "Demo - B'reisheet Haftarah")!;

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  pick?: { iso: string; label: string; text: string; cycle: Cycle; rowLines: string[] }; range?: string };
const PM = (x: string) => ['Shabbat', `Shabbat afternoon (${x})`, 'Weekday', 'Haftarah'];
const CASES: Case[] = [
  { k: '1-bhaalotcha-pm', f: 'b80-1-bhaalotcha-pm.txt', style: CM, bytes: 26981, last: 703, ends: 20,
    sha: 'ec5d9884b95af8ec6fcb5ae6607bb23e9cfcd617608e0a548ecdbe57080b3020',
    tabs: ['KOHEN=NUM13:1-13:3', 'LEVI=NUM13:4-13:16', 'SHLISHI=NUM13:17-13:20'],
    pick: { iso: '2026-06-06', label: "B'ha'alotcha", text: "Shabbat afternoon (Sh'lach)", cycle: 0, rowLines: PM("Sh'lach") } },
  { k: '2-vaychi-pm', f: 'b80-2-vaychi-pm.txt', style: CM, bytes: 28438, last: 740, ends: 17,
    sha: '3d68537a6d690998613f53ffc339aa2f22869f40c1b27681e5b5d55c15225754',
    tabs: ['KOHEN=EXO1:1-1:7', 'LEVI=EXO1:8-1:12', 'SHLISHI=EXO1:13-1:17'],
    pick: { iso: '2026-01-03', label: 'Vaychi', text: "Shabbat afternoon (Sh'mot)", cycle: 0, rowLines: PM("Sh'mot") } },
  { k: '3-breisheet-pm', f: 'b80-3-breisheet-pm.txt', style: CM, bytes: 30351, last: 800, ends: 14,
    sha: 'e6e36b28d27d38604215b63cd3aabe6028bfb6de08fd08236db8153799826180',
    tabs: ['KOHEN=GEN6:9-6:16', 'LEVI=GEN6:17-6:19', 'SHLISHI=GEN6:20-6:22'],
    pick: { iso: '2026-10-10', label: "B'reisheet", text: 'Shabbat afternoon (Noach)', cycle: 0,
      rowLines: ['Shabbat', 'Shabbat - Shishi at v5:1', 'Shabbat afternoon (Noach)', 'Weekday', 'Haftarah: Shabbat Erev Rosh Chodesh'] } },
  { k: '4-custom-isa42-haf', f: 'b80-4-custom-isa42-haf.txt', style: SPIRO, bytes: 6958, last: 181, ends: 3,
    sha: 'ebbb98ee3854e2d32903db4513eea8766d8bf8369d4257efda852867ae4510a0',
    tabs: ['R1=ISA42:5-42:7'], range: 'ISA42:5-42:7' },
  { k: '5-kdoshim-tri3', f: 'b80-5-kdoshim-tri3.txt', style: IDELSOHN, bytes: 87504, last: 2202, ends: 45,
    sha: '529d0bcb886e8d6c33fadeccd9012dc90415bd748eafc1f93adf86ee7647dd9f',
    tabs: ['KOHEN=LEV19:23-19:25', 'LEVI=LEV19:26-19:28', 'SHLISHI=LEV19:29-19:32', 'REVII=LEV19:33-19:37', 'CHAMISHI=LEV20:1-20:7',
      'SHISHI=LEV20:8-20:22', 'SHVII=LEV20:23-20:27', 'MAFTIR=LEV20:25-20:27'],
    // the seventh line is "Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)" in the shot, ours with a
    // "Haftarah: " prefix: tt-zybq (a picker-text known diff, b70), compared by its tail
    pick: { iso: '2024-05-11', label: "K'doshim", text: 'Shabbat Triennial year 3', cycle: 3,
      rowLines: ['Shabbat Triennial year 3', 'Shabbat afternoon (Emor)', 'Weekday', 'Haftarah: Ashkenazim (EZE22:1-16)',
        'Haftarah: Some Ashkenazim (EZE22:1-19)', 'Haftarah: Sephardim,Chabad,Italian(EZE20:2-20:20)',
        'Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)'] } },
  { k: '6-toldot-pm', f: 'b80-6-toldot-pm.txt', style: LANDAU, bytes: 30058, last: 785, ends: 13,
    sha: 'b180f966a8833a71a2e0409aa838dfb5a77c4d9c03e18117f1e50f582aab4aaf',
    tabs: ['KOHEN=GEN28:10-28:12', 'LEVI=GEN28:13-28:17', 'SHLISHI=GEN28:18-28:22'],
    pick: { iso: '2025-11-22', label: "Tol'dot", text: 'Shabbat afternoon (Vayeitzei)', cycle: 0, rowLines: PM('Vayeitzei') } },
  { k: '7-vaeira-pm', f: 'b80-7-vaeira-pm.txt', style: CM, bytes: 31189, last: 817, ends: 11,
    sha: 'a3f4127214dbddbdf4756db70f9e53357836c3c6a9d12bbc5019f5ab165ec05e',
    tabs: ['KOHEN=EXO10:1-10:3', 'LEVI=EXO10:4-10:6', 'SHLISHI=EXO10:7-10:11'],
    pick: { iso: '2026-01-17', label: "Va'eira", text: 'Shabbat afternoon (Bo)', cycle: 0, rowLines: PM('Bo') } },
  { k: '8-haazinu-haf', f: 'b80-8-haazinu-haf.txt', style: CM, bytes: 56515, last: 1452, ends: 51,
    sha: 'def43dfa403ba9ccf362659d50d19aee8603d8a34d1961cbec4da89f2c8231fb',
    tabs: ['R1=2SA22:1-22:51'],
    pick: { iso: '2025-10-04', label: "Ha'azinu", text: 'Haftarah', cycle: 0,
      rowLines: ['Shabbat', "Shabbat afternoon (V'zot Hab'brachah)", 'Weekday - Ashkenazim', 'Weekday - Sephardim', 'Haftarah'] } },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.pick ? line(c.pick.iso, c.pick.label, c.pick.text, c.pick.cycle) : custom(c.range!));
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
/** A shown line is the label, its start (cut at the list's edge), or (tt-zybq) the label without our "Haftarah: " prefix. */
const shownAs = (ours: string[], shot: string[]) => ours.length === shot.length
  && ours.every((l, i) => l === shot[i] || l.startsWith(shot[i]) || l === `Haftarah: ${shot[i]}`);

describe('b80: eight whole readings, each in its melody (batch 2 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show${c.pick ? ', from a row listing the lines its picker shot shows' : ''}`, () => {
      if (c.pick) {
        const ours = lines(c.pick.iso, c.pick.label, c.pick.cycle).items.map((i) => i.label);
        expect(shownAs(ours, c.pick.rowLines), ours.join(' | ')).toBe(true);
      }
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
  it('positive control: the eight goldens are eight different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('item 3: B\'reisheet\'s afternoon line is the THIRD of four Torah lines (b80-3-picker.png), and the second opens something else', () => {
    const ls = lines('2026-10-10', "B'reisheet").items.map((i) => i.label);
    expect(ls.indexOf('Shabbat afternoon (Noach)')).toBe(2);
    const c = caseOf('3-breisheet-pm');
    expect(run(c, line('2026-10-10', "B'reisheet", 'Shabbat - Shishi at v5:1'), styleOf(optOf(c), CM)) === golden(c.f)).toBe(false);
  });
  it('item 4: "Demo - B\'reisheet Haftarah" (ISA42:5-42:7) sings the custom range\'s call byte for byte, as does the mobile range address', () => {
    const c = caseOf('4-custom-isa42-haf'), d = demoHaftarah();
    expect(tabParts(d).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
    expect(run(c, d, styleOf(d, SPIRO))).toBe(golden(c.f));
    const op = openRef({ kind: 'range', code: 'ISA', from: { ch: 42, v: 5 }, to: { ch: 42, v: 7 } }, sedrot, db);
    if ('error' in op) throw new Error(op.error);
    expect(run(c, op.option)).toBe(golden(c.f));
  });
  it('item 4: no list of ours offers a Demo reading (as the activated original: README item 4), over ten years either side', () => {
    const rows = FILTERS.flatMap((f) => pickerRows(CAPTURE_DAY - 3650, CAPTURE_DAY + 3650, 'diaspora', f));
    expect(rows.length).toBeGreaterThan(1000); // positive control: the corpus searched is not empty
    expect(rows.some((r) => r.reading === "B'reisheet")).toBe(true);
    expect(rows.filter((r) => /^Demo/.test(r.reading) || /^Demo/.test(r.label))).toEqual([]);
  });
  it('the ranges and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const lab = (off: number) => { const r = pickerRange(CAPTURE_DAY, off); return `${rangeLabel(r.from)}..${rangeLabel(r.to)}`; };
    expect([lab(0), lab(-1), lab(-2)]).toEqual(['20-Nov.-2025..30-Dec.-2027', '20-Nov.-2024..30-Dec.-2026', '2-Nov.-2023..11-Dec.-2025']);
    const rowsAt = (off: number) => { const r = pickerRange(CAPTURE_DAY, off); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
    const around = (off: number, row: string) => { const rs = rowsAt(off), i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around(0, "B'ha'alotcha 6-Jun-2026")).toEqual(['Nasso 30-May-2026', "B'ha'alotcha 6-Jun-2026", "Sh'lach 13-Jun-2026"]);
    expect(around(0, 'Vaychi 3-Jan-2026')).toEqual(['Fast of Tevet 30-Dec-2025', 'Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026"]);
    expect(around(0, "B'reisheet 10-Oct-2026")).toEqual(['Simchat Torah 4-Oct-2026', "B'reisheet 10-Oct-2026", 'Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026']);
    expect(around(-2, "K'doshim 11-May-2024")).toEqual([expect.any(String), "K'doshim 11-May-2024", 'Emor 18-May-2024']);
    expect(around(0, "Tol'dot 22-Nov-2025")).toEqual(['Rosh Chodesh Kislev 21-Nov-2025', "Tol'dot 22-Nov-2025", 'Vayeitzei 29-Nov-2025']);
    expect(around(0, "Va'eira 17-Jan-2026")).toEqual(["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026']);
    expect(around(-1, "Ha'azinu 4-Oct-2025")).toEqual(['Yom Kippur 2-Oct-2025', "Ha'azinu 4-Oct-2025", "V'zot Hab'rachah Mon,Thu+Shab from 6-Oct-2025"]);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? GASTER : CM, s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    for (const k of ['1-bhaalotcha-pm', '2-vaychi-pm', '7-vaeira-pm']) {
      const c = caseOf(k), o = optOf(c);
      expect(run(c, o, styleOf(o, LANDAU)) === golden(c.f), `${k} vs Landau`).toBe(false);
    }
    for (const k of ['1-bhaalotcha-pm', '2-vaychi-pm', '6-toldot-pm', '7-vaeira-pm']) {
      const c = caseOf(k);
      expect(run(c, line(c.pick!.iso, c.pick!.label, 'Weekday'), styleOf(optOf(c), c.style)) === golden(c.f), `${k} vs Weekday`).toBe(false);
    }
    // item 5: the same row on the year-1 cycle; item 4: one verse more
    const c5 = caseOf('5-kdoshim-tri3');
    expect(run(c5, line('2024-05-11', "K'doshim", 'Shabbat Triennial year 1', 1), styleOf(optOf(c5), IDELSOHN)) === golden(c5.f)).toBe(false);
    const c4 = caseOf('4-custom-isa42-haf');
    expect(run(c4, custom('ISA42:5-42:8'), styleOf(optOf(c4), SPIRO)) === golden(c4.f)).toBe(false);
  });
}, 300000);

// The marks the new rule decides (ours = golden after it; red with it off)
const marksAt = (s: string, ks: number[]) => { const m = splitMarks(s).marks; return ks.map((k) => m[k]); };
const off = <T>(f: () => T): T => { KETIV_A6_ALL_BOOKS.on = false; try { return f(); } finally { KETIV_A6_ALL_BOOKS.on = true; } };
describe('b80: the rule', () => {
  const c = caseOf('8-haazinu-haf'), ks = [683, 684, 685, 686, 687];
  it('R-KETIV-GAP-A6-ALL-BOOKS: 2Sa 22:23 K.I71Y KFL-*MI$:P.F+OW **MI$:P.F+F73Y/W sings the TIPCHA upbeats at k = 3 (326), no A6 after the MERCHA', () => {
    const g = marksAt(golden(c.f), ks);
    expect(g).toEqual(["[:index mark 683]['IY<489,165> ]", '[:index mark 684][CZ<0,196>O <326,196>L <0,196> ]',
      '[:index mark 685][M <0,196>IY<326,196>SH<0,196> ]', '[:index mark 686][P <0,196>AH<326,196> ]',
      "[:index mark 687][T <0,220>'AH<489,220>V <0,220> ]"]);
    expect(marksAt(run(c), ks)).toEqual(g);
  });
  it('red: with the rule off (Tehillim only, as before b80) the three upbeats sing A6\'s 245, and nothing else moves', () => {
    const o = off(() => run(c)), g = golden(c.f);
    expect(marksAt(o, [684, 685, 686]).every((m) => m.includes('<245,196>'))).toBe(true);
    expect(firstDiff(o, g)?.report.split('\n')[0]).toBe('first differing mark: 684 (ours 1453 marks, golden 1453)');
    const om = splitMarks(o).marks, gm = splitMarks(g).marks;
    expect(om.map((m, i) => (m === gm[i] ? -1 : i)).filter((i) => i >= 0)).toEqual([684, 685, 686]);
  });
});

