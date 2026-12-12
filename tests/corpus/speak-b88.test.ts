// THE b88 GATE (reference batch 88, 2026-12-11: tt-handoff/shots/b88/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b88-*). Batch 8 of the greedy verify plan (docs/verify-plan.md): seven whole readings, each in the
// melody its *-style.png shows, and one custom range. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture,
// defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each catalogue
// reading is opened from the picker row and line its *-picker.png shows (rowOptions, Details = our tabs); item 8 from the
// Custom reading dialog (b88-8-dialog.png: type Torah, Rishon = EXO20:12-20:14, nothing else), one speak call.
//   1  Sh'mini Atzeret 3-Oct-2026 "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim" (1Ki 8:54-9:1), Kreinces
//                                                                                               37,216 B  marks 0..955   14 verse ends
//   2  Vayeitzei 29-Nov-2025 "Haftarah: Most Ashkenazim (HOS12:13-14:10)", Moses Gaster          51,354 B  marks 0..1347  28
//   3  Tehillim > Tehillim by Chapter > "Tehillim Chapter 144" (Ps 144:1-15), Syrian               20,085 B  marks 0..517   15
//   4  B'har 22-May-2027 "Haftarah: Most Ashkenazim and Sephardim" (Jer 32:6-27), Moses Gaster     59,040 B  marks 0..1543  22
//   5  Yitro 7-Feb-2026 "Haftarah: Most Ashkenazim" (Isa 6:1-7:6, 9:5-6, two tabs), Moses Gaster   54,802 B  marks 0..1440  21
//      (the reference's first run opened Yitro's Torah "Shabbat" by mistake; that capture was discarded, README)
//   6  Tehillim > Tehillim by Chapter > "Tehillim Chapter 27" (Ps 27:1-14), Syrian                 21,436 B  marks 0..553   14
//   7  Tehillim > Tehillim by Chapter > "Tehillim Chapter 34" (Ps 34:1-23), Syrian                 21,962 B  marks 0..557   23
//   8  Custom reading, type Torah, Rishon = EXO20:12-20:14, Common Melody                           5,869 B  marks 0..152    6
//      (the first capture of Exo 20:13: lo tirtzach / lo tinaf / lo tignov / lo ta'aneh, each with its own sof pasuk)
// Results: docs/OBSERVED.md "reference batch 88".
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
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', KREINCES = 'Ashkenazic - Kreinces';
const CM = 'Ashkenazic - Common Melody', SYRIAN = 'Sephardic - Syrian';
const CAPTURE_DAY = absFromIso('2026-12-11');

/** The row `label` on `iso`, Diaspora, All readings, Annual: its line labels. */
function lines(iso: string, label: string) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, 'diaspora', { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items) };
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
const line = (iso: string, label: string, text: string) => open(lines(iso, label), text);
const psalm = (text: string) => open(tLines('Tehillim by Chapter'), text);
/** The classic Custom readings form's Open, unnamed, type Torah, only Rishon set (b88-8-dialog.png). */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db)[0].options[0];

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  pick?: { iso: string; label: string; text: string; rowLines: string[] }; psalm?: string; range?: string };
const CASES: Case[] = [
  { k: '1-shmini-atzeret-haf', f: 'b88-1-shmini-atzeret-haf.txt', style: KREINCES, bytes: 37216, last: 955, ends: 14,
    sha: '052aca9c915286efb89043fb500370c7833c6054ecadd231ee5d9bb2b68f19e1', tabs: ['R1=1KI8:54-9:1'],
    pick: { iso: '2026-10-03', label: "Sh'mini Atzeret", text: "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim",
      rowLines: ['Shabbat - Diaspora', "Shabbat afternoon - Diaspora (V'zot Hab'rachah)",
        "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Most Ashkenazim", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad"] } },
  { k: '2-vayeitzei-haf', f: 'b88-2-vayeitzei-haf.txt', style: GASTER, bytes: 51354, last: 1347, ends: 28,
    sha: '97bef24dc74b3d956e2260eece8e9730be28f7da8a944c221ea7e243584bd008', tabs: ['R1=HOS12:13-14:10'],
    pick: { iso: '2025-11-29', label: 'Vayeitzei', text: 'Haftarah: Most Ashkenazim (HOS12:13-14:10)',
      rowLines: ['Shabbat', 'Shabbat afternoon (Vayishlach)', 'Weekday', 'Haftarah: Most Ashkenazim (HOS12:13-14:10)',
        'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)', 'Haftarah: Sephardim (HOS11:7-12:12)', 'Haftarah: Chabad (HOS11:7-12:14)'] } },
  { k: '3-ps144', f: 'b88-3-ps144.txt', style: SYRIAN, bytes: 20085, last: 517, ends: 15,
    sha: 'dfbc85097fa5604d2eac51c4c56e95f21fad15ea19d5530f6e1f2ab139858ccc', tabs: ['R1=PSA144:1-144:15'], psalm: 'Tehillim Chapter 144' },
  { k: '4-bhar-haf', f: 'b88-4-bhar-haf.txt', style: GASTER, bytes: 59040, last: 1543, ends: 22,
    sha: '3ed6fe0fedeea27993c581790867086c444046bbe20b10c4dda4df8ce048be3e', tabs: ['R1=JER32:6-32:27'],
    pick: { iso: '2027-05-22', label: "B'har", text: 'Haftarah: Most Ashkenazim and Sephardim',
      rowLines: ['Shabbat', "Shabbat afternoon (B'chukotai)", 'Weekday', 'Haftarah: Most Ashkenazim and Sephardim', 'Haftarah: Chabad'] } },
  { k: '5-yitro-haf', f: 'b88-5-yitro-haf.txt', style: GASTER, bytes: 54802, last: 1440, ends: 21,
    sha: '9c082c5d260770689d2e00cd889ac65a9fefcbe0dfcc0270469a0b487f55cdd6', tabs: ['R1=ISA6:1-7:6', 'R2=ISA9:5-9:6'],
    pick: { iso: '2026-02-07', label: 'Yitro', text: 'Haftarah: Most Ashkenazim',
      rowLines: ['Shabbat', 'Shabbat afternoon (Mishpatim)', 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'] } },
  { k: '6-ps27', f: 'b88-6-ps27.txt', style: SYRIAN, bytes: 21436, last: 553, ends: 14,
    sha: '62b33bc87e8cce47a84fab35f8f6da99e75249b008e0d1311688c56a56a99fda', tabs: ['R1=PSA27:1-27:14'], psalm: 'Tehillim Chapter 27' },
  { k: '7-ps34', f: 'b88-7-ps34.txt', style: SYRIAN, bytes: 21962, last: 557, ends: 23,
    sha: '05668242c64a0ba60a08807a811e3ea0c7fcecfb00b7244a3532a63f28c75505', tabs: ['R1=PSA34:1-34:23'], psalm: 'Tehillim Chapter 34' },
  { k: '8-custom-exo20', f: 'b88-8-custom-exo20.txt', style: CM, bytes: 5869, last: 152, ends: 6,
    sha: '76585c511edf3e3706d739262160d4d3af4380106b942eeb6e8caad833661548', tabs: ['KOHEN=EXO20:12-20:14'], range: 'EXO20:12-20:14' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => (c.pick ? line(c.pick.iso, c.pick.label, c.pick.text) : c.psalm ? psalm(c.psalm) : custom(c.range!));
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

describe('b88: seven whole readings and Exo 20:12-14, each in its melody (batch 8 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show${c.pick ? ', from a row listing exactly the lines its picker shot shows' : ''}`, () => {
      if (c.pick) expect(lines(c.pick.iso, c.pick.label).items.map((i) => i.label)).toEqual(c.pick.rowLines);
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
  it('items 3, 6, 7: Tehillim by Chapter lists Chapters 136..149, 25..38 and 34..47 in order (the *-picker.png shots)', () => {
    const ls = tLines('Tehillim by Chapter').items.map((i) => i.label);
    for (const from of [136, 25, 34]) {
      const i = ls.indexOf(`Tehillim Chapter ${from}`);
      expect(ls.slice(i, i + 14)).toEqual(Array.from({ length: 14 }, (_, k) => `Tehillim Chapter ${from + k}`));
    }
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Sh'mini Atzeret 3-Oct-2026")).toEqual(['Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", 'Simchat Torah 4-Oct-2026']);
    expect(around('Vayeitzei 29-Nov-2025')).toEqual(["Tol'dot 22-Nov-2025", 'Vayeitzei 29-Nov-2025', 'Vayishlach 6-Dec-2025']);
    expect(around("B'har 22-May-2027")).toEqual(['Emor 15-May-2027', "B'har 22-May-2027", "B'chukotai 29-May-2027"]);
    expect(around('Yitro 7-Feb-2026')).toEqual(["B'shalach 31-Jan-2026", 'Yitro 7-Feb-2026', 'Mishpatim 14-Feb-2026']);
  });
  it('item 1, 1Ki 8:65 (shared with b85-2 in N.Schwartz): Kreinces (Haftarah) has MERCHA BEFORE="MUNACH" `^a8 a8`, no BEFORE="MUNACH_LEGARMEH"; the golden sings MI/L.:/BO71W) before the munach legarmeh X:AMF74T05 with it (marks 760-762, all 165 Hz), not the DEFAULT `^a8 C6`', () => {
    const c = caseOf('1-shmini-atzeret-haf'), s = styleOf(optOf(c), KREINCES), m = s.tropes.get('MERCHA')!;
    const notes = (k: string, v: string) => m.contexts.find((x) => x.attrs[k] === v)?.notes.map((n) => `${n.pitch}${n.duration}`);
    expect([notes('BEFORE', 'MUNACH'), notes('DEFAULT', 'TRUE'), notes('BEFORE', 'MUNACH_LEGARMEH')]).toEqual([['a8', 'a8'], ['a8', 'C6'], undefined]);
    const g = splitMarks(golden(c.f)).marks;
    expect(g.slice(760, 763).map((x) => x.replace(/^\[:index mark \d+\]/, ''))).toEqual(
      ['[M <0,165>IY<326,165> ]', '[L <0,165>AX<122,165> ]', "[V <0,165>'O <326,165>JH<10,> ]"]);
  });
  it('item 1 red: R-BEFORE-LEGARMEH-BASE reached through BEFORE="MUNACH": with that MERCHA context removed (DEFAULT instead), item 1 differs at 1Ki 8:65', () => {
    const c = caseOf('1-shmini-atzeret-haf'), o = optOf(c), s = styleOf(o, KREINCES), m = s.tropes.get('MERCHA')!;
    const cut = { ...m, contexts: m.contexts.filter((x) => x.attrs.BEFORE !== 'MUNACH') };
    const r = report(run(c, o, { ...s, tropes: new Map([...s.tropes, ['MERCHA', cut]]) }), golden(c.f));
    expect(r).toMatch(/^first differing mark: 76[0-2] /);
  });
  it('item 8, Exo 20:13 (the first capture): lo tirtzach, lo tinaf, lo tignov each close their own verse: the verb\'s stress on 233 Hz falling to 185 Hz with `.`, then a 978 ms rest', () => {
    const g = splitMarks(golden(caseOf('8-custom-exo20').f)).marks.map((x) => x.replace(/^\[:index mark \d+\]/, '').trim());
    expect([g[50], g[51], g[52]]).toEqual(["[L <0,233>'AH<489,233>-]", "['AH<652,185>CZ<0,185>.]", '[JH<978,>-]']);
    expect([g[57], g[58], g[59]]).toEqual(["[T S <0,233>'AH<489,233>-]", "['AH<652,185>CH<0,185>.]", '[JH<978,>-]']);
    expect([g[64], g[65], g[66]]).toEqual(["[JH<10,>'AH<489,233>-]", "['AH<652,185>F <0,185>.]", '[JH<978,>-]']);
    expect([g[71], g[72], g[73]]).toEqual(["[N <0,233>'O <489,233>-]", "['O <652,185>V <0,185>.]", '[JH<978,>-]']);
    // each "lo" alike: 233 Hz falling to 207 Hz, then a 326 ms rest
    for (const i of [53, 60, 67]) expect([g[i], g[i + 1], g[i + 2]]).toEqual(["[L <0,233>'O <326,233>-]", "['O <652,207>JH<10,> ]", '[JH<326,>-]']);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? GASTER : c.psalm ? null : CM;
      if (!other) continue;
      const s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    for (const [k, iso, label, text] of [
      ['1-shmini-atzeret-haf', '2026-10-03', "Sh'mini Atzeret", "Haftarah: Haftarat Sh'mini Atzeret-Diaspora: Sephardim and Chabad"],
      ['2-vayeitzei-haf', '2025-11-29', 'Vayeitzei', 'Haftarah: Some Ashkenazim (HOS12:13-14:10;JOE2:26-27)'],
      ['4-bhar-haf', '2027-05-22', "B'har", 'Haftarah: Chabad'],
      ['5-yitro-haf', '2026-02-07', 'Yitro', 'Shabbat']] as const) {
      const c = caseOf(k), o = line(iso, label, text);
      expect(run(c, o, styleOf(o, c.style)) === golden(c.f), `${k} vs ${text}`).toBe(false);
    }
    for (const [k, other] of [['3-ps144', 'Tehillim Chapter 143'], ['6-ps27', 'Tehillim Chapter 26'], ['7-ps34', 'Tehillim Chapter 33']] as const) {
      const c = caseOf(k), o = psalm(other);
      expect(run(c, o, styleOf(o, SYRIAN)) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
    const c8 = caseOf('8-custom-exo20');
    expect(run(c8, custom('EXO20:12-20:13'), styleOf(optOf(c8), CM)) === golden(c8.f)).toBe(false);
    // the gate's own comparison goes red on a one-byte change
    const call = run(c8), g8 = golden(c8.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g8)).toBe('byte-identical');
    expect(report(flipped, g8)).not.toBe('byte-identical');
  });
}, 600000);
