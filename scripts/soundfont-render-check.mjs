// usage: node scripts/soundfont-render-check.mjs "$PWD/node_modules/spessasynth_core/dist/index.js" public/soundfont/TimGM6mb.sf2 (tt-39d: GM coverage and a clean render)
import { readFileSync } from 'node:fs';
const [core, file] = process.argv.slice(2);
const { SpessaSynthProcessor, SoundBankLoader } = await import(core);
const buf = readFileSync(file);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const t0 = performance.now();
const bank = SoundBankLoader.fromArrayBuffer(ab);
const melodic = new Set(), drums = [];
for (const p of bank.presets) { if (p.isGMGSDrum || p.bankMSB === 128) drums.push(`${p.bankMSB}:${p.program} ${p.name}`); else if (p.bankMSB === 0) melodic.add(p.program); }
const missing = [...Array(128).keys()].filter((k) => !melodic.has(k));
console.log(`presets ${bank.presets.length}, GM bank-0 programs ${melodic.size}/128, missing [${missing}], drum kits (${drums.length}): ${drums.slice(0, 5).join('; ')}; parse ${Math.round(performance.now() - t0)} ms`);
const SR = 48000;
for (const prog of [0, 19, 40, 56, 73]) {
  const row = [];
  for (const note of [55, 61, 67, 73, 79, 85]) {
    const s = new SpessaSynthProcessor(SR, { effectsEnabled: false, eventsEnabled: false });
    await s.ready;
    s.soundBankManager.addSoundBank(bank, 'main');
    s.programChange(0, prog);
    const N = Math.round(SR * 1.2), L = new Float32Array(N), R = new Float32Array(N);
    s.noteOn(0, note, 72);
    const Q = 128; let off = false;
    for (let i = 0; i < N; i += Q) { if (!off && i >= SR * 0.8) { s.noteOff(0, note); off = true; } s.process(L, R, i, Math.min(Q, N - i)); }
    let peak = 0, sum = 0, nan = 0, clip = 0;
    const held = Math.round(SR * 0.8);
    for (let i = 0; i < N; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (!Number.isFinite(v)) nan++; if (v > peak) peak = v; if (v >= 0.999) clip++; }
    for (let i = 0; i < held; i++) sum += (L[i] * L[i] + R[i] * R[i]) / 2;
    const a = Math.round(SR * 0.3), W = 4096; let best = 0, bl = 0;
    const r0 = (() => { let x = 0; for (let i = 0; i < W; i++) x += L[a + i] * L[a + i]; return x; })();
    for (let lag = Math.floor(SR / 1500); lag <= Math.ceil(SR / 150); lag++) { let x = 0; for (let i = 0; i < W; i++) x += L[a + i] * L[a + i + lag]; if (x > best * 1.0001) { best = x; bl = lag; } }
    const nc = (lag) => { let x = 0, y = 0; for (let i = 0; i < W; i++) { x += L[a + i] * L[a + i + lag]; y += L[a + i + lag] * L[a + i + lag]; } return x / Math.sqrt(r0 * y); };
    let lag = Math.floor(SR / 1500); while (lag < bl && nc(lag) <= 0.9) lag++;
    while (nc(lag + 1) > nc(lag)) lag++; // to the local maximum
    const [c0, c1, c2] = [nc(lag - 1), nc(lag), nc(lag + 1)];
    bl = lag + (c0 - c2) / (2 * (c0 - 2 * c1 + c2)); // parabolic interpolation
    const f = SR / bl, expect = 440 * 2 ** ((note - 69) / 12);
    row.push(`${note}: pk ${peak.toFixed(3)} rms ${Math.sqrt(sum / held).toFixed(3)} clip ${clip} nan ${nan} f0 ${f.toFixed(0)}/${expect.toFixed(0)}`);
  }
  const pre = bank.presets.find((p) => p.program === prog && p.bankMSB === 0 && !p.isGMGSDrum);
  console.log(`prog ${prog} ${pre?.name}:\n  ${row.join('\n  ')}`);
}
