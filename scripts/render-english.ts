// Render English text through the original DECtalk dtUS.dll (TypeScript emulator) to a WAV.
// usage: npx tsx scripts/render-english.ts INPUT.txt OUT.wav [--no-punct]
// Needs local/cmudict/cmudict.dict (https://github.com/cmusphinx/cmudict, BSD).
import fs from 'node:fs';
import { DecTalkEngine } from '../src/dectalk/engine';
import { parseCmudict, englishToDectalk } from '../src/dectalk/en2phon';

const [input, out] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!input || !out) throw new Error('usage: render-english.ts INPUT.txt OUT.wav [--no-punct]');
// scripts/en-extra.dict adds words missing from CMU (it wins over CMU entries).
const dict = parseCmudict(fs.readFileSync('scripts/en-extra.dict', 'utf8') + '\n' + fs.readFileSync('local/cmudict/cmudict.dict', 'utf8'));
const { text, unknown } = englishToDectalk(fs.readFileSync(input, 'utf8'), dict, { spokenPunctuation: !process.argv.includes('--no-punct') });
fs.writeFileSync(out.replace(/\.wav$/, '.dectalk.txt'), text);
if (unknown.length) console.error(`spelled out (not in CMU dict): ${unknown.join(', ')}`);

const engine = await DecTalkEngine.create(new Uint8Array(fs.readFileSync('vendor/dectalk/US002.ttt')));
const t0 = Date.now();
const r = engine.speak(text);
const n = r.pcm.length * 2;
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + n, 4); hdr.write('WAVEfmt ', 8); hdr.writeUInt32LE(16, 16);
hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22); hdr.writeUInt32LE(11025, 24); hdr.writeUInt32LE(22050, 28);
hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(n, 40);
fs.writeFileSync(out, Buffer.concat([hdr, Buffer.from(r.pcm.buffer, r.pcm.byteOffset, n)]));
console.log(`${out}: ${(r.pcm.length / 11025).toFixed(1)} s audio in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
