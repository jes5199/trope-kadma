// tt-9i4: R-MEL rules that the Gen 1:1–6:8 golden did not separate, now separated by later byte-exact captures
// (docs/M2-RESEARCH.md, "2026-12-05 R-MEL verification"). Each case chants ONE verse on its own and finds its marks,
// byte for byte (mark numbers taken out), as one contiguous run at the expected place in the golden string. Each case
// also proves the rule is SEPARATED there, not just hit: the engine trace shows that the rule's alternative would
// have picked different notes (or a rest), so flipping the rule's branch turns the case red (seen red once per rule,
// 2026-12-05, with a temporary flip: C1 "most attributes", N3 "only DEFAULT → base trope", A1 upbeats aligned left,
// R1 a rest after YERACH_BEN-YOMO). Reference batch 24 (2026-12-05, tests/corpus/speak-b24.test.ts) added A3 (a repeated
// last pitch moves), R1 SHALSHELET + paseq (the paseq's e), R1 MERCHA_CHEFULAH (no rest) and FILL, each seen red once
// under its flip (A3 a repeated pitch counted as rising, a q rest after SHALSHELET, an e rest after MERCHA_CHEFULAH,
// FILL the next note whole; the old FILL, the previous note whole, was red in the b24 gate).
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs, type Style, type Context } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { melodyFor, type MelodyTrace, type NoteEvent } from '../../src/core/melody/events';
import { lastNoteMoves } from '../../src/core/melody/allocate';
import { REST_AFTER, REST_PESIK } from '../../src/core/melody/rests';
import { speakReading, CAPTURE_207, TRAILER } from '../../src/core/speak/generate';
import { splitMarks } from '../../src/core/speak/golden';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const styleOf = (type: string) => chosenStyle(styles, type, undefined)!;
/** a capture file's speak() line (some files carry `#` comment lines) */
const speakLine = (f: string) => readEvidence(f).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop()!;
/** the marks' groups, mark numbers and the call's closing `  [JH]` taken out */
const bodies = (text: string) => splitMarks(text.endsWith(TRAILER) ? text.slice(0, -TRAILER.length) : text).marks
  .map((m) => m.replace(/^\[:index mark \d+\]/, ''));
const row = (book: string, ch: number, v: number): ReadingRow => {
  const r = db.verse(book, ch, v);
  if (!r) throw new Error(`no row ${book} ${ch}:${v}`);
  return r;
};
/** every place `ours` occurs as a contiguous run of `gold` */
function occurrences(gold: string[], ours: string[]): number[] {
  const out: number[] = [];
  for (let i = 0; i + ours.length <= gold.length; i++) if (ours.every((b, j) => gold[i + j] === b)) out.push(i);
  return out;
}
const notesOf = (c: Context) => c.notes.map((n) => `${n.upbeat ? '^' : ''}${n.pitch}${n.duration}`).join(' ');

type Case = { rule: string; file: string; rows: ReadingRow[]; style: Style; endOfAliyah: boolean; at: number; what: string;
  /** the capture ends on the verse's last word (a partial play: no closing rest), so ours is compared without it */ cut?: boolean };
const verse = (c: Pick<Case, 'rows' | 'style' | 'endOfAliyah'>) => {
  const trace: MelodyTrace = { units: [], selections: [], diag: [] };
  const events = melodyFor(c.rows, c.style, { voiceAdj: 0, endOfAliyah: c.endOfAliyah }, trace);
  const text = speakReading([{ rows: c.rows, endOfAliyah: c.endOfAliyah }], c.style, { ...CAPTURE_207, ...melodyOptsFor({}, c.style.type) }).text;
  return { trace, events, marks: bodies(text) };
};
/** the unit on word `w` (0-based) of the case's last row with melody name `name` */
const unitAt = (t: MelodyTrace, w: number, name: string) => {
  const i = t.units.findIndex((u) => u.word === w && u.name === name && u.v === t.units[t.units.length - 1].v);
  expect(i, `a ${name} unit on word ${w}`).toBeGreaterThanOrEqual(0);
  return { u: t.units[i], sel: t.selections[i]! };
};

const HAF = styleOf('Haftarah'), EST = styleOf('Esther'), HH = styleOf('HiHoliday'), TOR = styleOf('Torah');
const CASES: Case[] = [
  { rule: 'C1', file: 'm5-1-haftarah-noach-ashk-default.txt', rows: [row('isa', 55, 5)], style: HAF, endOfAliyah: true, at: 1056,
    what: 'Isa 55:5 YI&:RF)"73L (the part\'s last verse): TIPCHA END_OF_ALIYAH, the first match, not END_OF_ALIYAH+AFTER=MERCHA' },
  { rule: 'C1', file: 'm5-5-rh-day1-shabbat-holidaymelody-rishon.txt', rows: [row('gen', 21, 4)], style: HH, endOfAliyah: true, at: 158,
    what: 'Gen 21:4 )OT/O73W (end of Rishon, HiHoliday): TIPCHA END_OF_ALIYAH, not TROPE_GROUP=SOF_PASUK+AFTER=MERCHA' },
  { rule: 'N3', file: 'm5-1-haftarah-noach-ashk-default.txt', rows: [row('isa', 54, 2)], style: HAF, endOfAliyah: false, at: 60,
    what: 'Isa 54:2 HAR:XI74YBIY05 (REVIA group, only the DEFAULT context of MUNACH_LEGARMEH matches): MUNACH_LEGARMEH DEFAULT' },
  { rule: 'A1', file: 'm5-1-haftarah-noach-ashk-default.txt', rows: [row('isa', 54, 16)], style: HAF, endOfAliyah: false, at: 703,
    what: 'Isa 54:16 L:/MA(:A&/"92HW. (ETNACHTA, 2 upbeats on 3 pre-tonic syllables): the first upbeat repeated, aligned right' },
  { rule: 'R1', file: 'm5-2-esther-default.txt', rows: [row('est', 7, 9)], style: EST, endOfAliyah: false, at: 8309,
    what: 'Est 7:9 ):A$ER-(F&F93H (YERACH_BEN-YOMO ends the word): no rest after it' },
  { rule: 'A3', file: 'b24-1-yom-kippur-shacharit-holiday-rishon.txt', rows: [row('lev', 16, 1)], style: HH, endOfAliyah: false, at: 0,
    what: 'Lev 16:1 WA/Y.FMU75TW.00 (mileil SILLUQ, HiHoliday DEFAULT ending c8 c4): the repeated last pitch moves to TU' },
  { rule: 'R1-SHALSHELET', file: 'b24-2-vayeshev-shishi.txt', rows: [row('gen', 39, 8)], style: TOR, endOfAliyah: false, at: 61,
    what: 'Gen 39:8 WA/Y:MF)"65N05 (SHALSHELET + paseq): the paseq\'s rest e' },
  { rule: 'R1-MERCHA_CHEFULAH', file: 'b24-3-bhaalotcha-haftarah.txt', rows: [row('zec', 3, 2)], style: HAF, endOfAliyah: false, at: 237,
    what: 'Zech 3:2 ZE72H (MERCHA_CHEFULAH ends the word): no rest after it' },
  { rule: 'FILL', file: 'b24-4-chayei-sarah-chamishi.txt', rows: [row('gen', 24, 67)], style: TOR, endOfAliyah: true, at: 661, cut: true,
    what: 'Gen 24:67 HF/)O33H:EL/FH03 (HE between DOUBLE_PASHTA and PASHTA): the next pitch for the previous duration' },
];

describe('tt-9i4: R-MEL rules separated by a golden capture (one verse, byte for byte, at its place)', () => {
  for (const c of CASES) it(`${c.rule}: ${c.what} = ${c.file} from mark ${c.at}`, () => {
    const gold = bodies(speakLine(c.file));
    const all = verse(c).marks;
    if (c.cut) expect(all[all.length - 1]).toMatch(/^\[JH<\d+,>-\]$/);
    const marks = c.cut ? all.slice(0, -1) : all;
    expect(marks.length).toBeGreaterThan(5);
    expect(occurrences(gold, marks)).toEqual([c.at]);
  });
});

describe('tt-9i4: the rule is separated there (its alternative would sing something else)', () => {
  it('C1: the TIPCHA matches two non-DEFAULT contexts with different notes; the first in document order wins', () => {
    for (const c of CASES.filter((x) => x.rule === 'C1')) {
      const { trace } = verse(c);
      const t = trace.units.map((u, i) => ({ u, s: trace.selections[i]! })).filter((x) => x.u.name === 'TIPCHA' && x.s.matched.length > 1);
      expect(t, c.what).toHaveLength(1);
      const { s } = t[0];
      const def = c.style.tropes.get('TIPCHA')!;
      const nAttr = (i: number) => Object.keys(def.contexts[i].attrs).length;
      const most = s.matched.reduce((a, b) => (nAttr(b) > nAttr(a) ? b : a));
      expect(s.contextIndex).toBe(s.matched[0]);
      expect(most).not.toBe(s.matched[0]);
      expect(notesOf(def.contexts[most])).not.toBe(notesOf(def.contexts[s.matched[0]]));
    }
  });
  it('N3: only the legarmeh DEFAULT matches, and the base MUNACH would sing other notes', () => {
    const c = CASES.find((x) => x.rule === 'N3')!;
    const { sel } = unitAt(verse(c).trace, 0, 'MUNACH_LEGARMEH');
    expect(sel.trope).toBe('MUNACH_LEGARMEH');
    expect(sel.matched).toEqual([]);
    const base = c.style.tropes.get('MUNACH')!.contexts.find((x) => x.attrs.DEFAULT === 'TRUE')!;
    expect(notesOf(sel.context)).not.toBe(notesOf(base));
  });
  it('A1: two different upbeats on three pre-tonic syllables (aligned left would put the second on the middle one)', () => {
    const c = CASES.find((x) => x.rule === 'A1')!;
    const { u, sel } = unitAt(verse(c).trace, 10, 'ETNACHTA');
    const up = sel.context.notes.filter((n) => n.upbeat);
    expect(up).toHaveLength(2);
    expect(up[0].pitch).not.toBe(up[1].pitch);
    expect(u.stressSyl - u.syllables[0]).toBe(3);
  });
  it('R1: YERACH_BEN-YOMO, a conjunctive, ends word 8 and no rest follows it; the KARNEI_FARAH word after it rests s', () => {
    const c = CASES.find((x) => x.rule === 'R1')!;
    const { trace, events } = verse(c);
    const { u } = unitAt(trace, 8, 'YERACH_BEN-YOMO');
    expect(u.disjunctive).toBe(false);
    expect(trace.units.filter((x) => x.word === 8).at(-1)!.name).toBe('YERACH_BEN-YOMO');
    const rests = events.filter((e) => e.kind === 'rest');
    expect(rests.filter((e) => e.afterWord === 8)).toEqual([]);
    expect(rests.filter((e) => e.afterWord === 9).map((e) => e.letter)).toEqual(['s']); // the instrument sees rests here
  });
  it('A3: the SILLUQ\'s main notes end on a repeated pitch, on a mileil word; the last one moves (A2), none is copied', () => {
    const c = CASES.find((x) => x.rule === 'A3')!;
    const { trace, events } = verse(c);
    const u = trace.units[trace.units.length - 1], sel = trace.selections[trace.units.length - 1]!;
    expect(u.name).toBe('SILLUQ');
    const main = sel.context.notes.filter((n) => !n.upbeat);
    expect(main.length).toBeGreaterThan(1);
    expect(main[main.length - 1].pitch).toBe(main[main.length - 2].pitch);
    expect(u.stressSyl).toBeLessThan(u.syllables[1]); // a post-tonic syllable
    expect(lastNoteMoves(main)).toBe(true);
    const notes = events.filter((e): e is NoteEvent => e.kind === 'note' && e.word === u.word);
    expect(notes.filter((e) => e.syl === u.stressSyl)).toHaveLength(main.length - 1); // copied (A3) would keep all of them
    expect(notes.filter((e) => e.syl > u.stressSyl).map((e) => e.rule)).toEqual(['A2']);
  });
  it('R1 SHALSHELET: word 0 is SHALSHELET + paseq and rests the paseq\'s e (the table has no SHALSHELET rest)', () => {
    const c = CASES.find((x) => x.rule === 'R1-SHALSHELET')!;
    const { trace, events } = verse(c);
    const { u } = unitAt(trace, 0, 'SHALSHELET');
    expect([u.disjunctive, u.beforePesik]).toEqual([true, true]);
    expect(REST_AFTER.SHALSHELET).toBeUndefined();
    expect(events.filter((e) => e.kind === 'rest' && e.afterWord === 0).map((e) => e.letter)).toEqual([REST_PESIK]);
  });
  it('R1 MERCHA_CHEFULAH: a conjunctive that ends its word, and no rest follows it', () => {
    const c = CASES.find((x) => x.rule === 'R1-MERCHA_CHEFULAH')!;
    const { trace, events } = verse(c);
    const i = trace.units.findIndex((x) => x.name === 'MERCHA_CHEFULAH');
    expect(i).toBeGreaterThanOrEqual(0);
    const u = trace.units[i];
    expect(u.disjunctive).toBe(false);
    expect(trace.units.filter((x) => x.word === u.word).at(-1)!.name).toBe('MERCHA_CHEFULAH');
    expect(events.filter((e) => e.kind === 'rest' && e.afterWord === u.word)).toEqual([]);
  });
  it('FILL: one syllable of word 2 has no unit\'s note; it sings the next pitch for the previous duration (each whole copy differs)', () => {
    const c = CASES.find((x) => x.rule === 'FILL')!;
    const notes = verse(c).events.filter((e): e is NoteEvent => e.kind === 'note' && e.word === 2);
    const fill = notes.filter((e) => e.rule === 'FILL');
    expect(fill).toHaveLength(1);
    const f = fill[0], prev = notes.filter((e) => e.syl < f.syl).at(-1)!, next = notes.find((e) => e.syl > f.syl)!;
    expect([f.pitch, f.letter]).toEqual([next.pitch, prev.letter]);
    expect(prev.pitch).not.toBe(next.pitch); // the previous note whole (the old FILL) sang another pitch
    expect(next.letter).not.toBe(prev.letter); // the next note whole another length
  });
});
