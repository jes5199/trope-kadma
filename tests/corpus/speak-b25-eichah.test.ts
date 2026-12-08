// THE b25 EICHAH-HAFTARAH GATE (reference batch 25 item 3, 2026-12-05: tt-handoff/shots/b25/README.txt, copied to
// tests/fixtures/golden/b25-3*.txt; the reference's SHA256SUMS pinned below). TT6 6.0.422, Diaspora, Annual, default styles.
// Each one speak() call: Play (with options) > "Play to end of Aliyah" with the haftarah's first word selected, through
// the app's play path (playSpan → readerChant, every tab ticked, DEFAULT_PREFS, the Haftarah default "Ashkenazic - Common
// Melody", and for TYPEAUX="Eichah" the Eichah default "Ashkenazic - Spiro" as the second melody):
//   3a D'varim "Haftarah - Eichah Melody"          ISA1:1-1:27  marks 0–1463 (Isa 1:1 and 1:27 standard, the rest Eichah)
//   3b D'varim "Haftarah - Standard melody"        ISA1:1-1:27  marks 0–1241
//   3c Tisha B'Av "…-Shacharit-Eichah Melody"      JER8:13-9:23 marks 0–2100 (9:22–23 standard, the rest Eichah)
//   3d Tisha B'Av "…-Shacharit-Standard Melody"    JER8:13-9:23 marks 0–1838
// The rules: core/melody/auxMelody.ts (which verses: H19), core/melody/events.ts auxRuns (AUX-RHYTHM, AUX-PITCH), and
// core/melody/allocate.ts A11b (Jer 9:12 HF71L:]+KW., 3c mark 1396 / 3d mark 1211).
// RATCHET: KNOWN lists, per file, the first differing mark and both mark counts, with a reason and an R-* hypothesis.
// A new or changed difference fails, and so does a fixed one (delete its entry). It only shrinks.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { auxType, auxLabel, standardVerses, STANDARD_ENDS } from '../../src/core/melody/auxMelody';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords, type PlayRequest } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option = (reading: string, name: string) => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const DV_E = option("D'varim", 'Haftarah - Eichah Melody'), DV_S = option("D'varim", 'Haftarah - Standard melody');
const TB_E = option("Tisha B'Av", "Haftarat Tisha B'Av-Shacharit-Eichah Melody");
const TB_S = option("Tisha B'Av", "Haftarat Tisha B'Av-Shacharit-Standard Melody");
const SPIRO = chosenStyle(styles, 'Eichah', undefined)!;
const HAFT = chosenStyle(styles, 'Haftarah', undefined)!;

function tab(o: SedrotOption, key: string) {
  const t = tabParts(o).find((x) => x.key === key)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
}

type Case = { file: string; o: SedrotOption; marks: [number, number]; sha: string };
const aliyah: PlayRequest = { kind: 'mode', mode: 'aliyah' };
export const CASES: Case[] = [
  { file: 'b25-3a-dvarim-haftarah-eichah-melody.txt', o: DV_E, marks: [0, 1463], sha: 'b0a137bba20595ff1e1c626c0f92aefee41defb25f6dd2b13babdbd7a37b39ae' },
  { file: 'b25-3b-dvarim-haftarah-standard-melody.txt', o: DV_S, marks: [0, 1241], sha: '7b101982fcd7f8a9a1a090eb917392f0f23e015e1ea2546473dc64ffa8b4fa42' },
  { file: 'b25-3c-tishabav-shacharit-haftarah-eichah-melody.txt', o: TB_E, marks: [0, 2100], sha: '0e4c833e43911f191b14c70f9aa0f84af92f0e84b4ff9ec0f350b2fb30ef886d' },
  { file: 'b25-3d-tishabav-shacharit-haftarah-standard-melody.txt', o: TB_S, marks: [0, 1838], sha: '17ed3061309ff13e392009e7f1637d2b2e6018a36da249bf95b8ceb3bf324129' },
];
type Known = { mark: number | 'header'; ours: number; golden: number; reason: string; hypothesis: string };
const KNOWN: Record<string, Known> = {};

/** What Play speaks for case `c` with the Haftarah style `st` and the second melody `aux` (App.onPlay passes the
 *  TYPEAUX TYPE's chosen style). */
const ours = (c: Pick<Case, 'o'>, aux: Style | null = SPIRO, st: Style = HAFT) => {
  const w = tab(c.o, 'R1');
  const sp = playSpan(aliyah, { anchor: '0.0', focus: '0.0' }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, 'R1', {}, sp, st, DEFAULT_PREFS, aux);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
};
const state = (c: Case) => {
  const o = ours(c), g = golden(c.file), d = firstDiff(o.text, g);
  return d && { mark: d.mark, ours: splitMarks(o.text).marks.length, golden: splitMarks(g).marks.length };
};

it('positive control: the copies are the door\'s bytes; the options and ranges are the described ones; the goldens are the described spans', () => {
  for (const c of CASES) {
    expect(createHash('sha256').update(fs.readFileSync(path.join(evidenceDir, c.file))).digest('hex'), c.file).toBe(c.sha);
    const m = splitMarks(golden(c.file)).marks;
    expect([Number(/mark (\d+)/.exec(m[0])![1]), Number(/mark (\d+)/.exec(m[m.length - 1])![1]), m.length], c.file).toEqual([c.marks[0], c.marks[1], c.marks[1] - c.marks[0] + 1]);
  }
  expect(CASES.map((c) => [c.o.element, c.o.type, auxType(c.o), c.o.parts.map((p) => p.raw).join(' ')])).toEqual([
    ['HAFTARAH', 'Haftarah', 'Eichah', 'ISA1:1-1:27'], ['HAFTARAH', 'Haftarah', null, 'ISA1:1-1:27'],
    ['OPTION', 'Haftarah', 'Eichah', 'JER8:13-9:23'], ['OPTION', 'Haftarah', null, 'JER8:13-9:23']]);
  expect([HAFT.name, SPIRO.name, SPIRO.type]).toEqual(['Ashkenazic - Common Melody', 'Ashkenazic - Spiro', 'Eichah']);
  // the only TYPEAUX options in the data are these two, and H19 gives both their standard verses
  const all = sedrot.flatMap((r) => r.options.filter((o) => auxType(o)).map((o) => `${r.name}|${o.name}`));
  expect(all).toEqual([`D'varim|Haftarah - Eichah Melody`, `Tisha B'Av|Haftarat Tisha B'Av-Shacharit-Eichah Melody`]);
  expect(Object.keys(STANDARD_ENDS).sort()).toEqual(['ISA1:1-1:27', 'JER8:13-9:23']);
  expect(auxLabel('Eichah')).toBe('Eichah Melody:');
});

it('H19: the standard-melody verses are D\'varim\'s first and last (Isa 1:1, 1:27) and Tisha B\'Av\'s last two (Jer 9:22–23); the banner is R1NOTE', () => {
  expect([...standardVerses(DV_E, db)]).toEqual(['isa 1:1', 'isa 1:27']);
  expect([...standardVerses(TB_E, db)]).toEqual(['jer 9:22', 'jer 9:23']);
  expect(DV_E.parts[0].note).toBe('Sing first & last verses using standard Haftarah melody, rest of verses using Eichah melody.');
  expect(TB_E.parts[0].note).toBeUndefined();
  // the Standard options sing no second melody even when one is given
  expect(ours(CASES[1], SPIRO).text).toBe(ours(CASES[1], null).text);
});

describe('RATCHET: b25 Eichah haftarot, by mark', () => {
  for (const c of CASES) it(`${c.file}: equal, or exactly the known difference`, () => {
    const k = KNOWN[c.file];
    if (k) expect(k.reason && /^R-/.test(k.hypothesis)).toBeTruthy();
    const got = state(c);
    expect(got, got ? firstDiff(ours(c).text, golden(c.file))!.report : 'byte-identical').toEqual(k ? { mark: k.mark, ours: k.ours, golden: k.golden } : null);
  });
});

describe('the gate goes red (each string against a near miss)', () => {
  const diff = (c: Case, aux: Style | null) => firstDiff(ours(c, aux).text, golden(c.file))?.mark ?? null;
  it('red: D\'varim Eichah without the second melody (all standard) → FAIL at mark 64, Isa 1:2\'s first note', () => {
    expect(diff(CASES[0], null)).toBe(64);
  });
  it('red (AUX-PITCH): the Eichah verses at Spiro\'s own T (+4, not +2) → FAIL at 3c mark 0, Jer 8:13\'s first note', () => {
    // auxRuns sings the aux runs at the reading style's AUDIOPITCHBEND: raise that by 2 to reach Spiro's own +4
    const st = { ...HAFT, audiopitchbend: HAFT.audiopitchbend + 2 };
    expect(SPIRO.pitchbend + SPIRO.audiopitchbend).toBe(st.audiopitchbend);
    expect(firstDiff(ours(CASES[2], SPIRO, st).text, golden(CASES[2].file))!.mark).toBe(0);
  });
  it('red (AUX-RHYTHM): the Eichah verses with Spiro\'s own ASSIMILATE_RHYTHM="False" → FAIL at 3c mark 35 (Jer 8:13 T.:)"NI74YM, shewa t. 122)', () => {
    // auxRuns gives the aux runs the reading style's flags: flip the READING style's flag to reach Spiro's value there
    const st = { ...HAFT, flags: { ...HAFT.flags, ASSIMILATE_RHYTHM: 'False' } };
    const r = ours(CASES[2], SPIRO, st);
    expect(firstDiff(r.text, golden(CASES[2].file))!.mark).toBe(35);
  });
  it('red: Tisha B\'Av Eichah with D\'varim\'s ends (first verse standard too) → FAIL at mark 0', () => {
    expect(diff({ ...CASES[2], o: { ...TB_E, parts: TB_E.parts.map((p) => ({ ...p, raw: 'ISA1:1-1:27' })) } }, SPIRO)).toBe(0);
  });
});
