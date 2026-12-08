// M3 gate 1: the lyric transliterator (R-LYR, bead tt-p6v: verified for Gen 1:1–2:3 by tests/corpus/staff-lyrics.test.ts). Boundaries are the syllabifier's.
import { translitWord, translitLyrics } from '../../src/core/staff/translit';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { syllabifyWord } from '../../src/core/syllables/syllabify';
import type { ReadingRow } from '../../src/core/readings';

const tl = (w: string, last = false) => translitWord(tokenizeWord(w), last).text;

describe('translitWord', () => {
  it('Gen 1:1 words (screenshot: B\' rei shit | ba ra | e lo him | eit | ha sha ma yim | v\' eit | ha a retz)', () => {
    expect(tl('B.:]5/R")$I73YT')).toEqual(["b'", 'rei', 'shit']);
    expect(tl('B.FRF74)')).toEqual(['ba', 'ra']);
    expect(tl('):ELOHI92YM')).toEqual(['e', 'lo', 'him']);
    expect(tl(')"71T')).toEqual(['eit']);
    expect(tl('HA/$.FMA73YIM')).toEqual(['ha', 'sha', 'ma', 'yim']);
    expect(tl('W:/)"71T')).toEqual(["v'", 'eit']);
    expect(tl('HF/)F75REC00', true)).toEqual(['ha', 'a', 'retz']);
  });
  it('syllables align one-to-one with syllabifyWord (the melody engine\'s syllables)', () => {
    for (const w of ['B.:]5/R")$I73YT', 'W:/R74W.XA', 'Y:RW.$FLA61_IM', 'LA/YHWFH', 'MO74W(:ADI80YM']) {
      const { syllables, text } = translitWord(tokenizeWord(w), false);
      expect(syllables, w).toEqual(syllabifyWord(tokenizeWord(w)));
      expect(text.length, w).toBe(syllables.length);
    }
  });
  it('shureq, furtive patach, holam male, carried hiriq, divine name', () => {
    expect(tl('TO33HW.03')).toEqual(['to', 'hu']);
    expect(tl('W:/R74W.XA')).toEqual(["v'", 'ru', 'ach']);
    expect(tl('MO74W(:ADI80YM')).toEqual(['mo', 'a', 'dim']);
    expect(tl('Y:RW.$FLA61_IM')).toEqual(["y'", 'ru', 'sha', 'la', 'im']);
    expect(tl('Y:HWFH')).toEqual(['a', 'do', 'nay']); // R-LYR-AY (reference b54/b55 shots: a-do-nay)
    expect(tl('LA/YHWFH')).toEqual(['la', 'do', 'nay']);
  });
  it('bare yod after patach/qamats: closing its syllable = -ay (R-LYR-AY); opening it (before a shureq) = y (golden v\'-ha-yu, 1:14)', () => {
    expect(tl('W:/HFYW.03')).toEqual(["v'", 'ha', 'yu']);
    expect(tl('L:/PFNF75Y')).toEqual(["l'", 'fa', 'nay']); // coda yod (R-LYR-AY: Lev 27:34 si-nay, reference b55)
  });
  it('final he: silent, except after qamats gadol where it is spelled h (observed y\'-tah, Gen 1:2)', () => {
    expect(tl('HF75Y:TF71H')).toEqual(['ha', "y'", 'tah']);
    expect(tl('TO33HW.03')).toEqual(['to', 'hu']); // no he at the end
    expect(tl('LF92Y:LFH')).toEqual(['lay', 'lah']); // the same rule, not a word list (unobserved: R-LYR)
  });
  it('dagesh: b/v k/ch p/f, a doubling dagesh is not doubled', () => {
    expect(tl('WA/Y.O)MER')).toEqual(['va', 'yo', 'mer']);
    expect(tl('K.IY')).toEqual(['ki']);
    expect(tl('L:/BAD.O')).toEqual(["l'", 'va', 'do']);
  });
});

describe('translitLyrics', () => {
  const row: ReadingRow = { idx: 0, book: 'gen', chapter: 1, verse: 1, alt_idx: null, alt_tag: null, length: 0,
    text: 'B.:]5/R")$I73YT B.FRF74) ):ELOHI92YM )"71T HA/$.FMA73YIM W:/)"71T HF/)F75REC00? ', xlat: '' };
  it('capitalises the verse\'s first syllable only; throws on a syllable that does not exist', () => {
    const f = translitLyrics([row]);
    expect([f(0, 0, 0), f(0, 0, 1), f(0, 1, 0), f(0, 6, 2)]).toEqual(["B'", 'rei', 'ba', 'retz']);
    expect(() => f(0, 0, 3)).toThrow(/no syllable/);
    expect(() => f(1, 0, 0)).toThrow(/no syllable/);
  });
});
