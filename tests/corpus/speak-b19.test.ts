// THE b19 GATE (reference batch 19, 2026-12-05: tt-handoff/shots/b19/README.txt; no SHA256SUMS there yet, so the sums
// below are of the files as copied to tests/fixtures/golden/b19-*). TT6 6.0.422.
//   1a. The installed "tropedef megillot.xml" is ours byte for byte (sha256 a40a0550…): checked here on our copy.
//   1b. Es18A's exercise Play: gated in tests/corpus/speak-tutor.test.ts (R-MELODY-KIND).
//   1c. b19-1c-est1_22-jacobson-play-to-end-of-verse.txt: Megillat Esther, melody "Ashkenazic - Jacobson", word 1 of
//       Est 1:22 selected, Play (with options) > Play to end of Verse: marks 1405–1468 (64 marks).
// 1c is TAINTED (reference b26 3, b29): it was taken after the Es18A tutorial had run in the same session, a state that
// sang Est 1:22 without its MELODY-kind passage and numbered the marks 4 on (the status bar read "(EST 11:1)"). We do
// not copy that state. It is no longer gated: the fresh-launch captures of the same play (b29-1) and of Est 2:4 (b29-2)
// are, in tests/corpus/speak-b29.test.ts. The file is kept; here only its identity and that ours is not it.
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
import { dataDir, evidenceDir, readData } from '../helpers/data';

const FILE = 'b19-1c-est1_22-jacobson-play-to-end-of-verse.txt';
const golden = () => fs.readFileSync(path.join(evidenceDir, FILE), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const esther = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === 'Megillot')!.options.find((o) => o.type === 'Esther')!;
const jacobson = styles.find((s) => s.type === 'Esther' && s.name === 'Ashkenazic - Jacobson')!;
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

const ch1 = () => {
  const t = tabParts(esther)[0];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const at = (w: ReturnType<typeof ch1>) => `${w.l.rows.findIndex((r) => r.chapter === 1 && r.verse === 22)}.0`;
const chant = (style: Style) => {
  const w = ch1();
  const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: at(w), focus: at(w) }, w.groups, w.l.nMain);
  const r = readerChant(db, esther, w.t.key, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const marks = (s: string) => splitMarks(s).marks;
const num = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const body = (s: string) => marks(s).map((m) => m.replace(/^\[:index mark \d+\]/, ''));

describe('b19', () => {
  it('1a: our tropedef megillot.xml is the installed 422 file (a40a0550…)', () => {
    expect(sha(fs.readFileSync(path.join(dataDir, 'encodings', 'tropedef megillot.xml')))).toBe('a40a055062e76148370aa89aa019fef972ed6ea53f0a069dfda56a50913f8d2e');
  });
  it('positive control: the copy is the door\'s file; 64 marks, 1405–1468; the selected word is Est 1:22 w1', () => {
    expect(sha(golden())).toBe('5f5f8691d99bb29141fcad711ab75130db496500cc4cb247ab41325632cb690a');
    const m = marks(golden());
    expect([num(m[0]), num(m[m.length - 1]), m.length]).toEqual([1405, 1468, 64]);
    const w = ch1();
    expect(w.l.rows[Number(at(w).split('.')[0])].text.split(' ')[0]).toBe('WA/Y.I$:LA70X');
    expect(jacobson.melodies.find((x) => x.loc === 'EST1:22' && x.type === 'MELODY')).toMatchObject({ startWord: 11, endWord: 17 });
  });
  it('1c TAINTED (not gated): ours sings the EST1:22 passage (b29-1), so it is not the after-tutorial capture', () => {
    expect(marks(chant(jacobson)).map(num)[0]).toBe(1401);
    expect(body(chant(jacobson))).not.toEqual(body(golden()));
  });
});
