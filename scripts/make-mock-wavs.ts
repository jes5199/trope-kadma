// The DECtalk playground's mock-engine WAVs (tt-n60, tt-o0w): local/out/hello_hb.wav and golden_40.wav, which
// tools/dectalk-dev-plugin.ts serves to ?engine=mock. They were rendered once by the Python spike and are in no
// checkout; here our own TypeScript engine renders them from the texts in tests/vectors/engine-refs.json, and each is
// proven against that file's pcm_sha256 and sample count (the spike's output) before it is written: a WAV that does
// not match is not written and this fails. No marks JSON is written: the mock reports APPROXIMATE marks, as it did.
// Gitignored output (~0.5 MB); nothing is committed.
//   npx tsx scripts/make-mock-wavs.ts [--force]      (playground-e2e.ts calls ensureMockWavs() itself)
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DecTalkEngine } from '../src/dectalk/engine';
import { encodeWav } from '../src/dectalk/wav';

const ROOT = path.resolve(import.meta.dirname, '..');
export const MOCK_WAVS = ['hello_hb', 'golden_40'] as const;
interface Ref { text: string; samples: number; pcm_sha256: string }

const sha256 = (pcm: Int16Array) => createHash('sha256').update(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)).digest('hex');
const pcmOf = (wav: Buffer) => new Int16Array(wav.buffer.slice(wav.byteOffset + 44, wav.byteOffset + wav.byteLength));

/** Render (or keep, if already there and matching) each mock WAV under <root>/local/out. Returns what it did. */
export async function ensureMockWavs(root = ROOT, force = false, log: (s: string) => void = console.log): Promise<string[]> {
  const refs: Record<string, Ref> = JSON.parse(fs.readFileSync(path.join(root, 'tests/vectors/engine-refs.json'), 'utf8')).cases;
  const dir = path.join(root, 'local/out');
  fs.mkdirSync(dir, { recursive: true });
  const done: string[] = [];
  let eng: DecTalkEngine | null = null;
  for (const name of MOCK_WAVS) {
    const ref = refs[name];
    if (!ref) throw new Error(`engine-refs.json has no case ${name}`);
    const file = path.join(dir, `${name}.wav`);
    if (!force && fs.existsSync(file) && sha256(pcmOf(fs.readFileSync(file))) === ref.pcm_sha256) { done.push(`${name}: kept`); continue; }
    eng ??= await DecTalkEngine.create(new Uint8Array(fs.readFileSync(path.join(root, 'vendor/dectalk/US002.ttt'))));
    eng.reset();
    const t0 = Date.now();
    const r = eng.speak(ref.text, undefined, undefined, `${name}.wav`); // the spike's WAV name (parity.test.ts)
    const got = sha256(r.pcm);
    if (got !== ref.pcm_sha256 || r.pcm.length !== ref.samples)
      throw new Error(`${name}: our engine's PCM (${r.pcm.length} samples, sha256 ${got.slice(0, 12)}) is not the spike's (${ref.samples}, ${ref.pcm_sha256.slice(0, 12)}): not written`);
    fs.writeFileSync(file, new Uint8Array(encodeWav(r.pcm, 11025)));
    done.push(`${name}: rendered ${r.pcm.length} samples in ${((Date.now() - t0) / 1000).toFixed(1)} s, sha256 = engine-refs`);
  }
  for (const d of done) log(`mock WAV ${d}`);
  return done;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) await ensureMockWavs(ROOT, process.argv.includes('--force'));
