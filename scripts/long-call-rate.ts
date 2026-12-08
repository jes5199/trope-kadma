// Generation rate over one long call, outside the browser (play-halts): replays a speak string (saved by
// scripts/play-halt-probe.ts --save-text) through the emulator exactly as the worker does, and prints the audio
// seconds generated per wall second in each window of audio, plus heap and MemFS out-file size. A rate that decays
// over the call (state that grows) shows up as falling numbers here, with no browser in the way.
//   npx tsx scripts/long-call-rate.ts <speak.txt> [windowSec=60] [maxAudioSec]
import fs from 'node:fs';
import { DecTalkEngine } from '../src/dectalk/engine';

const [file, winArg = '60', maxArg = 'Infinity'] = process.argv.slice(2);
const MAX = Number(maxArg) * 11025;
const text = fs.readFileSync(file, 'latin1');
const WIN = Number(winArg) * 11025;
const eng = await DecTalkEngine.create(new Uint8Array(fs.readFileSync('vendor/dectalk/US002.ttt')));
let samples = 0, nextWin = WIN, wall0 = performance.now(), winWall = wall0, marks = 0;
const it = eng.speakIncremental(text, {
  onChunk: (pcm) => { samples += pcm.length; },
  onMark: () => { marks++; },
});
for (;;) {
  const r = it.next();
  if (r.done) { console.log(`done: ${(r.value.pcm.length / 11025).toFixed(1)} s audio, ${marks} marks, ${((performance.now() - wall0) / 1000).toFixed(1)} s wall`); break; }
  if (samples >= nextWin) {
    const now = performance.now();
    console.log(`audio ${(samples / 11025).toFixed(0).padStart(5)} s: ${((WIN / 11025) / ((now - winWall) / 1000)).toFixed(2)}x realtime, heap ${(process.memoryUsage().heapUsed / 1e6).toFixed(0)} MB, rss ${(process.memoryUsage().rss / 1e6).toFixed(0)} MB, marks ${marks}`);
    winWall = now; nextWin += WIN;
    if (samples >= MAX) { console.log(`stopped after ${(samples / 11025).toFixed(0)} s of audio`); break; }
  }
}
