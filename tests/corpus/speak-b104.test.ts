// THE b104 GATE (reference batch 104, 2026-12-11: tt-handoff/shots/b104/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b104-*). The greedy verify plan (docs/verify-plan.md): four whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch per capture, defaults (Accent blank), every tab
// ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the picker range, cycle,
// row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Chayei Sarah 7-Nov-2026 "Haftarah" (1Ki 1:1-31), Syrian - Halab (Aleppo)                            68,857 B  marks 0..1766
//   2  Ki Teitzei 22-Aug-2026, cycle "Triennial reading - year 3" (row first, then cycle), "Shabbat Triennial year 3"
//      (Deu 24:14-25:19 in seven, Maftir 25:17-19), Common Melody                                       69,397 B  marks 0..1807
//   3  B'reisheet 14-Oct-2028 (the range +1 year) "Haftarah: Most Ashkenazim" (Isa 42:5-43:10), Common     57,338 B  marks 0..1468
//   4  Tisha B'Av 23-Jul-2026 "Eichah/Lamentations" (Lam 1-5, 5 chapter tabs), Spiro (the default)         249,029 B  marks 0..6427
// Results: docs/OBSERVED.md "reference batch 104".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, defaultStyle, styleType, stylesOfType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget, type Cycle } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { SHEWA_ALEF_CLOSED, syllabifyWord, type Syllable } from '../../src/core/syllables/syllabify';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', HALAB = 'Sephardic - Syrian - Halab (Aleppo)';
const SPIRO = 'Ashkenazic - Spiro', SPIRO_ND = 'Ashkenazic - Spiro:No detours', ROSEN = 'Ashkenazic - Rosen/JTS';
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
  iso: string; label: string; text: string; cycle: Cycle; /** the lines the shot shows */ rowLines: string[];
  neighbour: string; other: string };
const CASES: Case[] = [
  { k: '1-chayeisarah-haf', f: 'b104-1-chayeisarah-haf.txt', style: HALAB, bytes: 68857, last: 1766, ends: 31,
    sha: 'f997af61b28687a8232a04fad2f13f03203e67490f6070237f18c98cf40a4545', tabs: ['R1=1KI1:1-1:31'], iso: '2026-11-07',
    label: 'Chayei Sarah', text: 'Haftarah', cycle: 0, rowLines: ['Shabbat', "Shabbat afternoon (Tol'dot)", 'Weekday', 'Haftarah'],
    neighbour: 'Weekday', other: CM },
  { k: '2-kiteitzei-tri3', f: 'b104-2-kiteitzei-tri3.txt', style: CM, bytes: 69397, last: 1807, ends: 31,
    sha: '4a3bac81bd8b7df73fdae3d3295048c0932f5cbefc577878656c06eec96b9de5',
    tabs: ['KOHEN=DEU24:14-24:16', 'LEVI=DEU24:17-24:19', 'SHLISHI=DEU24:20-24:22', 'REVII=DEU25:1-25:4', 'CHAMISHI=DEU25:5-25:10',
      'SHISHI=DEU25:11-25:16', 'SHVII=DEU25:17-25:19', 'MAFTIR=DEU25:17-25:19'], iso: '2026-08-22', label: 'Ki Teitzei',
    text: 'Shabbat Triennial year 3', cycle: 3,
    rowLines: ['Shabbat Triennial year 3', 'Shabbat afternoon (Ki Tavo)', 'Weekday', 'Haftarah', 'Haftarah for 14th of Elul (with R\'eh Haftarah - some congregations)'],
    neighbour: 'Weekday', other: 'Ashkenazic - Chabad' },
  { k: '3-breisheet-haf', f: 'b104-3-breisheet-haf.txt', style: CM, bytes: 57338, last: 1468, ends: 31,
    sha: 'e931cfab3f0f55e0c6e711d4a2c9e777a7e4122fcec037d6f37333593e589b56', tabs: ['R1=ISA42:5-43:10'], iso: '2028-10-14',
    label: "B'reisheet", text: 'Haftarah: Most Ashkenazim', cycle: 0,
    rowLines: ['Shabbat', 'Shabbat - Shishi at v5:1', 'Shabbat afternoon (Noach)', 'Weekday', 'Haftarah: Most Ashkenazim',
      'Haftarah: Sephardim, Chabad and Frankfurt a.M.'],
    neighbour: 'Haftarah: Sephardim, Chabad and Frankfurt a.M.', other: 'Ashkenazic - Chabad' },
  { k: '4-eichah', f: 'b104-4-eichah.txt', style: SPIRO, bytes: 249029, last: 6427, ends: 155,
    sha: '39decdeb871154dd31797081f0b628cdf4a614b2f7377fdb2b01d97330cf0f72',
    tabs: ['R1=LAM1:1-5:22', 'R1.2=LAM1:1-5:22', 'R1.3=LAM1:1-5:22', 'R1.4=LAM1:1-5:22', 'R1.5=LAM1:1-5:22'], iso: '2026-07-23', label: "Tisha B'Av",
    text: 'Eichah/Lamentations', cycle: 0,
    rowLines: ["Tisha B'Av - Shacharit", "Tisha B'Av - Minchah", "Haftarah: Haftarat Tisha B'Av-Shacharit-Standard Melody",
      "Haftarah: Haftarat Tisha B'Av-Shacharit-Eichah Melody", "Haftarah: Haftarat Tisha B'Av-Minchah-Ashkenazim",
      "Haftarah: Haftarat Tisha B'Av-Minchah-Sephardim", 'Eichah/Lamentations'],
    neighbour: '', other: ROSEN },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case, text = c.text) => line(c.iso, c.label, text, c.cycle);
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

describe('b104: four whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing exactly the lines its picker shot shows`, () => {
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
  it('positive control: the four goldens are four different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0), r1 = pickerRange(CAPTURE_DAY, 1);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    expect(`${rangeLabel(r1.from)}..${rangeLabel(r1.to)}`).toBe('12-Sept.-2026..21-Oct.-2028');
    const rows = (r: { from: number; to: number }) => pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const rs0 = rows(r0), rs1 = rows(r1);
    const around = (rs: string[], row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around(rs0, 'Chayei Sarah 7-Nov-2026')).toEqual(['Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026', 'Rosh Chodesh Kislev 10-Nov-2026/11-Nov-2026']);
    expect(around(rs0, 'Ki Teitzei 22-Aug-2026')).toEqual(['Shoftim 15-Aug-2026', 'Ki Teitzei 22-Aug-2026', 'Ki Tavo 29-Aug-2026']);
    expect(around(rs1, "B'reisheet 14-Oct-2028")).toEqual(['Simchat Torah 13-Oct-2028', "B'reisheet 14-Oct-2028", 'Rosh Chodesh Heshvan 20-Oct-2028/21-Oct-2028']);
    expect(around(rs0, "Tisha B'Av 23-Jul-2026")).toEqual(["D'varim 18-Jul-2026", "Tisha B'Av 23-Jul-2026", "Va'etchanan 25-Jul-2026"]);
  });
  it('item 2: the cycle dropdown decides the line: Annual lists "Shabbat", year 3 "Shabbat Triennial year 3"; Annual is red', () => {
    const c = caseOf('2-kiteitzei-tri3');
    expect(lines(c.iso, c.label, 0).items.map((i) => i.label)[0]).toBe('Shabbat');
    const annual = line(c.iso, c.label, 'Shabbat', 0);
    expect(run(c, annual, styleOf(annual, c.style)) === golden(c.f)).toBe(false);
  });
  it('item 4: the Megillah melody list is Spiro, Spiro:No detours, Rosen/JTS in that order, Spiro the default (README)', () => {
    const o = optOf(caseOf('4-eichah')), t = styleType(o.type);
    expect(t).toBe('Eichah');
    expect(stylesOfType(styles, t).map((s) => s.name)).toEqual([SPIRO, SPIRO_ND, ROSEN]);
    expect(defaultStyle(styles, t)?.style.name).toBe(SPIRO);
    expect(defaultStyle(styles, t)?.basis).toBe('observed');
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      if (!c.neighbour) continue;
      const n = optOf(c, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // Eichah: "No detours" is a different string from Spiro's
    const e = caseOf('4-eichah'), eo = optOf(e);
    expect(run(e, eo, styleOf(eo, SPIRO_ND)) === golden(e.f)).toBe(false);
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('3-breisheet-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);

// Item 2: the rule that made it byte for byte; with it off, our old call (0..1809, 69,471 B), and only its word moves.
const marksAt = (s: string, ks: number[]) => { const m = splitMarks(s).marks; return ks.map((k) => m[k]); };
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
const off = <T>(flag: { on: boolean }, f: () => T): T => { flag.on = false; try { return f(); } finally { flag.on = true; } };
const syl = (w: string) =>
  syllabifyWord(tokenizeWord(w), { lastWordOfVerse: false }).map((x: Syllable) => `${x.stressed ? "'" : ''}${x.vowel}`).join(' ');
describe('b104 item 2: R-SHEWA-ALEF-CLOSED (the shewa after a vowel and a quiescent alef is silent, but after a holam)', () => {
  it('Deu 25:17 B.:/C"35)T/:KE71M closes `T S EY JH T` in Sh\'vi\'i and again in the Maftir, `B AX<122>` before it', () => {
    const c = caseOf('2-kiteitzei-tri3'), ks = [1415, 1416, 1417, 1627, 1628, 1629], g = marksAt(golden(c.f), ks);
    expect(g.map(body)).toEqual(['[B <0,138>AX<122,138> ]', '[T S <0,138>EY<326,138>JH<10,>T  ]', "[CZ<0,207>'EH<326,207>-] ",
      '[B <0,138>AX<122,138> ]', '[T S <0,138>EY<326,138>JH<10,>T  ]', "[CZ<0,207>'EH<326,207>-] "]);
    expect(marksAt(run(c), ks)).toEqual(g);
    expect(syl('B.:/C"35)T/:KE71M')).toBe("AX EY 'EH");
    expect(off(SHEWA_ALEF_CLOSED, () => syl('B.:/C"35)T/:KE71M'))).toBe("AX EY AX 'EH");
    // the controls: a tsere with no alef (W7 long: vocal), a holam and an alef (O)M: is holam male: vocal), the data's
    // hinted form (]+ vocal), and the patach + alef (W7 short: silent already): all unchanged by the rule
    for (const w of ['B.:/B"YT/:KF73', 'WA/Y."L:K73W.', 'WA/Y.O)M:R70W.', 'WA/Y.O35)M:R73W.', 'B.:/C"35)T:]+/KE74M', 'LI/Q:RA)T/:KE80M'])
      expect(syl(w), w).toBe(off(SHEWA_ALEF_CLOSED, () => syl(w)));
    expect(syl('WA/Y.O)M:R70W.')).toBe("AH O AX 'U");
    expect(syl('B.:/C"35)T:]+/KE74M')).toBe("AX EY AX 'EH");
  });
  it('red: the rule off gives our old call, first differing at mark 1415, and only that word (twice) moves', () => {
    const c = caseOf('2-kiteitzei-tri3'), o = off(SHEWA_ALEF_CLOSED, () => run(c)), g = golden(c.f);
    const m = splitMarks(o).marks.map(body), gm = splitMarks(g).marks.map(body);
    expect([m.length - 1, o.length]).toEqual([1809, 69471]);
    expect(firstDiff(o, g)?.report.split('\n')[0]).toBe('first differing mark: 1415 (ours 1810 marks, golden 1808)');
    expect(m.slice(0, 1415)).toEqual(gm.slice(0, 1415));
    expect(m.slice(1418, 1628)).toEqual(gm.slice(1417, 1627));
    expect(m.slice(1631)).toEqual(gm.slice(1629));
    // the rule reaches no other item of the batch: off, they stay byte for byte
    for (const k of ['1-chayeisarah-haf', '3-breisheet-haf']) expect(off(SHEWA_ALEF_CLOSED, () => run(caseOf(k))), k).toBe(golden(caseOf(k).f));
  });
}, 600000);
