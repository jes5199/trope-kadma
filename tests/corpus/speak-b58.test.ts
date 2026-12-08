// THE b58 GATE (reference batch 58, 2026-12-08: tt-handoff/shots/b58/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b58-*). TT6 6.0.422, baseline profile, a fresh launch per capture, default accent. The megillot
// opened from Readings > "Megillot only" (the "Megillot" reading), the melody set after opening, the chapter tab clicked
// (its first word selected), Play to end of Aliyah (= the chapter):
//   1 Esther Ch. 4, "Ashkenazic - Chabad": 42,824 B, marks 4307–5373, 17 verse ends (4:1–4:17)
//   2 Ruth Ch. 1, "Ashkenazic - Rosowsky/JTS": 52,298 B, marks 0–1370, 22 verse ends (1:1–1:22)
//   3 Eichah Ch. 5, "Ashkenazic - Rosen/JTS": 23,371 B, marks 5493–6082, 23 verse ends (5:1–5:22, then the repeated 5:21,
//     which has no tab of its own: it is in the Ch. 5 tab)
//   4 Esther Tutorial > "Blessing after Megillah reading" (Es18B), the exercise's Play, the Esther melody set on the lesson
//     page to Spiro, Jacobson, Chabad: 4,226 B each, marks 0–102. Spiro's is byte-identical to b13's (Binder: No detours).
// Ruth, Eichah and the three Es18B strings were byte for byte at the first run. Esther Ch. 4 was one word and 4 mark
// numbers off; two rules (core/melody/context.ts, docs/OBSERVED.md "reference batch 58") make it byte for byte:
//   R-TROPEGROUP-NONE: the spelling TROPEGROUP is no condition. Est 4:1 &A73Q (sak, TIPCHA before the ETNACHTA, in the
//     EICHAH passage) sings Chabad's TIPCHA ATTRIB="EICHAH" TROPEGROUP="SILLUQ" `^a- a- g f` (marks 4347–4349).
//   R-THEME-EOC-STYLE: R-THEME-EOC (Lam 3:66) only in a style with END_OF_CHAPTER contexts. Chabad's EICHAH passage
//     Est 3:15 w10–16 ends Ch. 3: its v'ha-IR sings MERCHA ATTRIB="EICHAH" BEFORE="TIPCHA" and shu-SHAN the TIPCHA's
//     first context (staff-b58 reads both off b58-est4-chabad-staff.png), 2 notes more than before: with the 2 of 2:6's
//     tipchas (R-TROPEGROUP-NONE) these are the 4 marks by which ours started early (4303, the golden 4307).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { playbackOpts } from '../../src/core/speak/speed';
import { parseTraining, isWrapped, lessonVerse } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { hearSpeakOpts } from '../../src/ui/hear';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { exerciseChant, prepareLine } from '../../src/ui/tutor/exerciseChant';
import { dataDir, evidenceDir, readData } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const meg = sedrot.find((r) => r.name === 'Megillot')!;
const opt = (name: string) => meg.options.find((o) => o.name === name)!;

type Case = { k: string; f: string; o: SedrotOption; tab: string; style: string; bytes: number; first: number; last: number; ends: number;
  verses: [string, string]; sha: string };
const EST4: Case = { k: 'est4-chabad', f: 'b58-est4-chabad.txt', o: opt('Megillat Esther'), tab: 'R1.4', style: 'Ashkenazic - Chabad', bytes: 42824,
  first: 4307, last: 5373, ends: 17, verses: ['est 4:1', 'est 4:17'], sha: '20b18b7f9b6e994b4f78cdf7ebad1c02a073d8896d12a3ab43a6710c3ca57aec' };
const RUTH1: Case = { k: 'ruth1-rosowskyjts', f: 'b58-ruth1-rosowskyjts.txt', o: opt('Megillat Ruth'), tab: 'R1', style: 'Ashkenazic - Rosowsky/JTS', bytes: 52298,
  first: 0, last: 1370, ends: 22, verses: ['rut 1:1', 'rut 1:22'], sha: 'f69731cac697320787d5abafc943effcae7f6601b1f6d7df5a7afb1669ca3bdc' };
const LAM5: Case = { k: 'lam5-rosenjts', f: 'b58-lam5-rosenjts.txt', o: opt('Eichah (Lamentations)'), tab: 'R1.5', style: 'Ashkenazic - Rosen/JTS', bytes: 23371,
  first: 5493, last: 6082, ends: 23, verses: ['lam 5:1', 'lam 5:21'], sha: '42cc68b923a4cb7f44c8afcdcbcf82c3972d3df063c83a65154193958dac9ab3' };
const READER = [EST4, RUTH1, LAM5];
const TUT_SHA: Record<string, string> = { 'b58-es18b-spiro.txt': '4141372d0062f042a57dd834c927e605c9768eb7108c999262ff483818d3cfe8',
  'b58-es18b-jacobson.txt': '410f082bfed232932ac0e8f59e578256cbbcc8fa940830a2f66c334ca6e28b2b', 'b58-es18b-chabad.txt': '45db46e268e43614d8c5146ea29380ef138524e6e10e4dd3c06f59660fc9f8aa' };

const styleOf = (o: SedrotOption, name: string) => chosenStyle(styles, styleType(o.type), name)!;
const tab = (c: Case) => {
  const t = tabParts(c.o).find((x) => x.key === c.tab)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const run = (c: Case, style: Style = styleOf(c.o, c.style)) => {
  const w = tab(c);
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tab, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const marksOf = (s: string) => splitMarks(s).marks;
const byMark = (s: string) => new Map(marksOf(s).map((m) => [markNo(m), m]));
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b58 1–3: Esther Ch. 4 (Chabad), Ruth Ch. 1 (Rosowsky/JTS), Eichah Ch. 5 (Rosen/JTS), Play to end of Aliyah, byte for byte', () => {
  for (const c of READER) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}, ${c.ends} verse ends); the tab and style are the README's`, () => {
      const g = golden(c.f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(verseEnds(g)).toBe(c.ends);
      const rows = tab(c).l.rows.map((x) => `${x.book} ${x.chapter}:${x.verse}`);
      expect([rows[0], rows.at(-1)]).toEqual(c.verses);
      expect(rows.length).toBe(c.ends);
      expect(styleOf(c.o, c.style).name.trim()).toBe(c.style);
    });
  }
  it('Eichah: the repeated 5:21 is in the Ch. 5 tab (no tab of its own: tabs-465.png), after 5:22', () => {
    expect(tabParts(LAM5.o).map((t) => t.key)).toEqual(['R1', 'R1.2', 'R1.3', 'R1.4', 'R1.5']);
    const l = tab(LAM5).l;
    expect(l.rows.slice(-2).map((r) => `${r.chapter}:${r.verse}`)).toEqual(['5:22', '5:21']);
    expect(l.nMain).toBe(22);
  });
  for (const c of READER) {
    it(`BYTE GATE: ${c.k} (${c.style})`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each in a neighbour style of its type is not the golden (Chabad as Jacobson, Rosowsky/JTS as Spiro, Rosen/JTS as Spiro)', () => {
    for (const [c, other] of [[EST4, 'Ashkenazic - Jacobson'], [RUTH1, 'Ashkenazic - Spiro'], [LAM5, 'Ashkenazic - Spiro']] as const) {
      expect(styleOf(c.o, other).name.trim()).toBe(other);
      expect(run(c, styleOf(c.o, other)) === golden(c.f), `${c.k} vs ${other}`).toBe(false);
    }
  });
}, 120000);

describe('b58 1: the rules behind Esther Ch. 4 in Chabad (R-TROPEGROUP-NONE, R-THEME-EOC-STYLE)', () => {
  const chabad = styleOf(EST4.o, EST4.style);
  // Est 4:1 W.A/Y.IL:B.A71$? &A73Q WF/)"92PER: vayilbash (MERCHA) sak (TIPCHA) va'efer (ETNACHTA)
  const SAK = ["[:index mark 4347][S <0,293>'AH<326,293>-] ", "[:index mark 4348]['AH<326,277>-] ", "[:index mark 4349]['AH<326,247>K <0,247> ]"];
  it('Est 4:1 sak sings D Db B (`^a- a- g f` at PITCHBEND +6, the upbeat dropped on one syllable): golden and ours', () => {
    const g = byMark(golden(EST4.f)), o = byMark(run(EST4));
    expect([4347, 4348, 4349].map((m) => g.get(m))).toEqual(SAK);
    expect([4347, 4348, 4349].map((m) => o.get(m))).toEqual(SAK);
    expect(chabad.tropes.get('TIPCHA')!.contexts.map((c) => c.attrs)).toEqual([{ DEFAULT: 'TRUE' }, { ATTRIB: 'EICHAH', TROPEGROUP: 'SILLUQ' },
      { ATTRIB: 'EICHAH' }, { ATTRIB: 'INVITATIONAL' }]);
  });
  it('red (R-TROPEGROUP-NONE off): with TROPEGROUP read as TROPE_GROUP, sak sings the bare EICHAH `^e- e-` (one note, A3 220 Hz)', () => {
    const tropes = new Map([...chabad.tropes].map(([n, t]) => [n, { ...t, contexts: t.contexts.map((c) => {
      if (c.attrs.TROPEGROUP === undefined) return c;
      const { TROPEGROUP: g, ...rest } = c.attrs;
      return { ...c, attrs: { ...rest, TROPE_GROUP: g } };
    }) }]));
    const o = run(EST4, { ...chabad, tropes });
    expect(o === golden(EST4.f)).toBe(false);
    expect(marksOf(o).some((m) => m.includes("[S <0,220>'AH<326,220>K <0,220> ]"))).toBe(true);
  });
  it('red (R-THEME-EOC-STYLE off): with an END_OF_CHAPTER context in the style, R-THEME-EOC fires at Est 3:15 and Ch. 4 starts 2 marks early', () => {
    const mercha = chabad.tropes.get('MERCHA')!;
    const tropes = new Map(chabad.tropes);
    tropes.set('MERCHA', { ...mercha, contexts: [...mercha.contexts, { ...mercha.contexts[0], attrs: { END_OF_CHAPTER: 'TRUE', BEFORE: 'xNONE' } }] });
    const o = marksOf(run(EST4, { ...chabad, tropes }));
    expect(markNo(o[0])).toBe(4305);
    expect(o.map((m) => m.replace(/^\[:index mark \d+\]/, ''))).toEqual(marksOf(golden(EST4.f)).map((m) => m.replace(/^\[:index mark \d+\]/, '')));
  });
});

// ───────────────────────── 4: Es18B, the blessing after the Megillah, in three Esther melodies
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const ES18B = parseTraining(readData('encodings/training.xml')).find((x) => x.name === 'Esther Tutorial')!.lessons
  .find((x) => x.name === 'Blessing after Megillah reading')!;
const es18b = (styleName: string) => {
  const fn = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${ES18B.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', fn)))), ES18B.twoLine, isWrapped(ES18B))[0];
  const st = chosenStyle(styles, styleType(ES18B.type), styleName)!;
  const p = prepareLine(ex.reveal ?? ex.show, heb, st.encoding, ES18B.type, lessonVerse(ES18B));
  return { st, text: exerciseChant(p, st, ES18B.type, hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel))).text };
};
const TUT = [['Ashkenazic - Spiro', 'b58-es18b-spiro.txt'], ['Ashkenazic - Jacobson', 'b58-es18b-jacobson.txt'], ['Ashkenazic - Chabad', 'b58-es18b-chabad.txt']] as const;
const lastLine = (s: string) => s.split('\n').filter((l) => l.trim()).pop()!;

describe('b58 4: Es18B (Blessing after Megillah reading), the exercise in Spiro, Jacobson and Chabad, byte for byte', () => {
  it('positive control: the door\'s files (4,226 B, marks 0–102 each); three different strings; Spiro\'s is b13\'s; the lesson is Es18B, EST 11:2', () => {
    for (const [, f] of TUT) {
      const g = golden(f), m = marksOf(g);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([TUT_SHA[f], 4226]);
      expect([markNo(m[0]), markNo(m.at(-1)!), m.length]).toEqual([0, 102, 103]);
    }
    expect(new Set(TUT.map(([, f]) => golden(f))).size).toBe(3);
    expect(golden('b58-es18b-spiro.txt')).toBe(golden('b13-5-Es18B-exercise-play.txt'));
    expect(ES18B.exercises!.toLowerCase()).toBe('es18b');
    expect(lessonVerse(ES18B)).toEqual({ book: 'est', chapter: 11, verse: 2 });
  });
  for (const [s, f] of TUT) {
    it(`BYTE GATE: Es18B in ${s} (R-MELODY-KIND: the style's own TROPE "EST11:2")`, () => {
      const { st, text } = es18b(s);
      expect(st.name.trim()).toBe(s);
      const g = lastLine(golden(f));
      expect(report(text, g)).toBe('byte-identical');
      expect(text).toBe(g);
    });
  }
  it('red: each golden against the next style\'s exercise is not byte-identical', () => {
    TUT.forEach(([, f], i) => expect(es18b(TUT[(i + 1) % 3][0]).text === lastLine(golden(f))).toBe(false));
  });
});
