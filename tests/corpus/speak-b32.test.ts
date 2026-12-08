// THE b32 GATE (reference batch 32 item 1, 2026-12-07: tt-handoff/shots/b32/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b32-1-*). TT6 6.0.422, baseline profile. D'varim "Haftarah - Eichah Melody" (ISA1:1-1:27), What
// you hear: Melody = "Ashkenazic - Common Melody" (Haftarah), Eichah Melody = "Ashkenazic - Rosen/JTS"; from 1:1 w1,
// Play (with options) > Play to end of Aliyah: one speak() call (.times), 52,353 B, marks 0–1369, 27 verse ends.
// Through the app's play path (playSpan → readerChant, DEFAULT_PREFS, the Eichah style as the second melody), the verse
// split as the banner says (core/melody/auxMelody.ts H19: Isa 1:1 and 1:27 standard, 1:2–26 Eichah).
// Byte for byte with no code change. It also settles R-EICHAH-T (events.ts AUX-PITCH): Rosen/JTS has PITCHBEND 0, Spiro
// +4, and both sing their verses at T +2 (the haftarah style's AUDIOPITCHBEND), so "the aux style's PITCHBEND − 2" is out.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { standardVerses } from '../../src/core/melody/auxMelody';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const FILE = { txt: 'b32-1-dvarim-haftarah-eichah-rosenjts.txt', times: 'b32-1-dvarim-haftarah-eichah-rosenjts.times' };
const SHA = { txt: '4e0c58c43f782e5a71c5d23609787376ef062cdea9dd44ed3eee104d1cfbe149', times: '8fef6872bf21ba76a5ef8862dc9a51e1abee3423e465d60bb0664f53d5109ac3' };
const golden = (ext: 'txt' | 'times') => fs.readFileSync(path.join(evidenceDir, FILE[ext]), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const DV_E = sedrot.find((r) => r.name === "D'varim")!.options.find((x) => x.name === 'Haftarah - Eichah Melody')!;
const HAFT = chosenStyle(styles, 'Haftarah', undefined)!;
const ROSEN = chosenStyle(styles, 'Eichah', 'Ashkenazic - Rosen/JTS')!;
const SPIRO = chosenStyle(styles, 'Eichah', undefined)!;
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);

const run = (aux: Style | null = ROSEN) => {
  const t = tabParts(DV_E).find((x) => x.key === 'R1')!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, l.nMain);
  const r = readerChant(db, DV_E, 'R1', {}, sp, HAFT, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};

describe('b32 1: D\'varim Eichah-melody haftarah, Eichah Melody = Rosen/JTS', () => {
  it('positive control: the door\'s bytes (52,353 B, marks 0–1369, 27 verse ends, one call); the option, styles and verse split are the described ones', () => {
    const g = golden('txt'), m = splitMarks(g).marks;
    expect([createHash('sha256').update(g).digest('hex'), Buffer.byteLength(g)]).toEqual([SHA.txt, 52353]);
    expect(createHash('sha256').update(golden('times')).digest('hex')).toBe(SHA.times);
    expect(golden('times').trim()).toBe('1 0.000 52353');
    expect([markNo(m[0]), markNo(m.at(-1)!), m.length]).toEqual([0, 1369, 1370]);
    expect([g.match(/\.\]/g)?.length, g.match(/\[JH\]/g)?.length]).toEqual([27, 1]); // 27 verse-end periods, the closing [JH] once
    expect([DV_E.parts.map((p) => p.raw).join(' '), HAFT.name, ROSEN.name, ROSEN.pitchbend, SPIRO.pitchbend]).toEqual(['ISA1:1-1:27', 'Ashkenazic - Common Melody', 'Ashkenazic - Rosen/JTS', 0, 4]);
    expect([...standardVerses(DV_E, db)]).toEqual(['isa 1:1', 'isa 1:27']);
  });
  it('BYTE GATE: the whole haftarah', () => {
    const o = run(), g = golden('txt');
    expect(firstDiff(o, g)?.report ?? 'byte-identical').toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('red: the same play with Spiro (the default Eichah style) or with no second melody → FAIL at mark 64, Isa 1:2\'s first note', () => {
    expect(firstDiff(run(SPIRO), golden('txt'))?.mark).toBe(64);
    expect(firstDiff(run(null), golden('txt'))?.mark).toBe(64);
  });
});
