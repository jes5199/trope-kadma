// THE b116 GATE (reference batch 116, 2026-12-12: tt-handoff/shots/b116/README.txt, SHA256SUMS verified; a copy in
// tests/fixtures/golden/b116-*). The greedy verify plan (docs/verify-plan.md): one whole reading in the melody its
// b116-1-style.png shows. TT6 6.0.422 under Wine, Diaspora, the default range (22-Nov.-2025..1-Jan.-2028), Annual, a
// fresh launch, defaults (Accent blank), every tab ticked (b116-1-top.png), toolbar Play from Rishon w1 to the end,
// opened from the row and line b116-1-picker.png shows (rowOptions, Details = our tabs), one speak call.
//   1  Pinchas 4-Jul-2026 "Shabbat" (Num 25:10-30:1 in seven, Maftir 29:35-30:1), Moroccan (Idelsohn)  296,625 B  marks 0..7447
// The pick was made on 2026-12-12 (the picker shot's range); the gate pins that capture day, not the clock.
// Results: docs/OBSERVED.md "reference batch 116".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { auxType } from '../../src/core/melody/auxMelody';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, pickerRange, rangeLabel, rowOptions, openTarget } from '../../src/core/calendar/picker';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody';

/** The row `label` on `iso`, Diaspora, All readings, Annual: its line labels. */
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

const C = {
  k: '1-pinchas-shabbat', f: 'b116-1-pinchas-shabbat.txt', style: IDELSOHN, bytes: 296625, last: 7447, ends: 174,
  sha: 'de605eb1956dd2545df6cf70448f7cec564fbd084766a5aff3e4049a96036625',
  tabs: ['KOHEN=NUM25:10-26:4', 'LEVI=NUM26:5-26:51', 'SHLISHI=NUM26:52-27:5', 'REVII=NUM27:6-27:23', 'CHAMISHI=NUM28:1-28:15',
    'SHISHI=NUM28:16-29:11', 'SHVII=NUM29:12-30:1', 'MAFTIR=NUM29:35-30:1'],
  iso: '2026-07-04', label: 'Pinchas', text: 'Shabbat',
  rowLines: ['Shabbat', 'Shabbat afternoon (Mattot)', 'Weekday', 'Haftarah: After 17th of Tammuz'],
  neighbour: 'Weekday', other: CM,
  day: '2026-12-12', range: '22-Nov.-2025..1-Jan.-2028', around: ['Fast of Tammuz 2-Jul-2026', 'Pinchas 4-Jul-2026', 'Mattot+Masei 11-Jul-2026'],
};
const optOf = () => line(C.iso, C.label, C.text);
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (o: SedrotOption = optOf(), style: Style = styleOf(o, C.style)) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS, null);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b116: Pinchas "Shabbat" whole in Moroccan (Idelsohn) (the greedy verify plan)', () => {
  it(`positive control: ${C.f} is the door's file (${C.bytes} B, marks 0–${C.last}, ${C.ends} verse ends)`, () => {
    const g = golden(C.f), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual([C.sha, C.bytes]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, C.last, C.last + 1]);
    expect(verseEnds(g)).toBe(C.ends);
  });
  it('positive control: the Pinchas row lists exactly the lines its picker shot shows, and the line opens the tabs its Details show', () => {
    expect(lines(C.iso, C.label).items.map((i) => i.label)).toEqual(C.rowLines);
    const o = optOf();
    expect(tabParts(o).map((t) => `${t.key}=${t.raw}`)).toEqual(C.tabs);
    expect(styleOf(o, C.style).name.trim()).toBe(C.style.trim());
    expect(auxType(o)).toBeNull();
  });
  it(`BYTE GATE: ${C.k}`, () => {
    const o = run(), g = golden(C.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('the range and rows the pick was made in, from its capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(absFromIso(C.day), 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe(C.range);
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const i = rs.indexOf(C.around[1]);
    expect(i).toBeGreaterThan(0);
    expect(rs.slice(i - 1, i + 2)).toEqual(C.around);
  });
  it('red: the golden against a neighbour melody or a neighbour line is not byte-identical; a one-byte change goes red', () => {
    const o = optOf(), s = styleOf(o, C.other);
    expect(s.name.trim()).toBe(C.other);
    expect(run(o, s) === golden(C.f)).toBe(false);
    const n = line(C.iso, C.label, C.neighbour);
    expect(run(n) === golden(C.f)).toBe(false);
    const call = run(), g = golden(C.f), flipped = call.slice(0, 30000) + (call[30000] === 'A' ? 'B' : 'A') + call.slice(30001);
    expect(report(call, g)).toBe('byte-identical');
    expect(report(flipped, g)).not.toBe('byte-identical');
  });
}, 600000);
