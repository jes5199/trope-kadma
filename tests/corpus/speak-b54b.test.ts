// THE b54b GATE (reference batch 54b, 2026-12-08: tt-handoff/shots/b54b/README.txt, SHA256SUMS verified, 30 files; copies in
// tests/fixtures/golden/b54b-*). TT6 6.0.422, baseline profile, Diaspora, fresh launch. B'reisheet (10-Oct-2026; Rosh
// Chodesh Heshvan is Sun-Mon 11/12-Oct) > "Haftarah: Shabbat Erev Rosh Chodesh" (sedrot.xml R1="1SA20:18-20:42", "Machar
// Chodesh"), style "Ashkenazic - Eliot Vogel", 20:18 w1, Play to end of Aliyah: one speak() call (.times), 61,407 B,
// marks 0–1594, 25 verse ends. The follow-up to b54 (Isa 54:1–10), which reached none of Eliot Vogel's MONOSYLLABIC and
// BEFORE_BEFORE contexts; "b54b 2" below names the ones this capture reaches. Status shots: 20:18 w4, 20:21 w10 (with
// w9, w11), 20:41 w2. Results: docs/OBSERVED.md "reference batch 54b".
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { melodyFor, type MelodyTrace } from '../../src/core/melody/events';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { readData, evidenceDir } from '../helpers/data';
import { real, rendered, status } from '../helpers/status';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const OPT: SedrotOption = sedrot.find((r) => r.name === "B'reisheet")!.options.find((o) => o.name === 'Shabbat Erev Rosh Chodesh')!;
const FILE = 'b54b-machar-vogel.txt', TIMES = 'b54b-machar-vogel.times';
const BYTES = 61407, LAST = 1594, SHA = '283091841382547d80dfe7b06bba79591a8c1bdffcee619152c6221beadd789e';
const STYLE = 'Ashkenazic - Eliot Vogel';
const styleOf = (name: string) => chosenStyle(styles, styleType(OPT.type), name)!;
const tab = () => {
  const t = tabParts(OPT)[0];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const run = (name: string) => {
  const w = tab();
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, w.l.nMain);
  const r = readerChant(db, OPT, w.t.key, {}, sp, styleOf(name), DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);

describe('b54b: 1 Sam 20:18–42 (Shabbat Erev Rosh Chodesh) in Ashkenazic - Eliot Vogel', () => {
  it('positive control: the option is one tab 1SA20:18-20:42 (25 verses), a Haftarah', () => {
    expect([OPT.type, OPT.parts.map((p) => p.raw)]).toEqual(['Haftarah', ['1SA20:18-20:42']]);
    expect(tab().l.rows.map((x) => `${x.chapter}:${x.verse}`)).toEqual(Array.from({ length: 25 }, (_, i) => `20:${i + 18}`));
    expect(styleOf(STYLE).name.trim()).toBe(STYLE);
  });
  it(`positive control: ${FILE} is the door's file (${BYTES} B, marks 0–${LAST}, one speak() call)`, () => {
    const g = golden(FILE), m = splitMarks(g).marks;
    expect([sha(g), Buffer.byteLength(g)]).toEqual([SHA, BYTES]);
    expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([0, LAST, LAST + 1]);
    expect(golden(TIMES).trim()).toBe(`1 0.000 ${BYTES}`);
  });
  it('BYTE GATE: Play to end of Aliyah from 20:18 w1', () => {
    const o = run(STYLE), g = golden(FILE);
    expect(firstDiff(o, g)?.report ?? 'byte-identical').toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('red: the golden against neighbour styles is not byte-identical (Weisberg, Common Melody)', () => {
    for (const other of ['Ashkenazic - Weisberg', 'Ashkenazic - Common Melody']) expect(run(other) === golden(FILE)).toBe(false);
  });
});

describe('b54b 1: the status bar (20_18w4, 20_21w10 with steps/s36, s38, 20_41w2 -status.png)', () => {
  const s = (v: number, w: number) => status('1sa', 20, v, w, styleOf(STYLE));
  it('20:18 w4 ETNACHTA; 20:21 w9 GERESH, w10 MERCHA, w11 MUNACH LEGARMEH; 20:41 w2 SEGOL', () => {
    // the app's two spaces after the reference, as in every status shot
    expect(s(18, 1)).toBe('(1SA 20:18)  Trope: MERCHA'); // positive control: steps/w1-status.png, the first word
    expect(s(18, 4)).toBe('(1SA 20:18)  Trope: ETNACHTA');
    expect(s(21, 9)).toBe('(1SA 20:21)  Trope: GERESH');
    expect(s(21, 10)).toBe('(1SA 20:21)  Trope: MERCHA');
    expect(s(21, 11)).toBe('(1SA 20:21)  Trope: MUNACH LEGARMEH');
    expect(s(41, 2)).toBe('(1SA 20:41)  Trope: SEGOL');
    // 20_41w2-full.png: the selected word is בָּא (clicked on the staff)
    expect(rendered('1sa', 20, 41)[real('1sa', 20, 41)[1]].hebrew.replace(/[^א-ת]/g, '')).toBe('בא');
  });
});

describe('b54b 2: the Eliot Vogel contexts this haftarah reaches', () => {
  it('BEFORE_BEFORE and MONOSYLLABIC selections in 1 Sam 20:18–42 (Eliot Vogel), as the byte gate verifies them', () => {
    const tr: MelodyTrace = { units: [], selections: [], diag: [] };
    melodyFor(tab().l.rows, styleOf(STYLE), melodyOptsFor({ voiceAdj: 0 as const }, 'Haftarah'), tr);
    expect(tr.selections.length).toBe(tr.units.length); // positive control: every unit has its selection
    expect(tr.units.length).toBeGreaterThan(300);
    // the speak-string marks of each word (the byte gate's chant), so the hits name what the golden verified
    const w = tab();
    const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, w.l.nMain);
    const r = readerChant(db, OPT, w.t.key, {}, sp, styleOf(STYLE), DEFAULT_PREFS);
    if ('error' in r) throw new Error(r.error);
    const marksOf = (vi: number, wi: number) => [...r.chant.marks].filter(([, c]) => c.verse === vi && c.word === wi).map(([m]) => m);
    const hits = tr.selections.flatMap((x, i) => {
      if (!x || !Object.keys(x.context.attrs).some((a) => a === 'BEFORE_BEFORE' || a === 'MONOSYLLABIC')) return [];
      const u = tr.units[i];
      const n = real('1sa', u.verse.chapter, u.verse.verse).indexOf(u.word) + 1; // the reference's wN
      const ms = marksOf(u.verse.verse - 18, u.word);
      return [`${u.verse.chapter}:${u.verse.verse} w${n} ${x.trope} ${Object.entries(x.context.attrs).map(([a, v]) => `${a}=${v}`).join(' ')} marks ${ms[0]}–${ms[ms.length - 1]}`];
    });
    console.log(`Eliot Vogel BEFORE_BEFORE/MONOSYLLABIC selections:\n${hits.join('\n') || '(none)'}`);
    expect(hits).toEqual(EV_HITS);
  });
});
// MONOSYLLABIC (the engine: stress on the word's first syllable, core/melody/context.ts): 20:18 w4 חֹדֶשׁ (two syllables,
// mileil: `CH 'O- | 'O- | 'O | D EH SH`, marks 12–15, + the etnachta pause 16) and 20:41 w2 בָּא, a true monosyllable
// (`B 'AH- | 'AH- | 'AH- | 'AH JH`, marks 1389–1392, + 1393). BEFORE_BEFORE: 20:21 w10 הִנֵּה MERCHA before MUNACH
// LEGARMEH (w11) and MUNACH (w12), in a REVIA group (`H IY | NN 'EY`, marks 170–171). The status shots are these words.
const EV_HITS: string[] = [
  '20:18 w4 ETNACHTA MONOSYLLABIC=TRUE marks 12–16',
  '20:21 w10 MERCHA BEFORE=MUNACH BEFORE_BEFORE=MUNACH TROPE_GROUP=REVIA marks 170–171',
  '20:41 w2 SEGOL MONOSYLLABIC=TRUE marks 1389–1393',
];
