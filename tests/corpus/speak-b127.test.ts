// THE b127 GATE (reference batch 127, 2026-12-13: tt-handoff/shots/b127/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b127-*). The front page's last three readings. b126a (shots/b126a) showed that no picker row in
// the default, -1 year or +1 year range offers these three catalogue lines, in either location, so the reference played each
// as a Custom reading of TYPE Haftarah with the line's own slots. TT6 6.0.422 under Wine, Diaspora, a fresh launch per
// capture, Readings > Custom readings, the slots set with the Edit dialog, no name, not saved (b127-N-dialog0.png before,
// b127-N-dialog.png after Set), Open, "Ashkenazic - Common Melody" (b127-N-style.png), every tab ticked
// (b127-N-opened.png), toolbar Play from w1, one speak call:
//   1  Reading 1 = 1KI7:13-7:26                                  38,021 B  marks 0..997   = Vayakhel "Sephardim and Chabad"
//   2  Reading 1 = JER7:21-8:3, Reading 2 = JER9:22-9:23 (2 tabs) 50,828 B  marks 0..1310  = Tzav "Haftarah"
//   3  Reading 1 = 1KI18:46-19:21                                59,753 B  marks 0..1537  = Pinchas "Before 17th of Tammuz"
// Each capture is gated as the custom reading it is, AND our call for the catalogue line is asserted equal to it: that
// is what lets the validation index lay the capture over the catalogue reading and verify it by capture.
// b127b (shots/b127b, picker only, same day): the original DOES offer all three lines, further out than b126a looked:
// Tzav 19-Mar-2022 (Diaspora, -4 years), Pinchas 16-Jul-2022 (In Israel, -4 years; the Fast of Tammuz is the next day)
// and Vayakhel 3-Mar-2035 (Diaspora, +8 years), the rows our model predicted; pinned below from capture day 2026-12-13
// (shots/b127b/D-m4-tzav-2022.png, shots/b127b/I-m4-pinchas-2022.png, shots/b127b/D-p8-vayakhel-2035.png).
// Results: docs/OBSERVED.md "reference batch 127".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType, typeLabel } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { customCatalog, openedName } from '../../src/core/custom/custom';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { encodeReadingId } from '../../src/mobile/profile';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import type { Locale } from '../../src/core/calendar/parsha';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', CHABAD = 'Ashkenazic - Chabad';

/** The classic Custom readings form's Open, unnamed, type Haftarah, the slots given (b127-N-dialog.png). */
const custom = (slots: Record<string, string>): SedrotOption =>
  customCatalog([openedName({ name: '', type: 'haftarah', slots })], db)[0].options[0];
/** The catalogue line `name` of reading `row`, opened as the app opens it (its first tab). */
function catalogue(row: string, name: string): { id: string; option: SedrotOption } {
  const r = sedrot.find((x) => x.name === row)!;
  const optionIdx = r.options.findIndex((o) => o.name === name);
  if (optionIdx < 0) throw new Error(`no line ${row} / ${name}`);
  const s = resolveSelection(sedrot, { reading: row, optionIdx, partKey: tabParts(r.options[optionIdx])[0].key });
  if (!s.ok) throw new Error(s.message);
  return { id: encodeReadingId({ kind: 'catalog', reading: row, optionIdx }), option: s.option };
}
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const play = (o: SedrotOption, style: Style = styleOf(o, CM)) => {
  const t = auxType(o), aux = t ? chosenStyle(styles, t, style.name)! : null;
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

type Case = { k: string; f: string; bytes: number; last: number; ends: number; sha: string; slots: Record<string, string>;
  row: string; line: string; id: string;
  /** another line of the same row, of the same kind, to sing instead */ neighbour: string };
const CASES: Case[] = [
  { k: '1-custom-1ki7-vayakhel-sephardim-chabad', f: 'b127-1-custom-1ki7-vayakhel-sephardim-chabad.txt', bytes: 38021, last: 997, ends: 14,
    sha: '909f00d3522b4cfe87edf3474e38f2d388564784e352ba126339f6d14e3da7c0', slots: { R1: '1KI7:13-7:26' },
    row: 'Vayakhel', line: 'Sephardim and Chabad', id: 'Vayakhel~24', neighbour: 'Most Ashkenzim' },
  { k: '2-custom-jer7-jer9-tzav-haftarah', f: 'b127-2-custom-jer7-jer9-tzav-haftarah.txt', bytes: 50828, last: 1310, ends: 19,
    sha: '9692f81981cf3730dda51ae13aa06a47b4f5c6043f46f576a48b2fd5dc654386', slots: { R1: 'JER7:21-8:3', R2: 'JER9:22-9:23' },
    row: 'Tzav', line: 'Haftarah', id: 'Tzav~10', neighbour: 'Haftarah: Chabad' },
  { k: '3-custom-1ki18-pinchas-before-17-tammuz', f: 'b127-3-custom-1ki18-pinchas-before-17-tammuz.txt', bytes: 59753, last: 1537, ends: 22,
    sha: '729759fdbc4765ceb76e0aa17d044ab6557db62535a61de60fb7c8ee800eb5de', slots: { R1: '1KI18:46-19:21' },
    row: 'Pinchas', line: 'Before 17th of Tammuz', id: 'Pinchas~11', neighbour: 'After 17th of Tammuz' },
];
const caseOf = (k: string) => CASES.find((c) => c.k === k)!;

describe('b127: the front page\'s last three readings, as custom Haftarah readings in Common Melody', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends)`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(verseEnds(g)).toBe(c.ends);
    });
    it(`positive control: ${c.k} opens the tabs its dialog shot shows, and the catalogue line ${c.id} has those same tabs`, () => {
      const o = custom(c.slots), want = Object.entries(c.slots).map(([k, v]) => `${k}=${v}`);
      expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(want);
      expect(typeLabel(styleType(o.type))).toBe('Haftarah');
      expect(styleOf(o, CM).name.trim()).toBe(CM);
      const cat = catalogue(c.row, c.line);
      expect(cat.id).toBe(c.id);
      expect(tabParts(cat.option).map((t) => `${t.key}=${t.raw}`)).toEqual(want);
      expect(styleType(cat.option.type)).toBe(styleType(o.type));
    });
    it(`BYTE GATE: ${c.k}`, () => {
      const o = play(custom(c.slots)), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
    it(`CATALOGUE GATE: ${c.id} ${c.row} "${c.line}" (our call for the catalogue line) is the golden, byte for byte`, () => {
      const cat = play(catalogue(c.row, c.line).option), g = golden(c.f);
      expect(report(cat, g)).toBe('byte-identical');
      expect(cat).toBe(play(custom(c.slots)));
    });
  }
  it('positive control: the three goldens are three different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(CASES.length);
  });
  it('red: another melody, a neighbour line of the same row, and a one-byte change are not byte-identical', () => {
    for (const c of CASES) {
      const g = golden(c.f), cat = catalogue(c.row, c.line).option;
      for (const other of [SPIRO, CHABAD]) {
        const s = styleOf(cat, other);
        expect(s.name.trim(), c.k).toBe(other);
        expect(play(cat, s) === g, `${c.k} in ${other}`).toBe(false);
      }
      const n = catalogue(c.row, c.neighbour).option;
      expect(play(n) === g, `${c.k} vs ${c.neighbour}`).toBe(false);
      const call = play(cat), at = Math.floor(call.length / 2), flipped = call.slice(0, at) + (call[at] === 'A' ? 'B' : 'A') + call.slice(at + 1);
      expect(report(call, g)).toBe('byte-identical');
      expect(report(flipped, g)).not.toBe('byte-identical');
    }
  });
  it('red: Tzav with Reading 2 left out (JER7:21-8:3 alone) is not the golden, and stops where the golden goes on', () => {
    const c = caseOf('2-custom-jer7-jer9-tzav-haftarah'), g = golden(c.f), r1 = play(custom({ R1: c.slots.R1 }));
    expect(r1 === g).toBe(false);
    expect(splitMarks(r1).marks.length).toBeLessThan(splitMarks(g).marks.length);
  });
  it('red: a slot off by one verse is not the golden (1KI7:13-7:25, 1KI18:46-19:20)', () => {
    expect(play(custom({ R1: '1KI7:13-7:25' })) === golden(caseOf('1-custom-1ki7-vayakhel-sephardim-chabad').f)).toBe(false);
    expect(play(custom({ R1: '1KI18:46-19:20' })) === golden(caseOf('3-custom-1ki18-pinchas-before-17-tammuz').f)).toBe(false);
  });
  // b127b: the rows that offer the three lines, past ±1 year (the year buttons, from capture day 2026-12-13)
  const FAR: { k: string; loc: Locale; offset: number; range: string; iso: string; label: string; shown: string[][]; around: string[]; at: number; line: string }[] = [
    { k: '2-custom-jer7-jer9-tzav-haftarah', loc: 'diaspora', offset: -4, range: '11-Dec.-2021..20-Jan.-2024', iso: '2022-03-19', label: 'Tzav',
      shown: [['Torah readings (Tzav)', 'Shabbat', "Shabbat afternoon (Sh'mini)", 'Weekday'], ['Haftarah readings (Tzav)', 'Haftarah', 'Haftarah: Chabad']],
      around: ['Vayikra 12-Mar-2022', 'Fast of Esther 16-Mar-2022', 'Purim 17-Mar-2022', 'Tzav 19-Mar-2022', "Sh'mini 26-Mar-2022"], at: 3, line: 'Haftarah' },
    { k: '3-custom-1ki18-pinchas-before-17-tammuz', loc: 'israel', offset: -4, range: '11-Dec.-2021..20-Jan.-2024', iso: '2022-07-16', label: 'Pinchas',
      shown: [['Torah readings (Pinchas)', 'Shabbat', 'Shabbat afternoon (Mattot)', 'Weekday'], ['Haftarah readings (Pinchas)', 'Haftarah: Before 17th of Tammuz']],
      around: ['Pinchas 16-Jul-2022', 'Fast of Tammuz 17-Jul-2022', 'Mattot 23-Jul-2022', 'Rosh Chodesh Av 29-Jul-2022', 'Masei 30-Jul-2022'], at: 0,
      line: 'Haftarah: Before 17th of Tammuz' },
    { k: '1-custom-1ki7-vayakhel-sephardim-chabad', loc: 'diaspora', offset: 8, range: '26-Nov.-2033..5-Jan.-2036', iso: '2035-03-03', label: 'Vayakhel',
      shown: [['Torah readings (Vayakhel)', 'Shabbat', "Shabbat afternoon (P'kudei)", 'Weekday'],
        ['Haftarah readings (Vayakhel)', 'Haftarah: Most Ashkenzim', 'Haftarah: Sephardim and Chabad']],
      around: ['Ki Tissa 24-Feb-2035', 'Vayakhel 3-Mar-2035', "P'kudei 10-Mar-2035", 'Rosh Chodesh Adar II 11-Mar-2035/12-Mar-2035'], at: 1,
      line: 'Haftarah: Sephardim and Chabad' },
  ];
  for (const f of FAR) {
    it(`b127b: ${f.label} ${f.iso} (${f.loc}, ${f.offset > 0 ? '+' : ''}${f.offset} years: ${f.range}) lists the lines its shot shows, and its line opens the gated reading`, () => {
      const r = pickerRange(absFromIso('2026-12-13'), f.offset);
      expect(`${rangeLabel(r.from)}..${rangeLabel(r.to)}`).toBe(f.range);
      const rows = pickerRows(r.from, r.to, f.loc, 'all'), rs = rows.map((x) => `${x.label} ${x.dates}`), i = rs.indexOf(f.around[f.at]);
      expect(i, f.k).toBeGreaterThanOrEqual(f.at);
      expect(rs.slice(i - f.at, i - f.at + f.around.length)).toEqual(f.around);
      const row = rows.find((x) => x.label === f.label && x.abs === absFromIso(f.iso))!, reading = sedrot.find((x) => x.name === row.reading)!;
      const groups = rowOptions(row, reading, f.loc, { cycle: 0, annualMaftir: false }).groups;
      expect(groups.map((g) => [g.title, ...g.items.map((it) => it.label)])).toEqual(f.shown);
      const it = groups.flatMap((g) => g.items).find((x) => x.label === f.line)!, s = resolveSelection(sedrot, openTarget(reading, it)!);
      if (!s.ok) throw new Error(s.message);
      expect(play(s.option)).toBe(golden(caseOf(f.k).f));
    });
  }
  it('red (b126a): none of the three lines is offered on any row of the default or ±1 year ranges, in either location', () => {
    const seen = new Set<string>();
    for (const loc of ['diaspora', 'israel'] as Locale[]) for (const off of [-1, 0, 1]) {
      const r = pickerRange(absFromIso('2026-12-13'), off);
      for (const row of pickerRows(r.from, r.to, loc, 'all')) {
        if (!['Vayakhel', 'Tzav', 'Pinchas'].includes(row.label)) continue;
        seen.add(`${loc} ${row.label} ${row.dates}`);
        const reading = sedrot.find((x) => x.name === row.reading)!;
        const labels = rowOptions(row, reading, loc, { cycle: 0, annualMaftir: false }).groups.flatMap((g) => g.items.map((i) => i.label));
        for (const bad of ['Haftarah: Sephardim and Chabad', 'Haftarah', 'Haftarah: Before 17th of Tammuz'])
          expect(labels, `${loc} ${off} ${row.label} ${row.dates}`).not.toContain(bad);
      }
    }
    // positive control: the rows b126a surveyed were all looked at (Vayakhel 2025, 2027; Tzav 2025-2028; Pinchas 2025-2028)
    for (const loc of ['diaspora', 'israel']) for (const r of ['Vayakhel 22-Mar-2025', 'Vayakhel 6-Mar-2027', 'Tzav 12-Apr-2025', 'Tzav 28-Mar-2026',
      'Tzav 27-Mar-2027', 'Tzav 8-Apr-2028', 'Pinchas 19-Jul-2025', 'Pinchas 4-Jul-2026', 'Pinchas 24-Jul-2027', 'Pinchas 15-Jul-2028']) expect(seen).toContain(`${loc} ${r}`);
  });
}, 600000);
