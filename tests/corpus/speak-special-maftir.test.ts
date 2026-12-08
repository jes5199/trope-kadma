// THE SPECIAL-MAFTIR GATES (reference msg 50724, bead tt-0gv). Four captures of the original app's speak() string, Common
// melody, Diaspora, annual cycle, baseline prefs, clock 4-Dec-2026, a fresh launch, the tab clicked then toolbar Play,
// BYTE FOR BYTE (copies in tests/fixtures/golden/, sha256 pinned below; originals in $TT_HANDOFF/speak/gv/
// with their SHA256SUMS, shots in $TT_HANDOFF/shots/gv/). Each reading is opened as the picker opens its
// preselected line (openTarget: the Torah option with the line's date-specific Maftir, `maftirIdx`, bead tt-nhr):
//   1. gv1-mishpatim-shekalim-maftir.txt: Mishpatim 14-Feb-2026 "Shabbat Shekalim", Play on Maftir (EXO30:11-16),
//      marks 5688–6073.
//   2. gv2-mikeitz-rc-shvii.txt: Mikeitz 20-Dec-2025 "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", Play on
//      Sh'vi'i (NUM28:9-15) through Maftir (NUM7:42-47), marks 8327–9051.
//   3. gv2-mikeitz-rc-maftir.txt: the same reading, Play on Maftir, marks 8760–9051.
//   4. gv3-tazria-shabbatrc-maftir.txt: Tazria+M'tzora 18-Apr-2026 "Shabbat Rosh Chodesh", Play on Maftir
//      (NUM28:9-15), marks 9304–9736.
// Every call goes through the app's Play path: readerChant (src/ui/readerPlay.ts), as App.onPlay.
import { createHash } from 'node:crypto';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { openTarget, pickerRange, pickerRows, rowOptions } from '../../src/core/calendar/picker';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { DEFAULT_PREFS, resolveSelection } from '../../src/ui/store';
import { readerChant } from '../../src/ui/readerPlay';
import { firstDiff } from '../../src/core/speak/golden';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(catalog.map((r) => [r.name, r]));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const { from, to } = pickerRange(absFromIso('2026-12-04'), 0);
const rows = pickerRows(from, to, 'diaspora', 'all');

type Case = { file: string; sha: string; row: string; date: string; line: string; tab: string; tabRaw: string; first: number; last: number };
const CASES: Case[] = [
  { file: 'gv1-mishpatim-shekalim-maftir.txt', sha: '2aa399268ad466c1ba7d47f1f10874af4d206ffb5e25683ece3b3480f098b9ba',
    row: 'Mishpatim', date: '14-Feb-2026', line: 'Shabbat Shekalim', tab: 'MAFTIR', tabRaw: 'EXO30:11-30:16', first: 5688, last: 6073 },
  { file: 'gv2-mikeitz-rc-shvii.txt', sha: 'd89ccf12238c9508c239b6beba78b730b446bc308996b7d828c7263980ffcd23',
    row: 'Mikeitz', date: '20-Dec-2025', line: "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", tab: 'SHVII',
    tabRaw: 'NUM28:9-28:15', first: 8327, last: 9051 },
  { file: 'gv2-mikeitz-rc-maftir.txt', sha: 'bb0c7653ae2a290b9fe187cc03d61e4a936f47ee6ea9621ebcbf2fb1238ac796',
    row: 'Mikeitz', date: '20-Dec-2025', line: "Shabbat Mikeitz+Rosh Chodesh (Shvi'i:Rosh Chodesh) Day 6", tab: 'MAFTIR',
    tabRaw: 'NUM7:42-7:47', first: 8760, last: 9051 },
  { file: 'gv3-tazria-shabbatrc-maftir.txt', sha: '50dbd9d441f0bb0b5675e5a678fd67ecab9e296ae1545dd70bb0a8066c5799bc',
    row: "Tazria+M'tzora", date: '18-Apr-2026', line: 'Shabbat Rosh Chodesh', tab: 'MAFTIR', tabRaw: 'NUM28:9-28:15', first: 9304, last: 9736 },
];

/** The picker's preselected line for the row, and what Open opens (the option with its date-specific Maftir). */
function opened(c: Case) {
  const r = rows.find((x) => x.label === c.row && x.dates === c.date);
  if (!r) throw new Error(`no row ${c.row} ${c.date}`);
  const o = rowOptions(r, byName.get(r.reading)!, 'diaspora');
  const item = o.groups[o.preselected[0]].items[o.preselected[1]];
  const sel = openTarget(o.reading, item);
  if (!sel) throw new Error('nothing to open');
  const res = resolveSelection(catalog, sel);
  if (!res.ok) throw new Error(res.message);
  return { item, sel, option: res.option };
}
/** App.onPlay: the shown tab, every tab ticked (the default), no word selected, the default style of the type. */
function play(c: Case) {
  const { option } = opened(c);
  const style = chosenStyle(styles, styleType(option.type), undefined)!;
  const r = readerChant(db, option, c.tab, {}, { start: null, end: null, repeat: false }, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
}
const marksOf = (s: string) => [...s.matchAll(/\[:index mark (\d+)\]/g)].map((m) => Number(m[1]));

it('positive control: the copies are the door\'s files; each covers the marks it claims; the picker opens the shot\'s line and tab', () => {
  for (const c of CASES) {
    const g = readEvidence(c.file);
    expect(createHash('sha256').update(g).digest('hex'), c.file).toBe(c.sha);
    const m = marksOf(g);
    expect([m[0], m.at(-1), m.length], c.file).toEqual([c.first, c.last, c.last - c.first + 1]);
    const { item, sel, option } = opened(c);
    expect(item.label, c.file).toBe(c.line);
    expect(sel.maftirIdx, c.file).toBeTypeOf('number');
    expect(tabParts(option).find((t) => t.key === c.tab)?.raw, c.file).toBe(c.tabRaw);
    expect(chosenStyle(styles, styleType(option.type), undefined)!.name, c.file).toBe('Ashkenazic - Common Melody');
  }
});

for (const c of CASES) {
  it(`GATE: ${c.file} (${c.row} ${c.date} "${c.line}", Play on ${c.tab}) byte for byte`, () => {
    const ours = play(c).text, golden = readEvidence(c.file);
    expect(firstDiff(ours, golden)?.report ?? null).toBeNull();
    expect(ours === golden).toBe(true);
  });
}

it('negative control: the plain option (its own Standard Maftir, no maftirIdx) does not pass the Shekalim gate', () => {
  const c = CASES[0];
  const { sel } = opened(c);
  const { maftirIdx: _, ...plainSel } = sel;
  const res = resolveSelection(catalog, plainSel);
  if (!res.ok) throw new Error(res.message);
  const style = chosenStyle(styles, styleType(res.option.type), undefined)!;
  const r = readerChant(db, res.option, 'MAFTIR', {}, { start: null, end: null, repeat: false }, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  expect(firstDiff(r.chant.text, readEvidence(c.file))).not.toBeNull();
});
