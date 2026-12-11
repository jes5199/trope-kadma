import { tokenizeWord } from '../../src/core/notation/tokenize';
import { syllabifyWord, sig } from '../../src/core/syllables/syllabify';

const s = (w: string, lastWordOfVerse = false) => sig(syllabifyWord(tokenizeWord(w), { lastWordOfVerse }));
const accentOf = (w: string) => syllabifyWord(tokenizeWord(w), { lastWordOfVerse: false }).find((x) => x.stressed)?.accent;

describe('stress (golden Gen 1–6 examples)', () => {
  it('S1 the accent letter: mileil HA/$.FMA73YIM, milra B.:]5/R")$I73YT', () => {
    expect(s('HA/$.FMA73YIM')).toBe("AH AH AH' IY");
    expect(s('B.:]5/R")$I73YT')).toBe("AX EY IY'");
    expect(accentOf('HA/$.FMA73YIM')).toBe('73');
  });
  it('S1 an accent on a coda letter stresses its syllable: )O92WR', () => expect(s(')O92WR')).toBe("O'"));
  it('S2 postpositive with no companion → last vowel: LF/)OWR03, HA/&.FDEH03 (2:19), L/FHEM03', () => {
    expect(s('LF/)OWR03')).toBe("AH O'");
    expect(s('HA/&.FDEH03')).toBe("AH AH EH'");
    expect(s('L/FHEM03')).toBe("AH EH'");
  });
  it('S2 postpositive with a companion: 33+03 (TO33HW.03), 31+01, 24+04, 82+02', () => {
    expect(s('TO33HW.03')).toBe("O' U");
    expect(s(')ET-HF75/RFQI31Y(A01')).toBe("EH AH AH IY' AH");
    expect(s('WA/Y.I24YCER04')).toBe("AH IY' EH");
    expect(s('K.I75Y-?$FMA82(:T.F02]3')).toBe("IY AH AH' AH");
  });
  it('S2 prepositive with no companion → its own (first) letter: 14D.E$E) (1:12), 10LF/M.FH (4:6)', () => {
    expect(s('14D.E$E)')).toBe("EH' EH");
    expect(s('10LF/M.FH')).toBe("AH' AH");
  });
  // R-DECHI-SHEWA-OWN (E8): a dechi with no companion on a letter with a shewa (no vowel of its own) does not stress the
  // next vowel; the word keeps its last-vowel stress. Golden ps-book5 Ps 118:16 13Y:HWFH `AL A1 | D O<326> | N 'AH<652>Y`
  // (marks 4729-4731). The data's only such word. Not the telisha gedola (E7, Eze 36:4 14Y:HWIH: its first syllable alone).
  it('R-DECHI-SHEWA-OWN: a dechi on a shewa letter, no companion → last vowel: 13Y:HWFH (Ps 118:16)', () => {
    expect(s('13Y:HWFH')).toBe("A1 O AH'");
    expect(s('14Y:HWIH')).toBe('E1');
    expect(s('13LA/M:]NAC."XA')).toBe("AH' EY AH");
  });
  it('S2 prepositive with companion 44: 14HF/)F44REC (1:30)', () => expect(s('14HF/)F44REC')).toBe("AH AH' EH"));
  it('S3 75 is a meteg except the verse-final silluq', () => {
    expect(s('WA75/Y:HIY-)O75WR00', true)).toBe("AH IY O'");
    expect(s('HF/)F75REC00', true)).toBe("AH AH' EH");
    expect(s('HF75Y:TF71H')).toBe("AH AX AH'");
  });
  it('S3 the silluq is found from 00 even when the word is not flagged last', () => expect(s(')EXF75D00')).toBe("EH AH'"));
  it('S4 munach before zakef on one word is secondary: W./L:/MO74W(:ADI80YM', () => expect(s('W./L:/MO74W(:ADI80YM')).toBe("U O A1 IY'"));
  it('S4 the secondary munach lengthens like a meteg: WA/Y."74D:(80W. (3:7)', () => expect(s('WA/Y."74D:(80W.?]N')).toBe("AH EY AX U'"));
  it('S5 an accent on a shureq onset stresses the shureq: W:/HFY70W., T.:$74W.QFT/O80W', () => {
    expect(s('W:/HFY70W.')).toBe("AX AH U'");
    expect(s('T.:$74W.QFT/O80W')).toBe("AX U AH O'");
  });
  it('maqaf: an unaccented sub-word is unstressed: K.IY-+O92WB', () => expect(s('K.IY-+O92WB')).toBe("IY O'"));
  it('(R-SYL S2b, verified tt-z46: tests/corpus/rsyl-verified.test.ts) 82 with no 02 (Psalms) is an accent', () => expect(s(')FMA82R')).toBe("AH AH'"));
  it('(R-SYL S3, verified tt-z46: tests/corpus/rsyl-verified.test.ts) a verse-final 95 with no 75 is the silluq: HA/Y.O95WM00 (gen 41:9)', () => expect(s('HA/Y.O95WM00')).toBe("AH O'"));
});
