// Voice volume on the real engine (M4 T5): the original puts the Voice level into the speak() string as
// `[:volume att NN]` (gated in tests/corpus/speak-speed.test.ts), so DECtalk makes the level. Gen 1:1's first six
// marks at att 00 / 70 / 99: att 00 is silent but keeps the same length and index marks (the chant still times the
// highlight and the Instr. track); 99 is louder than 70. Probe values (peak): 00 → 0, 50 → 2779, 70 → 5545, 99 → 15098.
import { readFileSync } from 'node:fs';
import { DecTalkEngine } from '../../src/dectalk/engine';
import { TRAILER } from '../../src/core/speak/generate';
import { readEvidence } from '../helpers/data';

it('att 00 is silence with the same timing and marks; 99 is louder than 70', async () => {
  const line = readEvidence('dectalk-speak-breisheet-rishon-207.txt').split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop() as string;
  const base = line.slice(0, line.indexOf('[:index mark 6]')) + TRAILER;
  expect(base).toContain('[:volume att 70]');
  const eng = await DecTalkEngine.create(new Uint8Array(readFileSync('vendor/dectalk/US002.ttt')));
  const run = (att: string) => {
    eng.reset();
    const r = eng.speak(base.replace('[:volume att 70]', `[:volume att ${att}]`), undefined, undefined, 'att.wav');
    let peak = 0; for (const v of r.pcm) peak = Math.max(peak, Math.abs(v));
    return { n: r.pcm.length, peak, marks: r.indexMarks };
  };
  const a70 = run('70'), a00 = run('00'), a99 = run('99');
  expect(a70.n).toBeGreaterThan(11025); // positive control: it spoke (> 1 s)
  expect(a70.peak).toBeGreaterThan(1000);
  expect(a00.peak).toBe(0);
  expect(a00.n).toBe(a70.n);
  expect(a00.marks).toEqual(a70.marks);
  expect(a99.peak).toBeGreaterThan(a70.peak);
}, 300_000);

// "Sing or Speak words" off: the original sends `[:Vol att 0]` in place of ` [:volume att 70] ` (m428-sing-off-instr-on,
// gated byte for byte in tests/corpus/speak-hear.test.ts). On the real engine that is silence with the same length and
// index marks as att 70. Control: a made-up command in the same place (`[:Vqx att 0]`) is not a volume command and the
// call stays loud, so the silence comes from the command, not from the place.
it('Sing off `[:Vol att 0]` is silence with the same length and marks as att 70; a made-up command there stays loud', async () => {
  const line = readEvidence('m428-sing-off-instr-on.txt').split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop() as string;
  const base = line.slice(0, line.indexOf('[:index mark 6]')) + TRAILER;
  expect(base).toContain('[:Vol att 0]');
  const eng = await DecTalkEngine.create(new Uint8Array(readFileSync('vendor/dectalk/US002.ttt')));
  const run = (s: string) => {
    eng.reset();
    const r = eng.speak(s, undefined, undefined, 'vol.wav');
    let peak = 0; for (const v of r.pcm) peak = Math.max(peak, Math.abs(v));
    return { n: r.pcm.length, peak, marks: r.indexMarks };
  };
  const off = run(base), on = run(base.replace('[:Vol att 0]', ' [:volume att 70] ')), bogus = run(base.replace('[:Vol att 0]', '[:Vqx att 0]'));
  expect(on.n).toBeGreaterThan(11025); // positive control: it spoke (> 1 s)
  expect(on.peak).toBeGreaterThan(1000);
  expect(off.peak).toBe(0);
  expect(off.n).toBe(on.n);
  expect(off.marks).toEqual(on.marks);
  expect(bogus.peak).toBeGreaterThan(1000); // the control: not silenced
}, 600_000);
