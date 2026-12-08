// THE b41B GATE (reference batch 41 part B, 2026-12-06: tt-handoff/shots/b41/README.txt "PART B", SHA256SUMS verified;
// copies: speak strings tests/fixtures/golden/b41B-*, ALSA logs and markers tests/fixtures/midi/b41B-*). The instrument
// (MIDI accompaniment) beyond Genesis, by the s1.log method (tests/unit/midi.test.ts): one aseqdump logger with wall-clock
// stamps started before the app, markers on the same clock, "Play instrument accompaniment" ticked, Play to end of Verse
// from w1, the speak string of the same Play.
//   est  Est 1:1, Megillot > Esther, Ashkenazic - Jacobson                         32 note-ons, speak 2115 B (0–52)
//   isa  Isa 1:1, D'varim > "Haftarah - Standard melody" (Common Melody)           41 note-ons, speak 2487 B (0–62)
//   ps   Ps 1:1, Tehillim (default style Sephardic - Syrian)                       35 note-ons, speak 2243 B (0–55)
//   tef  Tefillah Trainer 2.1 Demo, Weekday > Ashrei, w1, toolbar Instr. on, toolbar Play: it plays on through the
//        prayer; logging stopped at 25 s: 270 note-ons; speak 21,553 B read from memory (2 copies; marks 4096–4629)
//   svc  the earlier Play svc run from Ashrei (runs on into other prayers): only its Ashrei part is gated
// Each speak string is gated byte for byte first (our play path), then the MIDI stream is derived from OUR chant and
// compared with the log: note numbers (sung pitch + 12 in every style: no other transposition, no bend), channel 0,
// velocity 72 on / 64 off, program 0 at startup only, the on/off order, and the onsets proportional to the chant's ms.
// Found here: Tefillah Trainer's own MIDI order (MidiFlavour 'tef' in src/ui/midi.ts). R-INSTR-HEAD (a Wine artifact, b47):
// the three TT6 logs lack the first 14/14/15 note-ons of the Play (the first logged note-on is 8.24–8.32 s after the
// Play marker); and Isa 1:1 lacks one of the three repeated 67s at marks 51–53 (as s1.log's dropped 28 ms first note).
// R-INSTR-END (a Wine artifact, b47): the last note's off comes 0.72–0.87 s after its on (652 / 652 / 1304 ms notes), where the model
// (from s1.log, 489 ms → 0.48 s) holds it its ms. R-TEF-PLAY-WORD: here 2.1's toolbar Play from w1 played the whole of
// Ashrei (again twice in b47, Instr. off and on); ours does since b47 (tef21 play-selected-word-vhu.txt, the word alone,
// is kept for a double-click). R-INSTR-HEAD and R-INSTR-END are Wine artifacts (b47, tests/corpus/instr-b47.test.ts).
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
import { MIDI_CHANNEL, VELOCITY_OFF, VELOCITY_ON, midiNote, noteEvents, type MidiEvent, type MidiFlavour } from '../../src/ui/midi';
import type { ChantNote } from '../../src/ui/instrSchedule';
import { readData, evidenceDir } from '../helpers/data';

const FIX = path.resolve(__dirname, '../fixtures/midi');
const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option = (reading: string, name: string): SedrotOption => sedrot.find((r) => r.name === reading)!.options.find((o) => o.name === name)!;
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);

// ───────────── the ALSA log (aseqdump: "<stamp> <src> <event> <ch>, <data>") and the markers
type LogEv = { t: number; type: 'on' | 'off' | 'program' | 'subscribed' | 'other'; ch?: number; note?: number; vel?: number; program?: number };
function readLog(name: string): { ev: LogEv[]; marker: Record<string, number>; raw: Buffer } {
  const raw = fs.readFileSync(path.join(FIX, `${name}.midi.log`));
  const ev: LogEv[] = [];
  for (const l of raw.toString('utf8').split('\n')) {
    const m = /^(\d+\.\d+)\s+(\S+)\s+(.*)$/.exec(l);
    if (!m || m[2] === 'Waiting' || m[2] === 'Source') continue;
    const t = Number(m[1]), rest = m[3];
    let x: RegExpExecArray | null;
    if ((x = /^Note (on|off)\s+(\d+), note (\d+), velocity (\d+)$/.exec(rest))) ev.push({ t, type: x[1] as 'on' | 'off', ch: +x[2], note: +x[3], vel: +x[4] });
    else if ((x = /^Program change\s+(\d+), program (\d+)$/.exec(rest))) ev.push({ t, type: 'program', ch: +x[1], program: +x[2] });
    else if (/^Port subscribed/.test(rest)) ev.push({ t, type: 'subscribed' });
    else ev.push({ t, type: 'other' });
  }
  const marker: Record<string, number> = {};
  for (const l of fs.readFileSync(path.join(FIX, `${name}.markers`), 'utf8').split('\n'))
    if (l.trim()) { const [t, k] = l.split(' '); marker[k] = Number(t); }
  return { ev, marker, raw };
}
const line = (ev: readonly { type: string; note?: number; ch?: number; vel?: number }[]) => ev.map((e) => `${e.type} ${e.note} ch${e.ch} v${e.vel}`).join(', ');
const ons = <T extends { type: string }>(ev: readonly T[]) => ev.filter((e) => e.type === 'on');
/** Least-squares scale through the origin, ours → trace. */
const fit = (ours: number[], trace: number[]) => ours.reduce((a, o, i) => a + o * trace[i], 0) / ours.reduce((a, o) => a + o * o, 0);
const notesByMark = (n: readonly ChantNote[], first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => n[first + i]);

// ───────────── TT6 reader captures
type Tt6 = { id: string; speak: string; bytes: number; sha: string; last: number; log: string; logSha: string; nOn: number;
  play: () => ReturnType<typeof readerChant>; style: string;
  /** R-INSTR-HEAD: our note-ons the log lacks at the start */ head: number; /** marks whose note the log lacks */ drop: number[] };
const fromVerse1 = (o: SedrotOption, style: string) => () => {
  const t = tabParts(o)[0];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: '0.0', focus: '0.0' }, w.groups, l.nMain);
  return readerChant(db, o, t.key, {}, sp, chosenStyle(styles, styleType(o.type), style)!, DEFAULT_PREFS);
};
const ESTHER = sedrot.find((r) => r.name === 'Megillot')!.options.find((o) => o.type === 'Esther')!;
const ISAIAH = option("D'varim", 'Haftarah - Standard melody');
const PSALM1 = sedrot.flatMap((r) => r.options).find((o) => o.type === 'Tehillim' && o.name === 'Tehillim Chapter 1')!;
const TT6: Tt6[] = [
  { id: 'est', speak: 'b41B-est1_1-jacobson-play-to-end-of-verse.txt', bytes: 2115, last: 52, nOn: 32, style: 'Ashkenazic - Jacobson',
    sha: '43c7b2ecfb0b91e3c4aa2a926fdf86749b4193aaaeb01e74c548fe31f9ea99b5',
    log: 'b41B-est1_1-jacobson', logSha: 'e35056564a3555d4dd12ead665bff856c944e945ab63eba8149857231b4b3082', head: 14, drop: [],
    play: fromVerse1(ESTHER, 'Ashkenazic - Jacobson') },
  { id: 'isa', speak: 'b41B-isa1_1-standard-play-to-end-of-verse.txt', bytes: 2487, last: 62, nOn: 41, style: 'Ashkenazic - Common Melody',
    sha: 'aa60b16d1e21a23252514816e1181bf39af27bc75b65ac3c935e610e10a5105e',
    log: 'b41B-isa1_1-standard', logSha: 'c02125a7df89fbcd06d7a4710f25177084d23ce10877357ea9e23fda2b1235c7', head: 14, drop: [51],
    play: fromVerse1(ISAIAH, 'Ashkenazic - Common Melody') },
  { id: 'ps', speak: 'b41B-ps1_1-play-to-end-of-verse.txt', bytes: 2243, last: 55, nOn: 35, style: 'Sephardic - Syrian',
    sha: '7dc017078c9607a850a1a10d7ef6e9a6dc4413f897f179e346dc0341580687b6',
    log: 'b41B-ps1_1', logSha: '0a0549c13f62a3b3ae463b3b6a8a0bc9e0fd416b4d1680327229b024184927b9', head: 15, drop: [],
    play: fromVerse1(PSALM1, 'Sephardic - Syrian') },
];
const chantOf = (c: Tt6) => { const r = c.play(); if ('error' in r) throw new Error(r.error); return r.chant; };

/** Our TT6 stream for the capture, R-INSTR-HEAD applied: the dropped marks' notes merged into the note before (it sounds
 *  on), and the events from the (head)th note-on (its leading offs included). */
function tt6Expected(c: Tt6, notes: readonly ChantNote[], flavour: MidiFlavour = 'tt6', transpose = 0) {
  const kept: ChantNote[] = [];
  notes.forEach((n, m) => {
    if (c.drop.includes(m) && n.kind === 'note') { const p = kept[kept.length - 1]; kept[kept.length - 1] = { ...p, ms: p.ms + n.ms }; }
    else kept.push(n.kind === 'note' ? { ...n, hz: n.hz * 2 ** (transpose / 12) } : n);
  });
  const ev = noteEvents(kept, 1 / 1000, flavour).events;
  const firstOn = ev.indexOf(ons(ev)[c.head]);
  const from = ev.findIndex((e) => e.t >= ev[firstOn].t);
  return ev.slice(from);
}
/** On-to-on intervals, ours (scaled by the best-fit tempo k) against the log's: k and the median / 95th-percentile / max
 *  miss. Intervals, not onsets: under Wine the original stalls now and then and catches up on the next notes (the Ashrei
 *  Play log: one interval 208 ms long, the next ones short), which a cumulative fit would smear over the whole run. */
function timing(ours: readonly { t: number; type: string }[], trace: readonly { t: number; type: string }[]) {
  const o = ons(ours).slice(0, ons(trace).length).map((e) => e.t), t = ons(trace).map((e) => e.t);
  const k = fit(o.map((x) => x - o[0]), t.map((x) => x - t[0]));
  const miss = o.slice(1).map((x, i) => Math.abs(k * (x - o[i]) - (t[i + 1] - t[i]))).sort((a, b) => a - b);
  const q = (p: number) => miss[Math.min(miss.length - 1, Math.floor(p * miss.length))];
  return { k, median: q(0.5), p95: q(0.95), max: miss[miss.length - 1], sse: miss.reduce((a, x) => a + x * x, 0) };
}
// Tolerance. Tefillah (270 and 486 intervals): half within 15 ms and 95% within 30 ms of k × the chant's ms (measured:
// medians 10 / 11 ms, p95 23 / 22 ms); an untimed 208 ms rest misses by 53 ms, and rests are 1 interval in 10, so a
// stream with the rests dropped fails the 95% bound. TT6 (31–39 intervals) is looser, median 30 ms and p95 90 ms
// (measured: medians 18–28 ms, p95 50–84 ms), and systematically so: a short vowel after a consonant runs long (Est
// 1:1 `V <0,233>AX<82,233>`: 70 ms, k × 82 ms = 25 ms) and a bare melisma vowel short (`'O <245,207>-`: 52 ms, not 76),
// as if the original's instrument followed the voice's own phoneme timing (the consonants' default durations included,
// which the speak string does not state); UNVERIFIED. There the gate also asks that the rests' time improve the fit.
const MEDIAN_TOL = 0.015, P95_TOL = 0.03;
const TT6_MEDIAN_TOL = 0.03, TT6_P95_TOL = 0.09;
// R-INSTR-END: the last note's off after its on, in the logs, and that note's ms. b47: the same Gen 1:1 last note held
// 0.64–0.80 s across four Plays under Wine, so this is no rule to copy. s1.log (Gen 1:1, 489 ms): 0.47–0.48 s,
// whence the model's "held its full ms"; here 652 ms → 0.72 / 0.76 s and 1304 ms → 0.87 s: no rule found (UNVERIFIED).
const END_HOLD: Record<string, number> = { est: 0.8673, isa: 0.7165, ps: 0.7568 };
const LAST_MS: Record<string, number> = { est: 1304, isa: 652, ps: 652 };

describe('b41B TT6: Est 1:1, Isa 1:1, Ps 1:1 with the instrument', () => {
  for (const c of TT6) {
    it(`positive control (${c.id}): the door's files; ${c.nOn} note-ons, one program change (0) before the Play, nothing but notes after it`, () => {
      const g = golden(c.speak), m = splitMarks(g).marks;
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.sha, c.bytes]);
      expect([markNo(m[0]), markNo(m[m.length - 1])]).toEqual([0, c.last]);
      const { ev, marker, raw } = readLog(c.log);
      expect(sha(raw)).toBe(c.logSha);
      expect(ons(ev)).toHaveLength(c.nOn);
      expect(ev.filter((e) => e.type === 'other')).toEqual([]);
      const prog = ev.filter((e) => e.type === 'program');
      expect(prog).toEqual([{ t: prog[0].t, type: 'program', ch: 0, program: 0 }]);
      expect(prog[0].t).toBeLessThan(marker['play-to-end-of-verse']);
      expect(ev.filter((e) => e.t >= marker['play-to-end-of-verse']).every((e) => e.type === 'on' || e.type === 'off')).toBe(true);
    });
    it(`BYTE GATE (${c.id}): the speak string of the Play, ${c.style}`, () => {
      const o = chantOf(c).text, g = golden(c.speak);
      expect(firstDiff(o, g)?.report ?? 'byte-identical').toBe('byte-identical');
    });
    it(`MIDI (${c.id}): channel 0, on velocity 72, off 64`, () => {
      for (const e of readLog(c.log).ev.filter((x) => x.type === 'on' || x.type === 'off'))
        expect([e.ch, e.vel]).toEqual([MIDI_CHANNEL, e.type === 'on' ? VELOCITY_ON : VELOCITY_OFF]);
    });
    it(`SEQUENCE R-INSTR-HEAD (${c.id}), the head a Wine artifact (b47): the log is our stream (sung pitch + 12, TT6 order) from note-on ${c.head}${c.drop.length ? `, mark ${c.drop} not struck` : ''}`, () => {
      const ch = chantOf(c), trace = readLog(c.log).ev.filter((e) => e.type === 'on' || e.type === 'off');
      const want = tt6Expected(c, notesByMark(ch.notes, 0, c.last));
      expect(line(trace)).toBe(line(want));
      // the pin, measured: the first logged note-on is 8.2–8.4 s after the Play marker
      const { ev, marker } = readLog(c.log);
      const lag = ons(ev)[0].t - marker['play-to-end-of-verse'];
      expect(lag).toBeGreaterThan(8.2); expect(lag).toBeLessThan(8.4);
    });
    it(`timing (${c.id}): on-to-on intervals proportional to the chant's ms (rests included)`, () => {
      const ch = chantOf(c), trace = readLog(c.log).ev.filter((e) => e.type === 'on' || e.type === 'off');
      const r = timing(tt6Expected(c, notesByMark(ch.notes, 0, c.last)), trace);
      expect(r.k).toBeGreaterThan(0.29); expect(r.k).toBeLessThan(0.33); // s1.log: ~0.325
      expect(r.median).toBeLessThan(TT6_MEDIAN_TOL); expect(r.p95).toBeLessThan(TT6_P95_TOL);
      const noRests = notesByMark(ch.notes, 0, c.last).map((n) => (n.kind === 'rest' ? { ...n, ms: 0 } : n));
      expect(timing(tt6Expected(c, noRests), trace).sse).toBeGreaterThan(r.sse * 1.2);
    });
    it(`R-INSTR-END (${c.id}), a Wine artifact (b47): the last note's off comes ${END_HOLD[c.id]} s after its on; ours holds it its ms`, () => {
      const ch = chantOf(c), trace = readLog(c.log).ev.filter((e) => e.type === 'on' || e.type === 'off');
      const want = tt6Expected(c, notesByMark(ch.notes, 0, c.last));
      const hold = (x: readonly { t: number; type: string }[]) => x[x.length - 1].t - ons(x)[ons(x).length - 1].t;
      expect(hold(trace)).toBeCloseTo(END_HOLD[c.id], 3);
      expect(hold(want)).toBeCloseTo(LAST_MS[c.id] / 1000, 6);
    });
  }
  it('red: a stream off by a semitone, in the Tefillah order, or evenly timed is not the log', () => {
    for (const c of TT6) {
      const ch = chantOf(c), notes = notesByMark(ch.notes, 0, c.last);
      const trace = readLog(c.log).ev.filter((e) => e.type === 'on' || e.type === 'off');
      expect(line(tt6Expected(c, notes, 'tt6', 1)), c.id).not.toBe(line(trace));
      expect(line(tt6Expected(c, notes, 'tef')), c.id).not.toBe(line(trace));
      const noRests = notes.map((n) => (n.kind === 'rest' ? { ...n, ms: 0 } : n));
      const even = notes.map((n) => ({ ...n, ms: n.kind === 'rest' ? 0 : 326 }));
      const r = timing(tt6Expected(c, even), trace);
      expect(r.median > TT6_MEDIAN_TOL || r.p95 > TT6_P95_TOL, c.id).toBe(true);
    }
  });
});

// ───────────── Tefillah Trainer 2.1: Ashrei
const ASHREI_FILE = '1.1.3.422.1.4a_Chol_Shach_Orth_Ashrei 2_Study Minor.xml';
const ashrei = () => {
  const r = prayerPlay(parsePrayer(readData(`prayers/${ASHREI_FILE}`)), DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  return r.chant;
};
const ASHREI_FIRST = 4096, ASHREI_LAST = 4629;
const tefStream = (flavour: MidiFlavour = 'tef') => noteEvents(notesByMark(ashrei().notes, ASHREI_FIRST, ASHREI_LAST), 1 / 1000, flavour).events;
describe('b41B Tefillah Trainer 2.1: Ashrei with Instr. on', () => {
  it("positive control: the door's files; the play log has 270 note-ons, one program change (0) before the Play", () => {
    const c0 = golden('b41B-tef-ashrei-play-copy0.txt'), c1 = golden('b41B-tef-ashrei-play-copy1.txt');
    expect([sha(c0), Buffer.byteLength(c0)]).toEqual(['66b408ccde5bafd4db922d79a3629e0c4688490e94c02c6e3ab15eb3967815ac', 21553]);
    expect([sha(c1), Buffer.byteLength(c1)]).toEqual(['35e6da7da84bd33ee2191f53e575197ef0ca15d8d6b44b81e2e4d748ff7000eb', 21551]);
    // the two copies are 2 bytes apart: copy0 ran on into the memory after the string's end
    expect(c0).toBe(`${c1}\v\n`);
    const m = splitMarks(c1).marks;
    expect([markNo(m[0]), markNo(m[m.length - 1])]).toEqual([ASHREI_FIRST, ASHREI_LAST]);
    const { ev, marker, raw } = readLog('b41B-tef-ashrei-play');
    expect(sha(raw)).toBe('9d01309fa1e1e888061d41bbeffa3f8625e717cb8006b7b43cd1d295e0734fb0');
    expect(ons(ev)).toHaveLength(270);
    expect(ev.filter((e) => e.type === 'other')).toEqual([]);
    const prog = ev.filter((e) => e.type === 'program');
    expect(prog.map((e) => [e.ch, e.program])).toEqual([[0, 0]]);
    expect(prog[0].t).toBeLessThan(marker['play-word']);
    expect(sha(readLog('b41B-tef-ashrei-PLAYSVC').raw)).toBe('485f82b4fe8823c68e8eacbffdedfc2abdaa91be0d7b16a1083b37396d4fd953');
  });
  it('R-TEF-PLAY-WORD (b47 3): our toolbar Play plays the prayer from the selected word (w1: the whole of Ashrei, this capture); the word alone (tef21 play-selected-word-vhu.txt) is a double-click', () => {
    // Two captures of 2.1 disagree: the toolbar Play with the first word of V'hu Rachum selected (full program, before it
    // fell back to Demo) spoke that word alone (2 marks); here, and twice again in b47 (Demo, Ashrei w1, Instr. off and
    // on), it played on through the prayer. V'hu Rachum is not in the Demo (b47), so what decides is unknown. Ours
    // follows the three Demo observations (PrayerView.play, tests/unit/prayers-view.test.ts); the vhu string's rule is
    // kept for a double-click (tests/corpus/prayers-speak.test.ts).
    const pr = parsePrayer(readData(`prayers/${ASHREI_FILE}`));
    const word = prayerPlay(pr, DEFAULT_PREFS, { word: { verse: 0, word: 0 } });
    if ('error' in word) throw new Error(word.error);
    const m = splitMarks(word.chant.text).marks;
    expect([markNo(m[0]), markNo(m[m.length - 1])]).toEqual([ASHREI_FIRST, ASHREI_FIRST + 2]); // Ashrei: AH, AH-SH, R-EY (marks 4096–4098)
    expect(word.chant.text).not.toBe(golden('b41B-tef-ashrei-play-copy1.txt'));
  });
  it('BYTE GATE: the toolbar Play string is the whole of Ashrei, our prayer string (= tef21 default/ashrei.txt)', () => {
    const g = golden('b41B-tef-ashrei-play-copy1.txt');
    expect(firstDiff(ashrei().text, g)?.report ?? 'byte-identical').toBe('byte-identical');
    expect(golden('tef21/default/ashrei.txt')).toBe(g);
  });
  it('MIDI (Play): channel 0, on velocity 72, off 64; the 270 note-ons and their offs are our stream in the Tefillah order', () => {
    const trace = readLog('b41B-tef-ashrei-play').ev.filter((e) => e.type === 'on' || e.type === 'off');
    for (const e of trace) expect([e.ch, e.vel]).toEqual([MIDI_CHANNEL, e.type === 'on' ? VELOCITY_ON : VELOCITY_OFF]);
    const ours = tefStream();
    expect(ons(ours).length).toBeGreaterThan(270);
    expect(line(trace)).toBe(line(ours.slice(0, trace.length)));
    expect(midiNote(116) + 12).toBe(ons(trace)[0].note); // 116 Hz (A#2) sung → 58
  });
  it('MIDI (Play svc): Ashrei\'s 486 notes are our whole stream; its last note is never turned off (the next prayer\'s first on follows)', () => {
    const { ev } = readLog('b41B-tef-ashrei-PLAYSVC');
    const trace = ev.filter((e) => e.type === 'on' || e.type === 'off');
    const ours = tefStream();
    expect(ons(ours)).toHaveLength(486);
    expect(line(trace.slice(0, ours.length))).toBe(line(ours));
    expect(ours[ours.length - 1].type).toBe('on');
    const next = trace[ours.length];
    expect(next.type).toBe('on');
    expect(next.t - trace[ours.length - 1].t).toBeGreaterThan(0.5); // Ashrei's last note (833 ms) sounds on to here
  });
  for (const [run, n] of [['play', 270], ['PLAYSVC', 486]] as const) it(`timing (${run}): on-to-on intervals proportional to the chant's ms (rests included)`, () => {
    const trace = readLog(`b41B-tef-ashrei-${run}`).ev.filter((e) => e.type === 'on' || e.type === 'off');
    const r = timing(tefStream(), ons(trace).slice(0, n));
    expect(r.k).toBeGreaterThan(0.24); expect(r.k).toBeLessThan(0.27);
    expect(r.median).toBeLessThan(MEDIAN_TOL); expect(r.p95).toBeLessThan(P95_TOL);
  });
  it('red: the TT6 order, a semitone off, or the rests untimed is not the Tefillah log', () => {
    const trace = readLog('b41B-tef-ashrei-play').ev.filter((e) => e.type === 'on' || e.type === 'off');
    expect(line(tefStream('tt6').slice(0, trace.length))).not.toBe(line(trace));
    const up = noteEvents(notesByMark(ashrei().notes, ASHREI_FIRST, ASHREI_LAST).map((n) => (n.kind === 'note' ? { ...n, hz: n.hz * 2 ** (1 / 12) } : n)), 1 / 1000, 'tef').events;
    expect(line(up.slice(0, trace.length))).not.toBe(line(trace));
    const noRests = noteEvents(notesByMark(ashrei().notes, ASHREI_FIRST, ASHREI_LAST).map((n) => (n.kind === 'rest' ? { ...n, ms: 0 } : n)), 1 / 1000, 'tef').events;
    const r = timing(noRests, trace);
    expect(r.median > MEDIAN_TOL || r.p95 > P95_TOL).toBe(true);
  });
});
