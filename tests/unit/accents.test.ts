// Accents on readings outside the m428 captures (docs/M5-ACCENTS.md R-ACCENT-UNSEEN; bead tt-eyk). The captured calls
// are gated byte for byte in tests/corpus/speak-hear.test.ts; here single verses, Common Melody, so the pitches are not
// the captures'. The divine name read as Elohim takes the accent like any word: captured under Galician (m524d Hab 3:19,
// marks 774–777), Ashkenazi Traditional (m524c Gen 15:2 Y:EHWIH, marks 3441–3444) and, since reference batch 23b, Ashkenazi
// Modern, Sephardi, Sephardi Traditional and U.S. Sephardi (golden b23b-hab-*, the same Hab call, marks 774–777;
// tests/corpus/speak-b23b.test.ts). Jerusalem's carried hiriq is captured under Galician (golden b23-1 Mal 3:4, marks
// 20–22; tests/corpus/speak-b23.test.ts); the other accents' are the rule's prediction. Chataf qamats: captured under
// all six (Galician `u` m524d; Ashkenazi Traditional b23-3 Isa 54:2 `O1`; the other four b23b Hab 3:7 `O1`).
import { parseReadings, type ReadingRow } from '../../src/core/readings';
import { speakString, CAPTURE_207 } from '../../src/core/speak/generate';
import { ACCENT_DEFS, accentByName } from '../../src/core/speak/accents';
import { splitMarks } from '../../src/core/speak/golden';
import { commonMelody } from '../helpers/melody';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const verse = (b: string, c: number, v: number): ReadingRow => db.verse(b, c, v)!;
const marks = (r: ReadingRow, accent?: string) =>
  splitMarks(speakString([r], commonMelody(), { ...CAPTURE_207, accent: accent ? accentByName(accent) : undefined })).marks
    .map((m) => m.replace(/^\[:index mark \d+\]/, ''));
/** the phonemes, stress and terminators only: pitch and length taken out (`<ms,hz>` → `<>`) */
const shape = (m: string) => m.replace(/<\d+,\d*>/g, '<>');
const captured = (f: string, from: number, to: number) =>
  splitMarks(readEvidence(f).trim()).marks.slice(from, to + 1).map((m) => shape(m.replace(/^\[:index mark \d+\]/, '')));

describe('Hab 3:19 Y:HWIH (the divine name read as Elohim, marks 0–4): the accent applies like any word', () => {
  const hab = verse('hab', 3, 19), def = marks(hab);
  it('positive control: the default reading', () => {
    expect(def.slice(0, 5)).toEqual(['[E1<326,155> ]', '[L <0,155>O <326,155> ]', "[H <0,207>'IY<163,207>-] ", "['IY<163,155>-] ", "['IY<326,207>M <0,207> ]"]);
    expect(captured('m524d-hab-shavuot2-default.txt', 774, 777)).toEqual(['[E1<> ]', '[L <>O <> ]', "[H <>'IY<>-] ", "['IY<>M <> ]"]);
  });
  // captured: m524d-hab-shavuot2-galician.txt marks 774–777 (the capture's melody has one note fewer on H 'IY)
  it('Galician (captured): eh | l oy | h \'iy | \'iy m', () => {
    const want = ['[eh<326,155> ]', '[l <0,155>oy<326,155> ]', "[h <0,207>'iy<163,207>-] ", "['iy<163,155>-] ", "['iy<326,207>m <0,207> ]"];
    expect(marks(hab, 'Galician').slice(0, 5)).toEqual(want);
    expect(captured('m524d-hab-shavuot2-galician.txt', 774, 777)).toEqual([want[0], want[1], want[2], want[4]].map(shape));
  });
  // captured on another spelling: m524c Gen 15:2 Y:EHWIH, marks 3441–3444 `E1 | L O2 Y | H 'IY | 'IY M`
  it('Ashkenazi Traditional (captured, Gen 15:2): the holam is O2 with the glide Y', () => {
    expect(marks(hab, 'Ashkenazi Traditional').slice(0, 5)).toEqual(['[E1<326,155> ]', '[L <0,155>O2<326,155>Y <0,155> ]', ...def.slice(2, 5)]);
    expect(captured('m524c-lechlecha-ashk-trad.txt', 3441, 3444)).toEqual(['[E1<> ]', '[L <>O2<>Y <> ]', "[H <>'IY<>-] ", "['IY<>M <> ]"]);
  });
  // captured (reference batch 23b, 2026-12-07): b23b-hab-<accent>.txt marks 774–777, the same call as m524d. The rule's
  // prediction, pinned UNVERIFIED here since b23, held for all four.
  const b23b: [string, string, string[]][] = [
    ['Ashkenazi Modern', 'b23b-hab-ashkmodern.txt', def.slice(0, 5)],
    ['Sephardi', 'b23b-hab-sephardi.txt', def.slice(0, 5)],
    ['Sephardi Traditional', 'b23b-hab-sephtrad.txt', def.slice(0, 5)],
    ['U.S. Sephardi', 'b23b-hab-ussephardi.txt', [def[0], '[US_LL<0,155>O <326,155> ]', ...def.slice(2, 5)]],
  ];
  b23b.forEach(([a, f, want]) => it(`${a} (captured, b23b): ${want.map(shape).join(' ')}`, () => {
    expect(marks(hab, a).slice(0, 5)).toEqual(want);
    // the capture's melody has one note fewer on H 'IY (as Galician above)
    expect(captured(f, 774, 777)).toEqual([want[0], want[1], want[2], want[4]].map(shape));
  }));
  it('the Adonai reading after it changes too (mark 6, Ashkenazi Traditional)', () =>
    expect(marks(hab, 'Ashkenazi Traditional')[6]).toBe('[D <0,207>O2<326,207>Y <0,207> ]'));
});

describe("Mal 3:4 WI/YR75W.$FLF92_IM (Jerusalem, marks 19–23): the carried hiriq is a hiriq; the qamats before it is open (Galician captured, b23-1; the others UNVERIFIED)", () => {
  const mal = verse('mal', 3, 4), def = marks(mal);
  it('positive control: the default reading', () => {
    expect(def.slice(21, 24)).toEqual(['[SH<0,138>AH<326,138> ]', "[L <0,207>'AH<489,207> ]", '[IY<326,207>M <0,207> ]']);
  });
  const want: Record<string, [string, string, string]> = {
    'Ashkenazi Traditional': ['[SH<0,138>O2<326,138> ]', "[L <0,207>'O2<489,207> ]", '[IY<326,207>M <0,207> ]'],
    'Ashkenazi Modern': ['[SH<0,138>O2<326,138> ]', "[L <0,207>'O2<489,207> ]", '[IY<326,207>M <0,207> ]'],
    Sephardi: ['[SH<0,138>AH<326,138> ]', "[L <0,207>'AH<489,207> ]", '[IY<326,207>M <0,207> ]'],
    'Sephardi Traditional': ['[SH<0,138>AH<326,138> ]', "[L <0,207>'AH<489,207> ]", '[IY<326,207>M <0,207> ]'],
    'U.S. Sephardi': ['[SH<0,138>AH<326,138> ]', "[US_LL<0,207>'AH<489,207> ]", '[IY<326,207>M <0,207> ]'],
    // the qamats of L is open (`u`); the carried vowel is Galician's hiriq `iy` (captured: b23-1 HaGadol, marks 20–22)
    Galician: ['[sh<0,138>u <326,138> ]', "[l <0,207>'u <489,207> ]", '[iy<326,207>m <0,207> ]'],
  };
  ACCENT_DEFS.forEach((a) => it(`${a.name}${a.name === 'Galician' ? ' (captured)' : ' (UNVERIFIED)'}`, () =>
    expect(marks(mal, a.name).slice(21, 24)).toEqual(want[a.name])));
  it('Galician = the capture (b23-1-hagadol-galician.txt marks 20–22; the haftarah melody there, so pitch and length aside)', () =>
    expect(captured('b23-1-hagadol-galician.txt', 20, 22)).toEqual(want.Galician.map(shape)));
});

describe('Ashkenazi Traditional keeps the holam glide Y before a coda that is already a yod (captured)', () => {
  const g = verse('gen', 12, 2);
  it('Gen 12:2 G.O73Y `G O2 Y Y` (mark 9; m524c mark 65); the glide also before another coda (G.FDO92WL, mark 12)', () => {
    const m = marks(g, 'Ashkenazi Traditional');
    expect(marks(g)[9]).toBe("['O <326,233>Y <0,233> ]");
    expect(m[9]).toBe("['O2<326,233>Y Y <0,233> ]");
    expect(captured('m524c-lechlecha-ashk-trad.txt', 65, 65)).toEqual([shape(m[9])]);
    expect(m[12]).toBe("['O2<326,207>Y L <0,207> ]");
  });
});

describe('Galician: chataf qamats and the qamats before it (captured, m524d Hab 3:7 )FH:FL"Y, marks 282–283)', () => {
  it('`JH u | h u`, and a qamats before a chataf patach stays closed (Gen captures: HF/):ADFMFH `h O`)', () => {
    const m = marks(verse('hab', 3, 7), 'Galician').map(shape);
    expect(captured('m524d-hab-shavuot2-galician.txt', 282, 283)).toEqual(['[JH<>u <> ]', '[h <>u <> ]']);
    const at = m.indexOf('[JH<>u <> ]');
    expect(m.slice(at, at + 2)).toEqual(['[JH<>u <> ]', '[h <>u <> ]']);
  });
});

describe('chataf qamats, the other four accents (captured, b23b Hab 3:7 )FH:FL"Y, marks 282–283): O1; the qamats before it is the accent\'s own', () => {
  const want: [string, string, [string, string]][] = [
    ['Ashkenazi Modern', 'b23b-hab-ashkmodern.txt', ['[JH<>O2<> ]', '[H <>O1<> ]']],
    ['Sephardi', 'b23b-hab-sephardi.txt', ['[JH<>AH<> ]', '[H <>O1<> ]']],
    ['Sephardi Traditional', 'b23b-hab-sephtrad.txt', ['[JH<>AH<> ]', '[H <>O1<> ]']],
    ['U.S. Sephardi', 'b23b-hab-ussephardi.txt', ['[JH<>AH<> ]', '[H <>O1<> ]']],
  ];
  want.forEach(([a, f, w]) => it(`${a}: \`${w.join(' | ')}\``, () => {
    expect(captured(f, 282, 283)).toEqual(w);
    const m = marks(verse('hab', 3, 7), a).map(shape), at = m.indexOf(w[0]);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(m.slice(at, at + 2)).toEqual(w);
  }));
});
