// THE b12 GATE (reference batch 12 answers, 2026-12-05: tt-handoff/shots/b12/README.txt, copied to
// tests/fixtures/golden/b12-*.txt; the reference's SHA256SUMS pinned below). TT6 6.0.422, baseline prefs ("Ashkenazic - Spiro"
// for Eichah). One speak() call each, through the app's play path (playSpan → readerChant with the ticked tabs, DEFAULT_PREFS).
//   1. b12-1-lam3-66-…-ch3+4-ticked.txt  Manage sections: only Ch. 3 and Ch. 4 ticked; the first word of 3:66 selected
//      (status "(LAM 3:66) Trope: [Use Theme C melody for this word.] MAPACH"), toolbar Play: marks 1433–2573, 3:66 then
//      all of Ch. 4 (3:66 is not the call's end).
//   2. b12-2a-lam-ch2-only-play.txt  only Ch. 2 ticked, toolbar Play from 2:1's first word: marks 0–1612.
//   3. b12-2b-lam-ch4-only-play.txt  only Ch. 4 ticked, toolbar Play from 4:1's first word: marks 0–1114.
// RATCHET: KNOWN lists, per file, the first differing mark and both mark counts, with a reason and an R-* hypothesis.
// A new or changed difference fails, and so does a fixed one (delete its entry). It only shrinks.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, type PlayRequest } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const eichah = sedrot.find((r) => r.name === 'Megillat Eichah (Lamentations)')!.options[0];
const only = (...keys: string[]): Record<string, boolean> =>
  Object.fromEntries(['R1', 'R1.2', 'R1.3', 'R1.4', 'R1.5'].map((k) => [k, keys.includes(k)]));
const CH34 = only('R1.3', 'R1.4'), CH2 = only('R1.2'), CH4 = only('R1.4');
const ALL: Record<string, boolean> = {};

function tab(o: SedrotOption, key: string) {
  const t = tabParts(o).find((x) => x.key === key)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
}

type Case = { file: string; tab: string; ticked: Record<string, boolean>; req: PlayRequest; at: string; marks: [number, number]; sha: string };
const play: PlayRequest = { kind: 'play' };
const CASES: Case[] = [
  { file: 'b12-1-lam3-66-play-from-first-word-ch3+4-ticked.txt', tab: 'R1.3', ticked: CH34, req: play, at: '65.0', marks: [1433, 2573], sha: 'dd6457c558b448d7708c8b82b995c678ad346cd3edc7b1716e18210b853f73b6' },
  { file: 'b12-2a-lam-ch2-only-play.txt', tab: 'R1.2', ticked: CH2, req: play, at: '0.0', marks: [0, 1612], sha: '32de0ca1ae628e92988b1068ec201d51d506dae51d9d67fb6e5e21a55ae9c164' },
  { file: 'b12-2b-lam-ch4-only-play.txt', tab: 'R1.4', ticked: CH4, req: play, at: '0.0', marks: [0, 1114], sha: 'c5484e586221ddd5324af040992ece19e74a6b83c3f3f504443873370d535fc0' },
];
type Known = { mark: number | 'header'; ours: number; golden: number; reason: string; hypothesis: string };
const KNOWN: Record<string, Known> = {};

const ours = (c: Pick<Case, 'tab' | 'ticked' | 'req' | 'at'>) => {
  const w = tab(eichah, c.tab);
  const sp = playSpan(c.req, { anchor: c.at, focus: c.at }, w.groups, w.l.nMain);
  const r = readerChant(db, eichah, c.tab, c.ticked, sp, chosenStyle(styles, styleType(eichah.type), undefined)!, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
};
const state = (c: Case) => {
  const o = ours(c), g = golden(c.file), d = firstDiff(o.text, g);
  return d && { mark: d.mark, ours: splitMarks(o.text).marks.length, golden: splitMarks(g).marks.length };
};

it('positive control: the copies are the door\'s bytes; the tabs and clicked words are the described ones; the goldens are the described spans', () => {
  for (const c of CASES) {
    expect(createHash('sha256').update(fs.readFileSync(path.join(evidenceDir, c.file))).digest('hex'), c.file).toBe(c.sha);
    const m = splitMarks(golden(c.file)).marks;
    expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m[m.length - 1])![1]), m.length], c.file).toEqual([c.marks[0], c.marks[1], c.marks[1] - c.marks[0] + 1]);
  }
  expect(tabParts(eichah).map((t) => `${t.key} ${t.label}`)).toEqual(['R1 Ch. 1', 'R1.2 Ch. 2', 'R1.3 Ch. 3', 'R1.4 Ch. 4', 'R1.5 Ch. 5']);
  const lam3 = tab(eichah, 'R1.3');
  expect([lam3.l.rows[65].chapter, lam3.l.rows[65].verse, lam3.l.rows[65].text.split(' ')[0]]).toEqual([3, 66, 'T.IR:D.O70P']);
  const lam2 = tab(eichah, 'R1.2'), lam4 = tab(eichah, 'R1.4');
  expect([lam2.l.rows[0].chapter, lam2.l.rows[0].verse, lam2.l.rows.length, lam4.l.rows[0].chapter, lam4.l.rows.length]).toEqual([2, 1, 22, 4, 22]);
});

describe('RATCHET: b12, by mark', () => {
  for (const c of CASES) it(`${c.file}: equal, or exactly the known difference`, () => {
    const k = KNOWN[c.file];
    if (k) expect(k.reason && /^R-/.test(k.hypothesis)).toBeTruthy();
    const got = state(c);
    expect(got, got ? firstDiff(ours(c).text, golden(c.file))!.report : 'byte-identical').toEqual(k ? { mark: k.mark, ours: k.ours, golden: k.golden } : null);
  });
});

describe('the gate goes red (each string against a near miss)', () => {
  it('red: 3:66 with only Ch. 3 ticked (the chapter end is the call\'s end: Ch. 4 is not sung)', () => {
    expect(firstDiff(ours({ ...CASES[0], ticked: only('R1.3') }).text, golden(CASES[0].file))).not.toBeNull();
  });
  it('red: Ch. 2 with every tab ticked (numbered from Ch. 1)', () => {
    expect(firstDiff(ours({ ...CASES[1], ticked: ALL }).text, golden(CASES[1].file))?.mark).toBe(0);
  });
  it('red: Ch. 4 from its second word', () => {
    expect(firstDiff(ours({ ...CASES[2], at: '0.1' }).text, golden(CASES[2].file))).not.toBeNull();
  });
});
