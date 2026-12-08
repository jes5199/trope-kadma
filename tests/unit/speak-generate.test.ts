// Task 10b: the speak-string generator, unit level. The whole-reading byte gate is tests/corpus/speak-golden.test.ts.
import { tokenizeVerse } from '../../src/core/notation/tokenize';
import { analyzeWord, syllabifyWord } from '../../src/core/syllables/syllabify';
import { speakString, speakReading, speakHeader, syllablePhonemes, CAPTURE_147, CAPTURE_207, TRAILER, type GlottalMode } from '../../src/core/speak/generate';
import { splitMarks, firstDiff } from '../../src/core/speak/golden';
import { readEvidence } from '../helpers/data';
import { commonMelody, gen } from '../helpers/melody';

const F207 = 'dectalk-speak-breisheet-rishon-207.txt', F147 = 'dectalk-speak-breisheet-rishon.txt';
const goldenLine = (f: string) => readEvidence(f).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop() as string;
/** The golden string cut before mark `n`, closed with the trailer (= what one speak() of marks 0…n−1 would be). */
const goldenUpTo = (f: string, n: number) => { const t = goldenLine(f); return t.slice(0, t.indexOf(`[:index mark ${n}]`)) + TRAILER; };

describe('header and trailer', () => {
  it('207 config: no voice block', () => expect(splitMarks(goldenLine(F207)).head).toBe(speakHeader(CAPTURE_207)));
  it('147 config: the [:name paul][:dv hs 105 gf 65] block', () => expect(splitMarks(goldenLine(F147)).head).toBe(speakHeader(CAPTURE_147)));
  it('the golden ends with the trailer after the last rest', () => expect(goldenLine(F207).endsWith(`[JH<978,>-]${TRAILER}`)).toBe(true));
});

describe('Gen 1:1 (25 marks) byte for byte', () => {
  it('207 config', () => {
    const d = firstDiff(speakString([gen(1, 1)], commonMelody(), CAPTURE_207), goldenUpTo(F207, 25));
    expect(d?.report ?? null).toBeNull();
  });
  it('147 config', () => {
    const d = firstDiff(speakString([gen(1, 1)], commonMelody(), CAPTURE_147), goldenUpTo(F147, 25));
    expect(d?.report ?? null).toBeNull();
  });
});

/** Onset / coda phoneme strings of every syllable of a word, `onset|coda` joined by spaces. */
const phon = (word: string, glottal: GlottalMode = 'written') => {
  const [tokens] = tokenizeVerse(word);
  const { chars } = analyzeWord(tokens);
  return syllabifyWord(tokens).map((s) => {
    const p = syllablePhonemes(chars, s.letters, glottal);
    return `${p.onset.join('')}|${s.vowel}|${p.coda.join('')}`;
  }).join(' ');
};

describe('letter rules (each seen in the golden; docs/M2-SPEAK.md)', () => {
  it('C1 begadkefat / dagesh: B. B, B V, K. K, K CZ, P. P, P F; dagesh doubles G D M N Q Y Z +; T. is "T" unpadded', () => {
    expect(phon('B.:/R")$IYT')).toBe('B |AX| R |EY|JH<10,> SH|IY|T ');
    expect(phon('W:/XO$EK:')).toBe('V |AX| CH|O| SH|EH|CZ');
    expect(phon('HA/M.FYIM')).toBe('H |AH| MM|AH| Y |IY|M ');
    expect(phon('MI/T.AXAT')).toBe('M |IY| T|AH| CH|AH|T ');
  });
  it('C2 tsadi is "T S ", with dagesh "TTSS"; zayin "ZZ " / "ZZ"', () => {
    expect(phon('HF/)FREC')).toBe('H |AH| AL|AH| R |EH|T S ');
    expect(phon('HA/Z.FHF75B')).toBe('H |AH| ZZ|AH| H |AH|V ');
  });
  it('G1 alef: onset JH<10,> (or nothing for ayin); coda alef JH<10,>, coda ayin nothing', () => {
    expect(phon('):ELOHIYM')).toBe('JH<10,>|E1| L |O| H |IY|M ');
    expect(phon('(AL')).toBe('|AH|L ');
    expect(phon('ZE80RA(')).toBe('ZZ |EH| R |AH|');
  });
  it('G2 AL<0,hz>: alef/ayin right after the previous vowel letter, same vowel class', () => {
    expect(phon('HF75/)FDF73M')).toBe('H |AH| AL|AH| D |AH|M ');
    expect(phon('M"/("DEN')).toBe('M |EY| AL|EY| D |EH|N ');
    expect(phon('M"/)FDF73M')).toBe('M |EY| JH<10,>|AH| D |AH|M '); // EY → AH: not the same
  });
  it('G2 the two captures disagree: qamats~holam (207, written) vs qamats~patach~chatef-patach (147, sound)', () => {
    expect(phon('HF/)OWR', 'written')).toBe('H |AH| AL|O|R ');
    expect(phon('HF/)OWR', 'sound')).toBe('H |AH| JH<10,>|O|R ');
    expect(phon('HF/):ADFMFH', 'written')).toBe('H |AH| JH<10,>|A1| D |AH| M |AH|');
    expect(phon('HF/):ADFMFH', 'sound')).toBe('H |AH| AL|A1| D |AH| M |AH|');
    expect(phon('RF(AT', 'written')).toBe('R |AH| |AH|T ');
    expect(phon('RF(AT', 'sound')).toBe('R |AH| AL|AH|T ');
  });
  it('M1–M3 maters: final H silent, mappiq H. HHHHAL, OW, yod after IY/EY; -FYW drops the yod, -IYW keeps it', () => {
    expect(phon('HF75Y:TF71H')).toBe('H |AH| Y |AX| T |AH|');
    expect(phon('L:/MIYN/F80H.')).toBe('L |AX| M |IY| N |AH|HHHHAL');
    expect(phon('P.FNFY/W')).toBe('P |AH| N |AH|V ');
    expect(phon(')FBIY/W')).toBe('JH<10,>|AH| V |IY|Y V ');
    expect(phon('HIW)')).toBe('H |IY|JH<10,>');
  });
  it('F1 furtive patach: the vowel before its guttural (RW.XA → … |AH|CH)', () => expect(phon('W:/RW.XA')).toBe('V |AX| R |U| |AH|CH'));
  it('N1 the divine name read Adonai: AL A1 | D O | N AH Y; after a vowelled prefix the yod is silent', () => {
    expect(phon('Y:HWFH')).toBe('AL|A1| D |O| N |AH|Y ');
    expect(phon('LA/YHWFH')).toBe('L |A1| D |O| N |AH|Y ');
  });
});

describe('mark map', () => {
  it('mark N is event N; melisma marks share a syllable; rests carry their word', () => {
    const s = speakReading([{ rows: [gen(1, 1)] }], commonMelody(), CAPTURE_207);
    expect(s.marks).toHaveLength(25);
    expect(splitMarks(s.text).marks).toHaveLength(25);
    expect(s.marks.slice(0, 5)).toEqual([
      { mark: 0, kind: 'note', verse: { book: 'gen', chapter: 1, verse: 1 }, word: 0, syl: 0, first: true, last: true },
      { mark: 1, kind: 'note', verse: { book: 'gen', chapter: 1, verse: 1 }, word: 0, syl: 1, first: true, last: true },
      { mark: 2, kind: 'note', verse: { book: 'gen', chapter: 1, verse: 1 }, word: 0, syl: 2, first: true, last: false },
      { mark: 3, kind: 'note', verse: { book: 'gen', chapter: 1, verse: 1 }, word: 0, syl: 2, first: false, last: true },
      { mark: 4, kind: 'rest', verse: { book: 'gen', chapter: 1, verse: 1 }, afterWord: 0 },
    ]);
  });
  it('parts continue the numbering in one call (one header, one trailer)', () => {
    const s = speakReading([{ rows: [gen(1, 1)] }, { rows: [gen(1, 2)] }], commonMelody(), CAPTURE_207);
    expect(s.marks).toHaveLength(77);
    expect(s.text.split('[:phon arpa on]')).toHaveLength(2);
    expect(s.text.indexOf(TRAILER)).toBe(s.text.length - TRAILER.length);
    expect(s.marks[25]).toMatchObject({ mark: 25, verse: { chapter: 1, verse: 2 }, word: 0, syl: 0 });
  });
});

describe('firstDiff', () => {
  it('null on identical input; else the first differing mark with context', () => {
    const t = goldenUpTo(F207, 25);
    expect(firstDiff(t, t)).toBeNull();
    const d = firstDiff(t.replace('[SH<0,233>', '[S <0,233>'), t);
    expect(d?.mark).toBe(2);
    expect(d?.report).toContain('≠ 2');
    expect(d?.report).toContain('golden "[:index mark 2][SH<0,233>');
  });
  it('reports a header difference as "header"', () => expect(firstDiff(goldenUpTo(F147, 3), goldenUpTo(F207, 3))?.mark).toBe('header'));
});
