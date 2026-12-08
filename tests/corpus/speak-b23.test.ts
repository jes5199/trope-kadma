// THE b23 GATE (reference batch 23, regional accents, bead tt-eyk; tt-handoff/shots/b23/README.txt, SHA256SUMS verified; copies
// in tests/fixtures/golden/b23-*). TT6 6.0.422, a fresh launch for each capture, the reading's default melody, What you
// hear > Accent set (the panel shots show it), Play (with options) > Play to end of Aliyah from the first word of
// section 1 / Rishon. Through the app's play path (playSpan → readerChant, DEFAULT_PREFS + the accent).
//   1   M'tzora "Shabbat HaGadol" haftarah (Mal 3:4–24, then Section 2 = 3:23 again), Galician: marks 0–1286, 22 verse ends
//   2a  Shavuot "Day 2 (Shabbat)", Rishon (Deu 14:22–29), Ashkenazi Modern: marks 0–651
//   2b  the same, U.S. Sephardi: marks 0–651
//   3   Noach "Haftarah - Most Ashkenazim" (Isa 54:1–55:5), Ashkenazi Traditional: marks 0–1112
//   4a  B'reisheet Rishon (Gen 1:1–2:3), Sephardi: marks 0–1830
//   4b  the same, Sephardi Traditional: marks 0–1830
// Results: docs/OBSERVED.md "reference batch 23", docs/M5-ACCENTS.md. All six are byte for byte with no code change. They
// settle: Jerusalem's carried hiriq under Galician (Mal 3:4, marks 20–22 `sh u | l 'u | iy m`: the carried vowel is a
// hiriq, the qamats before it open), chataf qamats under Ashkenazi Traditional (Isa 54:2 )FH:FL"81K:, marks 69–70
// `JH O2 | H O1`: kept O1), and R-GAL-QAMATS on a third reading (Malachi). None of them holds the divine name read as
// Elohim (Gen 1 has the word )ELOHIYM, already in m428), so Elohim under Ashkenazi Modern / Sephardi / Sephardi
// Traditional / U.S. Sephardi stays UNVERIFIED (tests/unit/accents.test.ts).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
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
const opt = (r: string, type: string, name: string) => sedrot.find((x) => x.name === r)!.options.find((o) => o.type === type && o.name === name)!;

type Case = { f: string; o: SedrotOption; accent: string; style: string; bytes: number; last: number; ends: number; sha: string; span: string };
const HAGADOL = opt("M'tzora", 'Haftarah', 'Shabbat HaGadol'), SHAV2 = opt('Shavuot', 'Torah', 'Day 2 (Shabbat)');
const NOACH = opt('Noach', 'Haftarah', 'Most Ashkenazim'), BR = opt("B'reisheet", 'Torah', 'Shabbat');
const CM = 'Ashkenazic - Common Melody';
const C1: Case = { f: 'b23-1-hagadol-galician.txt', o: HAGADOL, accent: 'Galician', style: CM, bytes: 50120, last: 1286, ends: 22,
  sha: '3690d5f8ba89a4a07111b26728b2d721edfc45877ec87a0c43781cae33f9954c', span: 'mal 3:4-3:24' };
const C2A: Case = { f: 'b23-2a-shavuot2-ashkmodern.txt', o: SHAV2, accent: 'Ashkenazi Modern', style: CM, bytes: 24604, last: 651, ends: 8,
  sha: '7fb115eee1963fa2190132962b44b87f48fbc3ed5ca0944ed09be3c0d6b3cc5e', span: 'deu 14:22-14:29' };
const C2B: Case = { f: 'b23-2b-shavuot2-ussephardi.txt', o: SHAV2, accent: 'U.S. Sephardi', style: CM, bytes: 24924, last: 651, ends: 8,
  sha: 'b6f77b528984e426d7e7c150a4c9b4fb1f2a1de1266df001cefd9f57b3302122', span: 'deu 14:22-14:29' };
const C3: Case = { f: 'b23-3-noach-haftarah-ashktrad.txt', o: NOACH, accent: 'Ashkenazi Traditional', style: CM, bytes: 43540, last: 1112, ends: 22,
  sha: 'f9e28e5070b85578d0a568079daf2aa9d5e9fac37ea1e29533eab32c4874612f', span: 'isa 54:1-55:5' };
const C4A: Case = { f: 'b23-4a-gen-rishon-sephardi.txt', o: BR, accent: 'Sephardi', style: CM, bytes: 71250, last: 1830, ends: 34,
  sha: 'f926f90158955e49c27c1df754567a22a130006d4029b340fb28050d0fdd6d44', span: 'gen 1:1-2:3' };
const C4B: Case = { f: 'b23-4b-gen-rishon-sephtrad.txt', o: BR, accent: 'Sephardi Traditional', style: CM, bytes: 71797, last: 1830, ends: 34,
  sha: '471e17d5b6b0a5666d44b29ca97c5a962bec1e9dd6d71f514388c0b5d7099a4f', span: 'gen 1:1-2:3' };
const CASES = [C1, C2A, C2B, C3, C4A, C4B];

const ALIYAH: PlayRequest = { kind: 'mode', mode: 'aliyah' };
const styleOf = (c: Case) => chosenStyle(styles, styleType(c.o.type), undefined)!;
/** The app's call for `c` with the panel's accent `accent` ('' = blank, the default). */
const run = (c: Case, accent = c.accent) => {
  const t = tabParts(c.o)[0];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const sp = playSpan(ALIYAH, { anchor: '0.0', focus: '0.0' }, w.groups, l.nMain);
  const r = readerChant(db, c.o, t.key, {}, sp, styleOf(c), { ...DEFAULT_PREFS, accent });
  if ('error' in r) throw new Error(r.error);
  return r;
};
const text = (c: Case, accent = c.accent) => run(c, accent).chant.text;
/** The same call with an accent's definition changed: the play path takes the accent by name, so the variant is put
 *  first under the same name for this one call (accentByName finds the first) and taken out again. */
function withAccent(c: Case, a: AccentDef): string {
  const defs = ACCENT_DEFS as AccentDef[];
  defs.unshift(a);
  try { return text(c, a.name); } finally { defs.shift(); }
}
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const noPitch = (m: string) => m.replace(/^\[:index mark \d+\]/, '').replace(/<\d+,\d*>/g, '<>');

describe('b23: the six captures', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks 0–${c.last}, ${c.ends} verse ends, one speak call); the tab and style are the described ones`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, c.last, c.last + 1]);
      expect(m.filter((x) => x.includes('.]')).length).toBe(c.ends);
      expect(golden(c.f.replace('.txt', '.times')).trim()).toBe(`1 0.000 ${c.bytes}`); // one speak() call, the whole string
      expect(styleOf(c).name).toBe(c.style);
      expect(accentByName(c.accent)?.name).toBe(c.accent);
      const r = tabRows(tabParts(c.o)[0], db);
      if ('error' in r) throw new Error(r.error);
      const rows = r.rows.slice(0, r.nMain);
      expect(`${rows[0].book} ${rows[0].chapter}:${rows[0].verse}-${rows.at(-1)!.chapter}:${rows.at(-1)!.verse}`).toBe(c.span);
    });
    it(`BYTE GATE: ${c.accent}, ${c.f.replace(/^b23-|\.txt$/g, '')}`, () => {
      const o = text(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it("HaGadol: Section 2 (Mal 3:23 again) is in the call, in the closing melody: the holam of HA/G.FDO71WL is `d 'O | 'O | 'oy l` (Galician `O` on a melisma's earlier notes, `oy` on its last)", () => {
    const g = marksOf(golden(C1.f)), ends = g.flatMap((m, k) => (m.includes('.]') ? [k] : []));
    const first = g.slice(ends[18] + 1, ends[19] + 1).map(noPitch), again = g.slice(ends[20] + 1, ends[21] + 1).map(noPitch);
    expect([first.length, again.length]).toEqual([52, 56]);
    expect(again.slice(0, 45)).toEqual(first.slice(0, 45));
    expect([first.slice(45, 46), again.slice(45, 48)]).toEqual([["[d <>'oy<>l <> ]"], ["[d <>'O <>-] ", "['O <>-] ", "['oy<>l <> ]"]]);
  });
  it("B'reisheet Rishon, Sephardi / Sephardi Traditional: marks 0–1830 have the phonemes of m428-accent-3 / -4 (every tab, 207 config)", () => {
    const m428 = (k: number) => fs.readFileSync(path.join(evidenceDir, `m428-accent-${k}.txt`), 'utf8').split('\n')
      .filter((l) => l.trim() && !l.startsWith('#')).pop()!;
    // the Rishon call ends at mark 1830 with the closing `  [JH]`; the whole-reading call goes on
    const head = (s: string) => marksOf(s).slice(0, 1831).map((m) => noPitch(m).replace(/ {2}\[JH\]$/, ''));
    expect(head(golden(C4A.f))).toEqual(head(m428(3)));
    expect(head(golden(C4B.f))).toEqual(head(m428(4)));
    expect(head(golden(C4A.f))).not.toEqual(head(m428(4)));
  });
}, 120000);

// The marks the batch settles (ours = golden; the reds below show the rules decide them)
const at = (c: Case, ks: number[]) => { const o = marksOf(text(c)), g = marksOf(golden(c.f)); return [ks.map((k) => o[k]), ks.map((k) => g[k])]; };
describe('b23: what the captures settle', () => {
  it("Galician, Jerusalem's carried hiriq (Mal 3:4 WI/YR75W.$FLF92_IM, marks 20–22): `sh u | l 'u | iy m` (the carried vowel is a hiriq; the qamats before it is open)", () => {
    const [o, g] = at(C1, [20, 21, 22]);
    expect(g).toEqual(['[:index mark 20][sh<0,196>u <326,196> ]', "[:index mark 21][l <0,247>'u <489,247> ]", '[:index mark 22][iy<326,220>m <0,220> ]']);
    expect(o).toEqual(g);
  });
  it('Ashkenazi Traditional, chataf qamats (Isa 54:2 )FH:FL"81K:, marks 69–70): `JH O2 | H O1`: the chataf qamats keeps O1; the qamats before it is O2', () => {
    const [o, g] = at(C3, [69, 70]);
    expect(g).toEqual(['[:index mark 69][JH<10,>O2<326,220> ]', '[:index mark 70][H <0,220>O1<326,220> ]']);
    expect(o).toEqual(g);
  });
  it('R-GAL-QAMATS on Malachi: every qamats gadol note of the call is the capture\'s, open `u` and closed `O` both', () => {
    // the two outcomes get tokens of their own; the capture must have `u` / `O` at exactly those notes
    const gal = ACCENT_DEFS[5];
    const probe = marksOf(withAccent(C1, { ...gal, qamats: { open: 'QOPEN', closed: 'QSHUT' } })), g = marksOf(golden(C1.f));
    expect(probe.length).toBe(g.length);
    let open = 0, shut = 0;
    probe.forEach((m, k) => {
      if (m.includes('QOPEN')) open++;
      if (m.includes('QSHUT')) shut++;
      if (m.includes('QOPEN') || m.includes('QSHUT')) expect(g[k], `mark ${k}`).toBe(m.replace(/QOPEN/g, 'u ').replace(/QSHUT/g, 'O '));
    });
    expect([open, shut]).toEqual(GAL_QAMATS_NOTES);
  });
});

describe('b23: the gates go red', () => {
  it('red: each capture against our call with the accent blank is not byte-identical (first diff mark)', () => {
    expect(CASES.map((c) => firstDiff(text(c, ''), golden(c.f))?.mark)).toEqual(BLANK_FIRST);
  });
  it('red: Ashkenazi Modern capture vs Ashkenazi Traditional; Sephardi Traditional capture vs Sephardi; U.S. Sephardi capture vs Sephardi', () => {
    expect([firstDiff(text(C2A, 'Ashkenazi Traditional'), golden(C2A.f))?.mark, firstDiff(text(C4B, 'Sephardi'), golden(C4B.f))?.mark,
      firstDiff(text(C2B, 'Sephardi'), golden(C2B.f))?.mark]).toEqual(OTHER_ACCENT_FIRST);
  });
  it('red: Galician qamats always `u` → FAIL; Ashkenazi Traditional with chataf qamats O2 → FAIL at mark 70', () => {
    const gal = ACCENT_DEFS[5], trad = ACCENT_DEFS[0];
    expect(firstDiff(withAccent(C1, { ...gal, qamats: { open: 'u ', closed: 'u ' } }), golden(C1.f))?.mark).toBe(GAL_ALWAYS_U);
    expect(firstDiff(withAccent(C3, { ...trad, vowels: { ...trad.vowels, chatafQamats: 'O2' } }), golden(C3.f))?.mark).toBe(70);
    expect(ACCENT_DEFS.map((a) => a.name)).toHaveLength(6); // the variants are gone again
  });
}, 120000);

// Galician, Mal 3:4–24 + 3:23 again: 154 open and 51 closed qamats gadol notes
const GAL_QAMATS_NOTES = [154, 51];
// accent blank: HaGadol at mark 0 (lower case), Ashkenazi Modern / Traditional at their first qamats (4), U.S. Sephardi at
// mark 1 (Deu 14:22 (A&."74R: the dagesh sin `S `, no gemination), Sephardi at 112 (Gen 1:1 )ET, the `sound` glottal
// mode), Sephardi Traditional at 48 (ayin `NG`)
const BLANK_FIRST = [0, 4, 1, 4, 112, 48];
// Ashkenazi Modern vs Traditional: 21 (Deu 14:22 HA/Y.OC"71) `YY O`: no holam O2 + glide); Sephardi Traditional vs
// Sephardi: 48 (ayin); U.S. Sephardi vs Sephardi: 1 (as above)
const OTHER_ACCENT_FIRST = [21, 48, 1];
// Galician qamats always `u`: mark 1 (Mal 3:4 W:/(FR:BFH, the (F closed before the shewa: `O`)
const GAL_ALWAYS_U = 1;
