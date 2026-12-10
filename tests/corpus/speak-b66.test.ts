// THE b66 GATE (reference batch 66, 2026-12-09: tt-handoff/shots/b66/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b66-*). The first verify-plan batch (docs/verify-plan.md): six whole readings, one melody each,
// to raise the validation index's Verified count. TT6 6.0.422 under Wine, a fresh launch per capture, defaults, every
// tab ticked (*-top.png), toolbar Play from the first tab's w1 (*-status.png), the melody set in What you hear (*-style.png).
// Each reading is opened from the picker line the reference's picker shot shows (*-picker.png: the highlighted line and the
// Details pane), found the same way here (the row, then its line: rowOptions), never by sedrot name alone:
//   1  Vayakhel+P'kudei 14-Mar-2026 "Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim", Moses Gaster
//                                                                       79,871 B  marks 0..2082  30 verse ends
//   2  Mishpatim 14-Feb-2026 "Haftarah: Shabbat Shekalim+Rosh Chodesh: Sephardim and Chabad", Moses Gaster
//                                                                       64,749 B  marks 0..1675  24
//   3  Va'eira 9-Jan-2027 "Haftarah: Shabbat Rosh Chodesh", Common Melody (the request's Noach 21-Oct-2028 row was not in
//      the reference's +year list, b66-3-rc-heshvan-2028-no-haftarah.png; our call for the two options is the same)
//                                                                       62,670 B  marks 0..1617  25
//   4  Sukkot 26-Sep-2026 (In Israel) "Israel - Intermed. Day 4 - weekday - (standard)", Moroccan (Idelsohn)
//                                                                       19,158 B  marks 0..495   12
//   4x the same line in Moses Gaster (the reference's first try)            21,782 B  marks 0..575   12
//      The README names "(some Chabad)", but both picker shots highlight "(standard)" and their Details pane reads
//      "Sukkot: Israel - Intermed. Day 4 - weekday - (standard)", Kohen..Revii NUM29:26-29:28, as the tab row shows: the
//      sedrot data's (standard) option. Laid over our "(standard)" call, both are byte for byte; over "(some Chabad)"
//      (26-28 / 29-31 / 32-34 / 26-28) they part at mark 129 (29:29 HA/$.I$.IY against the golden's 29:26 HA/X:AMIY$IY).
//   5  Sukkot, same row, "Israel - Intermed. Day 1 - weekday - (Chabad)", Moroccan (Idelsohn)
//                                                                       20,073 B  marks 0..518   12
//   6  T'tzaveh 28-Feb-2026 "Haftarah: Shabbat Zachor: Sephardim" (1Sa 15:1-34), Common Melody
//                                                                       76,132 B  marks 0..1942  34
// Through the app's play path (playSpan → readerChant, every tab ticked, DEFAULT_PREFS). 1-5 byte for byte at the first
// run; 6 after R-QAMATS-SHEWA (syllabify.ts): ours was one mark short from 811, 1Sa 15:14 B.:/)FZ:NF92Y. Results:
// docs/OBSERVED.md "reference batch 66".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { syllabifyWord } from '../../src/core/syllables/syllabify';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const RAW = readData('readings.jsonl');
const db = parseReadings(RAW);
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';

/** The option a picker line opens: the row `label` on `iso`, the line `line`, in `locale` (annual, All readings). */
function opened(label: string, iso: string, line: string, locale: Locale): SedrotOption {
  const c = absFromIso(iso);
  const row = pickerRows(c - 400, c + 400, locale, 'all').find((x) => x.label === label && x.abs === c);
  if (!row) throw new Error(`no row ${label} ${iso}`);
  const reading = sedrot.find((r) => r.name === row.reading)!;
  const it = rowOptions(row, reading, locale).groups.flatMap((g) => g.items).find((i) => i.label === line);
  if (!it) throw new Error(`no line ${line}`);
  const maftirIdx = it.maftir ? reading.options.indexOf(it.maftir) : undefined;
  const first = tabParts(reading.options[it.optionIdx])[0].key;
  const r = resolveSelection(sedrot, { reading: reading.name, optionIdx: it.optionIdx, partKey: first, ...(maftirIdx !== undefined && { maftirIdx }) });
  if (!r.ok) throw new Error(r.message);
  return r.option;
}

type Row = [label: string, iso: string, line: string, locale: Locale];
type Case = { k: string; f: string; row: Row; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[] };
const SUKKOT = (line: string): Row => ['Sukkot', '2026-09-26', line, 'israel'];
const D4 = 'Israel - Intermed. Day 4 - weekday - (standard)';
const D4_TABS = ['KOHEN', 'LEVI', 'SHLISHI', 'REVII'].map((k) => `${k}=NUM29:26-29:28`);
const CASES: Case[] = [
  { k: '1-vp-hachodesh-erc', f: 'b66-1-vp-hachodesh-erc.txt', style: GASTER, bytes: 79871, last: 2082, ends: 30,
    row: ["Vayakhel+P'kudei", '2026-03-14', 'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim', 'diaspora'],
    sha: '41aa224728b0121b68f6e594745d87e4b2630250de3b4c92d7ab24b1e6f115e3', tabs: ['R1=EZE45:16-46:18', 'R2=1SA20:18-20:18', 'R3=1SA20:42-20:42'] },
  { k: '2-mishpatim-shekalim-rc-seph', f: 'b66-2-mishpatim-shekalim-rc-seph.txt', style: GASTER, bytes: 64749, last: 1675, ends: 24,
    row: ['Mishpatim', '2026-02-14', 'Haftarah: Shabbat Shekalim+Rosh Chodesh: Sephardim and Chabad', 'diaspora'],
    sha: '8a78ca8163f53ae775a03eadce585e8adde2a9a14c746e4523fc4723e4039d82', tabs: ['R1=2KI11:17-12:17', 'R2=ISA66:1-66:1', 'R3=ISA66:24-66:24', 'R4=ISA66:23-66:23'] },
  { k: '3-vaeira-shabbat-rc', f: 'b66-3-vaeira-shabbat-rc.txt', style: CM, bytes: 62670, last: 1617, ends: 25,
    row: ["Va'eira", '2027-01-09', 'Haftarah: Shabbat Rosh Chodesh', 'diaspora'],
    sha: '7b6ac7fb052665e70cc6970dd91fb05c1b3d2f404ce47f6f56eee1451143c34f', tabs: ['R1=ISA66:1-66:24', 'R2=ISA66:23-66:23'] },
  { k: '4-sukkot-isr-d4-standard', f: 'b66-4-sukkot-isr-d4-standard.txt', style: IDELSOHN, bytes: 19158, last: 495, ends: 12, row: SUKKOT(D4),
    sha: 'f1b1b7c45852d89176f3fea2d46b1de1af4158f9545f0227a4a87e49ea440d40', tabs: D4_TABS },
  { k: '4x-sukkot-isr-d4-standard-gaster', f: 'b66-4x-sukkot-isr-d4-standard-gaster.txt', style: GASTER, bytes: 21782, last: 575, ends: 12, row: SUKKOT(D4),
    sha: '4f324b28268d5f5d27f8739881243cccd4e86b5a5dcdf5977838a25cad394335', tabs: D4_TABS },
  { k: '5-sukkot-isr-d1-chabad', f: 'b66-5-sukkot-isr-d1-chabad.txt', style: IDELSOHN, bytes: 20073, last: 518, ends: 12,
    row: SUKKOT('Israel - Intermed. Day 1 - weekday - (Chabad)'),
    sha: '7213114d8af5ac1c797c580cbe5a2f4f54cff285f39b93c301b9bb1624e3257d', tabs: ['KOHEN=NUM29:17-29:19', 'LEVI=NUM29:20-29:22', 'SHLISHI=NUM29:23-29:25', 'REVII=NUM29:17-29:19'] },
  { k: '6-ttzaveh-zachor-seph', f: 'b66-6-ttzaveh-zachor-seph.txt', style: CM, bytes: 76132, last: 1942, ends: 34,
    row: ["T'tzaveh", '2026-02-28', 'Haftarah: Shabbat Zachor: Sephardim', 'diaspora'],
    sha: '151abd5b8df9c979adbbc54277b9c6c7327a10e217f2944a4475c8fafacb2080', tabs: ['R1=1SA15:1-15:34'] },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optionOf = (c: Case) => opened(...c.row);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (c: Case, o: SedrotOption = optionOf(c), style: Style = styleOf(o, c.style), d = db) => {
  const r = readerChant(d, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const body = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const firstDiffMark = (o: string, g: string) => {
  const a = splitMarks(o).marks, b = splitMarks(g).marks;
  const i = a.findIndex((m, j) => m !== b[j]);
  return i < 0 ? -1 : markNo(b[i]);
};

describe('b66: six whole readings, one melody each (the first verify-plan batch)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: the picker line "${c.row[2]}" opens the tabs the shot shows; the style is ${c.style}`, () => {
      const o = optionOf(c);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(c.tabs);
      expect(styleOf(o, c.style).name.trim()).toBe(c.style.trim());
    });
  }
  it('positive control: the seven goldens are seven different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k}`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: a golden against a neighbour style is not byte-identical', () => {
    for (const [k, other] of [['1-vp-hachodesh-erc', CM], ['4-sukkot-isr-d4-standard', GASTER], ['6-ttzaveh-zachor-seph', 'Ashkenazic - Binder']] as const) {
      const c = caseOf(k), o = optionOf(c);
      expect(run(c, o, styleOf(o, other)) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
  });
});

describe('b66 3 and 4: which option the door opened', () => {
  it("4: the README's \"(some Chabad)\" line is not the capture: its tabs are 29:26-28 / 29:29-31 / 29:32-34 / 29:26-28 and its call parts at mark 129", () => {
    const c = caseOf('4-sukkot-isr-d4-standard'), o = opened(...SUKKOT('Israel - Intermed. Day 4 - weekday - (some Chabad)'));
    expect(tabParts(o).map((t) => t.raw)).toEqual(['NUM29:26-29:28', 'NUM29:29-29:31', 'NUM29:32-29:34', 'NUM29:26-29:28']);
    const ours = run(c, o), g = golden(c.f);
    expect(ours === g).toBe(false);
    expect(firstDiffMark(ours, g)).toBe(129);
    expect(splitMarks(ours).marks.length).toBe(splitMarks(g).marks.length); // the same count: 29:26 and 29:29 differ in one word
  });
  it("3: Noach's \"Haftarah: Shabbat Rosh Chodesh\" (the request's row, 21-Oct-2028) is our same call as Va'eira's", () => {
    const c = caseOf('3-vaeira-shabbat-rc');
    expect(run(c, opened('Noach', '2028-10-21', 'Haftarah: Shabbat Rosh Chodesh', 'diaspora'))).toBe(golden(c.f));
  });
});

describe('b66 6: 1Sa 15:14 B.:/)FZ:NF92Y (R-QAMATS-SHEWA)', () => {
  const g = golden('b66-6-ttzaveh-zachor-seph.txt');
  const byMark = new Map(splitMarks(g).marks.map((m) => [markNo(m), body(m)]));
  it('the golden reads b\'-o-z\'-nai: `B AX | JH O | ZZ AX | N \'AH Y` (marks 810-813), a vocal shewa after the qamats qatan', () => {
    expect([810, 811, 812, 813].map((n) => byMark.get(n))).toEqual(
      ['[B <0,165>AX<82,165> ]', '[JH<10,>O <326,165> ]', '[ZZ <0,196>AX<82,196> ]', "[N <0,247>'AH<489,247>-] "]);
    expect(syllabifyWord(tokenizeWord('B.:/)FZ:NF92Y')).map((s) => s.vowel)).toEqual(['AX', 'O', 'AX', 'AH']);
    // the same shewa in Ps 141:6 (ps-book5 `SH AH | M AX<82> | 'U`): the qamats is gadol there, as in every book where the word ends in -u (R-QAMATS-SHEWA-U, Q1u; qa1-1 Isa 29:18)
    expect(syllabifyWord(tokenizeWord('W:/$FM:(71W.'), { lastWordOfVerse: false, psalm: true }).map((s) => s.vowel)).toEqual(['AX', 'AH', 'AX', 'U']);
  });
  it('silent stays silent: a guttural shewa (Exo 30:18, b65-1), a dagesh after it (Gen 13:17, Mordechai), the first of two', () => {
    expect(syllabifyWord(tokenizeWord('L:/RFX:CF92H')).map((s) => s.vowel)).toEqual(['AX', 'O', 'AH']); // b65-1 `R O CH | T S 'AH`
    expect(syllabifyWord(tokenizeWord('L:/)FR:K./F73H.')).map((s) => s.vowel)).toEqual(['AX', 'O', 'AH']); // m524c `JH O R`
    expect(syllabifyWord(tokenizeWord('L:/MFR:D.:FKA80Y')).map((s) => s.vowel)).toEqual(['AX', 'O', 'O1', 'AH']); // m5-2 `M O R | DD O1`
    expect(syllabifyWord(tokenizeWord(')FZ:N/:KF74')).map((s) => s.vowel)).toEqual(['O', 'AX', 'AH']); // W4
    expect(syllabifyWord(tokenizeWord('+FR:X/:AKE71M')).map((s) => s.vowel)).toEqual(['O', 'A1', 'EH']); // a chatef next: b53-5a Deu 1:12 `T O R | CH A1`
    expect(syllabifyWord(tokenizeWord('XFK:]-MFH03')).map((s) => s.vowel)).toEqual(['O', 'AH']); // the data's silent hint
  });
  it('red: with the shewa hinted silent (B.:/)FZ:]-NF92Y, the word as we read it before) the call is one mark short from 811', () => {
    const raw = RAW.split('\n').map((l) => (l.includes('"book": "1sa", "chapter": 15, "verse": 14,') ? l.replace('B.:/)FZ:NF92Y', 'B.:/)FZ:]-NF92Y') : l)).join('\n');
    expect(raw).not.toBe(RAW);
    const c = caseOf('6-ttzaveh-zachor-seph'), o = optionOf(c), ours = run(c, o, styleOf(o, CM), parseReadings(raw));
    expect(firstDiffMark(ours, g)).toBe(810); // the upbeat before it is compressed one step less (AX<122>)
    expect(splitMarks(ours).marks.length).toBe(splitMarks(g).marks.length - 1);
  });
});
