// Task 10b on the real engine: the generated Gen 1:1 string, spoken by the TS DECtalk (dtUS.dll), gives the same PCM
// as the golden substring, and its index-mark callbacks carry N exactly as written: 0…24 in order. The header's
// `[:index start 250]` does not offset them, so markMap(events)[N] is the word to highlight for callback N.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { DecTalkEngine } from '../../src/dectalk/engine';
import { speakReading, CAPTURE_207, TRAILER } from '../../src/core/speak/generate';
import { readEvidence } from '../helpers/data';
import { commonMelody, gen } from '../helpers/melody';

const sha = (p: Int16Array) => createHash('sha256').update(new Uint8Array(p.buffer, p.byteOffset, p.byteLength)).digest('hex');

it('Gen 1:1: PCM identical to the golden substring; callbacks report marks 0…24 unchanged', async () => {
  const s = speakReading([{ rows: [gen(1, 1)] }], commonMelody(), CAPTURE_207);
  const line = readEvidence('dectalk-speak-breisheet-rishon-207.txt').split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop() as string;
  const golden = line.slice(0, line.indexOf('[:index mark 25]')) + TRAILER;
  const eng = await DecTalkEngine.create(new Uint8Array(readFileSync('vendor/dectalk/US002.ttt')));
  const ours = eng.speak(s.text, undefined, undefined, 'gen1-1.wav');
  eng.reset();
  const gold = eng.speak(golden, undefined, undefined, 'gen1-1.wav');
  expect(ours.pcm.length).toBeGreaterThan(11025); // > 1 s of audio: the positive control that it spoke at all
  expect(ours.pcm.length).toBe(gold.pcm.length);
  expect(sha(ours.pcm)).toBe(sha(gold.pcm));
  expect(ours.indexMarks.map((m) => m.mark)).toEqual(s.marks.map((m) => m.mark));
  expect(ours.indexMarks.map((m) => m.mark)).toEqual([...Array(25).keys()]);
  expect(ours.indexMarks).toEqual(gold.indexMarks);
}, 300_000);
