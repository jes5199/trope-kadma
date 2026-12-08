// THE RANGE-PLAY GATE (tt-1j8). Every speak() string the original sent for a partial play, a range, a hotkey or a
// double-click (reference msg 50613, speak/m553/, copied to tests/fixtures/golden/m553-*.txt with the reference's SHA256SUMS),
// against what OUR play path sends for the same gesture, BYTE FOR BYTE. The path is the app's: the hotkey dispatch
// (readerPlay.ts hotkey → requestFor) or the menu item, the selection (clickSel), the span (playSpan, with the tab's
// trope groups from tabGroups), then readerChant (App.onPlay calls it) with the default prefs.
// Setup of the captures: B'reisheet, Shabbat, every tab ticked, fresh launch, baseline prefs, Rishon shown.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { firstDiff } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, partRows } from '../../src/ui/store';
import { clickSel, hotkey, playSpan, readerChant, requestFor, tabGroups, type PlayRequest, type RangeSel } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const option = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'reisheet")!.options[0];
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const style = chosenStyle(styles, 'Torah', undefined)!;
const rishon = partRows(option.parts[0], db);
const rows = 'rows' in rishon ? rishon.rows : [];
const groups = tabGroups(rows, 'gen');

const key = (w: number) => `0.${w}`; // Gen 1:1 word w: 0 b'reishit, 1 bara, 2 elohim, 3 et, 4 ha-shamayim
const one = (w: number): RangeSel => clickSel(null, key(w), false);
/** click `a`, then Shift+click `b` */
const range = (a: number, b: number): RangeSel => clickSel(one(a), key(b), true);
const F = (k: string) => requestFor(hotkey({ key: k, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false }, { tag: 'BODY', editable: false }, false)!)!;

type Case = { file: string; req: PlayRequest; sel: RangeSel | null; marks: [number, number]; repeat?: boolean; what: string };
const CASES: Case[] = [
  { file: 'm553-menu-aliyah.txt', req: { kind: 'mode', mode: 'aliyah' }, sel: one(0), marks: [0, 1830], what: 'menu: Play to end of Aliyah, b\'reishit' },
  { file: 'm553-menu-verse.txt', req: { kind: 'mode', mode: 'verse' }, sel: one(0), marks: [0, 23], what: 'menu: Play to end of Verse' },
  { file: 'm553-menu-group.txt', req: { kind: 'mode', mode: 'group' }, sel: one(0), marks: [0, 9], what: 'menu: Play to end of Trope Group' },
  { file: 'm553-menu-word.txt', req: { kind: 'mode', mode: 'word' }, sel: one(0), marks: [0, 3], what: 'menu: Play selected Word' },
  { file: 'm553-f4-rishon.txt', req: F('F4'), sel: one(0), marks: [0, 9], what: 'F4 (= to end of Trope Group)' },
  { file: 'm553-f3-repeat.txt', req: F('F3'), sel: one(0), marks: [0, 9], repeat: true, what: 'F3, one word: its trope group, repeated' },
  { file: 'm553-f3-range2.txt', req: F('F3'), sel: range(1, 4), marks: [5, 16], repeat: true, what: 'F3, range bara…ha-shamayim, repeated' },
  { file: 'm553-f5-range.txt', req: F('F5'), sel: range(1, 4), marks: [5, 16], what: 'F5, range: once' },
  { file: 'm553-play-range.txt', req: { kind: 'play' }, sel: range(4, 1), marks: [5, 16], what: 'toolbar Play, range made backwards' },
  { file: 'm553-space-afterF2.txt', req: F(' '), sel: range(1, 4), marks: [5, 16], what: 'Space, range' },
  { file: 'm553-f5-single.txt', req: F('F5'), sel: one(1), marks: [5, 7831], what: 'F5, one word: to the end of every ticked tab' },
  { file: 'm553-space-fresh.txt', req: F(' '), sel: one(1), marks: [5, 7831], what: 'Space, one word' },
  { file: 'm553-dbl-hebrew.txt', req: { kind: 'dbl', key: key(2) }, sel: one(2), marks: [7, 9], what: 'double-click elohim (Hebrew)' },
  { file: 'm553-dbl-score.txt', req: { kind: 'dbl', key: key(1) }, sel: one(1), marks: [5, 6], what: 'double-click a lyric of bara (score)' },
];

const ours = (c: Pick<Case, 'req' | 'sel'>, prefs = DEFAULT_PREFS) => {
  const sp = playSpan(c.req, c.sel, groups, rows.length);
  const r = readerChant(db, option, 'KOHEN', {}, sp, style, prefs);
  if ('error' in r) throw new Error(r.error);
  return { ...r.chant, repeat: sp.repeat };
};

it('positive control: the copies are the door\'s bytes (SHA256SUMS), every m553 string is gated, Rishon is Gen 1:1–2:3', () => {
  const sums = golden('m553-SHA256SUMS').trim().split('\n').map((l) => l.split(/\s+/) as [string, string]);
  expect(sums.length).toBe(28);
  for (const [h, f] of sums) expect(createHash('sha256').update(fs.readFileSync(path.join(evidenceDir, `${f}`))).digest('hex'), f).toBe(h);
  const txts = sums.map(([, f]) => f).filter((f) => f.endsWith('.txt')).sort();
  expect([...new Set(CASES.map((c) => c.file))].sort()).toEqual(txts);
  expect(rows.length).toBe(34);
  expect(rows[0].text.split(' ').slice(0, 5).length).toBe(5);
  expect(style.name).toBe('Ashkenazic - Common Melody');
});

describe('GATE: partial plays, byte for byte', () => {
  for (const c of CASES) it(`${c.file}: ${c.what} → marks ${c.marks[0]}–${c.marks[1]}`, () => {
    const g = golden(c.file);
    const o = ours(c);
    expect(firstDiff(o.text, g)?.report ?? null).toBeNull();
    expect(o.text === g).toBe(true);
    expect(o.text.length).toBe(Buffer.byteLength(g, 'utf8'));
    expect([o.first, o.last]).toEqual(c.marks);
    expect(o.repeat).toBe(!!c.repeat);
    // the highlight's map holds exactly the sung marks, by their absolute numbers
    expect([...o.marks.keys()][0]).toBe(c.marks[0]);
    expect(o.marks.size).toBe(c.marks[1] - c.marks[0] + 1);
  });
});

it('the .times files: one call per pass; F3 repeats (10 and 3 passes of the same string), the others are one call', () => {
  const times = (f: string) => golden(f).trim().split('\n').map((l) => l.split(' ').map(Number));
  const t = times('m553-f3-repeat.times');
  expect(t.length).toBe(10);
  expect(t.every((x) => x[2] === 542)).toBe(true);
  expect(times('m553-f3-range2.times').every((x) => x[2] === 626)).toBe(true);
  for (const c of CASES.filter((x) => !x.repeat)) expect(times(c.file.replace('.txt', '.times')).length, c.file).toBe(1);
});

describe('the gate goes red (each string against a near miss)', () => {
  // A gesture one word off, or the span rule changed, must not match. One per capture.
  const MISS: Record<string, Pick<Case, 'req' | 'sel'>> = {
    'm553-menu-aliyah.txt': { req: { kind: 'mode', mode: 'aliyah' }, sel: one(1) },
    'm553-menu-verse.txt': { req: { kind: 'mode', mode: 'verse' }, sel: one(1) },
    'm553-menu-group.txt': { req: { kind: 'mode', mode: 'group' }, sel: one(1) },
    'm553-menu-word.txt': { req: { kind: 'mode', mode: 'word' }, sel: one(1) },
    'm553-f4-rishon.txt': { req: { kind: 'mode', mode: 'aliyah' }, sel: one(0) }, // F4 as the guide says (to end of aliyah)
    'm553-f3-repeat.txt': { req: { kind: 'mode', mode: 'verse' }, sel: one(0) },
    'm553-f3-range2.txt': { req: F('F3'), sel: range(1, 3) },
    'm553-f5-range.txt': { req: F('F5'), sel: one(1) }, // the range dropped: to the end
    'm553-play-range.txt': { req: { kind: 'play' }, sel: range(1, 5) },
    'm553-space-afterF2.txt': { req: F(' '), sel: range(2, 4) },
    'm553-f5-single.txt': { req: F('F5'), sel: one(2) },
    'm553-space-fresh.txt': { req: F(' '), sel: null }, // nothing selected: the whole call
    'm553-dbl-hebrew.txt': { req: { kind: 'dbl', key: key(1) }, sel: one(1) },
    'm553-dbl-score.txt': { req: { kind: 'dbl', key: key(0) }, sel: one(0) },
  };
  for (const c of CASES) it(`red: ${c.file}`, () => {
    const d = firstDiff(ours(MISS[c.file]).text, golden(c.file));
    expect(d).not.toBeNull();
    console.log(`red ${c.file}: ${d!.report.split('\n')[0]}`);
  });
  it('red: the trailing rest kept (marks 0–10 for the group) is not the capture', () => {
    const o = ours({ req: { kind: 'mode', mode: 'group' }, sel: one(0) });
    const withRest = o.text.replace('  [JH]', '[:index mark 10][JH<652,>-]  [JH]');
    expect(firstDiff(withRest, golden('m553-menu-group.txt'))).not.toBeNull();
  });
});

// The MIDI batch (reference msg 50648, tt-handoff/midi/, SHA256SUMS; docs/OBSERVED.md 2026-12-04 "the instrument's MIDI"): the
// same F4 on b'reishit (B'reisheet, Common Melody) at Pitch "+12 tones" (s1.markers F-F4-pitch12-speech), copied to
// tests/fixtures/golden/midi-speak-F4-pitch12.txt. Its Pitch 0 twin speak-F4-pitch0.txt is m553-f4-rishon's bytes (sha
// c017ee5b…). The instrument was ticked (it does not touch the string: m428-sing-off-instr-on). Ungated until 2026-12-07.
describe('GATE midi: F4 at Pitch +12 tones (speak-F4-pitch12.txt)', () => {
  const F4 = { req: F('F4'), sel: one(0) };
  const g = () => golden('midi-speak-F4-pitch12.txt');
  it('positive control: the door\'s bytes; the shape of m553-f4-rishon (its Pitch 0 twin) with every pitch changed', () => {
    expect([createHash('sha256').update(g()).digest('hex'), Buffer.byteLength(g())]).toEqual(['a83600189401ae37254e7be7828627dd9f814e876f00278150aa786d4ded41b4', 542]);
    const p0 = golden('m553-f4-rishon.txt');
    expect(createHash('sha256').update(p0).digest('hex')).toBe('c017ee5b27f08f52d00f56eb79770452718f1187f36d4d841616e9b0847eff68');
    const shape = (t: string) => t.replace(/<(\d+),\d+>/g, '<$1,>');
    expect(shape(g())).toBe(shape(p0));
    const hz = (t: string) => [...t.matchAll(/<\d+,(\d+)>/g)].map((m) => Number(m[1]));
    expect(hz(g()).length).toBe(hz(p0).length);
    expect(hz(g()).every((x, i) => x !== hz(p0)[i])).toBe(true);
  });
  it('BYTE GATE: F4 on b\'reishit with Pitch "+12 tones" → marks 0–9, byte for byte', () => {
    const o = ours(F4, { ...DEFAULT_PREFS, pitch: '+12 tones' });
    expect(firstDiff(o.text, g())?.report ?? null).toBeNull();
    expect(o.text === g()).toBe(true);
    expect([o.first, o.last]).toEqual([0, 9]);
  });
  it('red: Pitch "+11 tones", or none, is not the capture', () => {
    for (const pitch of ['+11 tones', '']) expect(firstDiff(ours(F4, { ...DEFAULT_PREFS, pitch }).text, g()), pitch).not.toBeNull();
  });
});
