// THE b47 GATE (reference batch 47, 2026-12-07: tt-handoff/shots/b47/README.txt, SHA256SUMS verified; copies: the ALSA logs
// and markers tests/fixtures/midi/b47-*, the Gen 1:2 speak string tests/fixtures/golden/b47-gen1_2-thom-*; the other
// speak strings are byte for byte captures already copied, by SHA-256 below). Instrument follow-ups from b41B, by its
// method: one aseqdump logger (wall-clock stamps) started before the app, markers on the same clock, "Play instrument
// accompaniment" ticked, both Plays in ONE app session per log, Play to end of Verse.
//   est  Est 1:1, Ashkenazic - Jacobson, played twice: 30 note-ons each, all within ~3.5 s; the head missing both times
//        (play 1 lacks our note-ons 0–13 and 15–16, play 2 0–13 and 16–17); from b41's 4th note on, all three logs agree
//   gen  Gen 1:1 (from w1) then Gen 1:2 (from t'hom, the ETNACHTA word: status shot and first mark 51), Common Melody:
//        only 7 and 6 note-ons, a tail burst; the no-capture control (Gen 1:1 twice, no gdb) has 5 and 5
// FINDING (Wine artifact, not copied): under Wine with no audio device TT6's instrument output is degraded: note-ons come
// squeezed into a burst at the end of the Play and some are dropped (the head, and singles mid-stream, whole events or
// lone offs). So these logs show the note SEQUENCE where present and nothing about timing or completeness: the gate is
// that every logged event, in order, is in OUR TT6 stream (sung pitch + 12, off previous / off new / on new, the end's
// two offs) and that the burst ends on our last note. Ours stays mark-locked and plays every note from the first (a
// head or a burst is not copied, as the dalet/resh session-quirk ruling: don't copy artifacts). R-INSTR-HEAD and
// R-INSTR-END (instr-b41b.test.ts) are this artifact: the same Gen 1:1 last note is held 0.64–0.80 s across four Plays.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { parsePrayer } from '../../src/core/prayers/parse';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { prayerPlay } from '../../src/ui/prayers/play';
import { MIDI_CHANNEL, VELOCITY_OFF, VELOCITY_ON, noteEvents, type MidiFlavour } from '../../src/ui/midi';
import type { ChantNote } from '../../src/ui/instrSchedule';
import { readData, evidenceDir } from '../helpers/data';

const FIX = path.resolve(__dirname, '../fixtures/midi');
const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);

// ───────────── the logs: each Play's events between its marker and the next "end" marker
type Ev = { t: number; type: 'on' | 'off'; ch: number; note: number; vel: number };
function readPlays(name: string): { plays: Ev[][]; raw: Buffer; markers: Record<string, number>; other: string[] } {
  const raw = fs.readFileSync(path.join(FIX, `${name}.midi.log`));
  const ev: Ev[] = [], other: string[] = [];
  for (const l of raw.toString('utf8').split('\n')) {
    const m = /^(\d+\.\d+)\s+(\S+)\s+(.*)$/.exec(l);
    if (!m || m[2] === 'Waiting' || m[2] === 'Source') continue;
    const x = /^Note (on|off)\s+(\d+), note (\d+), velocity (\d+)$/.exec(m[3]);
    if (x) ev.push({ t: Number(m[1]), type: x[1] as 'on' | 'off', ch: +x[2], note: +x[3], vel: +x[4] });
    else other.push(m[3].replace(/\s+/g, ' '));
  }
  const markers: Record<string, number> = {};
  for (const l of fs.readFileSync(path.join(FIX, `${name}.markers`), 'utf8').split('\n'))
    if (l.trim()) { const [t, k] = l.split(' '); markers[k] = Number(t); }
  const plays = [1, 2].map((n) => ev.filter((e) => e.t >= markers[`play${n}-to-end-of-verse`] && e.t < markers[`end${n}`]));
  expect(plays[0].length + plays[1].length).toBe(ev.length); // no note event outside the two Plays
  return { plays, raw, markers, other };
}
const ons = <T extends { type: string }>(ev: readonly T[]) => ev.filter((e) => e.type === 'on');
const key = (e: { type: string; note: number }) => `${e.type}${e.note}`;

/** The log's events as an in-order subsequence of ours, matched from the END (the latest embedding: the burst is the
 *  Play's tail). Returns the index in ours of each logged event, or null if the log is not a subsequence of ours. */
function embed(log: readonly { type: string; note: number }[], ours: readonly { type: string; note: number }[]): number[] | null {
  const at: number[] = [];
  let j = ours.length - 1;
  for (let i = log.length - 1; i >= 0; i--) {
    while (j >= 0 && key(ours[j]) !== key(log[i])) j--;
    if (j < 0) return null;
    at.unshift(j--);
  }
  return at;
}

// ───────────── our chant for each Play
const fromWord = (o: SedrotOption, style: string | undefined, verse: number, word: number) => {
  const t = tabParts(o)[0];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const k = `${verse}.${word}`;
  const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: k, focus: k }, w.groups, l.nMain);
  const r = readerChant(db, o, t.key, {}, sp, chosenStyle(styles, styleType(o.type), style)!, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  const m = splitMarks(r.chant.text).marks;
  const first = markNo(m[0]), last = markNo(m[m.length - 1]);
  return { text: r.chant.text, first, last, notes: Array.from({ length: last - first + 1 }, (_, i) => r.chant.notes[first + i]) as ChantNote[] };
};
const ESTHER = sedrot.find((r) => r.name === 'Megillot')!.options.find((o) => o.type === 'Esther')!;
const BREISHEET = sedrot.find((r) => r.name === "B'reisheet")!.options[0];
const stream = (notes: readonly ChantNote[], flavour: MidiFlavour = 'tt6', transpose = 0): Ev[] =>
  noteEvents(notes.map((n) => (n.kind === 'note' ? { ...n, hz: n.hz * 2 ** (transpose / 12) } : n)), 1 / 1000, flavour).events
    .filter((e): e is Ev => e.type === 'on' || e.type === 'off');

type Play = { id: string; log: string; n: 0 | 1; speak: string; speakSha: string; bytes: number; marks: [number, number];
  chant: () => ReturnType<typeof fromWord>; nOn: number; ons: number[]; missing: number[]; hold: number };
const EST = () => fromWord(ESTHER, 'Ashkenazic - Jacobson', 0, 0);
const GEN11 = () => fromWord(BREISHEET, undefined, 0, 0);
const GEN12 = () => fromWord(BREISHEET, undefined, 1, 6); // t'hom (ETNACHTA)
const EST_SHA = '43c7b2ecfb0b91e3c4aa2a926fdf86749b4193aaaeb01e74c548fe31f9ea99b5'; // = b41B-est1_1-jacobson-…
const GEN11_SHA = '46890cb06689f5302ccb3ba6e1012bde914247650bf447d3d3e7a5ac038dd166'; // = m553-menu-verse.txt
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// `missing`: our note-on indices the log lacks; `hold`: the last note-on to the last off (s)
const PLAYS: Play[] = [
  { id: 'est play 1', log: 'b47-est1_1-twice', n: 0, speak: 'b41B-est1_1-jacobson-play-to-end-of-verse.txt', speakSha: EST_SHA, bytes: 2115, marks: [0, 52],
    chant: EST, nOn: 30, ons: [], missing: [...range(0, 13), 15, 16], hold: 0.884 },
  { id: 'est play 2', log: 'b47-est1_1-twice', n: 1, speak: 'b41B-est1_1-jacobson-play-to-end-of-verse.txt', speakSha: EST_SHA, bytes: 2115, marks: [0, 52],
    chant: EST, nOn: 30, ons: [], missing: [...range(0, 13), 16, 17], hold: 0.872 },
  { id: 'Gen 1:1', log: 'b47-gen1_1-then-1_2', n: 0, speak: 'm553-menu-verse.txt', speakSha: GEN11_SHA, bytes: 1088, marks: [0, 23],
    chant: GEN11, nOn: 7, ons: [68, 61, 68, 65, 68, 70, 66], missing: range(0, 13), hold: 0.781 },
  { id: "Gen 1:2 from t'hom", log: 'b47-gen1_1-then-1_2', n: 1, speak: 'b47-gen1_2-thom-play-to-end-of-verse.txt',
    speakSha: '6c5ad06666ed777e582b46ee83295342b82e92a58c0fd18d5d3e7415d4d63760', bytes: 1099, marks: [51, 75],
    chant: GEN12, nOn: 6, ons: [61, 68, 65, 68, 70, 66], missing: range(0, 15), hold: 0.720 },
  { id: 'Gen 1:1 no gdb, play 1', log: 'b47-gen1_1-twice-nogdb', n: 0, speak: 'm553-menu-verse.txt', speakSha: GEN11_SHA, bytes: 1088, marks: [0, 23],
    chant: GEN11, nOn: 5, ons: [68, 61, 65, 68, 66], missing: [...range(0, 13), 16, 19], hold: 0.799 },
  { id: 'Gen 1:1 no gdb, play 2', log: 'b47-gen1_1-twice-nogdb', n: 1, speak: 'm553-menu-verse.txt', speakSha: GEN11_SHA, bytes: 1088, marks: [0, 23],
    chant: GEN11, nOn: 5, ons: [68, 68, 68, 70, 66], missing: [...range(0, 13), 15, 17], hold: 0.641 },
];
const LOG_SHA: Record<string, string> = {
  'b47-est1_1-twice': 'e0cae0dae7bab7157372efab2d17be4ffaa83ce3ec38d7b666dc8b62e870c643',
  'b47-gen1_1-then-1_2': '136836f6e5c5b40361ce8dd3cd1016940da4a2894b6da4ed46342886dbb8c851',
  'b47-gen1_1-twice-nogdb': '761f03c5d4a56cef633ebe1561f7761950aba71291bb55fa52d95035631cffa5',
};

describe('b47 TT6: the instrument under Wine (Est 1:1 twice, Gen 1:1 then 1:2, the no-capture control)', () => {
  for (const [log, s] of Object.entries(LOG_SHA)) it(`positive control (${log}): the door's log; one program change (0) at startup, nothing but notes in the Plays`, () => {
    const { raw, other, markers } = readPlays(log);
    expect(sha(raw)).toBe(s);
    expect(other).toEqual(['Port subscribed 128:0 -> 129:0', 'Program change 0, program 0']);
    expect(markers['play1-to-end-of-verse']).toBeLessThan(markers.end1);
    expect(markers.end1).toBeLessThan(markers['play2-to-end-of-verse']);
  });
  for (const c of PLAYS) {
    it(`BYTE GATE (${c.id}): the Play's speak string`, () => {
      const g = golden(c.speak);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.speakSha, c.bytes]);
      const ch = c.chant();
      expect([ch.first, ch.last]).toEqual(c.marks);
      expect(firstDiff(ch.text, g)?.report ?? 'byte-identical').toBe('byte-identical');
    });
    it(`SEQUENCE (${c.id}): the ${c.nOn} logged note-ons and their offs, in order, are in our TT6 stream, ending on our last note`, () => {
      const log = readPlays(c.log).plays[c.n];
      for (const e of log) expect([e.ch, e.vel]).toEqual([MIDI_CHANNEL, e.type === 'on' ? VELOCITY_ON : VELOCITY_OFF]);
      expect(ons(log)).toHaveLength(c.nOn);
      if (c.ons.length) expect(ons(log).map((e) => e.note)).toEqual(c.ons);
      const ours = stream(c.chant().notes);
      const at = embed(log, ours);
      expect(at).not.toBeNull();
      // the burst ends as ours ends: the last note-on and the two final offs
      expect(at!.slice(-3)).toEqual([ours.length - 3, ours.length - 2, ours.length - 1]);
      // which of our note-ons the log lacks (the head, and singles mid-stream): not copied, ours plays them all
      const onIdx = ours.map((e, i) => (e.type === 'on' ? i : -1)).filter((i) => i >= 0);
      const got = new Set(at!.filter((i) => ours[i].type === 'on').map((i) => onIdx.indexOf(i)));
      expect(onIdx.map((_, k) => k).filter((k) => !got.has(k))).toEqual(c.missing);
    });
    it(`squeezed (${c.id}): the log's note-ons span far less than our chant's time for the same notes (timing not evidenced)`, () => {
      const log = readPlays(c.log).plays[c.n];
      const ours = stream(c.chant().notes);
      const at = embed(log, ours)!;
      const lo = ons(log), oo = at.filter((i) => ours[i].type === 'on').map((i) => ours[i].t);
      const k = (lo[lo.length - 1].t - lo[0].t) / (oo[oo.length - 1] - oo[0]);
      expect(k).toBeLessThan(0.45); // measured 0.23–0.41 (Est 0.30, as b41B 0.29–0.33): real time would be 1
    });
    it(`end (${c.id}): the last note is held ${c.hold} s in the log (Wine; ours holds it its ms)`, () => {
      const log = readPlays(c.log).plays[c.n];
      expect(log[log.length - 1].t - ons(log)[ons(log).length - 1].t).toBeCloseTo(c.hold, 2);
    });
  }
  it('Est 1:1: from b41\'s 4th logged note on, b41\'s log and both b47 Plays are the same note-ons (the second Play does not get the head back)', () => {
    const b41 = fs.readFileSync(path.join(FIX, 'b41B-est1_1-jacobson.midi.log'), 'utf8').split('\n')
      .map((l) => /Note on\s+\d+, note (\d+)/.exec(l)).filter(Boolean).map((m) => +m![1]);
    const [p1, p2] = readPlays('b47-est1_1-twice').plays.map((p) => ons(p).map((e) => e.note));
    expect(b41).toHaveLength(32);
    expect(b41.slice(0, 5)).toEqual([70, 68, 67, 65, 63]);
    expect(p1.slice(0, 3)).toEqual([70, 65, 63]); // 68 67 missing
    expect(p2.slice(0, 3)).toEqual([70, 68, 63]); // 67 65 missing
    expect(p1.slice(2)).toEqual(b41.slice(4));
    expect(p2.slice(2)).toEqual(b41.slice(4));
    // ours: every note from the first, with the head (46 note-ons from t = 0)
    const ours = stream(EST().notes);
    expect(ons(ours)).toHaveLength(46);
    expect(ons(ours)[0].t).toBe(0);
  });
  it('the same Gen 1:1 last note (66) is held 0.64–0.80 s across three Plays: no rule of the note\'s length (a Wine artifact; R-INSTR-END)', () => {
    const holds = PLAYS.filter((c) => c.chant === GEN11).map((c) => c.hold);
    expect(Math.max(...holds) - Math.min(...holds)).toBeGreaterThan(0.15);
    const notes = GEN11().notes, last = notes.filter((n) => n.kind === 'note').at(-1)!;
    const ours = stream(notes);
    expect(ours[ours.length - 1].t - ons(ours)[ons(ours).length - 1].t).toBeCloseTo(last.ms / 1000, 6); // ours: its ms
  });
  it('red: a stream a semitone off, in the Tefillah order, or another verse\'s does not embed the logs', () => {
    for (const c of PLAYS) {
      const log = readPlays(c.log).plays[c.n], notes = c.chant().notes;
      expect(embed(log, stream(notes, 'tt6', 1)), c.id).toBeNull();
      expect(embed(log, stream(notes, 'tef')), c.id).toBeNull();
      const other = c.chant === EST ? GEN11 : EST;
      expect(embed(log, stream(other().notes)), c.id).toBeNull();
    }
  });
  it('red: the embedding is not vacuous: a log with its last two events swapped, or one foreign note, does not embed', () => {
    for (const c of PLAYS) {
      const log = readPlays(c.log).plays[c.n], ours = stream(c.chant().notes);
      const swapped = [...log.slice(0, -3), log[log.length - 1], log[log.length - 3], log[log.length - 2]];
      const at = embed(swapped, ours);
      expect(at === null || at.slice(-3).join() !== [ours.length - 3, ours.length - 2, ours.length - 1].join(), c.id).toBe(true);
      const foreign = [...log]; foreign.splice(Math.floor(log.length / 2), 0, { ...log[0], type: 'on', note: 50 });
      expect(embed(foreign, ours), c.id).toBeNull();
    }
  });
});

// ───────────── Tefillah Trainer 2.1 Demo, Ashrei w1, toolbar Play, Instr. off and on
const ASHREI_FILE = '1.1.3.422.1.4a_Chol_Shach_Orth_Ashrei 2_Study Minor.xml';
describe('b47 Tefillah Trainer 2.1: toolbar Play from Ashrei w1, Instr. off and on', () => {
  // b47 SHA256SUMS: 3-tef-ashrei-w1-instroff-speak.txt and -instron-speak.txt are both 66b408cc… (21,553 B), the same
  // bytes as b41B-tef-ashrei-play-copy0.txt: the string plus the 2 stray bytes `\v\n` that followed it in memory.
  const B47_TEF_SHA = '66b408ccde5bafd4db922d79a3629e0c4688490e94c02c6e3ab15eb3967815ac';
  it('BYTE GATE: both captures are the whole of Ashrei, marks 4096–4629: our Play from w1 (+ the stray `\\v\\n`)', () => {
    const cap = golden('b41B-tef-ashrei-play-copy0.txt');
    expect([sha(cap), Buffer.byteLength(cap)]).toEqual([B47_TEF_SHA, 21553]);
    const r = prayerPlay(parsePrayer(readData(`prayers/${ASHREI_FILE}`)), DEFAULT_PREFS);
    if ('error' in r) throw new Error(r.error);
    expect(firstDiff(`${r.chant.text}\v\n`, cap)?.report ?? 'byte-identical').toBe('byte-identical');
    const m = splitMarks(r.chant.text).marks;
    expect([markNo(m[0]), markNo(m[m.length - 1])]).toEqual([4096, 4629]);
    // the instrument changes nothing in the string (Instr. off = on): ours has no instrument input to prayerPlay at all
  });
});
