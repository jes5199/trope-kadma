// THE SPEED AND VOICE-VOLUME GATE (M4 T2/T5). What Play speaks at every Speed position and every Voice volume
// position, against the original app's own speak() strings, BYTE FOR BYTE (reference msg 50425). Every capture is the full
// call for B'reisheet Shabbat, Rishon shown, every tab ticked, no selection, 207 config (= the 7,832-mark call of
// dectalk-speak-breisheet-rishon-207.txt, which is the default position of both controls):
//   - Speed 0 … 13: m4-1-speed-bars00..12.txt (bars04 = -default), -max.txt (13); -min.txt is bars00
//   - Voice volume 0 … 6: m4-2-voicevol-min, -bars1, -bars2, (3 = the default call), -bars4, -bars5, -max
//   - Instr. volume min and max: the default call, byte for byte (Instr. never enters the string)
// The tables are src/core/speak/speed.ts; derivation in docs/M4-SPEED.md.
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { CAPTURE_207, type SpeakOpts } from '../../src/core/speak/generate';
import { playCall } from '../../src/core/speak/playFrom';
import { DEFAULT_SPEED, DEFAULT_VOICE, SPEED_BPM, SPEED_RATE, VOICE_ATT, playbackOpts } from '../../src/core/speak/speed';
import { firstDiff } from '../../src/core/speak/golden';
import { playChant } from '../../src/ui/chant';
import { loadCorpus } from '../../scripts/lib/melody-golden';
import { readData, readEvidence } from '../helpers/data';

const speakLine = (f: string) => readEvidence(f).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop() as string;
const style = loadCorpus('dectalk-speak-breisheet-rishon-207.txt').style;
const db = parseReadings(readData('readings.jsonl'));
const option = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'reisheet")!.options[0];
const parts: ReadingRow[][] = tabParts(option).map((p) => expandRange(p.range, db));

const SPEED_FILES = ['00', '01', '02', '03', '04-default', '05', '06', '07', '08', '09', '10', '11', '12']
  .map((s) => `m4-1-speed-bars${s}.txt`).concat('m4-1-speed-max.txt');
const VOICE_FILES = ['m4-2-voicevol-min.txt', 'm4-2-voicevol-bars1.txt', 'm4-2-voicevol-bars2.txt',
  'dectalk-speak-breisheet-rishon-207.txt', 'm4-2-voicevol-bars4.txt', 'm4-2-voicevol-bars5.txt', 'm4-2-voicevol-max.txt'];
const DEFAULT_FILE = 'dectalk-speak-breisheet-rishon-207.txt';

const call = (o: Partial<SpeakOpts>) => playCall(parts, null, style, { ...CAPTURE_207, ...o }).text;
const at = (speed: number, voice: number) => call(playbackOpts(speed, voice));

it('positive control: 14 + 7 distinct captures, each one 7,832-mark call; min = bars00, bars04 = default', () => {
  const lines = [...SPEED_FILES, ...VOICE_FILES].map(speakLine);
  for (const l of lines) expect((l.match(/\[:index mark \d+\]/g) ?? []).length).toBe(7832);
  expect(new Set(SPEED_FILES.map(speakLine)).size).toBe(14);
  expect(new Set(VOICE_FILES.map(speakLine)).size).toBe(7);
  expect(speakLine('m4-1-speed-min.txt') === speakLine(SPEED_FILES[0])).toBe(true);
  expect(speakLine(SPEED_FILES[DEFAULT_SPEED]) === speakLine(DEFAULT_FILE)).toBe(true);
  expect(VOICE_FILES[DEFAULT_VOICE]).toBe(DEFAULT_FILE);
});

describe('GATE: every Speed position, byte for byte', () => {
  SPEED_FILES.forEach((f, pos) => it(`position ${pos} (bpm ${SPEED_BPM[pos]}, rate ${SPEED_RATE[pos]}) = ${f}`, () => {
    const ours = at(pos, DEFAULT_VOICE), golden = speakLine(f);
    expect(firstDiff(ours, golden)?.report ?? null).toBeNull();
    expect(ours === golden).toBe(true);
  }));
});

describe('GATE: every Voice volume position, byte for byte', () => {
  VOICE_FILES.forEach((f, pos) => it(`position ${pos} (att ${VOICE_ATT[pos]}) = ${f}`, () => {
    const ours = at(DEFAULT_SPEED, pos), golden = speakLine(f);
    expect(firstDiff(ours, golden)?.report ?? null).toBeNull();
    expect(ours === golden).toBe(true);
  }));
});

it('GATE: Instr. volume min and max are the default call, byte for byte (Instr. never enters the string)', () => {
  const def = at(DEFAULT_SPEED, DEFAULT_VOICE);
  for (const f of ['m4-2-instrvol-min.txt', 'm4-2-instrvol-max.txt']) expect(speakLine(f) === def).toBe(true);
});

it('the UI chant (playChant) speaks the capture at a non-default speed and voice volume', () => {
  const golden = speakLine(SPEED_FILES[11]).replace('[:volume att 70]', '[:volume att 90]');
  expect(playChant(parts, null, style, playbackOpts(11, 5)).text === golden).toBe(true);
});

describe('the gate goes red (it can fail)', () => {
  it('red (a): position 1 at bpm 21 instead of 22 → FAIL at mark 0', () => {
    const d = firstDiff(call({ bpm: 21, rate: SPEED_RATE[1] }), speakLine(SPEED_FILES[1]));
    console.log(`red (a) gate output:\n${d?.report.split('\n').slice(0, 3).join('\n')}`);
    expect(d?.mark).toBe(0);
  });
  it('red (b): position 5 with rate 97 (the default) instead of 105 → FAIL in the header', () => {
    const d = firstDiff(call({ bpm: SPEED_BPM[5], rate: 97 }), speakLine(SPEED_FILES[5]));
    console.log(`red (b) gate output:\n${d?.report.split('\n').slice(0, 3).join('\n')}`);
    expect(d?.mark).toBe('header');
  });
  it('red (c): Voice max with att 70 → FAIL in the header', () => {
    const d = firstDiff(at(DEFAULT_SPEED, DEFAULT_VOICE), speakLine(VOICE_FILES[6]));
    expect(d?.mark).toBe('header');
  });
  it('red (d): bars11 and bars12 are the same size but NOT the same string (bpm 155 vs 180)', () => {
    expect(speakLine(SPEED_FILES[11]).length).toBe(speakLine(SPEED_FILES[12]).length);
    expect(firstDiff(at(11, DEFAULT_VOICE), speakLine(SPEED_FILES[12]))).not.toBeNull();
  });
});

// Reference batch 17 item 2 (tt-84i, shots/b17/2-speakhead-*.txt, copied to tests/fixtures/golden/b17-*): a second,
// independent capture of the Voice row (Gen 1:1, "Play to end of Verse"; the first 300 bytes of each call). The 0-, 2-,
// 5- and 6-bar captures (277 B) caught a shorter play, from mark 21 (the verse's last word): only their header (to
// "[jh-]") is compared. Bars lit → the header's att; [:volume set 99] never changes; Instr. at 2 bars is the default
// head byte for byte.
const B17: [string, number][] = [
  ['voice-m3', 0], ['v1', 1], ['voice-m1', 2], ['default', 3], ['v4', 4], ['v5', 5], ['v6', 6], ['instr-m1', 3],
];
const header = (s: string) => s.slice(0, s.indexOf('[jh-]') + 5);
describe('GATE b17: Voice bars 0..6 → [:volume att 00/50/60/70/80/90/99]; Instr. leaves the string alone', () => {
  B17.forEach(([name, bars]) => it(`${name}: ${bars} bars = our header at Voice ${bars}, byte for byte`, () => {
    const head = readEvidence(`b17-2-speakhead-${name}.txt`);
    expect(head.match(/\[:volume att (\d\d)\]/)![1]).toBe(String(VOICE_ATT[bars]).padStart(2, '0'));
    expect(head.startsWith('[:phon arpa on] [:volume set 99] ')).toBe(true);
    const ours = at(DEFAULT_SPEED, bars);
    expect(header(ours)).toBe(header(head));
    if (head.length === 300) expect(ours.startsWith(head)).toBe(true); // Gen 1:1 from word 1, as our B'reisheet call
  }));
  it('control: the headers differ only in the att command; the Instr. capture is the default byte for byte', () => {
    const heads = B17.map(([n]) => readEvidence(`b17-2-speakhead-${n}.txt`));
    expect(new Set(heads.map((h) => header(h).replace(/att \d\d/, 'att NN'))).size).toBe(1);
    expect(new Set(heads.map(header)).size).toBe(7);
    expect(heads[7] === heads[3]).toBe(true);
    expect(header(at(DEFAULT_SPEED, 0))).not.toBe(header(heads[3])); // red: att 00 against the default capture
  });
});
