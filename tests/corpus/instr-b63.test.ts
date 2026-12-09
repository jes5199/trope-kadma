// THE b63 GATE (reference batch 63, 2026-12-08: tt-handoff/shots/b63/README.txt, SHA256SUMS verified, 216 files; copies: the
// ALSA logs, markers and the reference's summaries tests/fixtures/midi/b63-*, the new speak strings tests/fixtures/golden/b63-*;
// the other speak strings are byte for byte captures already copied, by SHA-256 below). The instrument note stream on the
// remaining rows, by the b41B/b47 method: one aseqdump logger (wall-clock stamps) started before each app launch,
// markers on the same clock, "Play instrument accompaniment" ticked once per session, one speak string per Play.
// TT6 6.0.422 under Wine, Diaspora, baseline prefs.
//   A  readers, Play (with options) > Play to end of Verse from w1 (w1 selected by clicking its first staff note), each
//      row a fresh session with its own logger: Exo 14:31, Lev 21:5, Num 28:11 (Rosh Chodesh, R'vi'i), Deu 5:1
//      (Common Melody); Ruth 1:1, Song 1:4, Qoh 1:7, Lam 1:2 (Spiro); Psalms by Chapter (Syrian), one session of four
//      Plays: Ps 42:3, 73:28, 90:2, 148:14
//   B  tutor pages, Exercise Controls > Play, one session of nine (b63-tut; its Play 8 missed the button: the window is
//      empty and ignored), H18P redone alone (b63-tut17): T13B, H2B (Common Melody), Es2B (Binder: No detours), Eichah
//      and RKS M13B (Spiro), Th04 (Syrian; its speech never captured before: a new speech gate), T18A (Binder),
//      H18P (Schleifer), Es18B (Binder: No detours)
// FINDINGS.
//  - Every speak string is byte for byte ours, Th04 after R-DECHI-METEG-OWN (core/syllables/stress.ts: the tutor's name
//    of DECHI, 13D.EXI35Y, is stressed on its 35, `CH 'IY<652>`; ours stressed DE, the dechi's own letter).
//  - Readers: as b41B/b47 (Wine with no audio device), the head of each Play is lost (our first 12–18 note-ons) and a
//    few single events mid-stream; every logged event is in OUR stream, in order, ending on our last note (the b47
//    gate). Not copied.
//  - Tutor pages: the logs are COMPLETE. From each Play's first note-on the log is our stream event for event (all 426
//    note-ons of H18P), once R-INSTR-END-REST (ui/midi.ts) holds: a Play that ends on a rest (every tutor exercise: its
//    last phrase closes with one) sends one closing off, the last note's, again; ours sent off(the note before) too.
//    TT6 remembers the last two ITEMS played, a rest an item with no note.
//  - Before a tutor Play's first note-on the log has 0–2 offs (of notes not sounding: silent). Play 2's is Play 1's
//    closing off, as MidiSession says (and Play 7's Play 6's); Plays 3, 4, 5, 6 and 9 do not follow the previous Play's
//    closing offs (LEAD, bead tt-muha). Pinned, not modelled.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { playbackOpts } from '../../src/core/speak/speed';
import { parseTraining, isWrapped, lessonVerse, type Lesson } from '../../src/core/tutor/training';
import { parseExercises } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { DEFAULT_PREFS, tabRows } from '../../src/ui/store';
import { hearSpeakOpts } from '../../src/ui/hear';
import { playSpan, readerChant, tabWords } from '../../src/ui/readerPlay';
import { exerciseChant, prepareLine } from '../../src/ui/tutor/exerciseChant';
import { MIDI_CHANNEL, MidiSession, VELOCITY_OFF, VELOCITY_ON, noteEvents, type MidiFlavour } from '../../src/ui/midi';
import type { ChantNote } from '../../src/ui/instrSchedule';
import { dataDir, evidenceDir, readData } from '../helpers/data';

const FIX = path.resolve(__dirname, '../fixtures/midi');
const golden = (f: string) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');
const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
const db = parseReadings(readData('readings.jsonl'));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const sets = parseTraining(readData('encodings/training.xml'));
const markNo = (m: string) => Number(/^\[:index mark (\d+)\]/.exec(m)![1]);

// ───────────── the logs: each Play's events between its marker and its "end" marker
type Ev = { t: number; type: 'on' | 'off'; ch: number; note: number; vel: number };
function readLog(name: string): { plays: Ev[][]; raw: Buffer; other: string[]; markers: Record<string, number>; all: Ev[] } {
  const raw = fs.readFileSync(path.join(FIX, `${name}.midi.log`));
  const all: Ev[] = [], other: string[] = [];
  for (const l of raw.toString('utf8').split('\n')) {
    const m = /^(\d+\.\d+)\s+(\S+)\s+(.*)$/.exec(l);
    if (!m || m[2] === 'Waiting' || m[2] === 'Source') continue;
    const x = /^Note (on|off)\s+(\d+), note (\d+), velocity (\d+)$/.exec(m[3]);
    if (x) all.push({ t: Number(m[1]), type: x[1] as 'on' | 'off', ch: +x[2], note: +x[3], vel: +x[4] });
    else other.push(m[3].replace(/\s+/g, ' '));
  }
  const markers: Record<string, number> = {};
  for (const l of fs.readFileSync(path.join(FIX, `${name}.markers`), 'utf8').split('\n'))
    if (l.trim()) { const [t, k] = l.split(' '); markers[k] = Number(t); }
  const n = Object.keys(markers).filter((k) => /^play\d+-to-end-of-verse$/.test(k)).length;
  const plays = Array.from({ length: n }, (_, i) => all.filter((e) => e.t >= markers[`play${i + 1}-to-end-of-verse`] && e.t < markers[`end${i + 1}`]));
  return { plays, raw, other, markers, all };
}
/** The reference's summary: per Play, its note-on count and note numbers */
function readSummary(name: string): Record<number, number[]> {
  const out: Record<number, number[]> = {};
  for (const l of fs.readFileSync(path.join(FIX, `${name}.summary.txt`), 'utf8').split('\n')) {
    const m = /^play(\d+)-to-end-of-verse: (\d+) note-ons(?:,.*?: ([\d ]+))?$/.exec(l.trim());
    if (m) { out[+m[1]] = m[3] ? m[3].trim().split(' ').map(Number) : []; expect(out[+m[1]]).toHaveLength(+m[2]); }
  }
  return out;
}
const ons = <T extends { type: string }>(ev: readonly T[]) => ev.filter((e) => e.type === 'on');
const key = (e: { type: string; note: number }) => `${e.type}${e.note}`;
/** The log's events as an in-order subsequence of ours, matched from the END (b47): the index in ours of each logged
 *  event, or null if the log is not a subsequence of ours. */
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
const stream = (notes: readonly ChantNote[], flavour: MidiFlavour = 'tt6', transpose = 0): Ev[] =>
  noteEvents(notes.map((n) => (n.kind === 'note' ? { ...n, hz: n.hz * 2 ** (transpose / 12) } : n)), 1 / 1000, flavour).events
    .filter((e): e is Ev => e.type === 'on' || e.type === 'off');

// ───────────── our chant for each Play
type Ours = { text: string; notes: ChantNote[]; style: string };
const option = (row: string, name: string) => sedrot.find((r) => r.name === row)!.options.find((o) => o.name === name)!;
const psalm = (ch: number) => sedrot.flatMap((r) => r.options).find((o) => o.type === 'Tehillim' && o.name === `Tehillim Chapter ${ch}`)!;
/** Play to end of Verse from w1 of `ch:v` in the option's tab `tab` (the notes of the played marks) */
const reader = (o: SedrotOption, tab: number, ch: number, v: number, style?: string) => (): Ours => {
  const t = tabParts(o)[tab];
  const l = tabRows(t, db);
  if ('error' in l) throw new Error(l.error);
  const vi = l.rows.findIndex((r) => r.chapter === ch && r.verse === v);
  expect(vi, `${ch}:${v} in ${o.name} tab ${tab}`).toBeGreaterThanOrEqual(0);
  const w = tabWords(l.rows, l.nMain, t.range.book);
  const k = `${vi}.0`;
  const sp = playSpan({ kind: 'mode', mode: 'verse' }, { anchor: k, focus: k }, w.groups, l.nMain);
  const st = chosenStyle(styles, styleType(o.type), style)!;
  const r = readerChant(db, o, t.key, {}, sp, st, DEFAULT_PREFS);
  if ('error' in r) throw new Error(r.error);
  const m = splitMarks(r.chant.text).marks;
  const first = markNo(m[0]), last = markNo(m[m.length - 1]);
  return { text: r.chant.text, style: st.name, notes: Array.from({ length: last - first + 1 }, (_, i) => r.chant.notes[first + i]) as ChantNote[] };
};
const lessonOf = (set: string, name: string): Lesson => sets.find((s) => s.name === set)!.lessons.find((x) => x.name === name)!;
/** the exercise's Play, as the page comes (style: the melody the reference's style shot shows) */
const tutor = (set: string, name: string, style: string) => (): Ours => {
  const l = lessonOf(set, name), st = chosenStyle(styles, styleType(l.type), style)!;
  const fn = fs.readdirSync(path.join(dataDir, 'tutorials')).find((x) => x.toLowerCase() === `${l.exercises!.toLowerCase()}.txt`)!;
  const ex = parseExercises(decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', fn)))), l.twoLine, isWrapped(l))[0];
  const c = exerciseChant(prepareLine(ex.reveal ?? ex.show, heb, st.encoding, l.type, lessonVerse(l)), st, l.type,
    hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel)));
  return { text: c.text, style: st.name, notes: c.notes as ChantNote[] };
};

const CM = 'Ashkenazic - Common Melody', SPIRO = 'Ashkenazic - Spiro', SYRIAN = 'Sephardic - Syrian', NO_DETOURS = 'Ashkenazic - Binder: No detours ';
type Play = { id: string; row: string; log: string; n: number; speak: string; speakSha: string; bytes: number; marks: [number, number];
  style: string; chant: () => Ours; nOn: number;
  /** readers: our note-on indices the log lacks (the head, and singles mid-stream) */ missing?: number[];
  /** tutor: the offs logged before the Play's first note-on */ lead?: number[] };
const R = (id: string, row: string, log: string, n: number, speak: string, speakSha: string, bytes: number, marks: [number, number], style: string,
  chant: () => Ours, nOn: number, missing: number[]): Play => ({ id, row, log, n, speak, speakSha, bytes, marks, style, chant, nOn, missing });
const T = (id: string, row: string, log: string, n: number, speak: string, speakSha: string, bytes: number, last: number, style: string,
  chant: () => Ours, nOn: number, lead: number[]): Play => ({ id, row, log, n, speak, speakSha, bytes, marks: [0, last], style, chant, nOn, lead });
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const TORAH = 'Torah Tutorial', HAFT = 'Haftarah Tutorial', ESTH = 'Esther Tutorial';
const PLAYS: Play[] = [
  R('Exo 14:31', 'exo', 'b63-1-exo14_31', 0, 'b63-exo14_31-play-to-end-of-verse.txt', '280769a5250bf3248b23839ba1a4436a72e4aab087c7b5d9c5eaaeac5f0f5ec6',
    3289, [2293, 2373], CM, reader(option("B'shalach", 'Shabbat'), 3, 14, 31), 55, [...range(0, 15), 30]),
  R('Lev 21:5', 'lev', 'b63-2-lev21_5', 0, 'b18-5-lev21_5-play-to-end-of-verse.txt', '8ed911e0c2e0b4feb5d7f31461a5ce2ce70877d2878eef24f8dfcc183874fe69',
    2121, [159, 209], CM, reader(option('Emor', 'Shabbat'), 0, 21, 5), 27, range(0, 17)),
  R('Num 28:11', 'num', 'b63-3-num28_11', 0, 'b63-num28_11-play-to-end-of-verse.txt', '29088884095a2c258919333664ef1fa46fb792c9dad35cc74d29471467572ade',
    2733, [539, 606], CM, reader(option('Rosh Chodesh', 'Rosh Chodesh'), 3, 28, 11), 41, [...range(0, 13), 19, 28, 31, 48, 50]),
  R('Deu 5:1', 'deu', 'b63-4-deu5_1', 0, 'b63-deu5_1-play-to-end-of-verse.txt', 'cf186111897a3757e6fa3f484ec6662f829da9bed35ac8ba730c8a84a94aad4d',
    4226, [3939, 4041], CM, reader(option("Va'etchanan", 'Shabbat'), 3, 5, 1), 74, [...range(0, 16), 32, 62]),
  R('Ruth 1:1', 'ruth', 'b63-5-rut1_1', 0, 'b63-rut1_1-spiro-play-to-end-of-verse.txt', 'ab45b1fc14e05c4406e54bdf630332c38d692ef4381335155b5ed1296f69639d',
    3191, [0, 82], SPIRO, reader(option('Megillot', 'Megillat Ruth'), 0, 1, 1, SPIRO), 52, [...range(0, 18), 31, 40]),
  R('Song 1:4', 'shir', 'b63-6-sos1_4', 0, 'b63-sos1_4-spiro-play-to-end-of-verse.txt', '0020799a70000def7758b60a9ad4964dff6d22ca48cccf37923399f9554de2d4',
    2787, [85, 154], SPIRO, reader(option('Megillot', 'Shir HaShirim (Song of Songs)'), 0, 1, 4, SPIRO), 46, [...range(0, 11), 31, 37, 49]),
  R('Qoh 1:7', 'kohelet', 'b63-7-qoh1_7', 0, 'b63-qoh1_7-spiro-play-to-end-of-verse.txt', 'd796f5ce59e85f026b430dbea589d6b71b8df27a36383be5186426ff3178ea0b',
    2775, [217, 285], SPIRO, reader(option('Megillot', 'Kohelet (Ecclesiastes)'), 0, 1, 7, SPIRO), 41, [...range(0, 17), 48]),
  R('Lam 1:2', 'eichah', 'b63-8-lam1_2', 0, 'b63-lam1_2-spiro-play-to-end-of-verse.txt', 'f3e2da991a6a4caf1a1b06321a6a59c325358a5760a4df2818159eacf6e55054',
    2839, [82, 152], SPIRO, reader(option('Megillot', 'Eichah (Lamentations)'), 0, 1, 2, SPIRO), 42, [...range(0, 15), 17, 20, 32, 46]),
  R('Ps 42:3', 'psa2', 'b63-9-psalms', 0, 'b63-ps42_3-syrian-play-to-end-of-verse.txt', '8d000d847ba3d8f0e95b1cfa02dca2dc475d48f33c4af8d8a91c19f3bc357625',
    1707, [51, 92], SYRIAN, reader(psalm(42), 0, 42, 3, SYRIAN), 22, [...range(0, 14), 16]),
  R('Ps 73:28', 'psa3', 'b63-9-psalms', 1, 'b63-ps73_28-syrian-play-to-end-of-verse.txt', '75d846dd4a0efc6b25b28673b38c1945a89ac887c3918e762384215af1670b34',
    1898, [643, 687], SYRIAN, reader(psalm(73), 0, 73, 28, SYRIAN), 24, range(0, 14)),
  R('Ps 90:2', 'psa4', 'b63-9-psalms', 2, 'b63-ps90_2-syrian-play-to-end-of-verse.txt', '0ff0b43f03b1314895e2a1f5def5d44b0a10255c6d8a88c03ee7d333fa17a98b',
    1613, [49, 87], SYRIAN, reader(psalm(90), 0, 90, 2, SYRIAN), 20, range(0, 14)),
  R('Ps 148:14', 'psa5', 'b63-9-psalms', 3, 'b63-ps148_14-syrian-play-to-end-of-verse.txt', '1bc1185f7773e70cff2a257b515a179a5f707fda20beeeefc4529e3fdd7ed005',
    1849, [331, 374], SYRIAN, reader(psalm(148), 0, 148, 14, SYRIAN), 26, range(0, 12)),
  T('T13B', 'tutor-torah', 'b63-tut', 0, 'm591-torah-endofaliyah.txt', '1733c9c3cdda8da956516ccad987c973e7f58d7cccd845cb9bf233bb99e055ec', 1760, 39, CM,
    tutor(TORAH, 'The melody of End of Aliyah phrases', CM), 33, []),
  T('H2B', 'tutor-haftarah', 'b63-tut', 1, 'b40-4a-tut-haftarah-etnachta-phrases-exercise.txt', '16fcb0c2a863806f9db6c7709609bf902ed84fe97e38805d22f041500be986b4',
    674, 12, CM, tutor(HAFT, 'The melody of Etnachta trope phrases', CM), 11, [63]),
  T('Es2B', 'tutor-esther', 'b63-tut', 2, 'b40-4b-tut-esther-etnachta-exercise.txt', '3980864984823fb7a4a5ab36f6ff8e30f2fcd2d1ff2697b2c252e5cba55c604b',
    674, 12, NO_DETOURS, tutor(ESTH, 'The melody of Etnachta trope phrases', NO_DETOURS), 11, []),
  T('Eichah M13B', 'tutor-eichah', 'b63-tut', 3, 'b59-lam-m13b-spiro.txt', '22f691103326150b8bd6016c9fd5140b96d602c0a6f62350aec3304db7c314ab',
    1904, 46, SPIRO, tutor('Eichah Tutorial', 'The melody of End of Chapter phrases', SPIRO), 41, [64, 69]),
  T('RKS M13B', 'tutor-rks', 'b63-tut', 4, 'b59-rks-m13b-spiro.txt', '64a161e5f49fab0757593fac9e877a27da1bfbe77a518d39f7e56c2cca35048c',
    2285, 58, SPIRO, tutor('Ruth/Koheles/Shir Hashirim Tutorial', 'The melody of End of Chapter phrases', SPIRO), 53, [73, 75]),
  T('Th04', 'tutor-tehillim', 'b63-tut', 5, 'b63-th04-syrian.txt', 'c915c37750113dcc1079a0b28599b6f8a84599064d94b783c393a5d83c38d9ed',
    8318, 207, SYRIAN, tutor('Tehillim Tutorial', 'Melody of Atnach', SYRIAN), 180, []),
  T('T18A', 'bless-torah', 'b63-tut', 6, 'm591-torah-blessing-before.txt', 'a1fce1f5e499e13b103a8bc2248821ee50f8493394cc9e5c531d8df52c90c153',
    3981, 95, 'Ashkenazic - Binder', tutor(TORAH, 'Blessing before Torah reading', 'Ashkenazic - Binder'), 88, [64]),
  T('Es18B', 'bless-megillah', 'b63-tut', 8, 'b13-5-Es18B-exercise-play.txt', '4141372d0062f042a57dd834c927e605c9768eb7108c999262ff483818d3cfe8',
    4226, 102, NO_DETOURS, tutor(ESTH, 'Blessing after Megillah reading', NO_DETOURS), 93, [71]),
  T('H18P', 'bless-haftarah', 'b63-tut17', 0, 'b5-hy8-H18P-exercise-play.txt', '33c3402ec7a8c800b1acb47f9dc6a04c071d3434a2d38e43c989535f4ecdb71e',
    18915, 469, 'Ashkenazic - Schleifer', tutor(HAFT, 'Blessing after Pesach Haftarah reading', 'Ashkenazic - Schleifer'), 426, []),
];
const LOG_SHA: Record<string, string> = {
  'b63-1-exo14_31': '986bdf988f3416a8450ef2087ea30d4deb16a677e22ad1fea4976c3793237063',
  'b63-2-lev21_5': '2b767d111c6da6b05153158c6495e16ba4eb6a01b45f7aea7028d8bf33a0f2bd',
  'b63-3-num28_11': '702c0c0c4195d7d67856bd7ff44bdfede61677fc128f2c9403d37b2a834a71c0',
  'b63-4-deu5_1': '07f75165285a847d0dbd747df09ed38111fb65f0e0b916a8afb9a125df708b3a',
  'b63-5-rut1_1': '4cea0d5b111a698f95c58c0105816a8096eb7aa6b0c64c8d7787dc2307e3d024',
  'b63-6-sos1_4': '20680092890a59088fdc7019c791329b299bfcefbc59e447460b6254d077491a',
  'b63-7-qoh1_7': '6e83db91da5e78e0c093e61a4df7bb51daff2c1412b6617b82d056ccbce0f9c9',
  'b63-8-lam1_2': '98b0f6cc952c22863ecfa010fe059bfbe6801ca14fe9e61ebd2267b468633617',
  'b63-9-psalms': 'cce656d3e504e6ce3d79a2fe084e1edaa628cdfe3e4b0de251ba84b47142df9c',
  'b63-tut': '17ad7554b5fca5528cf868c7bee4f194399605fb9b5375c27f197f68ba207625',
  'b63-tut17': 'c3d00b360f4b56b653b67346ee837b5f46646f80bab60adf61580c361ee8b919',
};
const isTutor = (c: Play) => c.lead !== undefined;
const firstOn = (log: readonly Ev[]) => log.findIndex((e) => e.type === 'on');

describe('b63: the instrument note stream on the remaining rows (readers, tutor pages, blessings)', () => {
  for (const [log, s] of Object.entries(LOG_SHA)) it(`positive control (${log}): the door's log; one program change (0) at startup; every note event inside a Play`, () => {
    const { raw, other, markers, plays, all } = readLog(log);
    expect(sha(raw)).toBe(s);
    expect(other).toEqual(['Port subscribed 128:0 -> 129:0', 'Program change 0, program 0']);
    expect(plays.reduce((a, p) => a + p.length, 0)).toBe(all.length);
    for (let k = 1; k <= plays.length; k++) expect(markers[`play${k}-to-end-of-verse`]).toBeLessThan(markers[`end${k}`]);
    // the reference's summary is read off the same windows (note-on count and notes per Play)
    const sum = readSummary(log);
    plays.forEach((p, i) => expect(ons(p).map((e) => e.note), `play ${i + 1}`).toEqual(sum[i + 1]));
  });
  it('positive control: the tutor session\'s Play 8 (H18P) is empty (the button missed: README), 21 Plays in all', () => {
    expect(readLog('b63-tut').plays[7]).toEqual([]);
    expect(PLAYS).toHaveLength(21);
    expect(new Set(PLAYS.map((c) => c.row)).size).toBe(21);
  });
  for (const c of PLAYS) {
    it(`BYTE GATE (${c.id}): the Play's speak string`, () => {
      const g = golden(c.speak);
      expect([sha(g), Buffer.byteLength(g)]).toEqual([c.speakSha, c.bytes]);
      const ch = c.chant();
      expect(ch.style.trim()).toBe(c.style.trim());
      const m = splitMarks(ch.text).marks;
      expect([markNo(m[0]), markNo(m[m.length - 1])]).toEqual(c.marks);
      expect(firstDiff(ch.text, g)?.report ?? 'byte-identical').toBe('byte-identical');
      expect(ch.text).toBe(g);
    });
    it(`MIDI (${c.id}): channel 0, on velocity 72, off 64; ${c.nOn} note-ons logged`, () => {
      const log = readLog(c.log).plays[c.n];
      for (const e of log) expect([e.ch, e.vel]).toEqual([MIDI_CHANNEL, e.type === 'on' ? VELOCITY_ON : VELOCITY_OFF]);
      expect(ons(log)).toHaveLength(c.nOn);
    });
  }
  for (const c of PLAYS.filter((x) => !isTutor(x))) {
    it(`SEQUENCE (${c.id}): the logged events, in order, are in our TT6 stream, ending on our last note (the head lost: Wine)`, () => {
      const log = readLog(c.log).plays[c.n];
      const ours = stream(c.chant().notes);
      const at = embed(log, ours);
      expect(at).not.toBeNull();
      expect(at!.slice(-3)).toEqual([ours.length - 3, ours.length - 2, ours.length - 1]);
      const onIdx = ours.map((e, i) => (e.type === 'on' ? i : -1)).filter((i) => i >= 0);
      const got = new Set(at!.filter((i) => ours[i].type === 'on').map((i) => onIdx.indexOf(i)));
      expect(onIdx.map((_, k) => k).filter((k) => !got.has(k))).toEqual(c.missing);
      expect(onIdx.length - c.missing!.length).toBe(c.nOn);
    });
  }
  for (const c of PLAYS.filter(isTutor)) {
    it(`COMPLETE (${c.id}): from its first note-on the log IS our TT6 stream, event for event (R-INSTR-END-REST)`, () => {
      const log = readLog(c.log).plays[c.n];
      const ours = stream(c.chant().notes);
      expect(log.slice(firstOn(log)).map(key)).toEqual(ours.map(key));
      expect(ons(ours)).toHaveLength(c.nOn);
      // the exercise ends on a rest: one closing off, the last note's again
      const notes = c.chant().notes;
      expect(notes[notes.length - 1].kind).toBe('rest');
      const lastOn = ons(ours).at(-1)!;
      expect(ours.slice(-2).map(key)).toEqual([`off${lastOn.note}`, `off${lastOn.note}`]);
    });
    it(`LEAD (${c.id}): before the first note-on only offs of notes not sounding: ${JSON.stringify(c.lead)}`, () => {
      const log = readLog(c.log).plays[c.n];
      expect(log.slice(0, firstOn(log)).map(key)).toEqual(c.lead!.map((k) => `off${k}`));
    });
  }
  it('LEAD: Play 2 (and 7) begin with the previous Play\'s closing off, as MidiSession repeats it; Plays 3–6 and 9 do not (UNEXPLAINED, pinned)', () => {
    const tut = PLAYS.filter((c) => c.log === 'b63-tut');
    const s = new MidiSession();
    s.startup();
    const leadOf = (k: number) => { const out: string[] = []; for (const e of s.play(tut[k].chant().notes, { enabled: true })) { if (e.type === 'on') break; out.push(key(e as Ev)); } return out; };
    const model = tut.map((_, k) => leadOf(k));
    const logged = tut.map((c) => c.lead!.map((n) => `off${n}`));
    const agree = tut.flatMap((c, k) => (model[k].join() === logged[k].join() ? [c.id] : []));
    expect(agree).toEqual(['T13B', 'H2B', 'T18A']); // T13B: the session's first Play, no closing to repeat
    expect(model.map((m) => m.join(' '))).toEqual(['', 'off63', 'off69', 'off64', 'off64', 'off64', 'off64', 'off62']);
  });
  it('the tutor logs are not the readers\' Wine burst: no head lost, every note-on there', () => {
    for (const c of PLAYS.filter(isTutor)) expect(ons(readLog(c.log).plays[c.n]).length, c.id).toBe(ons(stream(c.chant().notes)).length);
  });
  it('red: a stream a semitone off, in the Tefillah order, or another Play\'s notes does not match a log', () => {
    for (const c of PLAYS) {
      const log = readLog(c.log).plays[c.n], notes = c.chant().notes;
      const other = PLAYS[(PLAYS.indexOf(c) + 1) % PLAYS.length].chant().notes;
      if (isTutor(c)) {
        const body = log.slice(firstOn(log)).map(key);
        for (const bad of [stream(notes, 'tt6', 1), stream(notes, 'tef'), stream(other)]) expect(bad.map(key), c.id).not.toEqual(body);
      } else for (const bad of [stream(notes, 'tt6', 1), stream(notes, 'tef'), stream(other)]) expect(embed(log, bad), c.id).toBeNull();
    }
  });
  it('red (R-INSTR-END-REST): with the old closing (off the note before the last note as well), no tutor log matches', () => {
    for (const c of PLAYS.filter(isTutor)) {
      const log = readLog(c.log).plays[c.n], ours = stream(c.chant().notes);
      const prev = ons(ours).at(-2)!.note, lastOn = ons(ours).at(-1)!.note;
      const old = [...ours.slice(0, -1), { ...ours[ours.length - 1], note: prev }, { ...ours[ours.length - 1], note: lastOn }];
      expect(log.slice(firstOn(log)).map(key), c.id).not.toEqual(old.map(key));
    }
  });
});
