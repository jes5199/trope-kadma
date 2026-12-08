import fs from 'node:fs';
import { DOMParser } from '@xmldom/xmldom';
import { setDomParser } from '../src/core/xml';
import { parsePrayer } from '../src/core/prayers/parse';
import { prayerVerses, prayerMelody } from '../src/core/prayers/chant';
setDomParser(new DOMParser());
const [file, vFrom, vTo] = [process.argv[2], Number(process.argv[3] ?? 0), Number(process.argv[4] ?? 2)];
const p = parsePrayer(fs.readFileSync('$TT_DATA_2009_DIR/prayers/' + file, 'utf8'));
const vs = prayerVerses(p);
let k = 0;
vs.forEach((v, vi) => v.words.forEach((w, wi) => {
  const s = w.syllables.map((x) => `${k++}:${x.vowel}${x.stressed ? "'" : ''}`).join(' ');
  if (vi >= vFrom && vi < vTo) console.log(vi, wi, p.verses[vi].heb.split(' ').filter(Boolean)[wi], s);
}));
if (process.env.RANGES) { let a = 0; console.log(vs.map((v, vi) => { const n = v.words.reduce((t, w) => t + w.syllables.length, 0); const r = `V${vi + 1}[${a},${a + n - 1}] ${p.verses[vi].chaz.slice(0, 5)}/${p.verses[vi].cong.slice(0, 5)}/${p.verses[vi].resp.slice(0, 5)}`; a += n; return r; }).join('\n')); }
console.log('text syllables', k, prayerMelody(p, { voiceAdj: 0 }).diag);
