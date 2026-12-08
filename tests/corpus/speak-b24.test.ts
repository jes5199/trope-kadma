// THE b24 GATE (reference batch 24, 2026-12-05: tt-handoff/shots/b24/README.txt, copied to tests/fixtures/golden/b24-*.txt;
// the reference's SHA256SUMS pinned below). TT6 6.0.422, Diaspora, Annual, baseline prefs. Each one speak() call: Play (with
// options) > "Play to end of Aliyah" with the section's first word selected, through the app's play path (playSpan →
// readerChant, every tab ticked, DEFAULT_PREFS, the reading type's default style):
//   1. b24-1-yom-kippur-…-rishon.txt  Yom Kippur "Shacharit-Holiday Melody", Rishon LEV16:1-16:6, "Ashkenazic - Binder
//      Hi Holiday (Mod)" (the HiHoliday default): marks 0–435. Settles R-MEL A3 (Lev 16:1's mileil SILLUQ, docs/M2-RESEARCH.md).
//   2. b24-2-vayeshev-shishi.txt  Vayeishev Shabbat, Shishi GEN39:7-39:23, Common Melody: marks 4105–5079 (R1 SHALSHELET, 39:8).
//   3. b24-3-bhaalotcha-haftarah.txt  B'ha'alotcha haftarah ZEC2:14-4:7, Common Melody: marks 0–1234 (R1 MERCHA_CHEFULAH, Zech 3:2).
//   4. b24-4-chayei-sarah-chamishi.txt  Chayei Sarah Shabbat, Chamishi GEN24:53-24:67, Common Melody: 4177–4911 (FILL, 24:67).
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
const option = (reading: string, name: string) => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const YK = option('Yom Kippur', 'Shacharit-Holiday Melody'), VAYESHEV = option('Vayeishev', 'Shabbat');
const BHA = option("B'ha'alotcha", 'Haftarah'), CHAYEI = option('Chayei Sarah', 'Shabbat');
const ALL: Record<string, boolean> = {};

function tab(o: SedrotOption, key: string) {
  const t = tabParts(o).find((x) => x.key === key)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
}

type Case = { file: string; o: SedrotOption; tab: string; req: PlayRequest; at: string; marks: [number, number]; sha: string };
const aliyah: PlayRequest = { kind: 'mode', mode: 'aliyah' };
export const CASES: Case[] = [
  { file: 'b24-1-yom-kippur-shacharit-holiday-rishon.txt', o: YK, tab: 'KOHEN', req: aliyah, at: '0.0', marks: [0, 435], sha: 'd94dd8e1d55c1d9ce674c57b737dab0aa3a5aaf530d998a3b32b21b8ac27218a' },
  { file: 'b24-2-vayeshev-shishi.txt', o: VAYESHEV, tab: 'SHISHI', req: aliyah, at: '0.0', marks: [4105, 5079], sha: '12b9ac918e1f75db7231c040c05ca0638d48bba5a745afcdb41c3c1f591bef04' },
  { file: 'b24-3-bhaalotcha-haftarah.txt', o: BHA, tab: 'R1', req: aliyah, at: '0.0', marks: [0, 1234], sha: 'e89cac2eb59344cd03a8c8c5ba5ddc9cecf88ceeae908bff6e45d05b57a7aaab' },
  { file: 'b24-4-chayei-sarah-chamishi.txt', o: CHAYEI, tab: 'CHAMISHI', req: aliyah, at: '0.0', marks: [4177, 4911], sha: '7b17df336f80034eddf597f43e318119a99fffc2a628f0ddb4525463ce439848' },
];
type Known = { mark: number | 'header'; ours: number; golden: number; reason: string; hypothesis: string };
const KNOWN: Record<string, Known> = {};

const ours = (c: Pick<Case, 'o' | 'tab' | 'req' | 'at'>) => {
  const w = tab(c.o, c.tab);
  const sp = playSpan(c.req, { anchor: c.at, focus: c.at }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, ALL, sp, chosenStyle(styles, styleType(c.o.type), undefined)!, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
};
const state = (c: Case) => {
  const o = ours(c), g = golden(c.file), d = firstDiff(o.text, g);
  return d && { mark: d.mark, ours: splitMarks(o.text).marks.length, golden: splitMarks(g).marks.length };
};

it('positive control: the copies are the door\'s bytes; the tabs and first words are the described ones; the goldens are the described spans', () => {
  for (const c of CASES) {
    expect(createHash('sha256').update(fs.readFileSync(path.join(evidenceDir, c.file))).digest('hex'), c.file).toBe(c.sha);
    const m = splitMarks(golden(c.file)).marks;
    expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m[m.length - 1])![1]), m.length], c.file).toEqual([c.marks[0], c.marks[1], c.marks[1] - c.marks[0] + 1]);
  }
  const first = (c: Case) => { const r = tab(c.o, c.tab).l.rows; return `${r[0].book} ${r[0].chapter}:${r[0].verse}-${r.at(-1)!.chapter}:${r.at(-1)!.verse}`; };
  expect(CASES.map(first)).toEqual(['lev 16:1-16:6', 'gen 39:7-39:23', 'zec 2:14-4:7', 'gen 24:53-24:67']);
  expect(CASES.map((c) => chosenStyle(styles, styleType(c.o.type), undefined)!.name)).toEqual(
    ['Ashkenazic - Binder Hi Holiday (Mod)', 'Ashkenazic - Common Melody', 'Ashkenazic - Common Melody', 'Ashkenazic - Common Melody']);
});

describe('RATCHET: b24, by mark', () => {
  for (const c of CASES) it(`${c.file}: equal, or exactly the known difference`, () => {
    const k = KNOWN[c.file];
    if (k) expect(k.reason && /^R-/.test(k.hypothesis)).toBeTruthy();
    const got = state(c);
    expect(got, got ? firstDiff(ours(c).text, golden(c.file))!.report : 'byte-identical').toEqual(k ? { mark: k.mark, ours: k.ours, golden: k.golden } : null);
  });
});

describe('the gate goes red (each string against a near miss)', () => {
  it('red: Yom Kippur Rishon in the Torah default (Common Melody) instead of the High Holiday style', () => {
    const c = CASES[0], w = tab(c.o, c.tab);
    const sp = playSpan(c.req, { anchor: c.at, focus: c.at }, w.groups, w.l.nMain);
    const r = readerChant(db, c.o, c.tab, ALL, sp, chosenStyle(styles, 'Torah', undefined)!, DEFAULT_PREFS);
    if ('error' in r) throw new Error(r.error);
    expect(firstDiff(r.chant.text, golden(c.file))).not.toBeNull();
  });
  it('red: Vayeishev Shishi from its second word', () => {
    expect(firstDiff(ours({ ...CASES[1], at: '0.1' }).text, golden(CASES[1].file))).not.toBeNull();
  });
  it('red: Chayei Sarah Chamishi with Play (the call runs on past 24:67)', () => {
    expect(firstDiff(ours({ ...CASES[3], req: { kind: 'play' } }).text, golden(CASES[3].file))).not.toBeNull();
  });
});
