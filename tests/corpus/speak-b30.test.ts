// THE b30 GATE (reference batch 30, 2026-12-05: tt-handoff/shots/b30/README.txt 6, SHA256SUMS verified; the copies in
// tests/fixtures/golden/b30-*). TT6 6.0.422, a FRESH launch (br.sh), Megillat Esther, word 1 selected (status
// "[A special melody is used for this verse.]"), Play (with options) > Play to end of Verse:
//   6a. Jacobson Est 6:1: 3,252 B, marks 6362–6440. 6b. Spiro Est 8:15: 2,973 B, marks 9713–9781.
// Both verses are MELODY-kind passages of their style (R-MELODY-KIND-READING, b29): the red is the style without them.
// 6b also shows R-MELODY-KIND-DISPLACES (EST8:15 w17–18, ATTRIB INVITATIONAL, sung with the DEFAULT contexts: the verse's
// MELODY entry displaces its ATTRIB) and A10 (w2's paseq takes no rest in a passage): passages.ts, events.ts.
// R-ESTHER-MARK-OFFSET (RESOLVED, reference b33): the mark numbers were 1 (6a) and 4 (6b) low. 6a closed with the song,
// eichah-haft and door30 merges; 6b's 4 were Spiro's four EICHAH munachs before an etnachta, which sing the DEFAULT
// (context.ts R-ATTRIB-ONLY; the bisection: tests/corpus/speak-b33.test.ts). Both are now plain byte gates.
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
  { f: 'b30-6a-est6_1-jacobson-fresh-play-to-end-of-verse.txt', style: 'Ashkenazic - Jacobson', ch: 6, vs: 1, offset: 0, sha: '17719c39d7a43be6b0f685210993ad758666bf9d2a1f3077d58667de5b1da2dc', bytes: 3252, first: 6362, last: 6440 },
  { f: 'b30-6b-est8_15-spiro-fresh-play-to-end-of-verse.txt', style: 'Ashkenazic - Spiro', ch: 8, vs: 15, offset: 0, sha: '1a727370109faeed50400f27ba6ddebdcef0196a391ee1ac26ab122067079f78', bytes: 2973, first: 9713, last: 9781 },
];

describe('b30', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file, ${c.bytes} B, marks ${c.first}–${c.last}`, () => {
      const g = golden(c.f);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      const m = marks(g);
      expect([num(m[0]), num(m[m.length - 1])]).toEqual([c.first, c.last]);
    });
    it(`Est ${c.ch}:${c.vs} (${c.style}, fresh launch) byte for byte but the mark numbers (RATCHET: ours ${c.offset})`, () => {
      const renumbered = golden(c.f).replace(/\[:index mark (\d+)\]/g, (_, n) => `[:index mark ${Number(n) + c.offset}]`);
      expect(chant(style(c.style), c.ch, c.vs)).toBe(renumbered);
    });
    // Jacobson 6:1 became byte for byte once song, eichah-haft and door30 were merged together (2026-12-05; which change closed
    // the -1 is not isolated). Spiro 8:15 with R-ATTRIB-ONLY (b33).
    (c.offset === 0 ? it : it.fails)(`Est ${c.ch}:${c.vs} BYTE FOR BYTE${c.offset === 0 ? '' : ' (fails: R-ESTHER-MARK-OFFSET, the ratchet above)'}`, () => {
      expect(chant(style(c.style), c.ch, c.vs)).toBe(golden(c.f));
    });
    it(`red: Est ${c.ch}:${c.vs} without the MELODY-kind passage sung is not the golden`, () => {
      expect(chant(noPassages(style(c.style)), c.ch, c.vs)).not.toBe(golden(c.f));
    });
  }
});
