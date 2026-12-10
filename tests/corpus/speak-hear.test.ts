// THE "WHAT YOU HEAR" GATE (tt-c4l). What Play speaks with each choice of the panel, against the original app's own
// speak() strings, BYTE FOR BYTE (reference msg 50515; docs/OBSERVED.md batch 12). Every capture is the full call for
// B'reisheet Shabbat, Common Melody, every tab ticked, Play from 1:1, default speed and volume, 207 config (the
// 7,832-mark call of dectalk-speak-breisheet-rishon-207.txt), with ONE option changed:
//   m428-sing-off-instr-on   "Sing or Speak words" off (and the instrument on, which changes nothing)
//   m428-pitch-plus12/-plus2/-minus3   Pitch +12, +2, -3 tones
//   m428-voice-1..6          Voice Child, Soprano, Alto, Tenor, Baritone, Bass
//   m428-shorten-on          "Shorten trope pause between words"
//   m428-rising-off, -instr-on   "Put rising last note …" unticked; "Play instrument accompaniment" ticked
//   m428-accent-1..6         Accent Ashkenazi Traditional, Ashkenazi Modern, Sephardi, Sephardi Traditional, U.S.
//                            Sephardi, Galician
// Batch m524 (tests/fixtures/golden/m524*.txt), other readings with one option changed:
//   m524d-hab-shavuot2-default / -galician   "Shavuot: Haftarah Day 2", both sections ticked (Hab 2:20 + 3:1–19,
//                            marks 0–825), the Haftarah default style; default (= m408-shavuot-haftarah-day2.txt) and
//                            Accent Galician (Hab 3:19's Elohim reading takes the accent: R-ACCENT-UNSEEN)
//   m524a-esther-bass-minus12 / m524b-esther-child-plus12   Megillat Esther, every chapter, "Ashkenazic - Binder: No
//                            detours"; Voice Bass + Pitch -12 tones, Voice Child + Pitch +12 tones (no clamping)
//   m524c-lechlecha-ashk-trad  Lech L'cha Shabbat, all sections ticked, Common Melody, Play with 12:1 selected
//                            (marks 0–6927), Accent Ashkenazi Traditional: the holam glide before a yod coda (12:2
//                            G.O73Y `'O2 Y Y`, mark 65) and the Elohim reading spelled Y:EHWIH (15:2, mark 3441 `E1`)
// The tables are src/core/speak/hearOpts.ts, accents.ts (docs/M5-ACCENTS.md) and src/core/melody/rests.ts shortRest.
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { chapterLength } from '../../src/core/catalog/chapters';
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor } from '../../src/core/melody/styles';
import { CAPTURE_207, speakReading, type SpeakOpts, type SpeakPart } from '../../src/core/speak/generate';
import { playCall } from '../../src/core/speak/playFrom';
import { playParts } from '../../src/core/speak/sections';
import { playbackOpts } from '../../src/core/speak/speed';
import { hearOpts, VOICE_NAMES } from '../../src/core/speak/hearOpts';
import { ACCENT_DEFS } from '../../src/core/speak/accents';
import { firstDiff, splitMarks } from '../../src/core/speak/golden';
import { ACCENTS as ACCENTS_UI, DEFAULT_HEAR, hearSpeakOpts } from '../../src/ui/hear';
import { partFlagsFor, playChant } from '../../src/ui/chant';
import { loadCorpus } from '../../scripts/lib/melody-golden';
import { readData, readEvidence } from '../helpers/data';

const speakLine = (f: string) => readEvidence(f).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop() as string;
const style = loadCorpus('dectalk-speak-breisheet-rishon-207.txt').style;
const db = parseReadings(readData('readings.jsonl'));
const option = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === "B'reisheet")!.options[0];
const parts: ReadingRow[][] = tabParts(option).map((p) => expandRange(p.range, db));

const DEFAULT_FILE = 'dectalk-speak-breisheet-rishon-207.txt';
const call = (o: Partial<SpeakOpts>) => playCall(parts, null, style, { ...CAPTURE_207, ...o }).text;
const withHear = (h: Partial<typeof DEFAULT_HEAR>) => call(hearOpts({ ...DEFAULT_HEAR, ...h }));
const expectSame = (ours: string, golden: string) => {
  expect(firstDiff(ours, golden)?.report ?? null).toBeNull();
  expect(ours === golden).toBe(true);
};
const marks = (s: string) => (s.match(/\[:index mark \d+\]/g) ?? []).length;

// ---- batch m524: Shavuot Day 2 haftarah (the app path, as speak-m5-gates.test.ts) and Megillat Esther (as
// speak-esther.test.ts), with the panel's choices
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const HAFTARAH = chosenStyle(styles, 'Haftarah', undefined)!;
const shavuotOption = sedrot.find((r) => r.name === 'Shavuot')!.options.find((o) => o.type === 'Haftarah' && o.parts[0]?.raw === 'HAB2:20-2:20')!;
const habCall = (h: Partial<typeof DEFAULT_HEAR>, o: Partial<SpeakOpts> = {}) => {
  const tabs = playParts(tabParts(shavuotOption));
  return playCall(tabs.map((t) => expandRange(t.range, db)), null, HAFTARAH,
    { ...CAPTURE_207, ...hearOpts({ ...DEFAULT_HEAR, ...h }), ...o }, partFlagsFor(shavuotOption.type, tabs, HAFTARAH)).text;
};
const estherOption = sedrot.find((r) => r.name === 'Megillat Esther')!.options.find((o) => o.type === 'Esther')!;
const ESTHER = chosenStyle(styles, 'Esther', undefined)!;
const estherCall = (h: Partial<typeof DEFAULT_HEAR>, o: Partial<SpeakOpts> = {}) => {
  const ps: SpeakPart[] = tabParts(estherOption).map((t) => ({ rows: expandRange(t.range, db),
    endOfChapter: t.range.to.v === chapterLength(t.range.book, t.range.to.ch) }));
  return speakReading(ps, ESTHER, { ...CAPTURE_207, ...melodyOptsFor({}, estherOption.type), ...hearOpts({ ...DEFAULT_HEAR, ...h }), ...o }).text;
};
const lechOption = sedrot.find((r) => r.name === "Lech L'cha")!.options[0];
const lechCall = (h: Partial<typeof DEFAULT_HEAR>, o: Partial<SpeakOpts> = {}) =>
  playCall(tabParts(lechOption).map((p) => expandRange(p.range, db)), null, style, { ...CAPTURE_207, ...hearOpts({ ...DEFAULT_HEAR, ...h }), ...o }).text;
const ESTHER_DEFAULT = 'm5-2-esther-default.txt';
const ESTHER_FILES: [string, Partial<typeof DEFAULT_HEAR>][] = [
  ['m524a-esther-bass-minus12.txt', { voiceType: 'Bass', pitch: '-12 tones' }],
  ['m524b-esther-child-plus12.txt', { voiceType: 'Child', pitch: '+12 tones' }],
];
/** Every pitch token (`<ms,hz>` and the clusters' `<0,hz>`; rests `<ms,>` have none), in order. */
const hzTokens = (s: string) => [...splitMarks(s).marks.join('').matchAll(/<\d+,(\d+)>/g)].map((m) => Number(m[1]));
/** The one-to-one map default Hz → Hz between two calls of the same reading (throws if it is not a function both ways). */
function pitchMap(from: string, to: string): Map<number, number> {
  const a = hzTokens(from), b = hzTokens(to), f = new Map<number, number>(), g = new Map<number, number>();
  if (a.length !== b.length) throw new Error(`pitch tokens ${a.length} ≠ ${b.length}`);
  a.forEach((x, i) => {
    if ((f.get(x) ?? b[i]) !== b[i] || (g.get(b[i]) ?? x) !== x) throw new Error(`token ${i}: ${x} → ${b[i]} breaks the map`);
    f.set(x, b[i]); g.set(b[i], x);
  });
  return f;
}
/** The body of `s` with every pitch token mapped by `f` (an unmapped pitch becomes `?`). */
const mapBody = (s: string, f: Map<number, number>) =>
  splitMarks(s).marks.join('').replace(/<(\d+),(\d+)>/g, (_, ms, hz) => `<${ms},${f.get(Number(hz)) ?? '?'}>`);

const PITCH_FILES: [string, string][] = [['+12 tones', 'm428-pitch-plus12.txt'], ['+2 tones', 'm428-pitch-plus2.txt'], ['-3 tones', 'm428-pitch-minus3.txt']];

it('positive control: every m428 capture is one 7,832-mark call; the default call is gated as the default', () => {
  const files = ['m428-sing-off-instr-on.txt', 'm428-shorten-on.txt', 'm428-rising-off.txt', 'm428-instr-on.txt',
    ...PITCH_FILES.map(([, f]) => f), ...VOICE_NAMES.map((_, i) => `m428-voice-${i + 1}.txt`),
    ...[1, 2, 3, 4, 5, 6].map((i) => `m428-accent-${i}.txt`)];
  for (const f of files) expect(marks(speakLine(f)), f).toBe(7832);
  expect(new Set(files.map(speakLine)).size).toBe(files.length - 1); // rising-off = instr-on
  expectSame(withHear({}), speakLine(DEFAULT_FILE));
});

it('GATE 1: "Sing or Speak words" off → `[:Vol att 0]` in place of ` [:volume att 70] `, byte for byte', () => {
  expectSame(withHear({ singWords: false }), speakLine('m428-sing-off-instr-on.txt'));
});

describe('GATE 2: Pitch, byte for byte (a "tone" is a semitone added to T)', () => {
  PITCH_FILES.forEach(([label, f]) => it(`${label} = ${f}`, () => expectSame(withHear({ pitch: label }), speakLine(f))));
});

describe('GATE 3: Voice, byte for byte (a header block, and the register as voiceAdj)', () => {
  VOICE_NAMES.forEach((v, i) => it(`${v} = m428-voice-${i + 1}.txt`, () => expectSame(withHear({ voiceType: v }), speakLine(`m428-voice-${i + 1}.txt`))));
});

it('GATE 4: "Shorten trope pause between words" ticked, byte for byte', () => {
  expectSame(withHear({ shortenPauses: true }), speakLine('m428-shorten-on.txt'));
});

describe('GATE 5: Accent, byte for byte (the phoneme layer: consonant table, vowel tokens, glides, glottal test)', () => {
  ACCENT_DEFS.forEach((a, i) => it(`${a.name} = m428-accent-${i + 1}.txt`, () => {
    expect(ACCENTS_UI[i]).toBe(a.name);
    expectSame(withHear({ accent: a.name }), speakLine(`m428-accent-${i + 1}.txt`));
  }));
});

it('the fresh-default capture (dectalk-speak-breisheet-rishon.txt, the 147 config) is Voice Baritone + Accent Sephardi, byte for byte', () => {
  expectSame(withHear({ voiceType: 'Baritone', accent: 'Sephardi' }), speakLine('dectalk-speak-breisheet-rishon.txt'));
});

describe('GATE 6: options that do not change this call (the gate is the capture-equality line)', () => {
  const def = speakLine(DEFAULT_FILE);
  // The gate: the original's own capture with the option changed equals its default capture. The second line of each
  // case is documentation, not a gate: hearOpts never reads risingLast or playInstrument (R-RISING, tt-cqx), so the
  // option does not reach the string and our call is the default call by construction; it matches the capture.
  it('"Put rising last note …" unticked: the capture is byte-identical to the default (it does not trigger in this call)', () => {
    expect(speakLine('m428-rising-off.txt') === def).toBe(true);
    // documentation: does not reach the string; matches the capture
    expectSame(withHear({ risingLast: false }), speakLine('m428-rising-off.txt'));
  });
  it('"Play instrument accompaniment" ticked: the capture is byte-identical to the default', () => {
    expect(speakLine('m428-instr-on.txt') === def).toBe(true);
    // documentation: does not reach the string; matches the capture
    expectSame(withHear({ playInstrument: true }), speakLine('m428-instr-on.txt'));
  });
});

it('the UI path (hearSpeakOpts → playChant) speaks the captures', () => {
  const ui = (h: Partial<typeof DEFAULT_HEAR>) =>
    playChant(parts, null, style, hearSpeakOpts({ ...DEFAULT_HEAR, ...h }, playbackOpts(4, 3))).text;
  expect(ui({ singWords: false }) === speakLine('m428-sing-off-instr-on.txt')).toBe(true);
  expect(ui({ voiceType: 'Bass', }) === speakLine('m428-voice-6.txt')).toBe(true);
  expect(ui({ pitch: '-3 tones' }) === speakLine('m428-pitch-minus3.txt')).toBe(true);
  expect(ui({ shortenPauses: true }) === speakLine('m428-shorten-on.txt')).toBe(true);
  expect(ui({ accent: 'Galician' }) === speakLine('m428-accent-6.txt')).toBe(true);
});

describe('GATE 7: other readings (batch m524), byte for byte', () => {
  it('Shavuot Day 2 haftarah, default = m524d-hab-shavuot2-default.txt (= m408-shavuot-haftarah-day2.txt)', () => {
    expect(marks(speakLine('m524d-hab-shavuot2-default.txt'))).toBe(826);
    expect(speakLine('m524d-hab-shavuot2-default.txt') === speakLine('m408-shavuot-haftarah-day2.txt')).toBe(true);
    expectSame(habCall({}), speakLine('m524d-hab-shavuot2-default.txt'));
  });
  it('Shavuot Day 2 haftarah, Accent Galician = m524d-hab-shavuot2-galician.txt (Elohim at Hab 3:19 takes the accent)', () => {
    const g = speakLine('m524d-hab-shavuot2-galician.txt');
    expect(splitMarks(g).marks.slice(774, 778)).toEqual(['[:index mark 774][eh<326,220> ]', '[:index mark 775][l <0,220>oy<326,220> ]',
      "[:index mark 776][h <0,220>'iy<326,220>-] ", "[:index mark 777]['iy<326,165>m <0,165> ]"]);
    expectSame(habCall({ accent: 'Galician' }), g);
  });
});

describe('GATE 8: Megillat Esther, Voice Bass + Pitch -12 and Voice Child + Pitch +12 (the whole book; no clamping)', () => {
  // Our Esther default call differs from m5-2-esther-default.txt in 2 verses (7:9 R-REST-KF, 9:27 R-PASEQ-TK: the ratchet
  // m5-2-esther-known-diffs.json, gated in speak-esther.test.ts). Here, for each capture: the header is ours exactly;
  // the capture is the default capture with every pitch token mapped one-to-one (11 values); and our call is our
  // default call under the SAME map. So ours and the capture differ exactly where the default ratchet says, no more.
  const defGolden = speakLine(ESTHER_DEFAULT), defOurs = estherCall({});
  ESTHER_FILES.forEach(([f, h]) => describe(f, () => {
    const golden = speakLine(f), ours = estherCall(h);
    it('header byte for byte', () => expect(splitMarks(ours).head).toBe(splitMarks(golden).head));
    it('the capture = the default capture under a one-to-one map of the 11 pitches, 20,225 tokens', () => {
      const m = pitchMap(defGolden, golden);
      expect(hzTokens(golden)).toHaveLength(20225);
      expect(m.size).toBe(11);
      expect(mapBody(defGolden, m) === splitMarks(golden).marks.join('')).toBe(true);
    });
    it('ours = our default call under the same map, and byte for byte (the default call is, since R-PASEQ-TK, door b65 2)', () => {
      const m = pitchMap(defGolden, golden);
      expect(mapBody(defOurs, m) === splitMarks(ours).marks.join('')).toBe(true);
      expect(pitchMap(defOurs, ours)).toEqual(new Map([...m].filter(([k]) => hzTokens(defOurs).includes(k))));
      expect(firstDiff(ours, golden)?.mark).toBe(firstDiff(defOurs, defGolden)?.mark);
      expect(firstDiff(ours, golden)?.report ?? null).toBeNull();
    });
  }));
});

it("GATE 9: Lech L'cha, Accent Ashkenazi Traditional = m524c-lechlecha-ashk-trad.txt, byte for byte", () => {
  const g = speakLine('m524c-lechlecha-ashk-trad.txt');
  expect(marks(g)).toBe(6928);
  expect(splitMarks(g).marks[65]).toBe("[:index mark 65]['O2<326,233>Y Y <0,233> ]");
  expectSame(lechCall({ accent: 'Ashkenazi Traditional' }), g);
});

describe('the gates go red (they can fail)', () => {
  it('red (1): silence as att 00 (the old rule) → FAIL in the header', () => {
    expect(firstDiff(call({ att: 0 }), speakLine('m428-sing-off-instr-on.txt'))?.mark).toBe('header');
  });
  it('red (2): Pitch +2 not applied → FAIL at mark 0; +2 as a frequency ratio 2^(2/12) on the default Hz → FAIL', () => {
    expect(firstDiff(call({}), speakLine('m428-pitch-plus2.txt'))?.mark).toBe(0);
    const ratio = call({}).replace(/<(\d+),(\d+)>/g, (_, ms, hz) => `<${ms},${Math.round(Number(hz) * 2 ** (2 / 12))}>`);
    expect(firstDiff(ratio, speakLine('m428-pitch-plus2.txt'))).not.toBeNull();
  });
  it('red (3): Bass with the block but no register shift → FAIL at mark 0; Soprano with Child\'s block → FAIL in the header', () => {
    expect(firstDiff(call({ voiceBlock: hearOpts({ ...DEFAULT_HEAR, voiceType: 'Bass' }).voiceBlock }), speakLine('m428-voice-6.txt'))?.mark).toBe(0);
    expect(firstDiff(withHear({ voiceType: 'Child' }), speakLine('m428-voice-2.txt'))?.mark).toBe('header');
  });
  it('red (4): shortening the paseq rest too → FAIL at the first paseq (Gen 1:5 L/F/)OWR05, mark 149)', () => {
    const golden = speakLine('m428-shorten-on.txt');
    const ours = withHear({ shortenPauses: true }).replace('[:index mark 149][JH<326,>-]', '[:index mark 149][JH<82,>-]');
    expect(firstDiff(ours, golden)?.mark).toBe(149);
    expect(firstDiff(withHear({}), golden)?.mark).toBe(4);
  });
  it('red (5): no accent → FAIL early in every accent capture; Sephardi on the written glottal test → FAIL; Galician qamats always `u` → FAIL', () => {
    for (let k = 1; k <= 6; k++) expect(firstDiff(call({}), speakLine(`m428-accent-${k}.txt`))?.mark, `accent ${k}`).toBeTypeOf('number');
    const seph = ACCENT_DEFS[2], gal = ACCENT_DEFS[5];
    expect(firstDiff(call({ accent: { ...seph, glottal: 'written' } }), speakLine('m428-accent-3.txt'))?.mark).toBe(112);
    expect(firstDiff(call({ accent: { ...gal, qamats: { open: 'u ', closed: 'u ' } } }), speakLine('m428-accent-6.txt'))).not.toBeNull();
  }, 60_000); // 8 accent calls: 3.1-3.3 s at nice 19, load 14; 21 s (red: timed out) in one loaded run (bead tt-mlb)
  it('red (6): "rising last note" unticked modelled as A9 (ADJUST_HIGH_MILEIL_LAST_NOTE="FALSE") → FAIL at mark 56', () => {
    // The panel's text describes A9 exactly, and 60 words of this call would change under it (Gen 1:2 R74W.XA at mark
    // 56, Gen 1:6 WA/Y.O73)MER …); the capture is the default call. So the checkbox does not act like the style
    // flag here (bead: R-RISING).
    const a9 = { ...style, flags: { ...style.flags, ADJUST_HIGH_MILEIL_LAST_NOTE: 'FALSE' } };
    expect(firstDiff(playCall(parts, null, a9, CAPTURE_207).text, speakLine('m428-rising-off.txt'))?.mark).toBe(56);
  });
  it('red (7): Shavuot Day 2 with Galician against the default capture → FAIL at mark 0; Galician with chataf qamats left O1 → FAIL at 283; with a lower-case dagesh resh → FAIL at 514', () => {
    expect(firstDiff(habCall({ accent: 'Galician' }), speakLine('m524d-hab-shavuot2-default.txt'))?.mark).toBe(0);
    const gal = ACCENT_DEFS[5], g = speakLine('m524d-hab-shavuot2-galician.txt');
    expect(firstDiff(habCall({}, { accent: { ...gal, vowels: { ...gal.vowels, chatafQamats: undefined } } }), g)?.mark).toBe(283);
    expect(firstDiff(habCall({}, { accent: { ...gal, consonants: { ...gal.consonants, R: ['r ', 'r '] } } }), g)?.mark).toBe(514);
  });
  it('red (8): Esther Bass with Pitch -11 → not the captured map; Child +12 with Soprano\'s block → FAIL in the header', () => {
    const defGolden = speakLine(ESTHER_DEFAULT), defOurs = estherCall({});
    const [[bassFile], [childFile]] = ESTHER_FILES;
    const m = pitchMap(defGolden, speakLine(bassFile));
    expect(mapBody(defOurs, m) === splitMarks(estherCall({ voiceType: 'Bass', pitch: '-11 tones' })).marks.join('')).toBe(false);
    expect(firstDiff(estherCall({ voiceType: 'Soprano', pitch: '+12 tones' }), speakLine(childFile))?.mark).toBe('header');
  });
  it("red (9): Lech L'cha without the holam glide's yod at 12:2 (the reverted R-HOLAM-YOD rule) → FAIL at mark 65", () => {
    const ours = lechCall({ accent: 'Ashkenazi Traditional' });
    const old = ours.replace("[:index mark 65]['O2<326,233>Y Y <0,233> ]", "[:index mark 65]['O2<326,233>Y <0,233> ]");
    expect(old).not.toBe(ours);
    expect(firstDiff(old, speakLine('m524c-lechlecha-ashk-trad.txt'))?.mark).toBe(65);
  });
});
