// THE b92 GATE (reference batch 92, 2026-12-11: tt-handoff/shots/b92/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b92-*). The greedy verify plan (docs/verify-plan.md): five whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Sh'mini 11-Apr-2026 "Haftarah: Chabad and Sephardim" (2Sa 6:1-19), Syrian - Halab (Aleppo)   44,886 B  marks 0..1154
//   2  Vayishlach 6-Dec-2025 "Haftarah: (Obadiah 1:1-1:21)", Schubert                                45,072 B  marks 0..1180
//   3  Lech L'cha 24-Oct-2026 "Haftarah" (Isa 40:27-41:16), Common Melody                            35,708 B  marks 0..918
//   4  Ki Tissa 27-Feb-2027 "Haftarah: Most Ashkenazim" (1Ki 18:1-39), Eliot Vogel                  101,617 B  marks 0..2613
//   5  D'varim 18-Jul-2026 "Shabbat" (Deu 1:1-3:22, 8 tabs), Moroccan (Idelsohn)                    230,320 B  marks 0..5789
// Results: docs/OBSERVED.md "reference batch 92".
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
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const HALAB = 'Sephardic - Syrian - Halab (Aleppo)', SCHUBERT = 'Ashkenazic - Schubert', CM = 'Ashkenazic - Common Melody';
const VOGEL = 'Ashkenazic - Eliot Vogel', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';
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
  iso: string; label: string; text: string; rowLines: string[] };
const CASES: Case[] = [
  { k: '1-shmini-haf-chabad', f: 'b92-1-shmini-haf-chabad.txt', style: HALAB, bytes: 44886, last: 1154, ends: 19, sha: '9ef1f7d95d287ce00889c9b8e005a50a421baf57cc84e364c80ade32a00752be',
    tabs: ['R1=2SA6:1-6:19'], iso: '2026-04-11', label: "Sh'mini", text: 'Haftarah: Chabad and Sephardim',
    rowLines: ['Shabbat', 'Shabbat afternoon (Tazria)', 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Chabad and Sephardim'] },
  { k: '2-vayishlach-haf-oba', f: 'b92-2-vayishlach-haf-oba.txt', style: SCHUBERT, bytes: 45072, last: 1180, ends: 21, sha: 'bea84fc29e59185502fdc41fefe6b5b5f465545f2d453dae8e0e22041280a563',
    tabs: ['R1=OBA1:1-1:21'], iso: '2025-12-06', label: 'Vayishlach', text: 'Haftarah: (Obadiah 1:1-1:21)',
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayeishev)', 'Weekday', 'Haftarah: (Obadiah 1:1-1:21)', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)'] },
  { k: '3-lechlecha-haf', f: 'b92-3-lechlecha-haf.txt', style: CM, bytes: 35708, last: 918, ends: 21, sha: 'ffe8da99680a6ce467ecf1a8b70a97680a1bd2fb6a5d9bab5b0fc5598490dbf6',
    tabs: ['R1=ISA40:27-41:16'], iso: '2026-10-24', label: "Lech L'cha", text: 'Haftarah',
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayeira)', 'Weekday', 'Haftarah'] },
  { k: '4-kitissa-haf-ashk', f: 'b92-4-kitissa-haf-ashk.txt', style: VOGEL, bytes: 101617, last: 2613, ends: 39, sha: '1710209ed8390cc625d61006ac4ca861c27b05fc7b663fb1bda2afe4de44b53e',
    tabs: ['R1=1KI18:1-18:39'], iso: '2027-02-27', label: 'Ki Tissa', text: 'Haftarah: Most Ashkenazim',
    rowLines: ['Shabbat', 'Shabbat afternoon (Vayakhel)', 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'] },
  { k: '5-dvarim-shabbat', f: 'b92-5-dvarim-shabbat.txt', style: IDELSOHN, bytes: 230320, last: 5789, ends: 108, sha: 'a4bb0f39046c0f5306270cd17a4f54a4b8f5012bf6a26db41a652300b31c4218',
    tabs: ['KOHEN=DEU1:1-1:11', 'LEVI=DEU1:12-1:21', 'SHLISHI=DEU1:22-1:38', 'REVII=DEU1:39-2:1', 'CHAMISHI=DEU2:2-2:30',
      'SHISHI=DEU2:31-3:14', 'SHVII=DEU3:15-3:22', 'MAFTIR=DEU3:20-3:22'], iso: '2026-07-18', label: "D'varim", text: 'Shabbat',
    rowLines: ['Shabbat', 'Shabbat - Sheni at v1:11', "Shabbat afternoon (Va'etchanan)", 'Weekday', 'Haftarah - Eichah Melody', 'Haftarah - Standard melody'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text);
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

describe('b92: five whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Sh'mini 11-Apr-2026")).toEqual(['Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026", 'Rosh Chodesh Iyyar 17-Apr-2026/18-Apr-2026']);
    expect(around('Vayishlach 6-Dec-2025')).toEqual(['Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025', 'Vayeishev 13-Dec-2025']);
    expect(around("Lech L'cha 24-Oct-2026")).toEqual(['Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026']);
    expect(around('Ki Tissa 27-Feb-2027')).toEqual(["T'tzaveh 20-Feb-2027", 'Ki Tissa 27-Feb-2027', 'Vayakhel 6-Mar-2027']);
    expect(around("D'varim 18-Jul-2026")).toEqual(['Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026"]);
  });
  it('item 5: "Shabbat - Sheni at v1:11" splits the same verses at other tab ends, so its whole Play is the same string', () => {
    const c = caseOf('5-dvarim-shabbat'), o = line(c.iso, c.label, 'Shabbat - Sheni at v1:11');
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).not.toEqual(c.tabs);
    expect(run(c, o, styleOf(o, c.style))).toBe(golden(c.f));
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? 'Ashkenazic - Chabad' : CM, s = styleOf(o, other);
      expect(s.name.trim(), c.k).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    for (const [k, text] of [
      ['1-shmini-haf-chabad', 'Haftarah: Most Ashkenazim'], ['2-vayishlach-haf-oba', 'Haftarah: (Hosea 11:7-12:12-some Ashkenazim)'],
      ['3-lechlecha-haf', 'Weekday'], ['4-kitissa-haf-ashk', 'Haftarah: Sephardim and Chabad'], ['5-dvarim-shabbat', 'Weekday']] as const) {
      const c = caseOf(k), o = line(c.iso, c.label, text);
      expect(run(c, o, styleOf(o, c.style)) === golden(c.f), `${k} vs ${text}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c3 = caseOf('3-lechlecha-haf'), call = run(c3), g3 = golden(c3.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g3)).toBe('byte-identical');
    expect(report(flipped, g3)).not.toBe('byte-identical');
  });
}, 600000);
