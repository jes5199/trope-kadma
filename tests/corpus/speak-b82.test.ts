// THE b82 GATE (reference batch 82, 2026-12-10: tt-handoff/shots/b82/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b82-*). Batch 2 of the greedy verify plan (docs/verify-plan.md): five whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank),
// every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker
// row, range, cycle and line its *-picker.png shows (rowOptions, Details = our tabs).
//   1  Mishpatim 6-Feb-2027, cycle "Triennial reading - year 1", "Shabbat Triennial year 1" (Exo 21:1-22:3 in seven,
//      Maftir 21:37-22:3), Moroccan (Idelsohn)                                                    67,726 B  marks 0..1724  44 verse ends
//   2  T'rumah 21-Feb-2026 "Shabbat afternoon (T'tazaveh)" (Exo 27:20-28:12 in three), Common Melody   36,063 B  marks 0..951   14
//      (the list's THIRD line: T'rumah also offers "Shabbat: Shlishi at Exodus 25:31" and "... 26:1" above it)
//   3  Ha'azinu 19-Sep-2026, cycle "Triennial reading - year 1", "Shabbat Triennial year 1" (Deu 32:1-52 in seven),
//      Common Melody                                                                               91,910 B  marks 0..2369  52
//   4  Sh'mini Atzeret 12-Oct-2028, range +1 year (12-Sept.-2026..21-Oct.-2028), "Weekday - Diaspora - Most communities
//      (RA opt 2)" (Deu 14:22-16:17 in five, Maftir Num 29:35-30:1), Moroccan (Idelsohn)          123,096 B  marks 0..3125  54
//   5  Tehillim > Tehillim by Chapter > "Tehillim Chapter 35" (Ps 35:1-28, one tab), Syrian       33,720 B  marks 0..868   28
//      (35:1 opens the call: the empty note of its bare `=`, R-PSALM-EMPTY-SYL, as qa5 found for 25:1)
// Results: docs/OBSERVED.md "reference batch 82".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, AFTERNOON_NEEDS_SHABBAT, type Cycle } from '../../src/core/calendar/picker';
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
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';
const CM = 'Ashkenazic - Common Melody', SYRIAN = 'Sephardic - Syrian';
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
const tehillim = (name: string): SedrotOption => sedrot.flatMap((r) => r.options).find((o) => o.type === 'Tehillim' && o.name === name)!;

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  pick?: { iso: string; label: string; text: string; cycle: Cycle; rowLines: string[] }; psalm?: string };
const CASES: Case[] = [
  { k: '1-mishpatim-tri1', f: 'b82-1-mishpatim-tri1.txt', style: IDELSOHN, bytes: 67726, last: 1724, ends: 44,
    sha: '0b63f5dae7e485f55e87bfd0d17a51320432c8aa4e61545aacf73e7f94167c9d',
    tabs: ['KOHEN=EXO21:1-21:6', 'LEVI=EXO21:7-21:11', 'SHLISHI=EXO21:12-21:19', 'REVII=EXO21:20-21:27', 'CHAMISHI=EXO21:28-21:32',
      'SHISHI=EXO21:33-21:36', 'SHVII=EXO21:37-22:3', 'MAFTIR=EXO21:37-22:3'],
    pick: { iso: '2027-02-06', label: 'Mishpatim', text: 'Shabbat Triennial year 1', cycle: 1,
      rowLines: ['Shabbat Triennial year 1', "Shabbat afternoon (T'rumah)", 'Weekday', 'Haftarah: Shabbat Erev Rosh Chodesh'] } },
  { k: '2-trumah-pm', f: 'b82-2-trumah-pm.txt', style: CM, bytes: 36063, last: 951, ends: 14,
    sha: 'fa4d487e01f05cc3ba93d63bc599510f40dfd624d425c6e32f0065963c641b50',
    tabs: ['KOHEN=EXO27:20-28:5', 'LEVI=EXO28:6-28:9', 'SHLISHI=EXO28:10-28:12'],
    pick: { iso: '2026-02-21', label: "T'rumah", text: "Shabbat afternoon (T'tazaveh)", cycle: 0,
      rowLines: ['Shabbat: Shlishi at Exodus 25:31', 'Shabbat: Shlishi at Exodus 26:1', "Shabbat afternoon (T'tazaveh)", 'Weekday', 'Haftarah'] } },
  { k: '3-haazinu-tri1', f: 'b82-3-haazinu-tri1.txt', style: CM, bytes: 91910, last: 2369, ends: 52,
    sha: 'b3c3f01402d7785e2277a654d164a9f337cd91245ade1089891a46e9982d009a',
    tabs: ['KOHEN=DEU32:1-32:6', 'LEVI=DEU32:7-32:12', 'SHLISHI=DEU32:13-32:18', 'REVII=DEU32:19-32:28', 'CHAMISHI=DEU32:29-32:39',
      'SHISHI=DEU32:40-32:43', 'SHVII=DEU32:44-32:52'],
    // the haftarah lines are cut at the list's edge in the shot
    pick: { iso: '2026-09-19', label: "Ha'azinu", text: 'Shabbat Triennial year 1', cycle: 1,
      rowLines: ['Shabbat Triennial year 1', "Shabbat afternoon (V'zot Hab'brachah)", 'Weekday - Ashkenazim', 'Weekday - Sephardim',
        'Haftarah: Most Ashkenazim :Between Rosh Hashanah and Yom Kippur', 'Haftarah: Sephardim and Chabad:Between Rosh Hashanah and Yom K',
        'Haftarah: Ashkenazim per Etz Hayim:Between Rosh Hashanah and Yom', 'Haftarah: Ashkenazim per Hertz:Between Rosh Hashanah and Yom Kip'] } },
  { k: '4-shmini-ra2', f: 'b82-4-shmini-ra2.txt', style: IDELSOHN, bytes: 123096, last: 3125, ends: 54,
    sha: '756f27c9d87a51c314fad6bcf3865dcca726f4506fe6aa16f1f9165dfd78af7e',
    tabs: ['KOHEN=DEU14:22-15:23', 'LEVI=DEU16:1-16:3', 'SHLISHI=DEU16:4-16:8', 'REVII=DEU16:9-16:12', 'CHAMISHI=DEU16:13-16:17', 'MAFTIR=NUM29:35-30:1'],
    pick: { iso: '2028-10-12', label: "Sh'mini Atzeret", text: 'Weekday - Diaspora - Most communities (RA opt 2)', cycle: 0,
      rowLines: ['Weekday - Diaspora - Most communities (RA opt 2)', 'Weekday - Diaspora (RA opt 1)',
        "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad"] } },
  { k: '5-psa35', f: 'b82-5-psa35.txt', style: SYRIAN, bytes: 33720, last: 868, ends: 28,
    sha: '2be65ae241c1f25d2c4854e9dd265c5f0f0d760c479b4fad92ecb1f5cd845575',
    tabs: ['R1=PSA35:1-35:28'], psalm: 'Tehillim Chapter 35' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.pick ? line(c.pick.iso, c.pick.label, c.pick.text, c.pick.cycle) : tehillim(c.psalm!));
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style), d = db) => {
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), body(m)] as const));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** A shown line is the label or its start (cut at the list's edge). */
const shownAs = (ours: string[], shot: string[]) => ours.length === shot.length && ours.every((l, i) => l === shot[i] || l.startsWith(shot[i]));

describe('b82: five whole readings, each in its melody (batch 2 of the verify plan)', () => {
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it("item 2: T'rumah's afternoon line is the THIRD (b82-2-picker.png), below the two Shlishi lines, which open something else", () => {
    const ls = lines('2026-02-21', "T'rumah").items.map((i) => i.label);
    expect(ls.indexOf("Shabbat afternoon (T'tazaveh)")).toBe(2);
    const c = caseOf('2-trumah-pm'), s = styleOf(optOf(c), CM);
    for (const t of ['Shabbat: Shlishi at Exodus 25:31', 'Shabbat: Shlishi at Exodus 26:1'])
      expect(run(c, line('2026-02-21', "T'rumah", t), s) === golden(c.f), t).toBe(false);
  });
  it('item 5: Syrian is the Tehillim default (the only Tehillim style), and Tehillim by Chapter lists Chapter 35 after 34 (b82-5-picker.png)', () => {
    const c = caseOf('5-psa35'), o = optOf(c);
    expect(chosenStyle(styles, styleType(o.type), undefined)!.name.trim()).toBe(SYRIAN);
    const names = sedrot.find((r) => r.options.includes(o))!.options.map((x) => x.name);
    expect(names.slice(names.indexOf('Tehillim Chapter 34'), names.indexOf('Tehillim Chapter 34') + 3))
      .toEqual(['Tehillim Chapter 34', 'Tehillim Chapter 35', 'Tehillim Chapter 36']);
  });
  it('item 5 (R-PSALM-EMPTY-SYL at a chapter opening, as qa5 for Ps 25): 35:1 sings the empty note at the call\'s start, not as inside "Tehillim by Book"', () => {
    const g = byMark(golden(caseOf('5-psa35').f));
    expect(g.get(5)).toBe("[<0,147>'<326,147><0,147> ]");
  });
  it('red (R-PSALM-EMPTY-SYL out): with 35:1\'s first bare `=` taken from the data, the call is red at mark 5', () => {
    const c = caseOf('5-psa35'), head = '"book": "psa", "chapter": 35, "verse": 1,';
    const ln = RAW.split('\n').find((l) => l.includes(head))!;
    expect(ln, 'Ps 35:1 in the data').toBeTruthy();
    expect((JSON.parse(ln) as { text: string }).text.split(/\s+/)[1]).toBe('=');
    const raw = RAW.split('\n').map((l) => (l === ln ? l.replace(/ = /, ' ') : l)).join('\n');
    expect(raw).not.toBe(RAW);
    const o = run(c, optOf(c), styleOf(optOf(c), SYRIAN), parseReadings(raw));
    expect(firstDiff(o, golden(c.f))?.mark).toBe(5);
  });
  it('the ranges and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const lab = (off: number) => { const r = pickerRange(CAPTURE_DAY, off); return `${rangeLabel(r.from)}..${rangeLabel(r.to)}`; };
    expect([lab(0), lab(1)]).toEqual(['20-Nov.-2025..30-Dec.-2027', '12-Sept.-2026..21-Oct.-2028']);
    const rowsAt = (off: number) => { const r = pickerRange(CAPTURE_DAY, off); return pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`); };
    const around = (off: number, row: string) => { const rs = rowsAt(off), i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around(0, 'Mishpatim 6-Feb-2027')).toEqual(['Yitro 30-Jan-2027', 'Mishpatim 6-Feb-2027', 'Rosh Chodesh Adar I 7-Feb-2027/8-Feb-2027']);
    expect(around(0, "T'rumah 21-Feb-2026")).toEqual(['Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026"]);
    expect(around(0, "Ha'azinu 19-Sep-2026")).toEqual([expect.any(String), "Ha'azinu 19-Sep-2026", 'Yom Kippur 21-Sep-2026']);
    expect(around(1, "Sh'mini Atzeret 12-Oct-2028")).toEqual(['Hoshana Rabbah 11-Oct-2028', "Sh'mini Atzeret 12-Oct-2028", 'Simchat Torah 13-Oct-2028']);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES.filter((x) => x.pick)) {
      const o = optOf(c), other = c.style === CM ? GASTER : CM, s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    const c2 = caseOf('2-trumah-pm');
    expect(run(c2, line('2026-02-21', "T'rumah", 'Weekday'), styleOf(optOf(c2), CM)) === golden(c2.f)).toBe(false);
    // item 1: the same row on the year-2 cycle; item 3: a Weekday line (Ha'azinu reads the whole of Deu 32 in every
    // triennial year, so its year 2 sings item 3 byte for byte: below); item 4: its haftarah line; item 5: the chapter after
    const c1 = caseOf('1-mishpatim-tri1');
    expect(run(c1, line('2027-02-06', 'Mishpatim', 'Shabbat Triennial year 2', 2), styleOf(optOf(c1), IDELSOHN)) === golden(c1.f)).toBe(false);
    const c3 = caseOf('3-haazinu-tri1');
    expect(run(c3, line('2026-09-19', "Ha'azinu", 'Weekday - Ashkenazim'), styleOf(optOf(c3), CM)) === golden(c3.f)).toBe(false);
    const c4 = caseOf('4-shmini-ra2');
    expect(run(c4, line('2028-10-12', "Sh'mini Atzeret", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim"), styleOf(optOf(c4), IDELSOHN)) === golden(c4.f)).toBe(false);
    const c5 = caseOf('5-psa35'), o36 = tehillim('Tehillim Chapter 36');
    expect(run(c5, o36, styleOf(o36, SYRIAN)) === golden(c5.f)).toBe(false);
  });
}, 600000);

describe('b82: Ha\'azinu reads the same seven aliyot in every triennial year', () => {
  it('years 2 and 3 open the tabs of year 1 and sing b82-3 byte for byte (so the one capture verifies all three)', () => {
    const c = caseOf('3-haazinu-tri1');
    for (const n of [2, 3] as const) {
      const o = line('2026-09-19', "Ha'azinu", `Shabbat Triennial year ${n}`, n);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`), `year ${n}`).toEqual(c.tabs);
      expect(run(c, o, styleOf(o, CM)) === golden(c.f), `year ${n}`).toBe(true);
    }
  });
});

// R-AFTERNOON-NEEDS-SHABBAT (picker.ts holidayTorah): b82-4-picker.png lists Sh'mini Atzeret 12-Oct-2028 (a Thursday) with
// no "Shabbat afternoon - Diaspora (V'zot Hab'rachah)"
const shmini = (iso: string) => lines(iso, "Sh'mini Atzeret").items.map((i) => i.label);
const off = <T>(f: () => T): T => { AFTERNOON_NEEDS_SHABBAT.on = false; try { return f(); } finally { AFTERNOON_NEEDS_SHABBAT.on = true; } };
describe('b82: the rule', () => {
  it('R-AFTERNOON-NEEDS-SHABBAT: Sh\'mini Atzeret 12-Oct-2028 (Thursday) lists no Shabbat afternoon line, as b82-4-picker.png', () => {
    expect(shmini('2028-10-12')).toEqual(caseOf('4-shmini-ra2').pick!.rowLines);
  });
  it('control: Sh\'mini Atzeret 3-Oct-2026 (Shabbat) keeps it (m7 pg06-r09)', () => {
    expect(shmini('2026-10-03')).toEqual(['Shabbat - Diaspora', "Shabbat afternoon - Diaspora (V'zot Hab'rachah)",
      "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad"]);
  });
  it('control: Rosh Hashanah 26-Sep-2022 (Mon/Tue) lists seven Torah lines and none naming a Shabbat (qa10-1-a-rh2022-selected.png)', () => {
    const ls = lines('2022-09-26', 'Rosh Hashanah').items.map((i) => i.label);
    expect(ls.slice(0, 7)).toEqual(['Rosh Hashanah Day 1-Holiday Melody', 'Rosh Hashanah Day 1-Standard Melody',
      "Rosh Hashanah-Holiday Melody (Reform Svc 2-B'reisheet)", "Rosh Hashanah-Standard Melody (Reform Svc 2-B'reisheet)",
      'Rosh Hashanah Day 2-Holiday Melody', 'Rosh Hashanah Day 2-Standard Melody', 'Rosh Hashanah Day 2-Sephardim (Standard Melody)']);
    expect(ls.filter((l) => /Shabbat/.test(l))).toEqual([]);
  });
  it('red: with the rule off the Thursday row lists the Shabbat afternoon line third, as before b82', () => {
    expect(off(() => shmini('2028-10-12'))[2]).toBe("Shabbat afternoon - Diaspora (V'zot Hab'rachah)");
  });
});

describe('b82 item 4: the other Sh\'mini Atzeret lines over the same verses', () => {
  it('"Weekday - Diaspora (RA opt 1)" (five other aliyot) sings b82-4 byte for byte in Moroccan; "Shabbat - Diaspora" (3-Oct-2026, seven) does not (credited verse by verse)', () => {
    const c = caseOf('4-shmini-ra2'), s = styleOf(optOf(c), IDELSOHN);
    const ra1 = run(c, line('2028-10-12', "Sh'mini Atzeret", 'Weekday - Diaspora (RA opt 1)'), s);
    const sh = run(c, line('2026-10-03', "Sh'mini Atzeret", 'Shabbat - Diaspora'), s);
    expect(report(ra1, golden(c.f))).toBe('byte-identical');
    expect(sh === golden(c.f)).toBe(false);
  });
});
