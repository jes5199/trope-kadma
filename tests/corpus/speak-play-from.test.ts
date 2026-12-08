// THE PLAY-FROM GATE (M4 T3/T4). What Play speaks, against the original app's own speak() strings, BYTE FOR BYTE.
// B'reisheet "Shabbat", Rishon shown, every tab ticked (one case: only Rishon ticked), 207 config, default speed:
//   - no selection → the whole 7,832-mark call (Gen 1:1–6:8 + maftir 6:5–8), dectalk-speak-breisheet-rishon-207.txt
//   - Va-yar (1:4) selected → m4-3-play-from-vayar-1_4.txt (first mark 94)
//   - ha-or (1:4) selected: the click selects the whole maqaf unit et-ha-or → m4-3-play-from-haor-1_4.txt (mark 110)
//   - e-chad (1:5) selected → m4-3-play-from-echad-1_5.txt (mark 178)
// The parts come from the app's own path (sedrot.xml tabParts → expandRange), cross-checked against the parts
// the speak-golden gate builds from the corpus.
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { CAPTURE_207, speakReading } from '../../src/core/speak/generate';
import { playCall, type PlayStart } from '../../src/core/speak/playFrom';
import { firstDiff } from '../../src/core/speak/golden';
import { playChant } from '../../src/ui/chant';
import { loadCorpus } from '../../scripts/lib/melody-golden';
import { readData, readEvidence } from '../helpers/data';

const speakLine = (f: string) => readEvidence(f).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop() as string;
const c207 = loadCorpus('dectalk-speak-breisheet-rishon-207.txt');
const style = c207.style;

const db = parseReadings(readData('readings.jsonl'));
const option = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'reisheet")!.options[0];
const tabs = tabParts(option);
const parts: ReadingRow[][] = tabs.map((p) => expandRange(p.range, db));

/** Verse 1:`v` of Rishon, word `word` (space-separated, as ReadingView and the melody events count words). */
const at = (v: number, word: number): PlayStart => ({ part: 0, verse: parts[0].findIndex((r) => r.chapter === 1 && r.verse === v), word });
const VAYAR = at(4, 0), HAOR = at(4, 2), ECHAD = at(5, 10);

const CASES = [
  { name: 'Va-yar 1:4', start: VAYAR, file: 'm4-3-play-from-vayar-1_4.txt', first: 94 },
  { name: 'et-ha-or 1:4 (ha-or clicked: the maqaf unit)', start: HAOR, file: 'm4-3-play-from-haor-1_4.txt', first: 110 },
  { name: 'e-chad 1:5', start: ECHAD, file: 'm4-3-play-from-echad-1_5.txt', first: 178 },
] as const;

it('positive control: the app parts are the 8 tabs (7 aliyot + Maftir) and equal the speak-golden gate parts', () => {
  expect(tabs.map((t) => t.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
  expect(parts.map((p) => p.length)).toEqual([34, 16, 27, 21, 4, 28, 16, 4]);
  const keys = [...new Set(c207.verses.map((v) => v.part))];
  const corpusParts = keys.map((k) => c207.verses.filter((v) => v.part === k).map((v) => v.row));
  corpusParts.push(c207.rows.filter((r) => r.chapter === 6 && r.verse >= 5 && r.verse <= 8));
  expect(parts).toEqual(corpusParts);
  for (const c of CASES) expect(speakLine(c.file).startsWith(speakLine('dectalk-speak-breisheet-rishon-207.txt').slice(0, 100))).toBe(true);
});

it('the start words are Va-yar, et-ha-or (one maqaf unit) and e-chad', () => {
  const w = (s: PlayStart) => parts[0][s.verse].text.split(' ')[s.word];
  expect([VAYAR.verse, HAOR.verse, ECHAD.verse]).toEqual([3, 3, 4]);
  expect([w(VAYAR), w(HAOR), w(ECHAD)]).toEqual(['WA/Y.A94R:)', ')ET-HF/)O73WR', ')EXF75D00']);
});

describe('GATE: Play from the selected word, byte for byte', () => {
  for (const c of CASES) it(`${c.name}: first mark ${c.first}, the whole string equals the capture`, () => {
    const p = playCall(parts, c.start, style, CAPTURE_207);
    expect(p.first).toBe(c.first);
    expect(firstDiff(p.text, speakLine(c.file))?.report ?? null).toBeNull();
    expect(p.text === speakLine(c.file)).toBe(true);
  });
});

it('GATE: only Rishon ticked, Va-yar selected → marks 94–1831, ends at 2:3 (m4-3-play-from-vayar-1_4-rishon-only.txt)', () => {
  const p = playCall(parts.slice(0, 1), VAYAR, style, CAPTURE_207);
  const golden = speakLine('m4-3-play-from-vayar-1_4-rishon-only.txt');
  expect(firstDiff(p.text, golden)?.report ?? null).toBeNull();
  expect(p.text === golden).toBe(true);
  expect(p.at).toHaveLength(1832);
  // and it is not the all-ticked string (positive control that the two captures differ)
  expect(golden === speakLine(CASES[0].file)).toBe(false);
});

it('GATE: Play with no selection on Rishon, every tab ticked = the whole 7,832-mark call, byte for byte', () => {
  const p = playCall(parts, null, style, CAPTURE_207);
  expect(p.first).toBe(0);
  expect(p.at).toHaveLength(7832);
  expect(p.text === speakLine('dectalk-speak-breisheet-rishon-207.txt')).toBe(true);
  // the same string the speak-golden gate makes
  expect(p.text).toBe(speakReading(parts.map((rows) => ({ rows, endOfAliyah: true })), style, CAPTURE_207).text);
});

it('the UI chant (playChant) speaks the same string and maps only the marks it holds', () => {
  const ch = playChant(parts, { verse: VAYAR.verse, word: VAYAR.word }, style);
  expect(ch.text === speakLine(CASES[0].file)).toBe(true);
  expect(ch.first).toBe(94);
  expect([...ch.marks.keys()][0]).toBe(94);
  expect(ch.marks.size).toBe(7832 - 94);
  expect(ch.marks.get(94)).toEqual({ part: 0, verse: VAYAR.verse, word: VAYAR.word, local: 94 });
});

describe('the gate goes red (it can fail)', () => {
  it('red (a): starting one word late (Elohim after Va-yar) → FAIL at the first mark', () => {
    const p = playCall(parts, { ...VAYAR, word: VAYAR.word + 1 }, style, CAPTURE_207);
    const d = firstDiff(p.text, speakLine(CASES[0].file));
    console.log(`red (a) gate output:\n${d?.report}`);
    expect(d?.mark).toBe(0);
  });
  it('red (b): Rishon alone (no following tabs) → FAIL: the string ends early', () => {
    const p = playCall(parts.slice(0, 1), VAYAR, style, CAPTURE_207);
    const d = firstDiff(p.text, speakLine(CASES[0].file));
    console.log(`red (b) gate output:\n${d?.report.split('\n')[0]}`);
    expect(d).not.toBeNull();
  });
  it('red (c): every tab ticked against the Rishon-only capture → FAIL at mark 1831, the last of Rishon (chunk 1737 of the string)', () => {
    const d = firstDiff(playCall(parts, VAYAR, style, CAPTURE_207).text, speakLine('m4-3-play-from-vayar-1_4-rishon-only.txt'));
    console.log(`red (c) gate output:\n${d?.report.split('\n')[0]}`);
    expect(d?.mark).toBe(1737);
  });
});
