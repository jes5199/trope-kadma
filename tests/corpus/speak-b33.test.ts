// THE b33 GATE (reference batch 33, 2026-12-05: tt-handoff/shots/b33/README.txt 1-2, SHA256SUMS verified; the copies in
// tests/fixtures/golden/b33-*). TT6 6.0.422, a FRESH launch (br.sh) each, Megillat Esther, w1 selected, Play (with
// options) > Play to end of Verse. Item 1 bisects R-ESTHER-MARK-OFFSET with first marks at chapter starts (session
// state does not shift them: the reference's Spiro 2:5 as a session's 2nd Play is byte-identical). Item 2: Jacobson 8:14.
//
// R-ATTRIB-ONLY (context.ts selectIn; docs/M2-RESEARCH.md 2026-12-05 b33): before it, Jacobson was exact at every
// start and Spiro short by 1 (2:5), 2 (6:1, 7:1), 3 (8:1) and 4 (8:15, golden b30-6b). The deficit enters once in each of
// Est 1:1-2:4, 2:5-5:14, 7:1-7:10 and 8:1-8:14, and never in 6:1-6:14. The one construct with exactly that count is a
// MUNACH before ETNACHTA inside a Spiro EICHAH ATTRIB passage (1:7 w5, 2:6 w8, 7:4 w6, 8:6 w6): Spiro's MUNACH has an
// EICHAH context (BEFORE=ZAKEF_KATON) but none before ETNACHTA, and we sang the plain BEFORE=ETNACHTA `^c f4` (one
// note after the upbeat). The original sings one note more: the DEFAULT `^f a-8 g8`. Rule: a unit in an ATTRIB passage
// whose trope has contexts for that ATTRIB takes a matching one of those, else the DEFAULT, never a plain context.
// Jacobson's MUNACH has ATTRIB=EICHAH BEFORE=ETNACHTA, so it is untouched. The red: Spiro with its MUNACH EICHAH
// context renamed (the trope then has none, the rule does not apply) is short by 1 at 2:5 again.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES } from '../../src/core/melody/styles';
import { splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { evidenceDir, readData } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const esther = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === 'Megillot')!.options.find((o) => o.type === 'Esther')!;
const style = (name: string) => styles.find((s) => s.type === 'Esther' && s.name === name)!;
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

const tab = (ch: number) => {
  const t = tabParts(esther)[ch - 1];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const chant = (s: Style, ch: number, vs: number) => {
  const w = tab(ch);
  const k = `${w.l.rows.findIndex((r) => r.chapter === ch && r.verse === vs)}.0`;
  const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: k, focus: k }, w.groups, w.l.nMain);
  const r = readerChant(db, esther, w.t.key, {}, sp, s, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const num = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const firstLast = (s: string) => { const m = splitMarks(s).marks; return [num(m[0]), num(m[m.length - 1])]; };

const J = 'Ashkenazic - Jacobson', S = 'Ashkenazic - Spiro';
const CASES = [
  { f: 'b33-1-jac-est3_1-play-to-end-of-verse.txt', style: J, ch: 3, vs: 1, bytes: 3692, first: 3121, last: 3211, sha: 'b311a5e9557bdf5726fc3d0b8c7b75be0750211573557ad1e3d8d282b67b2ea3' },
  { f: 'b33-1-jac-est4_1-play-to-end-of-verse.txt', style: J, ch: 4, vs: 1, bytes: 3426, first: 4317, last: 4400, sha: 'c39b57ab74994d0f0a1ed1c622fabd2d0b618ae00f60a99c6fab2d170e1513f2' },
  { f: 'b33-1-jac-est5_1-play-to-end-of-verse.txt', style: J, ch: 5, vs: 1, bytes: 4179, first: 5390, last: 5490, sha: '4784615165fe503c091d5283cdc7a5b25d787d44ac32a471afd01d7f20362b39' },
  { f: 'b33-1-spi-est2_5-play-to-end-of-verse.txt', style: S, ch: 2, vs: 5, bytes: 2354, first: 1805, last: 1861, sha: '3907a97541d9ad54d3cc53711d2bcd96d964a26e6fe7acd1ab7d00f408c424f9' },
  { f: 'b33-1-spi-est6_1-play-to-end-of-verse.txt', style: S, ch: 6, vs: 1, bytes: 3252, first: 6644, last: 6722, sha: '5b1c04ad53e5136a2d1d1af5158258c5846c79400461978c7283de3f636a9bb0' },
  { f: 'b33-1-spi-est7_1-play-to-end-of-verse.txt', style: S, ch: 7, vs: 1, bytes: 1106, first: 7690, last: 7712, sha: '27eab9ed795e1087c4916844d3fb522fba89d43474868756e62aa037c61c8581' },
  { f: 'b33-1-spi-est8_1-play-to-end-of-verse.txt', style: S, ch: 8, vs: 1, bytes: 3430, first: 8450, last: 8531, sha: '3ca858d08ab9684cb25fd21dcc7c874da8bf95c43e2b26fa4f341ec830570dbf' },
  // b37 1 (2026-12-05): Spiro 2:6, whose w8 is the munach before the etnachta inside the EICHAH passage that R-ATTRIB-ONLY
  // sings with the DEFAULT melody (inferred from the b33 mark counts); this capture confirms the pitches.
  { f: 'b37-1-spi-est2_6-play-to-end-of-verse.txt', style: S, ch: 2, vs: 6, bytes: 2889, first: 1863, last: 1932, sha: '3630b54a94c5c1c252b015efa201f7c3ef48dd6e1eb399ea581e0e09faaf2b3a' },
  { f: 'b33-2-jac-est8_14-play-to-end-of-verse.txt', style: J, ch: 8, vs: 14, bytes: 2657, first: 9234, last: 9296, sha: '83b02ac14056c0c42c933c8d3d602d5b0358e176ad75652b12b960c54bba773c' },
];

/** Spiro with its MUNACH ATTRIB="EICHAH" context renamed: the trope has no EICHAH context, so R-ATTRIB-ONLY is off for it */
const noMunachEichah = (s: Style): Style => {
  const tropes = new Map(s.tropes);
  const m = tropes.get('MUNACH')!;
  tropes.set('MUNACH', { ...m, contexts: m.contexts.map((c) => (c.attrs.ATTRIB === 'EICHAH' ? { ...c, attrs: { ...c.attrs, ATTRIB: 'xEICHAH' } } : c)) });
  return { ...s, tropes };
};

describe('b33 1-2: Esther fresh-launch Play to end of Verse, byte for byte', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file, ${c.bytes} B, marks ${c.first}–${c.last}`, () => {
      const g = golden(c.f);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect(firstLast(g)).toEqual([c.first, c.last]);
    });
    it(`${c.style.replace('Ashkenazic - ', '')} Est ${c.ch}:${c.vs} BYTE FOR BYTE (first mark ${c.first})`, () => {
      expect(chant(style(c.style), c.ch, c.vs)).toBe(golden(c.f));
    });
  }
  it('control: the rename leaves the trope list and every other context alone, and MUNACH had an EICHAH context', () => {
    const s = style(S), r = noMunachEichah(s);
    expect(s.tropes.get('MUNACH')!.contexts.filter((c) => c.attrs.ATTRIB === 'EICHAH')).toHaveLength(1);
    expect([...r.tropes.keys()]).toEqual([...s.tropes.keys()]);
    expect(r.tropes.get('MUNACH')!.contexts.filter((c) => c.attrs.ATTRIB === 'EICHAH')).toHaveLength(0);
  });
  it('red (R-ATTRIB-ONLY off for Spiro\'s MUNACH): the old deficit is back, 2:5 starts at 1804 (golden 1805), 8:1 at 8447 (8450)', () => {
    const r = noMunachEichah(style(S));
    expect(firstLast(chant(r, 2, 5))[0]).toBe(1804);
    expect(firstLast(chant(r, 8, 1))[0]).toBe(8447);
    // b37 1: the word itself (2:6 w8) is captured now: with the plain before-etnachta melody it is not the golden
    expect(chant(r, 2, 6)).not.toBe(golden('b37-1-spi-est2_6-play-to-end-of-verse.txt'));
  });
}, 120000);
