// Byte gate: Tefillah Trainer 2.1's own speak() strings (tests/fixtures/golden/tef21, the reference's capture of 2026-12-04/05,
// README.txt there) against core/prayers/tefSpeak.ts, all 95. 2.1 reads the 2009 TfTr.db (helpers/data.ts
// data2009Dir), so the prayers come from that copy. No known diffs: every string must be identical, byte for byte.
// Coverage, honestly: 25 of the 95 strings (season-early-winter, season-late-winter, others-alone, others-3to9,
// youare-female: 5 prayers each) are byte-identical to default/; they show only that those settings change nothing
// for these 5 prayers (tefSpeech does not model them), not how they work elsewhere. 70 strings test real paths.
// docs/PRAYERS.md §7.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parsePrayer } from '../../src/core/prayers/parse';
import { tefSpeech, type TefSpeakOpts } from '../../src/core/prayers/tefSpeak';
import { readData, readData2009 } from '../helpers/data';
import { GATED_PRAYERS, UNGATED_DEMO } from '../../src/ui/prayers/play';

const DIR = path.resolve(__dirname, '../fixtures/golden/tef21');
/** The Demo list's prayers (2009 services.json, 00-0-TfTrDemo-NusachAshk.svc) and V'hu Rachum (0111a Weekday Evening). */
const FILES: Record<string, string> = {
  'weekday-avot': '1.1.3.210.1.3a_Chol_Shach_Orth Eng_Avot_Pent Cons.xml',
  ashrei: '1.1.3.422.1.4a_Chol_Shach_Orth_Ashrei 2_Study Minor.xml',
  'shabbat-avot': '1.2.3.210.1.1b_Shab_Shach_Orth_Avot_HShMlch Avot.xml',
  'ein-keiloheinu': '1.2.3.470.3_Shab_Musaf_Orth_Ein Keiloheinu_Freudenthal.xml',
  'kaddish-yatom': '1.2.3.480.1_Shab_Musaf_Orth_Kaddish Yatom_text.xml',
  'vhu-rachum': '1.1.2.020.1.2b_Chol_Arvit_Orth_Vehu Rachum_Low AhvRab.xml',
};
/** Each folder's one changed setting (README.txt; options.ts lists). */
const OPTS: Record<string, TefSpeakOpts> = {
  default: {},
  'voice-child': { voice: 0 }, 'voice-soprano': { voice: 1 }, 'voice-alto': { voice: 2 }, 'voice-tenor': { voice: 3 }, 'voice-bass': { voice: 5 },
  'pitch-plus2': { pitch: 2 }, 'pitch-minus3': { pitch: -3 },
  'pron-ashk-trad': { accent: 'Ashkenazi Traditional' }, 'pron-ashk-mod': { accent: 'Ashkenazi Modern' },
  'pron-us-seph': { accent: 'U.S. Sephardi' }, 'pron-galician': { accent: 'Galician' },
  'speed-up1': { speed: 5 }, 'speed-down1': { speed: 3 },
  'sing-off': { sing: false },
  'season-early-winter': {}, 'season-late-winter': {},
  'day-rosh-chodesh': { select: { specialDay: 1 } }, 'day-aseret-yemei-teshuvah': { select: { specialDay: 9 } },
  'others-alone': {}, 'others-3to9': {},
  'part-reader': { select: { part: 1 } }, 'part-congregant': { select: { part: 2 } },
  'youare-female': {},
};

const prayers = new Map<string, ReturnType<typeof parsePrayer>>();
const prayer = (name: string) => {
  let p = prayers.get(name);
  if (!p) { p = parsePrayer(readData2009(`prayers/${FILES[name]}`)); prayers.set(name, p); }
  return p;
};
const read = (rel: string) => fs.readFileSync(path.join(DIR, rel), 'latin1');
/** The first differing `[:index mark` chunk, for a readable failure. */
function firstDiff(want: string, got: string): string {
  const a = want.split(/(?=\[:index mark )/), b = got.split(/(?=\[:index mark )/);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return `chunk ${i}: want ${JSON.stringify(a[i])} got ${JSON.stringify(b[i])}`;
}

const cases: [string, string][] = [];
for (const v of fs.readdirSync(DIR).sort()) {
  if (!fs.statSync(path.join(DIR, v)).isDirectory()) continue;
  for (const f of fs.readdirSync(path.join(DIR, v)).sort()) cases.push([v, f.replace(/\.txt$/, '')]);
}

describe('the fixtures are the door\'s capture', () => {
  it('every file matches SHA256SUMS, and the sums list 95 strings and the README', () => {
    const lines = read('SHA256SUMS').trim().split('\n');
    expect(lines.length).toBe(96);
    for (const l of lines) {
      const [sum, rel] = l.split(/\s+\.\//);
      expect(crypto.createHash('sha256').update(fs.readFileSync(path.join(DIR, rel))).digest('hex'), rel).toBe(sum);
    }
    expect(cases.length + 1).toBe(95); // + play-selected-word-vhu.txt
    expect(Object.keys(OPTS).sort()).toEqual([...new Set(cases.map((c) => c[0]))].sort());
  });
});

describe('tefSpeech = Tefillah Trainer 2.1, byte for byte (Play svc strings, one per prayer)', () => {
  it.each(cases)('%s/%s', (v, name) => {
    const want = read(`${v}/${name}.txt`);
    const got = tefSpeech(prayer(name), OPTS[v]).text;
    expect(got === want, firstDiff(want, got)).toBe(true);
  });
  it("the toolbar's Play: only the selected word (V'hu Rachum's first, W:HW.)", () => {
    const want = read('play-selected-word-vhu.txt');
    const got = tefSpeech(prayer('vhu-rachum'), { word: { verse: 0, word: 0 } }).text;
    expect(got === want, firstDiff(want, got)).toBe(true);
  });
});

// The app plays the 2014 copy (TT_DATA_DIR). Only where that text gives the captured strings is a prayer shown as gated
// (ui/prayers/play.ts GATED_PRAYERS); the other two Demo prayers' 2014 text differs, so they are shown UNVERIFIED.
describe('on the 2014 text the app plays: GATED_PRAYERS are exactly the Demo prayers whose strings match', () => {
  const p2014 = new Map<string, ReturnType<typeof parsePrayer>>();
  const prayer14 = (name: string) => {
    let p = p2014.get(name);
    if (!p) { p = parsePrayer(readData(`prayers/${FILES[name]}`)); p2014.set(name, p); }
    return p;
  };
  const matches = (name: string) => cases.filter(([, n]) => n === name).every(([v]) => tefSpeech(prayer14(name), OPTS[v]).text === read(`${v}/${name}.txt`));
  const demo = ['weekday-avot', 'ashrei', 'shabbat-avot', 'ein-keiloheinu', 'kaddish-yatom'];
  it.each(demo)('%s', (name) => {
    const gated = GATED_PRAYERS.has(FILES[name]);
    expect(matches(name), `${name}: 2014 text gives the captures in every variation`).toBe(gated);
    expect(gated || !!UNGATED_DEMO[FILES[name]], `${name}: an ungated Demo prayer says why`).toBe(true);
  });
  it('GATED_PRAYERS names no other prayer', () => {
    expect([...GATED_PRAYERS].every((f) => demo.some((n) => FILES[n] === f))).toBe(true);
  });
});
