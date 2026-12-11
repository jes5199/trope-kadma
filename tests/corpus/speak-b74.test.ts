// THE b74 GATE (reference batch 74, 2026-12-10: tt-handoff/shots/b74/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b74-*). The first batch of the greedy verify plan (docs/verify-plan.md): five whole readings, each
// in the melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, All Readings, the default range, a fresh launch
// per capture, defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end.
// Each is opened from the picker row and line its *-picker.png shows (rowOptions).
//   1  Sukkot 26-Sep-2026 > 1-Oct-2026 "Diaspora - Shabbat Day 1" (Lev 22:26-23:44 in seven, Maftir Num 29:12-16),
//      Moroccan (Idelsohn)                                               106,633 B  marks 0..2679   57 verse ends
//   2  Acharei+K'doshim 25-Apr-2026 "Shabbat afternoon (Emor)" (Lev 21:1-15 in three), Schubert
//                                                                         28,011 B  marks 0..733    15
//   3  B'har 22-May-2027 "Shabbat" (Lev 25:1-26:2 in seven, Maftir 25:55-26:2), Moroccan (Idelsohn)
//                                                                        108,034 B  marks 0..2730   60
//   4  Acharei 1-May-2027 "Haftarah: Sephardim" (Eze 22:1-16), Kreinces (Haftarah)
//                                                                         26,170 B  marks 0..675    16
//   5  B'har+B'chukotai 9-May-2026 "Shabbat afternoon (B'midbar)" (Num 1:1-19 in three), Common Melody
//                                                                         26,831 B  marks 0..702    19
// 1, 3, 4 and 5 were byte for byte at the first run. 2 was 3 marks long (our call 0..730, 27,915 B): its extent is the
// shots' (the tabs and verses agree), the differences are sung, two of them, each fixed by a general named rule:
//   - Lev 21:4 L:/H"73XAL./O75W00 (marks 158–160): the tipcha before its word's silluq is secondary, its three notes with
//     no `'` (R-TIPCHA-SILLUQ: stress.ts S4k, until now Psalms only).
//   - Lev 21:10 (AL-RO)$/O74W05]+ (marks 459–465): a munach + paseq whose paseq carries the data's `]+` hint is a
//     MUNACH_LEGARMEH outside a revia group too (R-LEGARMEH-HINT: tropeNames.ts legarmehName).
// The picker range is pinned to an explicit "today" (2026-12-10, the capture day), never the clock. Results:
// docs/OBSERVED.md "reference batch 74".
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
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { analyzeWord } from '../../src/core/syllables/syllabify';
import { prepareVerses, tropeUnits } from '../../src/core/melody/units';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';
const CM = 'Ashkenazic - Common Melody', SCHUBERT = 'Ashkenazic - Schubert', KREINCES = 'Ashkenazic - Kreinces';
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

type Case = { k: string; f: string; iso: string; label: string; cycle: Cycle; text: string; style: string; bytes: number;
  last: number; ends: number; sha: string; tabs: string[]; rowLines: string[] };
const CASES: Case[] = [
  { k: '1-sukkot-shabbat1', f: 'b74-1-sukkot-shabbat1.txt', iso: '2026-09-26', label: 'Sukkot', cycle: 0,
    text: 'Diaspora - Shabbat Day 1', style: IDELSOHN, bytes: 106633, last: 2679, ends: 57,
    sha: '9bf32194c7f4219fb14894bd2f9d067e94824b78efd562fecaf614c5d861978c',
    tabs: ['KOHEN=LEV22:26-22:33', 'LEVI=LEV23:1-23:3', 'SHLISHI=LEV23:4-23:8', 'REVII=LEV23:9-23:14', 'CHAMISHI=LEV23:15-23:22',
      'SHISHI=LEV23:23-23:32', 'SHVII=LEV23:33-23:44', 'MAFTIR=NUM29:12-29:16'],
    rowLines: ['Diaspora - Shabbat Day 1', 'Diaspora - Day 2', 'Diaspora - Day 2 - Some Sephardim', 'Diaspora - Intermed. Day 1 - weekday',
      'Diaspora - Intermed. Day 2 - weekday', 'Diaspora - Intermed. Day 3 - weekday', 'Diaspora - Intermed. Day 4 - weekday',
      "Shabbat afternoon (V'zot Hab'rachah)", 'Haftarah: Sukkot Day 1', 'Haftarah: Sukkot Day 2', 'Haftarah: Sukkot Shabbat Chol Hamoed'] },
  { k: '2-acharei-kdoshim-pm', f: 'b74-2-acharei-kdoshim-pm.txt', iso: '2026-04-25', label: "Acharei+K'doshim", cycle: 0,
    text: 'Shabbat afternoon (Emor)', style: SCHUBERT, bytes: 28011, last: 733, ends: 15,
    sha: 'bdf6089f37a19f8bc58572e77c0a45a528cbc01df691304c75092f77ecc4b4da',
    tabs: ['KOHEN=LEV21:1-21:6', 'LEVI=LEV21:7-21:12', 'SHLISHI=LEV21:13-21:15'],
    rowLines: ['Shabbat', 'Shabbat afternoon (Emor)', 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim and Italian'] },
  { k: '3-bhar', f: 'b74-3-bhar.txt', iso: '2027-05-22', label: "B'har", cycle: 0, text: 'Shabbat', style: IDELSOHN,
    bytes: 108034, last: 2730, ends: 60,
    sha: '282717b3b943dab253a34bab7214383d844bbce2c42cfb10e739c1c9d1b5f9bc',
    tabs: ['KOHEN=LEV25:1-25:13', 'LEVI=LEV25:14-25:18', 'SHLISHI=LEV25:19-25:24', 'REVII=LEV25:25-25:28', 'CHAMISHI=LEV25:29-25:38',
      'SHISHI=LEV25:39-25:46', 'SHVII=LEV25:47-26:2', 'MAFTIR=LEV25:55-26:2'],
    rowLines: ['Shabbat', "Shabbat afternoon (B'chukotai)", 'Weekday', 'Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad'] },
  { k: '4-acharei-haf-seph', f: 'b74-4-acharei-haf-seph.txt', iso: '2027-05-01', label: 'Acharei', cycle: 0,
    text: 'Haftarah: Sephardim', style: KREINCES, bytes: 26170, last: 675, ends: 16,
    sha: '0feed5c0f976d5fef514a4ef7e1663fcca2988c767ced978dabcb85d8c3095e3',
    tabs: ['R1=EZE22:1-22:16'],
    rowLines: ['Shabbat', "Shabbat afternoon (K'doshim)", 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'] },
  { k: '5-bhar-bchukotai-pm', f: 'b74-5-bhar-bchukotai-pm.txt', iso: '2026-05-09', label: "B'har+B'chukotai", cycle: 0,
    text: "Shabbat afternoon (B'midbar)", style: CM, bytes: 26831, last: 702, ends: 19,
    sha: 'e6ab343b0baa8d8714d8cfc19084b8a1868dd8662753ca3ccf1382609efe2016',
    tabs: ['KOHEN=NUM1:1-1:4', 'LEVI=NUM1:5-1:16', 'SHLISHI=NUM1:17-1:19'],
    rowLines: ['Shabbat', "Shabbat afternoon (B'midbar)", 'Weekday', 'Haftarah'] },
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
const byMark = (s: string) => new Map(splitMarks(s).marks.map((m) => [markNo(m), m.replace(/^\[:index mark \d+\]/, '')]));
const stressCodes = (w: string, last = false) => [...analyzeWord(tokenizeWord(w), { lastWordOfVerse: last }).stress.values()];

describe('b74: five whole readings, each in its melody (the first batch of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k}'s row lists the lines its picker shot shows and opens the tabs its top shot shows`, () => {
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
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the picker range the shots show, from the capture day (pinned, not the clock), and each row where its shot has it', () => {
    const def = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(def.from)}..${rangeLabel(def.to)}`).toBe('20-Nov.-2025..30-Dec.-2027');
    const rows = pickerRows(def.from, def.to, 'diaspora', 'all').map((r) => `${r.label} ${r.dates}`);
    const around = (row: string) => { const i = rows.indexOf(row); expect(i, row).toBeGreaterThan(0); return rows.slice(i - 1, i + 2); };
    expect(around('Sukkot 26-Sep-2026 > 1-Oct-2026')).toEqual(["V'zot Hab'rachah Mon,Thu+Shab from 24-Sep-2026",
      'Sukkot 26-Sep-2026 > 1-Oct-2026', 'Hoshana Rabbah 2-Oct-2026']);
    expect(around("Acharei+K'doshim 25-Apr-2026")).toEqual(["Tazria+M'tzora 18-Apr-2026", "Acharei+K'doshim 25-Apr-2026", 'Emor 2-May-2026']);
    expect(around("B'har 22-May-2027")).toEqual(['Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027"]);
    expect(around('Acharei 1-May-2027')).toEqual(['Pesach 22-Apr-2027 > 29-Apr-2027', 'Acharei 1-May-2027',
      'Rosh Chodesh Iyyar 7-May-2027/8-May-2027']);
    expect(around("B'har+B'chukotai 9-May-2026")).toEqual(['Emor 2-May-2026', "B'har+B'chukotai 9-May-2026", "B'midbar 16-May-2026"]);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, GASTER);
      expect(s && s.name.trim(), `${GASTER} exists`).toBe(GASTER);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${GASTER}`).toBe(false);
    }
    // the neighbour line: Acharei's other haftarah, in the same style
    const c4 = caseOf('4-acharei-haf-seph');
    expect(run(c4, line(c4.iso, c4.label, 'Haftarah: Ashkenazim')) === golden(c4.f)).toBe(false);
    // the neighbour melody: the two afternoons in each other's melody
    const c2 = caseOf('2-acharei-kdoshim-pm'), c5 = caseOf('5-bhar-bchukotai-pm');
    expect(run(c2, optOf(c2), styleOf(optOf(c2), CM)) === golden(c2.f)).toBe(false);
    expect(run(c5, optOf(c5), styleOf(optOf(c5), SCHUBERT)) === golden(c5.f)).toBe(false);
  });
});

describe("b74 2: Acharei+K'doshim's afternoon in Schubert, the two sung differences", () => {
  const g = byMark(golden('b74-2-acharei-kdoshim-pm.txt'));
  it('R-TIPCHA-SILLUQ: Lev 21:4 L:/H"73XAL./O75W00, the tipcha before its word\'s silluq is secondary (marks 158–160)', () => {
    expect([158, 159, 160, 161, 162].map((m) => g.get(m))).toEqual(['[H <0,233>EY<326,233>-] ', '[EY<326,277>-] ', '[EY<652,207> ]',
      '[CH<0,207>AH<326,207> ]', expect.stringMatching(/^\[L <0,\d+>'O/)]);
    // the verse's last word: only the silluq stresses it; so the data's other two such words (Num 15:21, Hos 11:6)
    expect(stressCodes('L:/H"73XAL./O75W00', true)).toEqual(['75']);
    expect(stressCodes('L:/DORO73T"Y/KE75M00', true)).toEqual(['75']);
    expect(stressCodes('MI75/M.O(:ACO73WT"Y/HE75M00', true)).toEqual(['75']);
    // controls: a tipcha alone, and a tipcha whose word is not verse-final (its 75 a meteg), keep their stress
    expect(stressCodes('LI/L:B.O73$')).toEqual(['73']);
    expect(stressCodes('L:/H"73XAL./O75W')).toEqual(['73']);
  });
  // the munach + paseq words' names in Schubert, as tropeUnits gives them
  const schubert = styleOf(optOf(caseOf('2-acharei-kdoshim-pm')), SCHUBERT);
  const pesikNames = (book: string, ch: number, v: number) => tropeUnits(prepareVerses([db.verse(book, ch, v)!], {}),
    { styleTropes: new Set(schubert.tropes.keys()) }).filter((u) => u.beforePesik).map((u) => `${u.name}/${u.groupHead}`);
  it('R-LEGARMEH-HINT: Lev 21:10 (AL-RO)$/O74W05]+ sings MUNACH_LEGARMEH (`^g g | f g a f g`, marks 459–465), not MUNACH', () => {
    expect([459, 460, 461, 462, 463, 464, 465, 466].map((m) => g.get(m))).toEqual(['[AH<326,207>L <0,207> ]',
      '[R <0,207>O <326,207>JH<10,> ]', "[SH<0,185>'O <245,185>-] ", "['O <245,207>-] ", "['O <245,233>-] ", "['O <245,185>-] ",
      "['O <326,207> ]", '[JH<326,>-]']);
    // the paseq is hinted `]+`, and its word is in the PASHTA's group, not a REVIA's
    expect(db.verse('lev', 21, 10)!.text).toContain('(AL-RO)$/O74W05]+ $E70MEN HA/M.I$:XFH03]L');
    expect(pesikNames('lev', 21, 10)).toEqual(['MUNACH_LEGARMEH/PASHTA']);
    // the data's other two `05]+` words (not captured): Lev 10:6 (same shape) and Gen 28:9 (before a kadma + azla)
    expect(pesikNames('lev', 10, 6)).toEqual(expect.arrayContaining(['MUNACH_LEGARMEH/PASHTA']));
    expect(pesikNames('gen', 28, 9)).toEqual(['MUNACH_LEGARMEH/AZLA']);
  });
  it('controls: an unhinted munach + paseq outside a revia group stays MUNACH, inside one is MUNACH_LEGARMEH', () => {
    // Ruth 1:2 $:N"75Y-BFNF74Y/W05 (the same shape as Lev 21:10, no hint; captured in the Ruth styles, whose legarmeh
    // DEFAULT has the munach DEFAULT's notes) and Gen 1:21 HA95/XAY.F74H05 (PAZER group, captured in 10 styles: MUNACH)
    expect(pesikNames('rut', 1, 2)).toEqual(['MUNACH/PASHTA']);
    expect(pesikNames('gen', 1, 21)).toEqual(['MUNACH/PAZER']);
    expect(pesikNames('gen', 1, 29)).toEqual(expect.arrayContaining(['MUNACH_LEGARMEH/REVIA']));
  });
});
