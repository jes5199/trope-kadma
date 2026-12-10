// THE b69 GATE (reference batch 69, 2026-12-09: tt-handoff/shots/b69/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b69-*). The second verify-plan batch (docs/verify-plan.md): eight whole readings, one melody each.
// TT6 6.0.422 under Wine, a fresh launch per capture, defaults, every tab ticked (*-top.png), the melody set in What you
// hear (*-style.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker line the
// reference's picker shot shows (*-picker.png), found the same way here (the row, then its line: rowOptions):
//   1  Sukkot 26-Sep-2026 (In Israel) "Israel - Intermed. Day 4 - weekday - (some Chabad)", Moroccan (Idelsohn)
//                                                                       19,145 B  marks 0..495   12 verse ends
//   2  Nitzavim+Vayeilech 5-Sep-2026 "Shabbat afternoon - Sephardim (Ha'azinu)" (Deu 32:1-18), Moroccan (Idelsohn)
//                                                                       26,348 B  marks 0..674   18
//   3  Ki Tissa 7-Mar-2026 "Haftarah: Shabbat Parah: Most Ashkenazim" (Eze 36:16-38), Moses Gaster
//                                                                       56,253 B  marks 0..1470  23
//   4  Pesach 11-Apr-2028 (+year) "Diaspora - Intermed. Day 1 (except Shabbat)", Common Melody
//                                                                       50,630 B  marks 0..1326  23
//   5  Acharei 1-May-2027 "Haftarah: Ashkenazim" (Amo 9:7-15), Common Melody   23,007 B  marks 0..598   9
//   6  Tehillim by Chapter "Tehillim Chapter 77", Sephardic - Syrian          21,991 B  marks 0..562   21
//   7  Mattot+Masei 11-Jul-2026 "Haftarah: Sephardim" (Jer 2:4-28, 3:4, 4:1-2), Moses Gaster
//                                                                       63,527 B  marks 0..1665  28
//   8  Custom HAFTARAH, Isaiah ch. 55 to ch. 55 (ISA55:1-55:13), Common Melody 26,835 B  marks 0..687   13
//   x  x-b69-1-d4std: the "(standard)" line above item 1, 19,158 B, byte-identical to b66's capture (b66-4), which
//      speak-b66 gates; not copied again, its sha pinned below.
// 1, 3, 4, 5, 7, 8 byte for byte at the first run. 2 after R-NAME-AL-CLOSED (generate.ts divineName): ours was 9 bytes
// longer, one mark, 160, Deu 32:6 H]5A=L:]-Y:HWFH `AL A1` for the golden's `A1`. 6 after R-KETIV-GAP-A6 (events.ts): Ps
// 77:1's lent prefix (A75L- sang `'AH<245>` and `U<245>` for the golden's 326 (same length, so the reference's count called it
// exact; the m5 gate's ratcheted ps-book3 entry for the same verse, tt-wm2x). Results: docs/OBSERVED.md "reference batch 69".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions, openTarget } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { openRef } from '../../src/mobile/reading';
import { playChant } from '../../src/ui/chant';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)';
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', SYRIAN = 'Sephardic - Syrian';

/** The option the row `label` on `iso` opens from its line `text` (annual, All readings, `locale`). */
function line(iso: string, label: string, text: string, locale: Locale = 'diaspora'): SedrotOption {
  const c = absFromIso(iso);
  const row = pickerRows(c - 400, c + 400, locale, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  const it = rowOptions(row, reading, locale).groups.flatMap((g) => g.items).find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}
const tehillim = (name: string): SedrotOption => sedrot.find((r) => r.name === 'Tehillim by Chapter')!.options.find((o) => o.name === name)!;
/** The classic Custom readings form's Open, unnamed, only Reading 1 set. */
const custom = (range: string): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'haftarah', slots: { R1: range } })], db)[0].options[0];

type Case = { k: string; f: string; o: () => SedrotOption; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[]; range?: string };
const CASES: Case[] = [
  { k: '1-sukkot-isr-d4-chabad', f: 'b69-1-sukkot-isr-d4-chabad.txt', style: IDELSOHN, bytes: 19145, last: 495, ends: 12,
    o: () => line('2026-09-26', 'Sukkot', 'Israel - Intermed. Day 4 - weekday - (some Chabad)', 'israel'),
    sha: '196c26f7db9d000f30d76383c19ab7e478df08027f2796261a9ea30e49f0c7fa',
    tabs: ['KOHEN=NUM29:26-29:28', 'LEVI=NUM29:29-29:31', 'SHLISHI=NUM29:32-29:34', 'REVII=NUM29:26-29:28'] },
  { k: '2-nv-haazinu-seph', f: 'b69-2-nv-haazinu-seph.txt', style: IDELSOHN, bytes: 26348, last: 674, ends: 18,
    o: () => line('2026-09-05', 'Nitzavim+Vayeilech', "Shabbat afternoon - Sephardim (Ha'azinu)"),
    sha: 'a9f79a8b04d757822d387ea3509eeebf6298349594d0fe8bf44c99a9c8829912', tabs: ['KOHEN=DEU32:1-32:6', 'LEVI=DEU32:7-32:12', 'SHLISHI=DEU32:13-32:18'] },
  { k: '3-kitissa-parah-ash', f: 'b69-3-kitissa-parah-ash.txt', style: GASTER, bytes: 56253, last: 1470, ends: 23,
    o: () => line('2026-03-07', 'Ki Tissa', 'Haftarah: Shabbat Parah: Most Ashkenazim'),
    sha: '80ebda8237a8479c842a24c6d1e3f8617c3084e3abf32065b12b11e704877099', tabs: ['R1=EZE36:16-36:38'] },
  { k: '4-pesach-d1-diaspora', f: 'b69-4-pesach-d1-diaspora.txt', style: CM, bytes: 50630, last: 1326, ends: 23,
    o: () => line('2028-04-11', 'Pesach', 'Diaspora - Intermed. Day 1 (except Shabbat)'),
    sha: '354da036abd2247b5dbe4d70ac85673c34a8fd0437bf6cb4f36fb3066bf0434c',
    tabs: ['KOHEN=EXO13:1-13:4', 'LEVI=EXO13:5-13:10', 'SHLISHI=EXO13:11-13:16', 'REVII=NUM28:19-28:25'] },
  { k: '5-acharei-ash', f: 'b69-5-acharei-ash.txt', style: CM, bytes: 23007, last: 598, ends: 9,
    o: () => line('2027-05-01', 'Acharei', 'Haftarah: Ashkenazim'),
    sha: '0611a3fae8c6b6cc41c276eff4b559ee1edf1194c3799c4b522334bba994d035', tabs: ['R1=AMO9:7-9:15'] },
  { k: '6-ps77', f: 'b69-6-ps77.txt', style: SYRIAN, bytes: 21991, last: 562, ends: 21, o: () => tehillim('Tehillim Chapter 77'),
    sha: '4fe5c729fb4f677abb99844d905f7c4afd59fd0325908ebef7eff48ef77c33d2', tabs: ['R1=PSA77:1-77:21'] },
  { k: '7-mattot-masei-seph', f: 'b69-7-mattot-masei-seph.txt', style: GASTER, bytes: 63527, last: 1665, ends: 28,
    o: () => line('2026-07-11', 'Mattot+Masei', 'Haftarah: Sephardim'),
    sha: 'bdd3a8e84675a4ad7fb7ae31be407d54c2ff0cd4b23d30a4b8b87124323bf413', tabs: ['R1=JER2:4-2:28', 'R2=JER3:4-3:4', 'R3=JER4:1-4:2'] },
  { k: '8-isa55', f: 'b69-8-isa55.txt', style: CM, bytes: 26835, last: 687, ends: 13, o: () => custom('ISA55:1-55:13'), range: 'ISA55:1-55:13',
    sha: 'cec38389428967a85c42df815b08b035dda314c7d71fe1c00dcff82d10d66e92', tabs: ['R1=ISA55:1-55:13'] },
];
const KNOWN = new Set<string>();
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
const marksAt = (s: string, ks: number[]) => { const m = splitMarks(s).marks; return ks.map((k) => m[k]); };

describe('b69: eight whole readings, one melody each (the second verify-plan batch)', () => {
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
  it('positive control: the eight goldens are eight different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('positive control: the extra x-b69-1-d4std ("(standard)", sha f1b1b7c4…) is b66-4\'s golden byte for byte', () => {
    expect(sha(golden('b66-4-sukkot-isr-d4-standard.txt'))).toBe('f1b1b7c45852d89176f3fea2d46b1de1af4158f9545f0227a4a87e49ea440d40');
  });
  for (const c of CASES.filter((x) => !KNOWN.has(x.k))) {
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('the custom range opens the same through the mobile range address (openRef), as the validation index lays it', () => {
    const c = caseOf('8-isa55');
    const op = openRef({ kind: 'range', code: 'ISA', from: { ch: 55, v: 1 }, to: { ch: 55, v: 13 } }, sedrot, db);
    if ('error' in op) throw new Error(op.error);
    expect(run(c, op.option)).toBe(golden(c.f));
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const [k, other] of [['1-sukkot-isr-d4-chabad', GASTER], ['2-nv-haazinu-seph', GASTER], ['5-acharei-ash', 'Ashkenazic - Binder']] as const) {
      const c = caseOf(k), o = c.o();
      expect(run(c, o, styleOf(o, other)) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
    const c1 = caseOf('1-sukkot-isr-d4-chabad');
    expect(run(c1, line('2026-09-26', 'Sukkot', 'Israel - Intermed. Day 4 - weekday - (standard)', 'israel')) === golden(c1.f)).toBe(false);
  });
});

// The mark the new rule decides (ours = golden after it; shown red on the real code: docs/OBSERVED.md "reference batch 69")
describe('b69: the rule', () => {
  it('R-NAME-AL-CLOSED (generate.ts divineName): Deu 32:6 H]5A=L:]-Y:HWFH sings the name with no AL onset after the closed `H AH L`', () => {
    const c = caseOf('2-nv-haazinu-seph'), ks = [159, 160, 161, 162];
    const g = marksAt(golden(c.f), ks);
    expect(g).toEqual(['[:index mark 159][H <0,233>AH<326,233>L <0,233> ]', '[:index mark 160][A1<326,233> ]',
      '[:index mark 161][D <0,233>O <326,233> ]', "[:index mark 162][N <0,233>'AH<652,233>-] "]);
    expect(marksAt(run(c), ks)).toEqual(g);
  });
  it('R-NAME-AL-CLOSED control: after a vowel the name keeps its AL (Lam 3:18 M"/Y:HWF75H, golden b11 `M EY | AL A1`)', () => {
    const g = golden('b11-lam-ch3-only-play.txt');
    expect(g).toMatch(/\[M <0,\d+>EY<\d+,\d+> \] ?\[:index mark \d+\]\[AL<0,\d+>A1<\d+,\d+> \] ?\[:index mark \d+\]\[D <0/);
  });
  // R-KETIV-GAP-A6 (events.ts): Ps 77:1 LA/M:]-NAC."71XA (A75L-*Y:DIYTW.N **Y:DW.T81W.N: the MERCHA before the ketiv does
  // not assimilate the qere (A6), so the REVIA's f8 upbeat is compressed for k = 3 ((AL, Y:, DU), not k + 1 = 4 (245).
  it('R-KETIV-GAP-A6: Ps 77:1 sings the lent prefix (A75L- and DU at 326, the shewa at 82 (marks 4-6, golden b69-6)', () => {
    const c = caseOf('6-ps77'), ks = [4, 5, 6];
    const g = marksAt(golden(c.f), ks);
    expect(g).toEqual(["[:index mark 4]['AH<326,174>L <0,174> ]", '[:index mark 5][Y <0,174>AX<82,174> ]', '[:index mark 6][D <0,174>U <326,174> ]']);
    expect(marksAt(run(c), ks)).toEqual(g);
  });
  const ps77 = (text: string) => {
    const row = db.chapterVerses('psa', 77).find((r) => r.verse === 1)!;
    const style = chosenStyle(styles, 'Tehillim', SYRIAN)!;
    return marksAt(playChant([[{ ...row, text }]], null, style, melodyOptsFor({}, 'Tehillim')).text, [4, 5, 6]);
  };
  it('R-KETIV-GAP-A6 red: the same words with no ketiv between (one maqaf word after the MERCHA) are assimilated: 245 (and the meteg is no stress there, S3k)', () => {
    const row = db.chapterVerses('psa', 77).find((r) => r.verse === 1)!;
    expect(row.text).toContain('(A75L-*Y:DIYTW.N **Y:DW.T81W.N');
    expect(ps77(row.text)).toEqual(["[:index mark 4]['AH<326,174>L <0,174> ]", '[:index mark 5][Y <0,174>AX<82,174> ]', '[:index mark 6][D <0,174>U <326,174> ]']);
    expect(ps77(row.text.replace('(A75L-*Y:DIYTW.N **Y:DW.T81W.N', '(A75L-Y:DW.T81W.N')))
      .toEqual(['[:index mark 4][AH<245,174>L <0,174> ]', '[:index mark 5][Y <0,174>AX<82,174> ]', '[:index mark 6][D <0,174>U <245,174> ]']);
  });
});
