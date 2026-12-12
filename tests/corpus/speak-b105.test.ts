// THE b105 GATE (reference batch 105, 2026-12-11: tt-handoff/shots/b105/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b105-*). The greedy verify plan (docs/verify-plan.md): three whole readings, each in the melody its
// *-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range, a fresh launch per capture, defaults (Accent
// blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1 to the end. Each reading is opened from the
// picker row and line its *-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Va'eira 17-Jan-2026 "Haftarah" (Eze 28:25-29:21), Common Melody                                   59,057 B  marks 0..1517
//   2  Pesach 2-Apr-2026 > 9-Apr-2026 "Shir HaShirim" (Song 1:1-8:14, Ch. 1 .. Ch. 8), Spiro              218,042 B  marks 0..5687
//   3  Va'eira 17-Jan-2026 "Shabbat" (Exo 6:2-9:35 in seven, Maftir 9:33-35), Moroccan (Idelsohn)         250,227 B  marks 0..6248
// Results: docs/OBSERVED.md "reference batch 105".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, defaultStyle, styleType, stylesOfType } from '../../src/core/melody/styles';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';
import { tokenizeVerse, tokenizeWord } from '../../src/core/notation/tokenize';
import { analyzeWord, bookSylCtx, syllabifyWord, QAMATS_SHEWA_W8 } from '../../src/core/syllables/syllabify';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro';
const ROSOWSKY = 'Ashkenazic - Rosowsky/JTS', VOGEL = 'Ashkenazic - Eliot Vogel';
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
  iso: string; label: string; text: string; /** the lines the shot shows */ rowLines: string[]; neighbour: string; other: string };
/** Shir HaShirim: eight tabs Ch. 1 .. Ch. 8 (*-top.png), each reading the whole book in the Details (SOS1:1-8:14) */
const TABS_SOS = ['R1', 'R1.2', 'R1.3', 'R1.4', 'R1.5', 'R1.6', 'R1.7', 'R1.8'].map((k) => `${k}=SOS1:1-8:14`);
/** the lines of the Pesach row the picker shot shows (scrolled to its end): a contiguous run ending the list */
const PESACH_SHOWN = ['Diaspora - Day 8 (Weekday)', "Shabbat afternoon (Sh'mini)", 'Haftarah: Pesach Day 1', 'Haftarah: Pesach Day 2',
  'Haftarah: Pesach Shabbat Chol HaMoed (Most congregations)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:14)',
  'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE37:1-37:17)', 'Haftarah: Pesach Shabbat Chol HaMoed (Some - EZE36:37-37:17)',
  'Haftarah: Pesach Day 7 - Diaspora', 'Haftarah: Pesach Day 8', 'Shir HaShirim'];
const CASES: Case[] = [
  { k: '1-vaeira-haf', f: 'b105-1-vaeira-haf.txt', style: CM, bytes: 59057, last: 1517, ends: 23,
    sha: '5986c8db70f01343914b0a024d28c1e1efe9a6acaab533e8f98f3dc029e3c96e', tabs: ['R1=EZE28:25-29:21'], iso: '2026-01-17', label: "Va'eira",
    text: 'Haftarah', rowLines: ['Shabbat', 'Shabbat afternoon (Bo)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: VOGEL },
  { k: '2-shirhashirim', f: 'b105-2-shirhashirim.txt', style: SPIRO, bytes: 218042, last: 5687, ends: 117,
    sha: 'f2873057985036ff2a2d490df8fe3e7421a5c78a98614c5eb6a9cb40c163d46b',
    tabs: TABS_SOS, iso: '2026-04-02', label: 'Pesach', text: 'Shir HaShirim', rowLines: PESACH_SHOWN, neighbour: 'Haftarah: Pesach Day 8', other: ROSOWSKY },
  { k: '3-vaeira-shabbat', f: 'b105-3-vaeira-shabbat.txt', style: IDELSOHN, bytes: 250227, last: 6248, ends: 124,
    sha: '1b7c25fead9dcb90bce0c489df4e0701a6ba356ed81e1f4c7f94711ded7f8708',
    tabs: ['KOHEN=EXO6:2-6:13', 'LEVI=EXO6:14-6:28', 'SHLISHI=EXO6:29-7:7', 'REVII=EXO7:8-8:6', 'CHAMISHI=EXO8:7-8:18',
      'SHISHI=EXO8:19-9:16', 'SHVII=EXO9:17-9:35', 'MAFTIR=EXO9:33-9:35'], iso: '2026-01-17', label: "Va'eira", text: 'Shabbat',
    rowLines: ['Shabbat', 'Shabbat afternoon (Bo)', 'Weekday', 'Haftarah'], neighbour: 'Weekday', other: CM },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case, text = c.text) => line(c.iso, c.label, text);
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

describe('b105: three whole readings, each in its melody (the greedy verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing exactly the lines its picker shot shows`, () => {
      // the shot cannot show a trailing space: the data's three "(Some - EZE...) " lines carry one, so the Pesach run is compared trimmed
      const all = lines(c.iso, c.label).items.map((i) => (c.k === '2-shirhashirim' ? i.label.trimEnd() : i.label));
      expect(c.k === '2-shirhashirim' ? all.slice(-c.rowLines.length) : all).toEqual(c.rowLines);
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
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('the melody list for Shir HaShirim is what the door saw: Spiro (the default), then Rosowsky/JTS', () => {
    const t = styleType(optOf(caseOf('2-shirhashirim')).type);
    expect(t).toBe('Ruth-Koheles-ShirHashirim');
    expect(stylesOfType(styles, t).map((s) => s.name)).toEqual([SPIRO, ROSOWSKY]);
    expect(defaultStyle(styles, t)).toMatchObject({ basis: 'observed', style: { name: SPIRO } });
    // red: the haftarah's list is not this one
    expect(stylesOfType(styles, styleType(optOf(caseOf('1-vaeira-haf')).type)).map((s) => s.name)).not.toEqual([SPIRO, ROSOWSKY]);
  });
  it('the range and rows each pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around("Va'eira 17-Jan-2026")).toEqual(["Sh'mot 10-Jan-2026", "Va'eira 17-Jan-2026", 'Rosh Chodesh Shevat 19-Jan-2026']);
    expect(around('Pesach 2-Apr-2026 > 9-Apr-2026')).toEqual(['Tzav 28-Mar-2026', 'Pesach 2-Apr-2026 > 9-Apr-2026', "Sh'mini 11-Apr-2026"]);
  });
  it('red: a golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), s = styleOf(o, c.other);
      expect(s.name.trim(), c.k).toBe(c.other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${c.other}`).toBe(false);
      const n = optOf(c, c.neighbour);
      expect(run(c, n, styleOf(n, c.style)) === golden(c.f), `${c.k} vs ${c.neighbour}`).toBe(false);
    }
    // the gate's own comparison goes red on a one-byte change
    const c1 = caseOf('1-vaeira-haf'), call = run(c1), g1 = golden(c1.f), flipped = call.slice(0, 3000) + (call[3000] === 'A' ? 'B' : 'A') + call.slice(3001);
    expect(report(call, g1)).toBe('byte-identical');
    expect(report(flipped, g1)).not.toBe('byte-identical');
  });
}, 600000);


// R-QAMATS-SHEWA-W8 (syllabify.ts Q1w, docs/EXCEPTIONS.md E36): the qamats before W8's vocal shewa (two identical letters)
// is qatan as Q1q's, gadol when the word ends in -u (Q1u)
describe('R-QAMATS-SHEWA-W8: Song 7:3 $FR:R/"K:03 `SH O | R AX | R \'EY CZ` (golden b105-2 mark 4395)', () => {
  const vowels = (w: string) => syllabifyWord(tokenizeWord(w)).map((x) => x.vowel);
  const withRule = <T,>(on: boolean, f: () => T): T => { QAMATS_SHEWA_W8.on = on; try { return f(); } finally { QAMATS_SHEWA_W8.on = true; } };
  it('positive control: the golden reads O at mark 4395', () => {
    expect(splitMarks(golden('b105-2-shirhashirim.txt')).marks[4395].trim()).toBe('[:index mark 4395][SH<0,207>O <326,207> ]');
  });
  it('the word: qatan with the rule, gadol (red) without it', () => {
    expect(withRule(true, () => vowels('$FR:R/"K:03'))).toEqual(['O', 'AX', 'EY']);
    expect(withRule(false, () => vowels('$FR:R/"K:03'))).toEqual(['AH', 'AX', 'EY']);
  });
  it('controls: the -u words stay gadol (Eze 28:19 $FM:M73W., Jos 6:15 SFB:B71W.), a meteg keeps it gadol (Num 31:32 B.F35Z:Z73W., Ps 6:8 (F75$:$F74H)', () => {
    expect(vowels('$FM:M73W.')[0]).toBe('AH');
    expect(vowels('SFB:B71W.')[0]).toBe('AH');
    expect(vowels('B.F35Z:Z73W.')[0]).toBe('AH');
    expect(syllabifyWord(tokenizeWord('(F75$:$F74H'), { lastWordOfVerse: false, ...bookSylCtx('psa') })[0].vowel).toBe('AH');
  });
  it('reach: every word of the data, rule on vs off: Song 7:3 and Isa 10:31 NFD:DF73H (uncaptured) alone', () => {
    const changed: string[] = [];
    for (const v of db.verses) {
      const words = tokenizeVerse(v.text);
      const lastWord = words.map((w) => w.some((x) => x.t === 'letter')).lastIndexOf(true);
      words.forEach((w, wi) => {
        const ctx = { lastWordOfVerse: wi === lastWord, ...bookSylCtx(v.book) };
        const snd = (on: boolean) => withRule(on, () => analyzeWord(w, ctx).chars.map((c) => c.sound).join('|'));
        if (snd(true) !== snd(false)) changed.push(`${v.book} ${v.chapter}:${v.verse}`);
      });
    }
    expect(changed).toEqual(['isa 10:31', 'sos 7:3']);
  });
  it('red: the byte gate goes red at mark 4395 without the rule', () => {
    const c = caseOf('2-shirhashirim'), g = golden(c.f);
    expect(withRule(false, () => report(run(c), g))).toMatch(/^first differing mark: 4395 /);
    expect(report(run(c), g)).toBe('byte-identical');
  });
}, 600000);
