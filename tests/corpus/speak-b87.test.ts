// THE b87 GATE (reference batch 87, 2026-12-11: tt-handoff/shots/b87/README.txt, SHA256SUMS verified; copy in
// tests/fixtures/golden/b87-1-mattot-masei.txt). Batch 7 of the greedy verify plan (docs/verify-plan.md): one whole
// reading in the melody b87-1-style.png shows. TT6 6.0.422 under Wine, Diaspora, a fresh launch, defaults (Accent blank),
// every tab ticked (b87-1-top.png), toolbar Play from the first tab's w1 to the end, opened from the picker row and line
// b87-1-picker.png shows (rowOptions, Details = our tabs).
//   1  Mattot+Masei 11-Jul-2026 "Shabbat" (Num 30:2-36:13 in seven, Maftir 36:11-13), Moroccan (Idelsohn)
//                                                                                    426,213 B  marks 0..10636
// The golden is long: the test makes one call per golden (not one per tab) and compares it once.
// Results: docs/OBSERVED.md "reference batch 87".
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
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { playSpan, readerChant } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const F = 'b87-1-mattot-masei.txt';
const golden = () => fs.readFileSync(path.join(evidenceDir, F), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const IDELSOHN = 'Sephardic - Moroccan - (Idelsohn)', CM = 'Ashkenazic - Common Melody';
const CAPTURE_DAY = absFromIso('2026-12-11');
const ISO = '2026-07-11', ROW = 'Mattot+Masei';

/** The row `label` on `iso`, Diaspora, All readings, Annual: its line labels and the option `text` opens. */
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
const styleOf = (o: SedrotOption, name: string): Style => chosenStyle(styles, styleType(o.type), name)!;
/** The toolbar's Play with nothing selected on the first tab, every tab ticked: the whole call. */
const run = (o: SedrotOption, style: Style) => {
  const r = readerChant(db, o, tabParts(o)[0].key, {}, playSpan({ kind: 'play' }, null, [], 0), style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;
const TABS = ['KOHEN=NUM30:2-31:12', 'LEVI=NUM31:13-31:54', 'SHLISHI=NUM32:1-32:19', 'REVII=NUM32:20-33:49',
  'CHAMISHI=NUM33:50-34:15', 'SHISHI=NUM34:16-35:8', 'SHVII=NUM35:9-36:13', 'MAFTIR=NUM36:11-36:13'];

describe('b87: Mattot+Masei, Shabbat, whole, in Moroccan (Idelsohn) (batch 7 of the verify plan)', () => {
  const opt = line(ISO, ROW, 'Shabbat');
  let call = '';
  it(`positive control: ${F} is the door's file (426213 B, marks 0–10636, 247 verse ends)`, () => {
    const g = golden(), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g, 'latin1')]).toEqual(['a68d2cacc255f119c334c3290a6a2ac098592439c244a558efaede289a53d1c6', 426213]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, 10636, 10637]);
    expect(verseEnds(g)).toBe(247);
  });
  it('positive control: the row lists exactly the lines its picker shot shows, and Shabbat opens the tabs its Details show', () => {
    expect(lines(ISO, ROW).items.map((i) => i.label)).toEqual(
      ['Shabbat', "Shabbat afternoon (D'varim)", 'Weekday', 'Haftarah: Most Ashkenazim', 'Haftarah: Sephardim']);
    expect(tabParts(opt).map((t) => `${t.key}=${t.raw}`)).toEqual(TABS);
    expect(styleOf(opt, IDELSOHN).name.trim()).toBe(IDELSOHN.trim());
  });
  it('BYTE GATE: Mattot+Masei Shabbat in Moroccan (Idelsohn)', () => {
    call = run(opt, styleOf(opt, IDELSOHN));
    const g = golden();
    expect(firstDiff(call, g)?.report ?? 'byte-identical').toBe('byte-identical');
    expect(call === g).toBe(true);
  });
  it('the range and row the pick was made in, from the capture day (pinned, not the clock)', () => {
    const r0 = pickerRange(CAPTURE_DAY, 0);
    expect(`${rangeLabel(r0.from)}..${rangeLabel(r0.to)}`).toBe('21-Nov.-2025..31-Dec.-2027');
    const rs = pickerRows(r0.from, r0.to, 'diaspora', 'all').map((x) => `${x.label} ${x.dates}`);
    const i = rs.indexOf('Mattot+Masei 11-Jul-2026');
    expect(i).toBeGreaterThan(0);
    expect(rs.slice(i, i + 3)).toEqual(['Mattot+Masei 11-Jul-2026', 'Rosh Chodesh Av 15-Jul-2026', "D'varim 18-Jul-2026"]);
  });
  it('red: the golden against a neighbour melody or a neighbour line is not byte-identical', () => {
    const g = golden(), cm = styleOf(opt, CM);
    expect(cm && cm.name.trim(), `${CM} exists`).toBe(CM);
    expect(run(opt, cm) === g, 'vs Common Melody').toBe(false);
    expect(run(line(ISO, ROW, 'Weekday'), styleOf(opt, IDELSOHN)) === g, 'vs Weekday').toBe(false);
    // the gate's own comparison goes red on a one-byte change
    expect(call.length).toBe(g.length);
    const flipped = call.slice(0, 200000) + (call[200000] === 'A' ? 'B' : 'A') + call.slice(200001);
    expect(firstDiff(flipped, g)?.report ?? 'byte-identical').not.toBe('byte-identical');
  });
}, 600000);
