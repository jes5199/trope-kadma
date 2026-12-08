// THE b29 GATE (reference batch 29, 2026-12-05: tt-handoff/shots/b29/README.txt, SHA256SUMS verified; the copies in
// tests/fixtures/golden/b29-*). TT6 6.0.422, a FRESH launch (baseline prefs, no tutorial run), Megillat Esther from
// "Megillot only", melody "Ashkenazic - Jacobson", word 1 selected, Play (with options) > Play to end of Verse:
//   1. Est 1:22: 3,012 B, marks 1401–1470. 2. Est 2:4: 2,171 B, marks 1679–1728.
// What they show (R-MELODY-KIND in readings, docs/M2-RESEARCH.md): a reading verse's own MELODY-kind entry IS sung, as in
// the tutor: word n of the verse (its number in the verse) sings the TROPE named by the LOC, context ATTRIB="n".
// Jacobson EST1:22 covers w11–17, EST2:4 w1–14. Replaces the b19 1c gate (taken after the Es18A tutorial: TAINTED).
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
const jacobson = styles.find((s) => s.type === 'Esther' && s.name === 'Ashkenazic - Jacobson')!;
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

const tab = (ch: number) => {
  const t = tabParts(esther)[ch - 1];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const chant = (style: Style, ch: number, vs: number) => {
  const w = tab(ch);
  const k = `${w.l.rows.findIndex((r) => r.chapter === ch && r.verse === vs)}.0`;
  const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: k, focus: k }, w.groups, w.l.nMain);
  const r = readerChant(db, esther, w.t.key, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
/** the style without its MELODY-kind entries (the red: the passage not sung) */
const noPassages = (s: Style): Style => ({ ...s, melodies: s.melodies.filter((m) => m.type.toUpperCase() !== 'MELODY') });
const marks = (s: string) => splitMarks(s).marks;
const num = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);

const CASES = [
  { f: 'b29-1-est1_22-jacobson-fresh-play-to-end-of-verse.txt', ch: 1, vs: 22, sha: '9a2de81f3eb1e1f7e9bd8fe3b5a663cd61c63abf66b5c2bcad6994226a2c2e67', bytes: 3012, first: 1401, last: 1470 },
  { f: 'b29-2-est2_4-jacobson-fresh-play-to-end-of-verse.txt', ch: 2, vs: 4, sha: 'fd48c3feaa4b6edd8b2daf4b9e6dd88189c578463e79f9378098da21378b299b', bytes: 2171, first: 1679, last: 1728 },
];

describe('b29', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file, ${c.bytes} B, marks ${c.first}–${c.last}`, () => {
      const g = golden(c.f);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      const m = marks(g);
      expect([num(m[0]), num(m[m.length - 1])]).toEqual([c.first, c.last]);
    });
    it(`Est ${c.ch}:${c.vs} (Jacobson, fresh launch) byte for byte`, () => {
      expect(chant(jacobson, c.ch, c.vs)).toBe(golden(c.f));
    });
    it(`red: Est ${c.ch}:${c.vs} without the MELODY-kind passage sung is not the golden`, () => {
      expect(chant(noPassages(jacobson), c.ch, c.vs)).not.toBe(golden(c.f));
    });
  }
});
