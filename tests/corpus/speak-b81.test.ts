// THE b81 GATE (reference batch 81, 2026-12-10: tt-handoff/shots/b81/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b81-*). Batch 2 of the greedy verify plan (docs/verify-plan.md): three whole readings, each in the
// melody its *-style.png shows. TT6 6.0.422 under Wine, Diaspora, All Readings, the default range 20-Nov.-2025..30-Dec.-2027,
// a fresh launch per capture, defaults (Accent blank), every tab ticked (*-top.png), toolbar Play from the first tab's w1
// to the end. Each reading is opened from the picker row its *-picker.png shows (rowOptions, Details = our tabs).
//   1  Vayigash 27-Dec-2025 "Shabbat afternoon (Vaychi)" (Gen 47:28-48:9 in three), Common Melody   32,210 B  marks 0..842    13 verse ends
//   2  Vayeira 31-Oct-2026 "Shabbat afternoon (Chayei Sarah)" (Gen 23:1-16 in three), Common Melody 32,893 B  marks 0..862    16
//   3  Vayakhel+P'kudei 14-Mar-2026 "Shabbat HaChodesh" (Exo 35:1-40:38 in seven, Maftir Exo 12:1-20), Moroccan (Idelsohn)
//                                                                                                   438,859 B marks 0..10934  234
// Item 3 is not the reading the plan asked for (plain V+P "Shabbat", Maftir EXO40:34-38): the only V+P row in the default
// range is 14-Mar-2026, and its list has no plain "Shabbat" (b81-3-picker.png). Plain V+P "Shabbat" is in no row of ours
// either, over the span below (combined V+P always falls on Shabbat Parah or HaChodesh), so verify-plan no longer proposes
// a reading no row in its searchable span offers (verify-plan-captured.ts reachableCands; tt-7zw8).
// Item 3 differed at one mark at the first run (7903, Exo 39:34 me'oddamim: `JH O`, ours `JH AH`): fixed by
// R-QAMATS-BATIM (syllabify.ts Q3t). Items 1 and 2 byte for byte at the first run.
// Results: docs/OBSERVED.md "reference batch 81".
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
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { QAMATS_BATIM, syllabifyWord } from '../../src/core/syllables/syllabify';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const GASTER = 'Sephardic - Moses Gaster(Spanish-Portuguese)', IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)';
const CM = 'Ashkenazic - Common Melody', LANDAU = 'Ashkenazic - Landau';
const CAPTURE_DAY = absFromIso('2026-12-10');
const VP = "Vayakhel+P'kudei";

/** The row `label` on `iso`, Diaspora, All readings, the cycle dropdown on `cycle`: its line labels and the option `text` opens. */
function lines(iso: string, label: string, cycle: Cycle = 0) {
  const c = absFromIso(iso);
  const row = pickerRows(c - 400, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c);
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

type Case = { k: string; f: string; style: string; bytes: number; last: number; ends: number; sha: string; tabs: string[];
  pick: { iso: string; label: string; text: string; rowLines: string[] } };
const CASES: Case[] = [
  { k: '1-vayigash-pm', f: 'b81-1-vayigash-pm.txt', style: CM, bytes: 32210, last: 842, ends: 13,
    sha: '005f2c195683d29a3420a635971fd5cf06896460fae81e7f78e1ae406d83affc',
    tabs: ['KOHEN=GEN47:28-47:31', 'LEVI=GEN48:1-48:3', 'SHLISHI=GEN48:4-48:9'],
    pick: { iso: '2025-12-27', label: 'Vayigash', text: 'Shabbat afternoon (Vaychi)',
      rowLines: ['Shabbat', 'Shabbat afternoon (Vaychi)', 'Weekday', 'Haftarah'] } },
  { k: '2-vayeira-pm', f: 'b81-2-vayeira-pm.txt', style: CM, bytes: 32893, last: 862, ends: 16,
    sha: 'f610a28c013eb317c6606d5bf2298ed873bda191f53b7027a2a1b5ae0072ff9e',
    tabs: ['KOHEN=GEN23:1-23:7', 'LEVI=GEN23:8-23:12', 'SHLISHI=GEN23:13-23:16'],
    pick: { iso: '2026-10-31', label: 'Vayeira', text: 'Shabbat afternoon (Chayei Sarah)',
      rowLines: ['Shabbat', 'Shabbat afternoon (Chayei Sarah)', 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim and Frankfurt a.M.'] } },
  { k: '3-vp-hachodesh', f: 'b81-3-vp-hachodesh.txt', style: IDELSOHN, bytes: 438859, last: 10934, ends: 234,
    sha: '4d87dac68f039e418760b09b7606c560e7e81fcace53bb401ed66bbf50676176',
    tabs: ['KOHEN=EXO35:1-35:29', 'LEVI=EXO35:30-37:16', 'SHLISHI=EXO37:17-37:29', 'REVII=EXO38:1-39:1', 'CHAMISHI=EXO39:2-39:21',
      'SHISHI=EXO39:22-39:43', 'SHVII=EXO40:1-40:38', 'MAFTIR=EXO12:1-12:20'],
    // the haftarah lines are cut at the list's edge in the shot: compared by their start
    pick: { iso: '2026-03-14', label: VP, text: 'Shabbat HaChodesh',
      rowLines: ['Shabbat HaChodesh', 'Shabbat afternoon (Vayikra)', 'Weekday', 'Haftarah: Shabbat HaChodesh: Most Ashkenazim',
        'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Ashkenazim', 'Haftarah: Shabbat HaChodesh: Most Sephardim (Ezekial 45:16-46:15)',
        'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Most Sephardim (', 'Haftarah: Shabbat HaChodesh: Some Sephardim and Chabad (Ezekial',
        'Haftarah: Shabbat HaChodesh+Erev Rosh Chodesh: Some Sephardim'] } },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;
const optOf = (c: Case) => line(c.pick.iso, c.pick.label, c.pick.text);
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
const shownAs = (ours: string[], shot: string[]) => ours.length === shot.length && ours.every((l, i) => l === shot[i] || l.startsWith(shot[i]));

describe('b81: three whole readings, each in its melody (batch 2 of the verify plan)', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its Details show, from a row listing the lines its picker shot shows`, () => {
      const ours = lines(c.pick.iso, c.pick.label).items.map((i) => i.label);
      expect(shownAs(ours, c.pick.rowLines), ours.join(' | ')).toBe(true);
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
  it('the rows each pick was made in, the default range from the capture day (pinned, not the clock)', () => {
    const r = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe('20-Nov.-2025..30-Dec.-2027');
    const rs = pickerRows(r.from, r.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const around = (row: string) => { const i = rs.indexOf(row); expect(i, row).toBeGreaterThan(0); return rs.slice(i - 1, i + 2); };
    expect(around('Vayigash 27-Dec-2025')).toEqual(['Mikeitz 20-Dec-2025', 'Vayigash 27-Dec-2025', 'Fast of Tevet 30-Dec-2025']);
    expect(around('Vayeira 31-Oct-2026')).toEqual(["Lech L'cha 24-Oct-2026", 'Vayeira 31-Oct-2026', 'Chayei Sarah 7-Nov-2026']);
    expect(around(`${VP} 14-Mar-2026`)).toEqual(['Ki Tissa 7-Mar-2026', `${VP} 14-Mar-2026`, 'Rosh Chodesh Nisan 19-Mar-2026']);
    // README item 3: the only V+P row in the default range
    expect(rs.filter((x) => x.startsWith(`${VP} `))).toEqual([`${VP} 14-Mar-2026`]);
  });
  it('red: a golden against a neighbour style or a neighbour line is not byte-identical', () => {
    for (const c of CASES) {
      const o = optOf(c), other = c.style === CM ? GASTER : CM, s = styleOf(o, other);
      expect(s && s.name.trim(), `${other} exists`).toBe(other);
      expect(run(c, o, s) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
    for (const k of ['1-vayigash-pm', '2-vayeira-pm']) {
      const c = caseOf(k), o = optOf(c);
      expect(run(c, o, styleOf(o, LANDAU)) === golden(c.f), `${k} vs Landau`).toBe(false);
      expect(run(c, line(c.pick.iso, c.pick.label, 'Weekday'), styleOf(o, c.style)) === golden(c.f), `${k} vs Weekday`).toBe(false);
    }
    // item 3: plain V+P "Shabbat" (the plan's call, Maftir EXO40:34-38) is not the capture
    const c3 = caseOf('3-vp-hachodesh');
    const rd = sedrot.find((x) => x.name === VP)!, idx = rd.options.findIndex((o) => o.name === 'Shabbat' && o.cycle === '0');
    const r = resolveSelection(sedrot, { reading: VP, optionIdx: idx, partKey: 'KOHEN' });
    if (!r.ok) throw new Error(r.message);
    expect(tabParts(r.option).at(-1)!.raw).toBe('EXO40:34-40:38');
    const o = run(c3, r.option, styleOf(r.option, IDELSOHN)), g = golden(c3.f);
    expect(o === g).toBe(false);
    // the same seven aliyot, then a different Maftir: the first differing mark is past Sh'vi'i's end (EXO40:38)
    const at = Number(/first differing mark: (\d+)/.exec(report(o, g))![1]);
    expect(at).toBeGreaterThan(9000);
    expect(splitMarks(o).marks.length).toBe(10025);
  });
  it('item 3: no row offers plain V+P "Shabbat", Diaspora or Israel, over two hundred years: every V+P row is Shabbat Parah or HaChodesh', () => {
    const rd = sedrot.find((x) => x.name === VP)!, plain = rd.options.findIndex((o) => o.name === 'Shabbat' && o.cycle === '0');
    for (const loc of ['diaspora', 'israel'] as const) {
      const tally = new Map<string, number>();
      for (let y = -100; y < 100; y++) {
        for (const row of pickerRows(CAPTURE_DAY + y * 365, CAPTURE_DAY + (y + 1) * 365 - 1, loc, 'all')) {
          if (row.reading !== VP) continue;
          const items = rowOptions(row, rd, loc).groups.flatMap((g) => g.items).filter((i) => !i.label.startsWith('Haftarah'));
          expect(items.some((i) => i.optionIdx === plain && !i.maftir && !i.annualMaftir), `${loc} ${row.dates}`).toBe(false);
          const k = items.map((i) => i.label).join(' | ');
          tally.set(k, (tally.get(k) ?? 0) + 1);
        }
      }
      // positive control: 120 combined rows found, in two forms
      expect(Object.fromEntries(tally), loc).toEqual({
        'Shabbat HaChodesh | Shabbat afternoon (Vayikra) | Weekday': 83, 'Shabbat Parah | Shabbat afternoon (Vayikra) | Weekday': 37 });
    }
  });
}, 600000);

// The mark the new rule decides (ours = golden after it; red with it off)
const marksAt = (s: string, ks: number[]) => { const m = splitMarks(s).marks; return ks.map((k) => m[k]); };
const off = <T>(f: () => T): T => { QAMATS_BATIM.on = false; try { return f(); } finally { QAMATS_BATIM.on = true; } };
const vowels = (w: string) => syllabifyWord(tokenizeWord(w), { lastWordOfVerse: false }).map((s) => s.vowel);
describe('b81: the rule', () => {
  const c = caseOf('3-vp-hachodesh'), ks = [7902, 7903, 7904, 7905];
  it('R-QAMATS-BATIM: Exo 39:34 HA/M:]-)FD.FMI80YM sings `JH O` (a qamats qatan before the doubled dalet)', () => {
    const g = marksAt(golden(c.f), ks);
    expect(g).toEqual(['[:index mark 7902][H <0,220>AH<326,220>M <0,220> ]', '[:index mark 7903][JH<10,>O <326,220> ]',
      '[:index mark 7904][DD<0,261>AH<489,261> ]', "[:index mark 7905][M <0,220>'IY<652,220>M <0,220> ]"]);
    expect(marksAt(run(c), ks)).toEqual(g);
    expect(vowels('HA/M:]-)FD.FMI80YM')).toEqual(['AH', 'O', 'AH', 'IY']);
  });
  it('control: batim keeps its gadol qamats (Ps 49:12 B.FT."63Y/MOW05, golden b36-1 mark 252; Exo 12:7 HAB.F74T.I80YM in this capture)', () => {
    expect(vowels('B.FT."63Y/MOW05')[0]).toBe('AH');
    expect(vowels('HA/B.FT.I71YM')).toEqual(['AH', 'AH', 'IY']);
    expect(vowels('W:/)ET-B.FT."74YNW.')[2]).toBe('AH');
  });
  it('reach: over the data, the rule changes the qamats of one word, Exo 39:34 (every other qamats before a doubled begadkefat is batim)', () => {
    const changed: string[] = [];
    let seen = 0;
    for (const v of db.verses) for (const w of v.text.split(/\s+/)) {
      if (!/F[BGDKPT]\.[AFE"IOU]/.test(w)) continue;
      seen++;
      if (vowels(w).join() !== off(() => vowels(w)).join()) changed.push(`${v.book} ${v.chapter}:${v.verse} ${w}`);
    }
    expect(seen).toBeGreaterThan(50); // positive control: the batim words were scanned
    expect(changed).toEqual(['exo 39:34 HA/M:]-)FD.FMI80YM']);
  });
  it('red: with the rule off (Q3b, every begadkefat) mark 7903 sings `JH AH`, and nothing else moves', () => {
    const o = off(() => run(c)), g = golden(c.f);
    expect(marksAt(o, [7903])).toEqual(['[:index mark 7903][JH<10,>AH<326,220> ]']);
    const om = splitMarks(o).marks, gm = splitMarks(g).marks;
    expect(om.map((m, i) => (m === gm[i] ? -1 : i)).filter((i) => i >= 0)).toEqual([7903]);
  });
});
