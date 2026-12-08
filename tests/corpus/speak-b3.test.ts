// THE b3 GATES (bead tt-0h6, reference msg 50835: speak strings $TT_HANDOFF/speak/b3/, shots shots/b3/, both with
// SHA256SUMS; copies in tests/fixtures/golden/b3-*.txt, sha256 pinned below). Vayishlach 6-Dec-2025 "Shabbat", Common
// melody, Diaspora, annual cycle, baseline prefs, every tab ticked. Every call goes through the app's Play path
// (readerChant, src/ui/readerPlay.ts), BYTE FOR BYTE.
// Chamishi is GEN33:21-35:11 in sedrot.xml, but Gen 33 has 20 verses. The original keeps the label "Gen. 33:21-35:11"
// (0-picker.png, 2-chamishi-tab.png) and reads 34:1-35:11: the tab opens on GEN 34:1 (MAPACH). Ours: clampRange
// (src/core/catalog/range.ts): a start past its chapter's last verse means the next chapter's first.
//   b3-chamishi-to-end-of-aliyah.txt: "Play to end of Aliyah" from Chamishi's first word (34:1), marks 2811–5187;
//   b3-rvii-to-end-of-aliyah.txt: the same from R'vi'i's first word (33:6), marks 2034–2809: it does not run into Chamishi;
//   b3-vayishlach-chamishi.txt / -rvii.txt: toolbar Play on the tab, nothing selected, to the end of the call (36:43,
//   mark 8084).
import { createHash } from 'node:crypto';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { openTarget, pickerRange, pickerRows, rowOptions } from '../../src/core/calendar/picker';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { DEFAULT_PREFS, partRows, resolveSelection, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, type PlaySpan } from '../../src/ui/readerPlay';
import { rangeLabel } from '../../src/ui/AliyahTabs';
import { firstDiff } from '../../src/core/speak/golden';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const byName = new Map<string, SedrotReading>(catalog.map((r) => [r.name, r]));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const { from, to } = pickerRange(absFromIso('2026-12-04'), 0);
const rows = pickerRows(from, to, 'diaspora', 'all');

const r = rows.find((x) => x.label === 'Vayishlach' && x.dates === '6-Dec-2025')!;
const o = rowOptions(r, byName.get(r.reading)!, 'diaspora');
const item = o.groups[o.preselected[0]].items[o.preselected[1]];
const res = resolveSelection(catalog, openTarget(o.reading, item)!);
if (!res.ok) throw new Error(res.message);
const option = res.option;
const style = chosenStyle(styles, styleType(option.type), undefined)!;

type Case = { file: string; sha: string; tab: string; mode: 'play' | 'aliyah'; first: number; last: number; refs: [string, string] };
const CASES: Case[] = [
  { file: 'b3-chamishi-to-end-of-aliyah.txt', sha: '33c10ca5f205070ae04b8701fb9856e2f0bb9ed968de041799a13dac128d9e5e',
    tab: 'CHAMISHI', mode: 'aliyah', first: 2811, last: 5187, refs: ['34:1', '35:11'] },
  { file: 'b3-rvii-to-end-of-aliyah.txt', sha: 'fc15c4141ba96bc9c29ecd9578bb72ef638144da48a03b29ca95ec2cc85bba42',
    tab: 'REVII', mode: 'aliyah', first: 2034, last: 2809, refs: ['33:6', '33:20'] },
  { file: 'b3-vayishlach-chamishi.txt', sha: 'e9018fe8dd56e3735563ae271fbe942c36e70faaf64698b9b1e3ac19198a424d',
    tab: 'CHAMISHI', mode: 'play', first: 2811, last: 8084, refs: ['34:1', '36:43'] },
  { file: 'b3-vayishlach-rvii.txt', sha: 'bdf457dac10f9eb779c0ed9a924b3db65a2b8ec988652cbc746adb805ee83e0d',
    tab: 'REVII', mode: 'play', first: 2034, last: 8084, refs: ['33:6', '36:43'] },
];

function spanOf(c: Case): PlaySpan {
  if (c.mode === 'play') return { start: null, end: null, repeat: false };
  const t = tabParts(option).find((x) => x.key === c.tab)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  return playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: w.order[0], focus: w.order[0] }, w.groups, l.nMain);
}
function play(c: Case) {
  const x = readerChant(db, option, c.tab, {}, spanOf(c), style, DEFAULT_PREFS);
  if ('error' in x) throw new Error(x.error);
  return x.chant;
}
const marksOf = (s: string) => [...s.matchAll(/\[:index mark (\d+)\]/g)].map((m) => Number(m[1]));

it('positive control: the copies are the door\'s files; each covers the marks it claims; the line, tabs and labels are the shots\'', () => {
  for (const c of CASES) {
    const g = readEvidence(c.file);
    expect(createHash('sha256').update(g).digest('hex'), c.file).toBe(c.sha);
    const m = marksOf(g);
    expect([m[0], m.at(-1), m.length], c.file).toEqual([c.first, c.last, c.last - c.first + 1]);
  }
  expect(item.label).toBe('Shabbat');
  expect(style.name).toBe('Ashkenazic - Common Melody');
  const tabs = tabParts(option);
  const ch = tabs.find((t) => t.key === 'CHAMISHI')!;
  // the label keeps the data's text (0-picker.png details, 2-chamishi-tab.png tab row)
  expect(ch.raw).toBe('GEN33:21-35:11');
  expect(rangeLabel(ch.range)).toBe('Gen. 33:21-35:11');
  expect(tabs.find((t) => t.key === 'REVII')!.raw).toBe('GEN33:6-33:20');
});

it('the Chamishi tab reads 34:1-35:11: its rows, the tab view and Play agree (2-chamishi-tab.png: opens on GEN 34:1)', () => {
  const ch = tabParts(option).find((t) => t.key === 'CHAMISHI')!;
  const a = partRows(ch, db), b = tabRows(ch, db);
  if ('error' in a || 'error' in b) throw new Error('Chamishi does not expand');
  const ref = (x: { chapter: number; verse: number }) => `${x.chapter}:${x.verse}`;
  expect([ref(a.rows[0]), ref(a.rows.at(-1)!), a.rows.length]).toEqual(['34:1', '35:11', 42]);
  expect(b.rows).toEqual(a.rows);
});

for (const c of CASES) {
  it(`GATE: ${c.file} (${c.mode === 'play' ? 'toolbar Play' : 'Play to end of Aliyah from the first word'} on ${c.tab}) byte for byte`, () => {
    const ch = play(c), golden = readEvidence(c.file);
    expect(firstDiff(ch.text, golden)?.report ?? null).toBeNull();
    expect(ch.text === golden).toBe(true);
    expect([ch.first, ch.last]).toEqual([c.first, c.last]);
  });
}

it('red: each gate fails against its neighbour (R\'vi\'i to end of Aliyah stops at 33:20, mark 2809, where the toolbar Play runs on into Chamishi)', () => {
  const [chA, rvA, chP, rvP] = CASES.map(play);
  expect(firstDiff(rvA.text, readEvidence('b3-vayishlach-rvii.txt'))).not.toBeNull();
  expect(firstDiff(rvP.text, readEvidence('b3-rvii-to-end-of-aliyah.txt'))).not.toBeNull();
  expect(firstDiff(chA.text, readEvidence('b3-vayishlach-chamishi.txt'))).not.toBeNull();
  expect(firstDiff(chP.text, readEvidence('b3-chamishi-to-end-of-aliyah.txt'))).not.toBeNull();
  expect(rvP.last).toBe(8084);
  expect(rvA.last).toBe(2809);
});
