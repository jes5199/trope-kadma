import { DOMParser } from '@xmldom/xmldom';
import { setDomParser } from '../src/core/xml';
setDomParser(new DOMParser());
import fs from 'node:fs';
import { parsePrayer } from '../src/core/prayers/parse';
import { tefSpeech, type TefSpeakOpts } from '../src/core/prayers/tefSpeak';

const CAP = '$TT_HANDOFF/speak/tef21';
const D9 = process.env.D9 ?? '$TT_DATA_2009_DIR/prayers/';
const FILES: Record<string, string> = {
  'weekday-avot': '1.1.3.210.1.3a_Chol_Shach_Orth Eng_Avot_Pent Cons.xml',
  ashrei: '1.1.3.422.1.4a_Chol_Shach_Orth_Ashrei 2_Study Minor.xml',
  'shabbat-avot': '1.2.3.210.1.1b_Shab_Shach_Orth_Avot_HShMlch Avot.xml',
  'ein-keiloheinu': '1.2.3.470.3_Shab_Musaf_Orth_Ein Keiloheinu_Freudenthal.xml',
  'kaddish-yatom': '1.2.3.480.1_Shab_Musaf_Orth_Kaddish Yatom_text.xml',
};
const VOICES = ['child', 'soprano', 'alto', 'tenor', 'baritone', 'bass'];
function opts(v: string): TefSpeakOpts {
  if (v.startsWith('voice-')) return { voice: VOICES.indexOf(v.slice(6)) };
  if (v === 'pitch-plus2') return { pitch: 2 };
  if (v === 'pitch-minus3') return { pitch: -3 };
  if (v === 'speed-up1') return { speed: 5 };
  if (v === 'speed-down1') return { speed: 3 };
  if (v === 'sing-off') return { sing: false };
  const pr: Record<string, string> = { 'pron-ashk-trad': 'Ashkenazi Traditional', 'pron-ashk-mod': 'Ashkenazi Modern', 'pron-us-seph': 'U.S. Sephardi', 'pron-galician': 'Galician' };
  if (pr[v]) return { accent: pr[v] };
  if (v === 'part-reader') return { select: { part: 1 } };
  if (v === 'part-congregant') return { select: { part: 2 } };
  if (v === 'day-aseret-yemei-teshuvah') return { select: { specialDay: 9 } };
  if (v === 'day-rosh-chodesh') return { select: { specialDay: 1 } };
  return {};
}
const split = (s: string) => s.split(/(?=\[:index mark )/);
const only = process.argv[2];
let same = 0, n = 0;
for (const v of fs.readdirSync(CAP).sort()) {
  if (!fs.statSync(`${CAP}/${v}`).isDirectory()) continue;
  if (only && !v.startsWith(only)) continue;
  for (const f of fs.readdirSync(`${CAP}/${v}`).sort()) {
    const name = f.replace(/\.txt$/, '');
    const want = fs.readFileSync(`${CAP}/${v}/${f}`, 'latin1');
    const p = parsePrayer(fs.readFileSync(D9 + FILES[name], 'utf8'));
    const got = tefSpeech(p, opts(v)).text;
    n++;
    if (got === want) { same++; continue; }
    const a = split(want), b = split(got);
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    let ndiff = 0;
    for (let j = 0; j < Math.max(a.length, b.length); j++) if (a[j] !== b[j]) ndiff++;
    if (process.env.PAIRS) {
      const norm = (x: string) => (x ?? '').replace(/\[:index mark \d+\]/, '').replace(/<\d*,\d*>/g, '|');
      const cnt = new Map<string, number>();
      for (let j = 0; j < a.length; j++) if (a[j] !== b[j]) { const k = `${norm(b[j])}  =>  ${norm(a[j])}`; cnt.set(k, (cnt.get(k) ?? 0) + 1); }
      for (const [k, c] of [...cnt].sort((x, y) => y[1] - x[1])) console.log(`   ${c}x ${k}`);
    }
    console.log(`${v}/${name}: marks want ${a.length - 1} got ${b.length - 1}, ${ndiff} chunks differ; first #${i}`);
    console.log('  want', JSON.stringify(a.slice(i, i + 3).join('')).slice(0, 300));
    console.log('  got ', JSON.stringify(b.slice(i, i + 3).join('')).slice(0, 300));
  }
}
console.log(`${same}/${n} identical`);
