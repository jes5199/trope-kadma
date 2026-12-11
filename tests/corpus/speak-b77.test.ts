// THE b77 GATE (reference batch 77, 2026-12-10: tt-handoff/shots/b77/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b77-*). Batch 2 of the greedy verify plan (docs/verify-plan.md): five whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, All Readings, the default range 20-Nov.-2025..30-Dec.-2027, a
// fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to
// the end. Diaspora but item 2 (In Israel). Each is opened from the picker row and line its *-picker.png shows (rowOptions).
//   1  T'rumah 21-Feb-2026 "Shabbat: Shlishi at Exodus 25:31" (Exo 25:1-27:19 in eight), Moroccan (Idelsohn)
//                                                                         176,885 B  marks 0..4454  99 verse ends
//   2  Sh'mini Atzeret 3-Oct-2026 (In Israel) "Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad" (Jos 1:1-18),
//      Moses Gaster                                                        51,938 B  marks 0..1357  18
//   3  Sh'mot 10-Jan-2026 "Shabbat afternoon (Va'eira)" (Exo 6:2-13 in three), Moses Gaster
//                                                                          26,246 B  marks 0..673   12
//   4  Sh'mot 10-Jan-2026 "Haftarah: Sephardim" (Jer 1:1-2:3), Rosowsky    49,574 B  marks 0..1292  22
//   5  Noach 17-Oct-2026 "Haftarah: Sephardim and Chabad" (Isa 54:1-10), Common Melody
//                                                                          20,329 B  marks 0..528   10
// 1, 3, 5 were byte for byte at the first run. 2 was 7 characters short of ours (marks equal) and 4 one mark longer:
//   R-BARE-ALEF-SHUREQ (syllabify.ts, 2): Jos 1:12 W:/LF/R75)W.B"NIY `L AH | R JH U` (ours `L O R | JH U`).
//   R-SHUREQ-SHEWA-CONJ (syllabify.ts W6u, 4): Jer 1:19 W:/LO)-Y74W.K:LW. `Y 'U | CZ AX<61> | L U` (ours `Y 'U CZ | L U`).
// Results: docs/OBSERVED.md "reference batch 77".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings, type ReadingsDb } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { syllabifyWord, type Syllable } from '../../src/core/syllables/syllabify';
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
const CM = 'Ashkenazic - Common Melody', ROSOWSKY = 'Ashkenazic - Rosowsky';
const CAPTURE_DAY = absFromIso('2026-12-10');

/** The row `label` on `iso` in `locale`, All readings, Annual: its line labels and the option `text` opens. */
function lines(iso: string, label: string, locale: Locale) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 1200, c + 400, locale, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no ${label} row on ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  return { reading, items: rowOptions(row, reading, locale).groups.flatMap((g) => g.items) };
}
function line(iso: string, label: string, text: string, locale: Locale): SedrotOption {
  const { reading, items } = lines(iso, label, locale);
  const it = items.find((i) => i.label === text);
  if (!it) throw new Error(`no line ${text}`);
  const r = resolveSelection(sedrot, openTarget(reading, it)!);
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Case = { k: string; f: string; iso: string; label: string; locale: Locale; text: string; style: string; bytes: number;
  last: number; ends: number; sha: string; tabs: string[]; rowLines: string[] };
const CASES: Case[] = [
  { k: '1-trumah-2531', f: 'b77-1-trumah-shlishi2531.txt', iso: '2026-02-21', label: "T'rumah", locale: 'diaspora',
    text: 'Shabbat: Shlishi at Exodus 25:31', style: IDELSOHN, bytes: 176885, last: 4454, ends: 99,
    sha: 'a05da262d13ebc980bfa1da62062dd1e1327afb7655de2dd708b969b6e257bf9',
    tabs: ['KOHEN=EXO25:1-25:16', 'LEVI=EXO25:17-25:30', 'SHLISHI=EXO25:31-26:14', 'REVII=EXO26:15-26:30', 'CHAMISHI=EXO26:31-26:37',
      'SHISHI=EXO27:1-27:8', 'SHVII=EXO27:9-27:19', 'MAFTIR=EXO27:17-27:19'],
    rowLines: ['Shabbat: Shlishi at Exodus 25:31', 'Shabbat: Shlishi at Exodus 26:1', "Shabbat afternoon (T'tazaveh)", 'Weekday', 'Haftarah'] },
  { k: '2-simchat-torah-israel', f: 'b77-2-simchat-torah-israel-haf.txt', iso: '2026-10-03', label: "Sh'mini Atzeret", locale: 'israel',
    text: 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad', style: GASTER, bytes: 51938, last: 1357, ends: 18,
    sha: '5d232363b61ca251a63bc7e50539d15b8bd2f221257162eb9aca5351b08329bb',
    tabs: ['R1=JOS1:1-1:18'],
    rowLines: ['Israel (Simchat Torah)', "Israel Shabbat afternoon (B'reisheet)", 'Haftarah: Haftarat Simchat Torah-Israel: Ashkenazim and Chabad',
      'Haftarah: Haftarat Simchat Torah-Israel: Sephardim'] },
  { k: '3-shmot-pm', f: 'b77-3-shmot-pm.txt', iso: '2026-01-10', label: "Sh'mot", locale: 'diaspora',
    text: "Shabbat afternoon (Va'eira)", style: GASTER, bytes: 26246, last: 673, ends: 12,
    sha: '40eacb0eea16c046581a5c2486cc841cd083f59c28cfccff883081a1a0ff13ed',
    tabs: ['KOHEN=EXO6:2-6:5', 'LEVI=EXO6:6-6:9', 'SHLISHI=EXO6:10-6:13'],
    rowLines: ['Shabbat', "Shabbat afternoon (Va'eira)", 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'] },
  { k: '4-shmot-sephardim', f: 'b77-4-shmot-sephardim-haf.txt', iso: '2026-01-10', label: "Sh'mot", locale: 'diaspora',
    text: 'Haftarah: Sephardim', style: ROSOWSKY, bytes: 49574, last: 1292, ends: 22,
    sha: '358debb9cc89d90917a0fb9a64025baf8a4f65057529588cf3145c965ae1fef1',
    tabs: ['R1=JER1:1-2:3'],
    rowLines: ['Shabbat', "Shabbat afternoon (Va'eira)", 'Weekday', 'Haftarah: Ashkenazim', 'Haftarah: Sephardim'] },
  { k: '5-noach-sephardim', f: 'b77-5-noach-sephardim-haf.txt', iso: '2026-10-17', label: 'Noach', locale: 'diaspora',
    text: 'Haftarah: Sephardim and Chabad', style: CM, bytes: 20329, last: 528, ends: 10,
    sha: '8f9449216ba3d193934abb2ce1aab0a1e380a5a6b306172c5536a27b1e64087c',
    tabs: ['R1=ISA54:1-54:10'],
    rowLines: ['Shabbat', "Shabbat afternoon (Lech L'Cha)", 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Chabad'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.iso, c.label, c.text, c.locale);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. `d`: edited readings. */
const run = (c: Case, o: SedrotOption = optOf(c), style: Style = styleOf(o, c.style), d: ReadingsDb = db) => {
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), m.replace(/^\[:index mark \d+\]/, '').trim()]));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
/** readings.jsonl with one verse's text edited (`from` must occur in it). */
const edited = (book: string, ch: number, v: number, from: string, to: string) => {
  const head = `"book": "${book}", "chapter": ${ch}, "verse": ${v},`;
  const raw = RAW.split('\n').map((l) => (l.includes(head) ? l.replace(from, to) : l)).join('\n');
  expect(raw).not.toBe(RAW);
  return parseReadings(raw);
};
const syl = (w: string) => syllabifyWord(tokenizeWord(w)).map((s: Syllable) => `${s.stressed ? "'" : ''}${s.vowel}`).join(' ');
/** The syllables as letter groups: which letters open which syllable. */
const groups = (w: string) => { const t = tokenizeWord(w); return syllabifyWord(t).map((s) => t.slice(s.letters[0], s.letters[1] + 1)
  .flatMap((x) => (x.t === 'letter' ? [x.ch] : [])).join('')).join('|'); };

/** The picker shots cut long haftarah labels at the list's edge (and trim a trailing space): a shown line is the label or its start. */
const shownAs = (ours: string[], shot: string[]) =>
  ours.length === shot.length && ours.every((l, i) => l.trimEnd() === shot[i] || l.startsWith(shot[i]));

describe('b77: five whole readings, each in its melody (batch 2 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k}'s row lists the lines its picker shot shows and opens the tabs its Details show`, () => {
      const ours = lines(c.iso, c.label, c.locale).items.map((i) => i.label);
      expect(shownAs(ours, c.rowLines), ours.join(' | ')).toBe(true);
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
  it('the rows around each pick in the default range from the capture day (pinned, not the clock), each locale', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('20-Nov.-2025..30-Dec.-2027');
    const rows = (l: Locale) => pickerRows(r0.from, r0.to, l, 'all').map((r) => `${r.label} ${r.dates}`);
    const around = (rs: string[], row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    const dia = rows('diaspora'), isr = rows('israel');
    expect(around(dia, "T'rumah 21-Feb-2026")).toEqual(['Rosh Chodesh Adar 17-Feb-2026/18-Feb-2026', "T'rumah 21-Feb-2026", "T'tzaveh 28-Feb-2026"]);
    expect(around(dia, "Sh'mot 10-Jan-2026")).toEqual(['Vaychi 3-Jan-2026', "Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026"]);
    expect(around(dia, 'Noach 17-Oct-2026')).toEqual(['Rosh Chodesh Heshvan 11-Oct-2026/12-Oct-2026', 'Noach 17-Oct-2026', "Lech L'cha 24-Oct-2026"]);
    expect(around(isr, "Sh'mini Atzeret 3-Oct-2026")).toEqual(['Hoshana Rabbah 2-Oct-2026', "Sh'mini Atzeret 3-Oct-2026", "B'reisheet 10-Oct-2026"]);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === GASTER ? CM : GASTER, s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    const c1 = caseOf('1-trumah-2531');
    expect(run(c1, line(c1.iso, c1.label, "Shabbat afternoon (T'tazaveh)", 'diaspora')) === golden(c1.f)).toBe(false);
    // not a red: "Shlishi at Exodus 26:1" reads the same verses split at another place, and the whole call is the same
    // string (the tab split leaves no trace in a toolbar Play), so the capture verifies that line too
    expect(run(c1, line(c1.iso, c1.label, 'Shabbat: Shlishi at Exodus 26:1', 'diaspora')) === golden(c1.f)).toBe(true);
    const c2 = caseOf('2-simchat-torah-israel');
    expect(run(c2, line(c2.iso, c2.label, 'Haftarah: Haftarat Simchat Torah-Israel: Sephardim', 'israel')) === golden(c2.f)).toBe(false);
    const c4 = caseOf('4-shmot-sephardim');
    expect(run(c4, line(c4.iso, c4.label, 'Haftarah: Ashkenazim', 'diaspora')) === golden(c4.f)).toBe(false);
  });
}, 300000);

// 2: the 7 characters were Jos 1:12's first word: the golden's mark 797 `L AH` (7 B shorter than ours `L O R`: AH for
// O, the resh moved to mark 798; the marks stay 1358 each).
describe('b77 2: Jos 1:12 W:/LF/R75)W.B"NIY (R-BARE-ALEF-SHUREQ)', () => {
  const c = caseOf('2-simchat-torah-israel');
  it('the golden: `V AX | L AH | R JH U | V EY | N \'IY` (marks 796–800), the bare resh opening the alef-shureq syllable', () => {
    const g = byMark(golden(c.f));
    expect([796, 797, 798, 799].map((m) => g.get(m))).toEqual(['[V <0,233>AX<82,233> ]', '[L <0,233>AH<245,233> ]', '[R JH<10,>U <245,233> ]',
      '[V <0,233>EY<245,233> ]']);
  });
  it('the rule: a bare non-mater letter before a vowelless alef and its shureq opens that syllable; the qamats before it is gadol', () => {
    expect(groups('W:/LF/R75)W.B"NIY03')).toBe('W|L|R)W|B|NY');
    expect(syl('W:/LF/R75)W.B"NIY03')).toBe("AX AH U EY 'IY");
    expect(syl('HF/R75)W.B"NI92Y')).toBe("AH U EY 'IY"); // Num 26:7 (uncaptured)
    // controls: a mater yod before the alef stays a coda (yavi'u, captured often); a shewa'd resh is R-SHEWA-OPEN's
    expect(groups('WA/Y.FBI73Y)W.')).toBe('W|Y|BY|)W');
    expect(groups('Y:R74)W.')).toBe('Y|R)W');
  });
  it('red: with the qamats hinted qatan (LF]+/R), mark 797 sings `L O` and the string is not the golden', () => {
    const o = run(c, optOf(c), styleOf(optOf(c), c.style), edited('jos', 1, 12, 'W:/LF/R75)', 'W:/LF]+/R75)'));
    expect(firstDiff(o, golden(c.f))?.mark).toBe(797);
    expect(byMark(o).get(797)).toBe('[L <0,233>O <245,233> ]');
  });
  it('red: with a mater yod in the resh\'s place (LF/Y75)W.) the yod is no onset and the qamats is gadol by Q2 (the rule needs a non-mater letter)', () => {
    expect(groups('LF/Y75)W.B"NIY')).toBe('LY|)W|B|NY');
  });
}, 300000);

// 4: the extra mark was Jer 1:19's yuchlu.
describe('b77 4: Jer 1:19 W:/LO)-Y74W.K:LW. (R-SHUREQ-SHEWA-CONJ)', () => {
  const c = caseOf('4-shmot-sephardim');
  it('the golden: `V AX<82> | L O JH | Y \'U | CZ AX<61> | L U` (marks 1084–1088)', () => {
    const g = byMark(golden(c.f));
    expect([1084, 1085, 1086, 1087, 1088].map((m) => g.get(m))).toEqual(['[V <0,220>AX<82,220> ]', '[L <0,220>O <326,220>JH<10,> ]',
      "[Y <0,196>'U <326,196> ]", '[CZ<0,196>AX<61,196> ]', '[L <0,196>U <326,196> ]']);
  });
  it('the rule: a stem shureq stressed by 74, 71 or 93 before a shewa and a plain letter (outside Psalms)', () => {
    expect(syl('Y74W.K:LW.')).toBe("'U AX U");
    expect(syl('Y71W.K:LW.')).toBe("'U AX U");
    expect(syl('Y92W.K:LW.')).toBe("'U U"); // a disjunctive: W6, silent
    expect(syl('Y74W.K:T.W.')).toBe("'U U"); // before a dagesh letter: not a plain letter
  });
  it('red: with the shewa hinted silent (K:]-), Jer 1:19 is one mark short from 1084', () => {
    const o = run(c, optOf(c), styleOf(optOf(c), c.style), edited('jer', 1, 19, 'Y74W.K:LW.', 'Y74W.K:]-LW.'));
    expect(firstDiff(o, golden(c.f))?.mark).toBe(1084);
    expect(marksOf(o).length).toBe(marksOf(golden(c.f)).length - 1);
  });
}, 300000);
