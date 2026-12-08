// THE b23b GATE (reference batch 23b, regional accents on Habakkuk, bead tt-eyk; tt-handoff/shots/b23b/README.txt, SHA256SUMS
// verified; copies in tests/fixtures/golden/b23b-*). TT6 6.0.422, a fresh launch for each capture, "Shavuot: Haftarah
// Day 2" (Hab 2:20 + 3:1–19, both sections ticked, the default "Ashkenazic - Common Melody"), opened from the Recent
// list, w1 = "(HAB 2:20) Trope: TIPCHA", What you hear > Accent set (the panel shots show it), toolbar Play: the same
// call as m524d (tests/corpus/speak-hear.test.ts), one string for both sections, marks 0–825, 20 verse ends.
//   ashkmodern  Ashkenazi Modern       31,937 B
//   sephardi    Sephardi               31,939 B
//   sephtrad    Sephardi Traditional   32,260 B
//   ussephardi  U.S. Sephardi          32,286 B
// Through the app's play path (playSpan → readerChant, DEFAULT_PREFS + the accent). Results: docs/OBSERVED.md "reference batch
// 23b", docs/M5-ACCENTS.md. All four are byte for byte with no code change. They settle R-ACCENT-UNSEEN's last two
// items: the divine name read as Elohim (Hab 3:19 Y:HWIH, marks 774–777) takes each accent like any word (Ashkenazi
// Modern, Sephardi, Sephardi Traditional = the default `E1 | L O | H 'IY | 'IY M`; U.S. Sephardi `US_LL` for the L), and
// the chataf qamats (Hab 3:7 )FH:FL"Y, marks 282–283) is O1 under all four (the qamats before it is each accent's own
// qamats token: Ashkenazi Modern O2, the Sephardi three AH).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { ACCENT_DEFS, accentByName, type AccentDef } from '../../src/core/speak/accents';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, type PlayRequest } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const HAB = sedrot.find((r) => r.name === 'Shavuot')!.options.find((o) => o.type === 'Haftarah' && o.parts[0]?.raw === 'HAB2:20-2:20')!;
const CM = 'Ashkenazic - Common Melody';

type Case = { f: string; accent: string; bytes: number; sha: string };
const AM: Case = { f: 'b23b-hab-ashkmodern.txt', accent: 'Ashkenazi Modern', bytes: 31937,
  sha: '65445741786d21a4407af5f76b246c35be7d533fbac5c69a533e78ca80e4467e' };
const SE: Case = { f: 'b23b-hab-sephardi.txt', accent: 'Sephardi', bytes: 31939,
  sha: '9981c39e5a490a80d561ff45d2fdf4cfcf4db44b45d7eeb6dcd023fb9c7d30b8' };
const ST: Case = { f: 'b23b-hab-sephtrad.txt', accent: 'Sephardi Traditional', bytes: 32260,
  sha: '3fec36459bf67e925bbeecfffce7cd4dc5e47f3de72db19380187b49d775b669' };
const US: Case = { f: 'b23b-hab-ussephardi.txt', accent: 'U.S. Sephardi', bytes: 32286,
  sha: 'ca4d1c6b5529f64102b826b3ee7256fd9b3c5f48c9dd84a6c7258a35e8ff0d70' };
const CASES = [AM, SE, ST, US];
const M524D = 'm524d-hab-shavuot2-default.txt', M524D_GAL = 'm524d-hab-shavuot2-galician.txt';

const PLAY: PlayRequest = { kind: 'play' };
const style = () => chosenStyle(styles, styleType(HAB.type), undefined)!;
/** The app's call: toolbar Play from the first tab's w1, the panel's accent `accent` ('' = blank, the default). */
const text = (accent: string) => {
  const t = tabParts(HAB)[0];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const sp = playSpan(PLAY, { anchor: '0.0', focus: '0.0' }, w.groups, l.nMain);
  const r = readerChant(db, HAB, t.key, {}, sp, style(), { ...DEFAULT_PREFS, accent });
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
/** The same call with an accent's definition changed (put first under the same name for this one call; taken out again). */
function withAccent(a: AccentDef): string {
  const defs = ACCENT_DEFS as AccentDef[];
  defs.unshift(a);
  try { return text(a.name); } finally { defs.shift(); }
}
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const def = (name: string) => ACCENT_DEFS.find((a) => a.name === name)!;

describe('b23b: the four captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–825, 20 verse ends, one speak call); Hab 2:20 + 3:1–19, ${CM}`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, 825, 826]);
      expect(m.filter((x) => x.includes('.]')).length).toBe(20);
      expect(golden(c.f.replace('.txt', '.times')).trim()).toBe(`1 0.000 ${c.bytes}`); // one speak() call, the whole string
      expect(style().name).toBe(CM);
      expect(accentByName(c.accent)?.name).toBe(c.accent);
      expect(tabParts(HAB).map((t) => `${t.range.book} ${t.range.from.ch}:${t.range.from.v}-${t.range.to.ch}:${t.range.to.v}`))
        .toEqual(['hab 2:20-2:20', 'hab 3:1-3:19']);
      // the four differ from each other and from m524d (default and Galician)
      expect(new Set([...CASES.map((x) => golden(x.f)), golden(M524D), golden(M524D_GAL)]).size).toBe(6);
    });
    it(`BYTE GATE: ${c.accent}, Hab 2:20 + 3:1–19`, () => {
      const o = text(c.accent), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('positive control: the same call with the accent blank is m524d byte for byte (the call is m524d\'s)', () => {
    expect(report(text(''), golden(M524D))).toBe('byte-identical');
  });
}, 120000);

// The marks the batch settles (ours = golden; the reds below show the rules decide them)
const at = (c: Case, ks: number[]) => { const o = marksOf(text(c.accent)), g = marksOf(golden(c.f)); return [ks.map((k) => o[k]), ks.map((k) => g[k])]; };
const strip = (m: string) => m.replace(/^\[:index mark \d+\]/, '');
describe('b23b: what the captures settle', () => {
  it('Elohim (Hab 3:19 Y:HWIH, marks 774–777): Ashkenazi Modern, Sephardi, Sephardi Traditional = the default; U.S. Sephardi `US_LL`', () => {
    const dflt = marksOf(golden(M524D)).slice(774, 778).map(strip);
    expect(dflt).toEqual(['[E1<326,220> ]', '[L <0,220>O <326,220> ]', "[H <0,220>'IY<326,220>-] ", "['IY<326,165>M <0,165> ]"]);
    for (const c of [AM, SE, ST]) {
      const [o, g] = at(c, [774, 775, 776, 777]);
      expect(g.map(strip), c.accent).toEqual(dflt);
      expect(o).toEqual(g);
    }
    const [o, g] = at(US, [774, 775, 776, 777]);
    expect(g.map(strip)).toEqual([dflt[0], '[US_LL<0,220>O <326,220> ]', dflt[2], dflt[3]]);
    expect(o).toEqual(g);
  });
  it('chataf qamats (Hab 3:7 )FH:FL"Y, marks 282–283): O1 under all four; the qamats before it is the accent\'s qamats (O2 / AH)', () => {
    const want: Record<string, [string, string]> = {
      'Ashkenazi Modern': ['[JH<10,>O2<326,165> ]', '[H <0,165>O1<326,165> ]'],
      Sephardi: ['[JH<10,>AH<326,165> ]', '[H <0,165>O1<326,165> ]'],
      'Sephardi Traditional': ['[JH<10,>AH<326,165> ]', '[H <0,165>O1<326,165> ]'],
      'U.S. Sephardi': ['[JH<10,>AH<326,165> ]', '[H <0,165>O1<326,165> ]'],
    };
    for (const c of CASES) {
      const [o, g] = at(c, [282, 283]);
      expect(g.map(strip), c.accent).toEqual(want[c.accent]);
      expect(o).toEqual(g);
    }
  });
});

describe('b23b: the gates go red', () => {
  it('red: each capture against our call with the accent blank (first diff mark)', () => {
    expect(CASES.map((c) => firstDiff(text(''), golden(c.f))?.mark)).toEqual(BLANK_FIRST);
  });
  it('red: Sephardi Traditional capture vs Sephardi; U.S. Sephardi capture vs Sephardi; Ashkenazi Modern capture vs Ashkenazi Traditional', () => {
    expect([firstDiff(text('Sephardi'), golden(ST.f))?.mark, firstDiff(text('Sephardi'), golden(US.f))?.mark,
      firstDiff(text('Ashkenazi Traditional'), golden(AM.f))?.mark]).toEqual(OTHER_ACCENT_FIRST);
  });
  it('red: the chataf qamats as O2 (the qamats gadol token) under Ashkenazi Modern → FAIL at mark 283', () => {
    const am = def('Ashkenazi Modern');
    expect(firstDiff(withAccent({ ...am, vowels: { ...am.vowels, chatafQamats: 'O2' } }), golden(AM.f))?.mark).toBe(283);
    expect(ACCENT_DEFS).toHaveLength(6); // the variant is gone again
  });
  it('red: Elohim on the default tokens (89d81da\'s reverted rule, U.S. Sephardi mark 775 `L `) is not the capture', () => {
    const g = golden(US.f), forged = g.replace('[:index mark 775][US_LL<0,220>', '[:index mark 775][L <0,220>');
    expect(forged).not.toBe(g);
    expect(firstDiff(text(US.accent), forged)?.mark).toBe(775);
  });
}, 120000);

// accent blank (= m524d): Ashkenazi Modern at mark 2 (Hab 2:20 the Adonai reading's qamats `N 'O2 Y`); Sephardi at 78 (Hab
// 3:2 the `sound` glottal mode: no AL between like vowels); Sephardi Traditional at 35 (its first ayin `NG`); U.S. Sephardi
// at 6 (Hab 2:20 H"YKA74L: the plain kaf `CH` for the default `CZ`, and `US_LL`)
const BLANK_FIRST = [2, 78, 35, 6];
// Sephardi Traditional vs Sephardi: 35 (ayin `NG`); U.S. Sephardi vs Sephardi: 6 (the same word); Ashkenazi Modern vs
// Traditional: 1 (Hab 2:20 the Adonai reading's holam: Traditional `O2 Y`, Modern `O`)
const OTHER_ACCENT_FIRST = [35, 6, 1];
