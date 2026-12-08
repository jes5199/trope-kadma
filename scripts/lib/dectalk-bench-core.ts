// Environment-neutral DECtalk synthesis benchmark: shared by the Node runner
// (scripts/dectalk-bench.ts) and the browser Worker (scripts/bench-web/).
//
// Mirrors spike/dectalk.py: DllMain(PROCESS_ATTACH) -> L15 StartupEx -> run
// until idle, then per utterance L8 OpenWaveOutFile(WAVE_FORMAT_1M16) -> L4
// Speak(TTS_FORCE) -> run until idle -> L9 CloseWaveOutFile -> run. The WAV the
// engine writes into MemFS is the output; its PCM (after the 44-byte header) is
// what the correctness gate hashes.

import { Emu } from '../../src/win32/sched';
import { MemFS } from '../../src/win32/kernel';

export const ROOT_FILES = ['README.md', 'US002.ttt', 'dtalk_hb.dic', 'dtalk_hb.dll'];
const WAVE_MAPPER = 0xffffffff, DO_NOT_USE_AUDIO_DEVICE = 0x80000000;
const WAVE_FORMAT_1M16 = 0x4, TTS_FORCE = 1, WAV_HEADER = 44;
export const SAMPLE_RATE = 11025;

/** spike/run_spike.py hello_hb: phoneme input (orthographic text is silent in this build). */
export const HELLO = '[:phon arpa on][h<200,120>eh<100,130>l<100,130>o<300,140>_<200>]';

/** spike/run_golden.py: drop '#' lines, cut before [:index mark N] and close with a pause. */
export function goldenPrefix(fixture: string, maxMark: number): string {
  const src = fixture.split(/(?<=\n)/).filter((l) => !l.startsWith('#')).join('').replace(/[\r\n]+$/, '');
  const m = src.indexOf(`[:index mark ${maxMark}]`);
  return m > 0 ? src.slice(0, m) + '[_<300>]' : src;
}

export interface UttResult {
  name: string;
  pcm: Uint8Array;
  samples: number;
  marks: number;
  insns: number;
  ms: number;
}

export interface BenchResult {
  initInsns: number;
  initMs: number;
  utts: UttResult[];
}

const latin1 = (s: string) => Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 0xff);

export function runBench(
  files: Record<string, Uint8Array>,
  inputs: { name: string; text: string }[],
  now: () => number,
  opts: { useBlocks?: boolean } = {},
): BenchResult {
  const fs = new MemFS(files);
  const e = new Emu({ fs });
  if (opts.useBlocks !== undefined) e.cpu.useBlocks = opts.useBlocks;
  e.registry['0x80000002\\software\\dectalk software\\dectalk\\5.00\\hb'] = { maindict: 'dtalk_hb.dic' };
  let marks = 0;
  let indexMsg = -1;
  e.host_stubs.set('dtcallback', (em) => {
    if (indexMsg < 0) indexMsg = em.regmsgs.get('DECtalkIndexMessage') ?? -2;
    if (em.arg(3) === indexMsg) marks++;
  });
  const cpu = e.cpu;
  const t0 = now();
  const m = e.loadDLL(fs.root.get('US002.ttt')!.bytes(), 'dtus.dll', 'US002.ttt');
  if (e.call(m.entry, m.base, 1, 0) !== 1) throw new Error('DllMain failed');
  const cb = e._mkstub('__host__', 'dtcallback');
  const ph = e.halloc(4);
  const r15 = e.call(m.exports.get('L15')!, ph, WAVE_MAPPER, DO_NOT_USE_AUDIO_DEVICE, cb);
  if (r15 !== 0) throw new Error(`StartupEx failed: ${r15}`);
  const h = e.r32(ph);
  const st0 = e.run();
  if (st0 !== 'idle') throw new Error(`post-startup run: ${st0}`);
  const initMs = now() - t0, initInsns = cpu.icount;

  const utts: UttResult[] = [];
  for (const { name, text } of inputs) {
    const i0 = cpu.icount, u0 = now();
    marks = 0;
    const wav = `${name}.wav`;
    const p = e.misc_alloc(latin1(`C:\\out\\${wav}\0`));
    const r8 = e.call(m.exports.get('L8')!, h, p, WAVE_FORMAT_1M16);
    if (r8 !== 0) throw new Error(`OpenWaveOutFile failed: ${r8}`);
    const t = e.halloc(text.length + 1);
    e.wr(t, latin1(text + '\0'));
    e.call(m.exports.get('L4')!, h, t, TTS_FORCE);
    const st = e.run();
    if (st !== 'idle') throw new Error(`post-speak run: ${st}`);
    e.call(m.exports.get('L9')!, h);
    e.run();
    e.hfree(t);
    const ms = now() - u0;
    const bytes = fs.written(wav);
    const pcm = bytes && bytes.length > WAV_HEADER ? bytes.slice(WAV_HEADER) : new Uint8Array(0);
    utts.push({ name, pcm, samples: pcm.length >> 1, marks, insns: cpu.icount - i0, ms });
  }
  return { initInsns, initMs, utts };
}

export async function sha256hex(b: Uint8Array): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', b as Uint8Array<ArrayBuffer>);
  return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, '0')).join('');
}

/** One line per utterance plus a total, in instr/s and x realtime. */
export function summarize(r: BenchResult, hashes: string[]) {
  const rows = r.utts.map((u, i) => {
    const audio = u.samples / SAMPLE_RATE;
    return {
      name: u.name, samples: u.samples, audioS: +audio.toFixed(3), marks: u.marks, insns: u.insns,
      ms: Math.round(u.ms), mips: +(u.insns / u.ms / 1000).toFixed(2), xRealtime: +(audio / (u.ms / 1000)).toFixed(2),
      sha256: hashes[i],
    };
  });
  const insns = r.utts.reduce((s, u) => s + u.insns, 0), ms = r.utts.reduce((s, u) => s + u.ms, 0);
  const audio = r.utts.reduce((s, u) => s + u.samples, 0) / SAMPLE_RATE;
  return {
    init: { insns: r.initInsns, ms: Math.round(r.initMs) },
    utts: rows,
    total: { insns, ms: Math.round(ms), audioS: +audio.toFixed(3), mips: +(insns / ms / 1000).toFixed(2), xRealtime: +(audio / (ms / 1000)).toFixed(2) },
  };
}
