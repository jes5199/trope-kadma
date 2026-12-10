// THE b70 GATE (reference batch 70, 2026-12-09: tt-handoff/shots/b70/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b70-*). Batch 2 of the greedy verify plan (docs/verify-plan.md): six whole readings, one melody
// each. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults, every tab ticked (*-top.png), the melody
// set in What you hear (*-style.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker line the reference's picker shot shows (*-picker.png), found the same way here (the row, the cycle, then its line:
// rowOptions). The reference compared sizes only ("size-match"); this gate compares bytes.
//   1  Pesach 2-Apr-2026 "Diaspora - Intermed. Day 1 (on Shabbat)", Moroccan (Idelsohn)
//                                                                       86,222 B  marks 0..2190  45 verse ends
//   2  B'midbar 16-May-2026 "Shabbat afternoon (Nasso: Num 4:21-4:37)", Moroccan (Idelsohn)
//                                                                       32,845 B  marks 0..841   17
//   3  Vayeilech 27-Sep-2025 "Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hashanah and Yom Kippur"
//      (Hos 14:2-10, Mic 7:18-20), Common Melody                        21,144 B  marks 0..551   12
//   4  K'doshim 11-May-2024, cycle "Triennial reading - year 2", "Shabbat Triennial year 2" (Lev 19:1-37, 35-37),
//      Moroccan (Idelsohn)                                              64,369 B  marks 0..1623  40
//   5  Yom Kippur 21-Sep-2026 "Shacharit-Standard Melody" (Lev 16:1-34, Num 29:7-11), Moroccan (Idelsohn)
//                                                                       85,361 B  marks 0..2152  39
//   6  Fast of Gedalia 14-Sep-2026 "Haftarah for Public Fast Day - Minchah" (Isa 55:6-56:8), Common Melody
//                                                                       35,921 B  marks 0..927   16
// Results: docs/OBSERVED.md "reference batch 70".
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
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)';
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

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
  { k: '1-pesach-d1-shabbat', f: 'b70-1-pesach-d1-shabbat.txt', style: IDELSOHN, bytes: 86222, last: 2190, ends: 45,
    o: () => line('2026-04-02', 'Pesach', 'Diaspora - Intermed. Day 1 (on Shabbat)'),
    sha: 'dcc01802354ca2367fe297cb00f3556492c1f07eb53b2e1f6021d288af0972d5',
    tabs: ['KOHEN=EXO33:12-33:16', 'LEVI=EXO33:17-33:19', 'SHLISHI=EXO33:20-33:23', 'REVII=EXO34:1-34:3', 'CHAMISHI=EXO34:4-34:10',
      'SHISHI=EXO34:11-34:17', 'SHVII=EXO34:18-34:26', 'MAFTIR=NUM28:19-28:25'] },
  { k: '2-bmidbar-aft-nasso', f: 'b70-2-bmidbar-aft-nasso.txt', style: IDELSOHN, bytes: 32845, last: 841, ends: 17,
    o: () => line('2026-05-16', "B'midbar", 'Shabbat afternoon (Nasso: Num 4:21-4:37)'),
    sha: 'fd7a1826d69b924d0cc632ba4e0fbdf3a45ff73dd0030ff7bb729a79174b3063', tabs: ['KOHEN=NUM4:21-4:24', 'LEVI=NUM4:25-4:28', 'SHLISHI=NUM4:29-4:37'] },
  { k: '3-vayeilech-shuva-seph', f: 'b70-3-vayeilech-shuva-seph.txt', style: CM, bytes: 21144, last: 551, ends: 12,
    o: () => line('2025-09-27', 'Vayeilech', 'Haftarah: Sephardim, Chabad and per Etz Hayim:Between Rosh Hashanah and Yom Kippur'),
    sha: '71a55c3aeb73c96c23970ff8f77f76d186be0073fef1787cd3ca0a8b9c13c86e', tabs: ['R1=HOS14:2-14:10', 'R2=MIC7:18-7:20'] },
  { k: '4-kdoshim-tri2', f: 'b70-4-kdoshim-tri2.txt', style: IDELSOHN, bytes: 64369, last: 1623, ends: 40,
    o: () => line('2024-05-11', "K'doshim", 'Shabbat Triennial year 2', 2),
    sha: 'ec4c3119abd7809b28b7cd61eb656ed367725c63b86cd20fbc9eac2afe25718b',
    tabs: ['KOHEN=LEV19:1-19:4', 'LEVI=LEV19:5-19:10', 'SHLISHI=LEV19:11-19:14', 'REVII=LEV19:15-19:18', 'CHAMISHI=LEV19:19-19:22',
      'SHISHI=LEV19:23-19:32', 'SHVII=LEV19:33-19:37', 'MAFTIR=LEV19:35-19:37'] },
  { k: '5-yk-shacharit', f: 'b70-5-yk-shacharit.txt', style: IDELSOHN, bytes: 85361, last: 2152, ends: 39,
    o: () => line('2026-09-21', 'Yom Kippur', 'Shacharit-Standard Melody'),
    sha: '7e8717674824c477951565e3ae3188b00ef54a99a8faa3d4ba251588cd405b46',
    tabs: ['KOHEN=LEV16:1-16:6', 'LEVI=LEV16:7-16:11', 'SHLISHI=LEV16:12-16:17', 'REVII=LEV16:18-16:24', 'CHAMISHI=LEV16:25-16:30',
      'SHISHI=LEV16:31-16:34', 'MAFTIR=NUM29:7-29:11'] },
  { k: '6-gedalia-minchah', f: 'b70-6-gedalia-minchah.txt', style: CM, bytes: 35921, last: 927, ends: 16,
    o: () => line('2026-09-14', 'Fast of Gedalia', 'Haftarah for Public Fast Day - Minchah'),
    sha: '4608bf657df45cc15a8d273e1dece22129670ce90e151d7a7a88a1ecdf335ef6', tabs: ['R1=ISA55:6-56:8'] },
];
const KNOWN = new Set<string>([]);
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

describe('b70: six whole readings, one melody each (batch 2 of the verify plan)', () => {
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
  it('positive control: the six goldens are six different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  for (const c of CASES.filter((x) => !KNOWN.has(x.k))) {
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('K\'doshim 11-May-2024 with the cycle dropdown on year 1 lists "Shabbat Triennial year 1" with the same eight tabs (b70-4-cycle-year1-same-tabs.png)', () => {
    const { items } = lines('2024-05-11', "K'doshim", 1);
    expect(items.map((i) => i.label)).toContain('Shabbat Triennial year 1');
    expect(items.map((i) => i.label)).not.toContain('Shabbat Triennial year 2');
    const o = line('2024-05-11', "K'doshim", 'Shabbat Triennial year 1', 1);
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(caseOf('4-kdoshim-tri2').tabs);
  });
  // The two picker shots (b70-4-picker.png year 2, b70-4-cycle-year1-same-tabs.png year 1): the same lines but the year,
  // and the same Details (Kohen LEV19:1-19:4 .. Maftir LEV19:35-19:37). The fourth haftarah line is a known diff (tt-zybq).
  const KDOSHIM_HAFT = ['Haftarah: Ashkenazim (EZE22:1-16)', 'Haftarah: Some Ashkenazim (EZE22:1-19)', 'Haftarah: Sephardim,Chabad,Italian(EZE20:2-20:20)'];
  for (const y of [1, 2] as const) {
    it(`K'doshim 11-May-2024, cycle year ${y}: the Torah lines and the first three haftarah lines the shot shows`, () => {
      const labels = lines('2024-05-11', "K'doshim", y).items.map((i) => i.label);
      expect(labels.slice(0, 6)).toEqual([`Shabbat Triennial year ${y}`, 'Shabbat afternoon (Emor)', 'Weekday', ...KDOSHIM_HAFT]);
    });
  }
  it.fails('picker (fails, tt-zybq): the fourth K\'doshim haftarah line reads "Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)" with no prefix', () => {
    expect(lines('2024-05-11', "K'doshim", 2).items.map((i) => i.label)[6]).toBe('Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)');
  });
  it('known diff tt-zybq: ours prefixes that line "Haftarah: " (haftarahLabel: no prefix only when the name starts with Haftarah)', () => {
    expect(lines('2024-05-11', "K'doshim", 2).items.map((i) => i.label)[6]).toBe('Haftarah: Ashkenazim (when Special Haftarah read for Acharei: AMO9:7-15)');
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const [k, other] of [['1-pesach-d1-shabbat', GASTER], ['4-kdoshim-tri2', GASTER], ['6-gedalia-minchah', 'Ashkenazic - Binder']] as const) {
      const c = caseOf(k), o = c.o();
      expect(run(c, o, styleOf(o, other)) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
    const c2 = caseOf('2-bmidbar-aft-nasso');
    expect(run(c2, line('2026-05-16', "B'midbar", 'Shabbat afternoon (Nasso: Num 4:21-4:33)')) === golden(c2.f)).toBe(false);
  });
});
