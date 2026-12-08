// DECtalk synthesis benchmark + correctness gate.
//
//   npx tsx scripts/dectalk-bench.ts              run, compare PCM hashes to the baseline (exit 1 on mismatch)
//   npx tsx scripts/dectalk-bench.ts --record     (re)write the baseline (only before/without optimising!)
//   npx tsx scripts/dectalk-bench.ts --runs 3     best of N timed runs
//
// Inputs: the hello_hb phoneme string and the first 10 marks of
// local/fixtures/breisheet-rishon-207.txt. Baseline: scripts/dectalk-bench.baseline.json.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { ROOT_FILES, HELLO, goldenPrefix, runBench, sha256hex, summarize } from './lib/dectalk-bench-core';

const BASELINE = 'scripts/dectalk-bench.baseline.json';
const FIXTURE = 'local/fixtures/breisheet-rishon-207.txt';
const args = process.argv.slice(2);
const record = args.includes('--record');
const runsArg = args.indexOf('--runs');
const runs = runsArg >= 0 ? +args[runsArg + 1] : 1;
const json = args.includes('--json');

const files = Object.fromEntries(ROOT_FILES.map((f) => [f, new Uint8Array(readFileSync(`vendor/dectalk/${f}`))]));
// spike/run_spike.py order: the silent orthographic 'hello world.' runs first, so
// 'hello' must match the spike's local/out/hello_hb.wav byte for byte.
const inputs = [
  { name: 'helloworld', text: 'hello world.' },
  { name: 'hello', text: HELLO },
  { name: 'golden10', text: goldenPrefix(readFileSync(FIXTURE, 'latin1'), 10) },
];

let best: ReturnType<typeof summarize> | null = null;
for (let k = 0; k < runs; k++) {
  const r = runBench(files, inputs, () => performance.now());
  const hashes = await Promise.all(r.utts.map((u) => sha256hex(u.pcm)));
  const s = summarize(r, hashes);
  if (!best || s.total.ms < best.total.ms) best = s;
  if (!json) console.error(`run ${k + 1}/${runs}: ${s.total.mips} M instr/s, ${s.total.xRealtime}x realtime`);
}
const s = best!;
if (json) console.log(JSON.stringify(s));
else {
  for (const u of s.utts)
    console.log(`${u.name.padEnd(10)} ${String(u.samples).padStart(7)} samples (${u.audioS}s) ${u.marks} marks  ` +
      `${u.insns.toLocaleString().padStart(12)} insns ${String(u.ms).padStart(6)} ms  ${u.mips} M/s  ${u.xRealtime}x RT  ${u.sha256.slice(0, 16)}`);
  console.log(`TOTAL     ${s.total.insns.toLocaleString()} insns in ${s.total.ms} ms = ${s.total.mips} M instr/s, ` +
    `${s.total.audioS}s audio = ${s.total.xRealtime}x realtime  (init ${s.init.insns} insns, ${s.init.ms} ms)`);
}

// sha256 of the PCM in the Python+Unicorn spike's local/out/hello_hb.wav (an oracle independent of our baseline).
const SPIKE_HELLO_HB = 'a969aabc4a0c2fdb025283b1faa43ee9f8d8469b1a7379d0df9c0127df4b94c6';
const hello = s.utts.find((u) => u.name === 'hello')!;
if (hello.sha256 !== SPIKE_HELLO_HB) { console.error(`GATE RED: hello PCM ${hello.sha256} != spike hello_hb.wav ${SPIKE_HELLO_HB}`); process.exit(1); }
console.log('hello PCM matches the spike hello_hb.wav byte for byte');

const pick = (x: typeof s) => x.utts.map((u) => ({ name: u.name, samples: u.samples, marks: u.marks, insns: u.insns, sha256: u.sha256 }));
if (record) {
  writeFileSync(BASELINE, JSON.stringify({ utts: pick(s), init_insns: s.init.insns, mips: s.total.mips, xRealtime: s.total.xRealtime }, null, 1) + '\n');
  console.log(`recorded ${BASELINE}`);
} else {
  if (!existsSync(BASELINE)) { console.error(`no ${BASELINE}: run with --record first`); process.exit(2); }
  const want = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const got = pick(s);
  const bad = got.filter((u, i) => JSON.stringify(u) !== JSON.stringify(want.utts[i])).map((u) => u.name);
  if (bad.length || got.length !== want.utts.length || s.init.insns !== want.init_insns) {
    console.error(`GATE RED: output differs from baseline for ${bad.join(', ') || '(count/init)'}`);
    console.error(' want', JSON.stringify(want.utts), want.init_insns, '\n got ', JSON.stringify(got), s.init.insns);
    process.exit(1);
  }
  console.log(`GATE GREEN: PCM sha256, sample counts, marks and instruction counts match ${BASELINE}`);
}
