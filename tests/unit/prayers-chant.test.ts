// M9 part 1: a prayer's stored notes through the voice path. Unit checks of the mapping, plus ONE PIN of our current
// speak string for a short prayer. THE PIN IS NOT YET REFERENCE-VERIFIED: it guards against unnoticed change only. When the
// reference's capture (msg 50704) arrives, replace PIN_OURS with the original's string and make it a byte gate.
import { readData } from '../helpers/data';
import { parsePrayer, elemKind } from '../../src/core/prayers/parse';
import { prayerMelody, prayerSpeech, normalizePitch, PRAYER_SPEAK } from '../../src/core/prayers/chant';
import { prayerChant } from '../../src/ui/prayerChant';
import { parsePrayerFileName } from '../../src/core/prayers/catalog';
import { syllabifyWord, sig } from '../../src/core/syllables/syllabify';
import { tokenizeVerse } from '../../src/core/notation/tokenize';

const VZOT = '1.1.3.342.1.4a_Chol_Shach_Orth_vZot HaTorah_Study Minor.xml';
const vzot = () => parsePrayer(readData(`prayers/${VZOT}`));

// NOT YET REFERENCE-VERIFIED: our output (PRAYER_SPEAK = voiceAdj 0, bpm 46), 2026-12-04.
const PIN_OURS = '[:phon arpa on] [:volume set 99] [:index start 250] [:lang he] [:comma -40] [:period -140] [:volume att 70] [:rate 97][:mode reading on] [jh-]' +
  "[:index mark 0][V <0,165>AX<245,165> ][:index mark 1][ZZ <0,165>'O <652,165>JH<10,>T  ][:index mark 2][H <0,165>AH<489,165> ]" +
  "[:index mark 3][T<0,196>O <326,196> ][:index mark 4][R <0,247>'AH<652,247> ][:index mark 5][JH<10,>A1<326,220> ]" +
  "[:index mark 6][SH<0,220>EH<652,220>R <0,220> ][:index mark 7][S <0,220>'AH<652,220>M <0,220> ][:index mark 8][M <0,220>O <326,220> ]" +
  "[:index mark 9][SH<0,220>'EH<1304,220> ][:index mark 10][L <0,220>IY<326,220>F <0,220> ][:index mark 11][N <0,220>'EY<652,220> ]" +
  "[:index mark 12][B <0,220>AX<245,220> ][:index mark 13][N <0,220>'EY<652,220> ][:index mark 14][Y <0,165>IY<489,165>S <0,165> ]" +
  "[:index mark 15][R <0,165>AH<326,165> ][:index mark 16][JH<10,>'EY<1304,196>L <0,196> ][:index mark 17][JH<326,>-]" +
  "[:index mark 18][AH<652,220>L <0,220> ][:index mark 19][P <0,220>'IY<652,220> ][:index mark 20][AL<0,220>A1<489,220> ]" +
  "[:index mark 21][D <0,220>O <326,220> ][:index mark 22][N <0,247>'AH<652,247>Y <0,247> ][:index mark 23][B <0,196>AX<245,196> ]" +
  "[:index mark 24][Y <0,196>AH<652,196>D <0,196> ][:index mark 25][M <0,196>O <652,196> ][:index mark 26][SH<0,196>'EH<652,196>-] " +
  "[:index mark 27]['EH<1304,165>.][:index mark 28][JH<326,>-]  [JH]";

describe('prayer elements', () => {
  it('classifies Elems: note, rest (Pitch -), unset (both empty), placeholder ("")', () => {
    expect(elemKind('q', 'a')).toBe('note');
    expect(elemKind('l', '-')).toBe('rest');
    expect(elemKind('', '')).toBe('unset');
    expect(elemKind('""', '""')).toBe('placeholder');
    expect(elemKind('e', '""')).toBe('placeholder');
  });
  it('spells prayer pitches the tropedef way (lower-case flats: bb → b-)', () => {
    expect(normalizePitch('bb')).toBe('b-');
    expect(normalizePitch('Eb')).toBe('Eb');
    expect(normalizePitch('C%')).toBe('C%');
    expect(normalizePitch('g#')).toBe('g#');
    expect(normalizePitch('2')).toBe('2');
    expect(normalizePitch('-')).toBeNull();
    expect(normalizePitch('')).toBeNull();
  });
  it('parses the short prayer: one verse (Src DEU04:44), 29 Elems, 26 syllables', () => {
    const p = vzot();
    expect(p).toMatchObject({ name: 'Raising the Torah', nusach: 'Ashkenaz', justMelody: false });
    expect(p.verses).toHaveLength(1);
    expect(p.verses[0]).toMatchObject({ v: 1, src: 'DEU04:44', chaz: 'ALOUD - Reader says aloud' });
    expect(p.elems).toHaveLength(29);
    expect(p.elems[0]).toMatchObject({ idx: 0, kind: 'note', dur: 's.', pitch: 'e', lyr: 0, motif: 'P', sylStart: true, sylEnd: true });
  });
  it('parses a motif file (melody only, no syllables)', () => {
    const p = parsePrayer(readData('prayers/m4b_Study Minor_Torah Brachot.xml'));
    expect(p.justMelody).toBe(true);
    expect(p.description).toBe('Torah Brachot Mode|(Study Mode Minor - Torah)');
    expect(p.verses).toHaveLength(0);
    expect(p.elems.every((e) => e.lyr === -1)).toBe(true);
    expect(parsePrayerFileName('m4b_Study Minor_Torah Brachot.xml')).toMatchObject({ motif: true, mode: '4b' });
  });
});

describe('prayer notes → events', () => {
  it('maps every note to its Lyr_Idx syllable, a rest to the word before it; units as for readings', () => {
    const m = prayerMelody(vzot(), { voiceAdj: 0 });
    expect(m.diag).toEqual([]);
    expect(m.musicSyllables).toBe(26);
    expect(m.textSyllables).toBe(26);
    expect(m.events).toHaveLength(29);
    // Elem 0: Dur s. Pitch e → 245 ms at bpm 46 (dur2ms), e = MIDI 64 → 165 Hz at T 0 (hz)
    expect(m.events[0]).toMatchObject({ kind: 'note', word: 0, syl: 0, letter: 's.', ms: 245, pitch: 'e', hz: 165 });
    // the first rest (Dur l = an eighth's length) follows YI&:RF)"L, word 6
    const r = m.events.findIndex((e) => e.kind === 'rest');
    expect(m.events[r]).toMatchObject({ kind: 'rest', letter: 'l', ms: 326, afterWord: 6 });
    // a melisma: two notes on MO$EH's last syllable (the second-to-last note continues)
    expect(m.events[26]).toMatchObject({ kind: 'note', continues: true });
    expect(m.events[27]).toMatchObject({ kind: 'note', continues: false, word: m.events[26].kind === 'note' ? m.events[26].word : -1 });
  });
  it('follows the Speed (bpm) and the voice transposition', () => {
    const slow = prayerMelody(vzot(), { voiceAdj: -6, bpm: 23 }).events[0];
    // s. at bpm 23 = twice 245 (489); e (64) at T −6 = hz(64, −6) = 116 (the readings' Baritone voice adjustment)
    expect(slow).toMatchObject({ ms: 489, hz: 116, t: -6 });
  });
});

describe('prayer speak string', () => {
  it('PIN (NOT YET DOOR-VERIFIED): our current string for vZot HaTorah', () => {
    expect(prayerSpeech(vzot()).text).toBe(PIN_OURS);
  });
  it('the Chant: marks map to the verse and word, notes carry hz/ms', () => {
    const c = prayerChant(vzot(), PRAYER_SPEAK);
    expect(c.text).toBe(PIN_OURS);
    expect(c.marks.size).toBe(29);
    expect(c.marks.get(0)).toEqual({ verse: 0, word: 0 });
    expect(c.notes[17]).toEqual({ kind: 'rest', ms: 326 });
    expect(c.notes[0]).toEqual({ kind: 'note', hz: 165, ms: 245 });
  });
});

describe('prayer-mode syllables (SylCtx.prayer; inferred from Lyr_Idx counts, UNVERIFIED by speak strings)', () => {
  const syl = (w: string, prayer: boolean) => sig(syllabifyWord(tokenizeVerse(w)[0], { lastWordOfVerse: false, prayer }));
  it('an unaccented word: unhinted qamats gadol, the shewa after it vocal, the last full vowel stressed', () => {
    // Barchu's music gives B.FR:KW. three syllables (verse 1: 11 notes on 11 syllables)
    expect(syl('B.FR:KW.', true)).toBe("AH AX U'");
    // the readings' rule since reference b66 (R-QAMATS-SHEWA, 1Sa 15:14 b'oznai): an unstressed unhinted qamats with no meteg
    // before a bare shewa and a plain letter is qatan, and the shewa is vocal; since reference qa1 (R-QAMATS-SHEWA-U, Isa 29:18)
    // gadol when the word ends in the shureq after the shewa'd letter, as B.FR:KW. does
    expect(syl('B.FR:KW.', false)).toBe('AH AX U');
    expect(syl('B.:/)FZ:NF92Y', false)).toBe("AX O AX AH'"); // no -u ending: qatan (golden b66-6 811 `JH O`)
  });
  it('35 marks the stress of an unaccented word', () => {
    expect(syl('D.A35(AT', true)).toBe("AH' AH");
  });
  it('a qatan hint ]+ still reads O (prayer texts put the hints before the vowel: Z]+FK]-:R"35NW. zokh-rei-nu)', () => {
    expect(syl('K.F]+L', true)).toBe("O'");
    expect(syl('Z]+FK]-:R"35NW.', true)).toBe("O EY' U");
  });
  it('an accented word keeps its accent stress, but its qamats is gadol (Y"XFL:C74W.N: four syllables in the music)', () => {
    expect(syl('Y"XFL:C74W.N', true)).toBe("EY AH AX U'");
  });
});
