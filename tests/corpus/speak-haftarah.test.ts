// THE HAFTARAH SPEAK-STRING GATE (M5.1). The original app's raw speak() string for Play on Noach / "Most Ashkenazim"
// haftarah (sedrot.xml R1="ISA54:1-55:5"), in the default Haftarah style "Ashkenazic - Common Melody" (tropedef.xml
// TYPE="Haftarah": PITCHBEND -7, AUDIOPITCHBEND 2, KEY A MINOR, ASSIMILATE_RHYTHM True), voice config 207 (header
// `[:volume att 70] [:rate 97]`, no voice block): tests/fixtures/golden/m5-1-haftarah-noach-ashk-default.txt.
// HARD GATE: our string, built exactly as the reader's Play builds it (src/ui/App.tsx onPlay → chosenStyle for the
// option's TYPE with no saved choice = the TYPE's default → generatorChant: one part, END_OF_ALIYAH at its end,
// CAPTURE_207), equals the golden BYTE FOR BYTE: header, all 1,114 marks, trailer. No allowlist.
// The rules this capture taught the engine are in docs/M5-HAFTARAH.md (H1–H5, with mark numbers).
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { expandRange } from '../../src/core/catalog/range';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType } from '../../src/core/melody/styles';
import { speakReading, speakHeader, CAPTURE_207, TRAILER } from '../../src/core/speak/generate';
import { parseSpeak } from '../../src/core/speak/parse';
import { firstDiff, splitMarks, verseSegments } from '../../src/core/speak/golden';
import { generatorChant } from '../../src/ui/chant';
import { readData, readEvidence } from '../helpers/data';

const GOLDEN = readEvidence('m5-1-haftarah-noach-ashk-default.txt');
const MARKS = 1114;

const db = parseReadings(readData('readings.jsonl'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const option = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === 'Noach')!.options
  .find((o) => o.type === 'Haftarah' && o.name === 'Most Ashkenazim')!;
const rows = expandRange(option.parts[0].range, db);
// App.tsx: the TYPE's style is prefs.styles[type] ?? the TYPE's default; the capture is a fresh "default" one.
const style = chosenStyle(styles, styleType(option.type), undefined)!;
/** What Play speaks for this part with style `s`. */
const play = (s: Style) => generatorChant(rows, s, melodyOptsFor({}, option.type)).text;

it('positive control: the golden parses to 1,114 marks in 22 verse segments, with the 207 header and the trailer', () => {
  expect(GOLDEN.length).toBe(43086);
  const marks = parseSpeak(GOLDEN);
  expect(marks).toHaveLength(MARKS);
  expect(marks.filter((m) => m.kind === 'note').length).toBeGreaterThan(900);
  expect(verseSegments(marks)).toHaveLength(22);
  expect(splitMarks(GOLDEN).head).toBe(speakHeader(CAPTURE_207));
  expect(splitMarks(GOLDEN).head).toContain('[:volume att 70] [:rate 97]');
  expect(GOLDEN.endsWith(TRAILER)).toBe(true);
});

it('the reading: one part ISA54:1-55:5 (22 verses, across the chapter end 54:17 → 55:1), default Haftarah style', () => {
  expect(option.parts.map((p) => p.raw)).toEqual(['ISA54:1-55:5']);
  expect(rows.map((r) => `${r.chapter}:${r.verse}`)).toEqual([
    ...Array.from({ length: 17 }, (_, i) => `54:${i + 1}`), ...Array.from({ length: 5 }, (_, i) => `55:${i + 1}`)]);
  expect([style.name, style.type, style.pitchbend, style.audiopitchbend, style.key, style.flags.ASSIMILATE_RHYTHM])
    .toEqual(['Ashkenazic - Common Melody', 'Haftarah', -7, 2, 'A MINOR', 'True']);
});

it('HARD GATE: Play on Noach haftarah (Most Ashkenazim) = the original speak() string, byte for byte', () => {
  const ours = play(style);
  expect(firstDiff(ours, GOLDEN)?.report ?? null).toBeNull();
  expect(ours.length).toBe(GOLDEN.length);
  expect(ours === GOLDEN).toBe(true);
});

describe('the gate goes red (it can fail, at the expected mark)', () => {
  it('red (a): PITCHBEND left out of the transposition (T = AUDIOPITCHBEND only) → FAIL at mark 0, 7 semitones high', () => {
    const d = firstDiff(play({ ...style, pitchbend: 0 }), GOLDEN);
    console.log(`red (a) gate output:\n${d?.report}`);
    expect(d?.mark).toBe(0);
    expect(d?.report).toContain('R <0,247>O <326,247>'); // golden R <0,165>
  });
  it('red (b): ASSIMILATE_RHYTHM off → FAIL at mark 19 (PASHTA after MAPACH, W:/CAH:ALIY: s. → e)', () => {
    const d = firstDiff(play({ ...style, flags: { ...style.flags, ASSIMILATE_RHYTHM: 'False' } }), GOLDEN);
    console.log(`red (b) gate output:\n${d?.report}`);
    expect(d?.mark).toBe(19);
  });
  it('red (c): no END_OF_ALIYAH on the part → FAIL at mark 1097 (Isa 55:5, the closing phrase)', () => {
    const d = firstDiff(speakReading([{ rows, endOfAliyah: false }], style, CAPTURE_207).text, GOLDEN);
    console.log(`red (c) gate output:\n${d?.report}`);
    expect(d?.mark).toBe(1097);
  });
});
