// THE b57 GATE (reference batch 57, 2026-12-08: tt-handoff/shots/b57/README.txt, SHA256SUMS verified; copies in
// tests/fixtures/golden/b57-*). TT6 6.0.422, baseline profile, a fresh launch for each capture, default accent.
// A. Deuteronomy's end. Simchat Torah > "Ashkenazim and some Sephardim", the Chatan HaTorah tab (Deu 33:27–34:12):
//    1 Ashkenazic - Kreinces, 33:27 w1, Play to end of Aliyah: 31,290 B, marks 1089–1872, 15 verse ends (the speech
//      stops at 34:12; the staff and text run on into Chatan Bereisheet Bara: staff-b57, text-b57).
// B. The High Holiday styles (sedrot TYPE HiHoliday), each from the tab's first word, Play to end of Aliyah:
//    4 Yom Kippur "Shacharit-Holiday Melody", Maftir (Num 29:7–11), Jacobson High Holiday: 11,327 B, marks 2392–2680
//    5 Yom Kippur "Shacharit Reform Alt.-Holiday Melody", Kohen (Deu 29:9–14), Chabad High Holiday: 15,597 B, 0–415
//    6 Yom Kippur "Shacharit-Holiday Melody", Kohen (Lev 16:1–6), Spiro High Holiday: 16,811 B, 0–446
//    7 Rosh Hashanah "Shabbat Rosh Hashanah Day 1-Holiday Melody", Kohen (Gen 21:1–4), Binder High Holiday: 7,969 B, 0–209
//    8 Torah Tutorial > "High Holiday Melodies" (T19), its style as it comes ("Ashkenazic - Binder Hi Holiday (Mod)"),
//      the exercise's Play: 36,315 B, marks 0–946.
// Kreinces, Chabad HH, Spiro HH and Binder HH were byte for byte at the first run. Rules found here (docs/OBSERVED.md
// "reference batch 57"): R-UPBEAT-COUNT (core/melody/allocate.ts: the Jacobson HH ZAKEF_KATON `^g8 g4 ^g8 …`, Num 29:7 LFKEM);
// R-PREPOS-MAQAF-COMPANION (S2e) and R-SILLUQ-35-ALONE (core/syllables/stress.ts: the tutor's TELISHA_GEDOLA name
// 14T.:LIY$F35)-G:DOWLF44H, sung on its 44, with no silluq on its 35).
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
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import { syllabifyWord } from '../../src/core/syllables/syllabify';
import { dataDir, evidenceDir, readData } from '../helpers/data';

const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const opt = (row: string, name: string) => sedrot.find((r) => r.name === row)!.options.find((o) => o.name === name)!;
const ST = opt('Simchat Torah', 'Ashkenazim and some Sephardim');
const YK = opt('Yom Kippur', 'Shacharit-Holiday Melody');
const YKR = opt('Yom Kippur', 'Shacharit Reform Alt.-Holiday Melody');
const RH1 = opt('Rosh Hashanah', 'Shabbat Rosh Hashanah Day 1-Holiday Melody');

type Case = { k: string; f: string; o: SedrotOption; tabKey: string; style: string; bytes: number; first: number; last: number; ends: number;
  verses: string[]; sha: string };
const CASES: Case[] = [
  { k: 'deu33-kreinces', f: 'b57-deu33-kreinces.txt', o: ST, tabKey: 'CHATANHATORAH', style: 'Ashkenazic - Kreinces', bytes: 31290, first: 1089, last: 1872,
    ends: 15, verses: ['deu 33:27', 'deu 34:12'], sha: '69c42e0bcbe5ed6c56f9da98fd5f14e7ea250848918471076302f3037892a962' },
  { k: 'yk-maftir-jacobsonhh', f: 'b57-yk-maftir-jacobsonhh.txt', o: YK, tabKey: 'MAFTIR', style: 'Ashkenazic - Jacobson High Holiday', bytes: 11327,
    first: 2392, last: 2680, ends: 5, verses: ['num 29:7', 'num 29:11'], sha: '1636ec411d806bd5c29a32c433e8b16ec536672de6dabb3598ceb3eaf219d4b6' },
  { k: 'ykreform-kohen-chabadhh', f: 'b57-ykreform-kohen-chabadhh.txt', o: YKR, tabKey: 'KOHEN', style: 'Ashkenazic - Chabad High Holiday', bytes: 15597,
    first: 0, last: 415, ends: 6, verses: ['deu 29:9', 'deu 29:14'], sha: '5bb2fd5beba28ea173028e778ecc515cee60d8911d4ac3806486a27a65824332' },
  { k: 'yk-kohen-spirohh', f: 'b57-yk-kohen-spirohh.txt', o: YK, tabKey: 'KOHEN', style: 'Ashkenazic - Spiro High Holiday', bytes: 16811,
    first: 0, last: 446, ends: 6, verses: ['lev 16:1', 'lev 16:6'], sha: '5ad9ba53b857342d16f0d1a67ed8edb678d9d3b20ae68f751dcf999245809c3d' },
  { k: 'rh1-kohen-binderhh', f: 'b57-rh1-kohen-binderhh.txt', o: RH1, tabKey: 'KOHEN', style: 'Ashkenazic - Binder High Holiday', bytes: 7969,
    first: 0, last: 209, ends: 4, verses: ['gen 21:1', 'gen 21:4'], sha: '5a03ca1dccdb58ef7e93d9a2b2d7f1d92b1d21c0236de6d5c1e375f0fc5d03ae' },
];
const styleOf = (o: SedrotOption, name: string) => chosenStyle(styles, styleType(o.type), name)!;
const tab = (c: Case) => {
  const t = tabParts(c.o).find((x) => x.key === c.tabKey)!;
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  return { t, l, ...tabWords(l.rows, l.nMain, t.range.book) };
};
const run = (c: Case, style: Style = styleOf(c.o, c.style)) => {
  const w = tab(c);
  const sp = playSpan({ kind: 'mode', mode: 'aliyah' }, { anchor: '0.0', focus: '0.0' }, w.groups, w.l.nMain);
  const r = readerChant(db, c.o, c.tabKey, {}, sp, style, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant.text;
};
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);
const report = (o: string, g: string) => firstDiff(o, g)?.report ?? 'byte-identical';
const verseEnds = (s: string) => (s.match(/\.\]/g) ?? []).length;

describe('b57: Deu 33:27–34:12 (Simchat Torah, Kreinces) and four High Holiday styles, byte for byte', () => {
  for (const c of CASES) {
    it(`positive control: ${c.f} is the door's file (${c.bytes} B, marks ${c.first}–${c.last}, ${c.ends} verse ends); the tab and the style are the README's`, () => {
      const g = golden(c.f), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1]), m.length]).toEqual([c.first, c.last, c.last - c.first + 1]);
      expect(verseEnds(g)).toBe(c.ends);
      const rows = tab(c).l.rows.map((x) => `${x.book} ${x.chapter}:${x.verse}`);
      expect([rows[0], rows.at(-1)]).toEqual(c.verses);
      expect(rows.length).toBe(c.ends);
      const st = styleOf(c.o, c.style);
      expect(st.name.trim()).toBe(c.style);
      expect(st.type).toBe(c.o.type === 'HiHoliday' ? 'HiHoliday' : 'Torah');
    });
  }
  it('positive control: the five goldens are five different strings', () => {
    expect(new Set(CASES.map((c) => golden(c.f))).size).toBe(5);
  });
  for (const c of CASES) {
    it(`BYTE GATE: ${c.k} (${c.style})`, () => {
      const o = run(c), g = golden(c.f);
      expect(report(o, g)).toBe('byte-identical');
      expect(o).toBe(g);
    });
  }
  it('red: each golden against a neighbour style of its type is not byte-identical', () => {
    const pairs: Array<[string, string]> = [['deu33-kreinces', 'Ashkenazic - Common Melody'],
      ['yk-maftir-jacobsonhh', 'Ashkenazic - Binder High Holiday'], ['ykreform-kohen-chabadhh', 'Ashkenazic - Binder High Holiday'],
      ['yk-kohen-spirohh', 'Ashkenazic - Chabad High Holiday'], ['rh1-kohen-binderhh', 'Ashkenazic - Binder Hi Holiday (Mod)']];
    for (const [k, other] of pairs) {
      const c = CASES.find((x) => x.k === k)!;
      expect(styleOf(c.o, other).name.trim()).toBe(other);
      expect(run(c, styleOf(c.o, other)) === golden(c.f), `${k} vs ${other}`).toBe(false);
    }
  });
  it('red (R-UPBEAT-COUNT): with the FLAGGED notes as the upbeats, Num 29:7 LFKEM sings `L AH<326>` and the gate is red at mark 2425', () => {
    const c = CASES[1], s = styleOf(c.o, c.style);
    const tropes = new Map(s.tropes), zk = tropes.get('ZAKEF_KATON')!;
    // the old reading, written out: the flagged notes moved to the front (g8 g8 g4 f#8 g8 d3) is what "the flagged
    // notes are the upbeats" sang
    const moved = zk.contexts.map((x) => ({ ...x, notes: [...x.notes.filter((n) => n.upbeat), ...x.notes.filter((n) => !n.upbeat)] }));
    expect(zk.contexts[0].notes.map((n) => `${n.upbeat ? '^' : ''}${n.pitch}${n.duration}`).join(' ')).toBe('^g8 g4 ^g8 f#8 g8 d3');
    tropes.set('ZAKEF_KATON', { ...zk, contexts: moved });
    const d = firstDiff(run(c, { ...s, tropes }), golden(c.f));
    expect(d?.mark).toBe(2425 - c.first);
  });
});

// ───────────────────────── 8: the High Holiday tutorial (T19)
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const lesson = parseTraining(readData('encodings/training.xml')).find((s) => s.name === 'Torah Tutorial')!.lessons.find((x) => x.name === 'High Holiday Melodies')!;
const T19 = { f: 'b57-t19-exercise.txt', bytes: 36315, marks: 947, sha: 'a0b368298473c29a9d8e4e9f61786988cc1040cec2fe41d0045e4a449a54ba56' };
const exLine = () => {
  const fn = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${lesson.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', fn)))), lesson.twoLine, isWrapped(lesson));
  return { n: ex.length, line: ex[0].reveal ?? ex[0].show };
};
const tutorStyle = () => chosenStyle(styles, styleType(lesson.type), undefined)!;
const tutorChant = (line = exLine().line, st = tutorStyle(), names = heb) =>
  exerciseChant(prepareLine(line, names, st.encoding, lesson.type, lessonVerse(lesson)), st, lesson.type,
    hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel))).text;

describe('b57 8: Torah Tutorial "High Holiday Melodies" (T19), the exercise\'s Play', () => {
  it('positive control: the golden is the door\'s file; the lesson is HiHoliday, one wrapped exercise; its style as it comes is Binder Hi Holiday (Mod) (8-t19-style.png)', () => {
    const g = golden(T19.f);
    expect([sha(g), Buffer.byteLength(g), splitMarks(g).marks.length]).toEqual([T19.sha, T19.bytes, T19.marks]);
    expect([lesson.type, lesson.exercises, exLine().n]).toEqual(['HiHoliday', 'T19', 1]);
    expect(tutorStyle().name).toBe('Ashkenazic - Binder Hi Holiday (Mod)');
  });
  it('BYTE GATE: the exercise in Binder Hi Holiday (Mod)', () => {
    const o = tutorChant(), g = golden(T19.f);
    expect(report(o, g)).toBe('byte-identical');
    expect(o).toBe(g);
  });
  it('red: the exercise in Binder High Holiday (the other Binder HH) is not the golden', () => {
    expect(tutorChant(undefined, styleOf(YK, 'Ashkenazic - Binder High Holiday')) === golden(T19.f)).toBe(false);
  });
  // R-PREPOS-MAQAF-COMPANION and R-SILLUQ-35-ALONE: the TELISHA_GEDOLA name, alone in its phrase (so its "verse"'s last
  // word), first sung at golden mark 806. Without S2e the stress was LIY (red at 806, 945 marks); without the silluq rule
  // its 35 was a silluq on $F (red at 806, 953 marks): seen red by hand when the rules went in; pinned here at the syllables.
  it('the name 14T.:LIY$F35)-G:DOWLF44H: one stressed syllable, LF (the 44), the telisha gedola\'s; the 35 sets nothing', () => {
    expect(heb.hebValue('ASHKENAZ-BINDER', 'TELISHA_GEDOLA')).toBe('14T.:LIY$F35)-G:DOWLF44H');
    const syl = syllabifyWord(tokenizeVerse('14T.:LIY$F35)-G:DOWLF44H')[0], { lastWordOfVerse: true });
    expect(syl.map((x) => `${x.vowel}${x.stressed ? `'${x.accent}` : ''}`)).toEqual(['AX', 'IY', 'AH', 'AX', 'O', "AH'14"]);
  });
  it('green: a verse-final word with only a 95 still takes it as its silluq (S3: Gen 41:9 HA/Y.O95WM00, Ps 6:3 (:ACFM/F95Y00)', () => {
    for (const w of ['HA/Y.O95WM00', '(:ACFM/F95Y00']) {
      const syl = syllabifyWord(tokenizeVerse(w)[0], { lastWordOfVerse: true });
      expect(syl.filter((x) => x.stressed).map((x) => x.accent), w).toEqual(['95']);
    }
  });
});
