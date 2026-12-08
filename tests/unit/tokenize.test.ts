import { tokenizeWord, type Token } from '../../src/core/notation/tokenize';

const letter = (toks: Token[], ch: string, nth = 0) =>
  toks.filter((x) => x.t === 'letter' && x.ch === ch)[nth] as Extract<Token, { t: 'letter' }>;
const acc = (code: string) => ({ kind: 'accent', code });

describe('plan Task 4 cases', () => {
  it('Gen1:1 word 2 B.FRF74)', () => {
    expect(tokenizeWord('B.FRF74)')).toEqual([
      { t: 'letter', ch: 'B', marks: [{ kind: 'dagesh', code: '.' }, { kind: 'vowel', code: 'F' }] },
      { t: 'letter', ch: 'R', marks: [{ kind: 'vowel', code: 'F' }, { kind: 'accent', code: '74' }] },
      { t: 'letter', ch: ')', marks: [] }]);
  });
  it('chatef vowels are one mark', () => {
    expect(tokenizeWord('):E')[0]).toEqual({ t: 'letter', ch: ')', marks: [{ kind: 'vowel', code: ':E' }] });
  });
  it('silluq and sof pasuq are separate accents (real last word incl. ?)', () => {
    const last = tokenizeWord('HF/)F75REC00?');
    expect(last.filter((x) => x.t === 'sep')).toHaveLength(1);
    expect(last.at(-1)).toEqual({ t: 'linebreak' });
    expect(letter(last, ')').marks).toEqual([{ kind: 'vowel', code: 'F' }, acc('75')]);
    expect(letter(last, 'C').marks).toEqual([acc('00')]);
  });
  it('prepositive accent at word start attaches to the following letter', () => {
    expect(tokenizeWord('13B')[0]).toEqual({ t: 'letter', ch: 'B', marks: [acc('13')] });
  });
  it(']5 is a bracket token, not accent 5x', () => {
    const toks = tokenizeWord('B.:]5/R');
    expect(toks).toContainEqual({ t: 'bracket', code: '5' });
    expect(JSON.stringify(toks)).not.toContain('"accent"');
  });
  it('unknown symbols become unknown tokens, never dropped', () => {
    expect(tokenizeWord('B%')).toContainEqual({ t: 'unknown', raw: '%' });
  });
});

describe('prepositive attachment is per maqaf sub-word (Task 3 ruling accentNotes.prepositive)', () => {
  it('word start with a following dagesh: accent first, then the letter own marks', () => {
    // psa 1:1 w11 `13XA+.F)I25YM`
    const t = tokenizeWord('13XA+.F)I25YM');
    expect(letter(t, 'X').marks).toEqual([acc('13'), { kind: 'vowel', code: 'A' }]);
    expect(letter(t, ')').marks).toEqual([{ kind: 'vowel', code: 'I' }, acc('25')]);
  });
  it('right after maqaf: attaches to the first consonant of the new sub-word, not the previous letter', () => {
    const t = tokenizeWord('K.FL-13HA/)FDF73M');
    expect(letter(t, 'L').marks).toEqual([]);
    expect(letter(t, 'H').marks).toEqual([acc('13'), { kind: 'vowel', code: 'A' }]);
  });
  it('after -? (line break inside a maqaf compound)', () => {
    const t = tokenizeWord('(AL-?14B.:N"Y');
    expect(t.map((x) => x.t)).toEqual(['letter', 'letter', 'maqaf', 'linebreak', 'letter', 'letter', 'letter']);
    expect(letter(t, 'L').marks).toEqual([]);
    expect(letter(t, 'B').marks).toEqual([acc('14'), { kind: 'dagesh', code: '.' }, { kind: 'vowel', code: ':' }]);
  });
  it('after * and ** (ketiv/qere start)', () => {
    expect(tokenizeWord('*10KI')).toEqual([{ t: 'kq', kind: 'ketiv' }, { t: 'letter', ch: 'K', marks: [acc('10'), { kind: 'vowel', code: 'I' }] }]);
    const q = tokenizeWord('**14WA/T.FBO44W)NFH]9'); // est 4:4 w2
    expect(q[0]).toEqual({ t: 'kq', kind: 'qere' });
    expect(letter(q, 'W').marks).toEqual([acc('14'), { kind: 'vowel', code: 'A' }]);
    expect(q.at(-1)).toEqual({ t: 'bracket', code: '9' });
  });
  it('after maqaf then * (ketiv inside a compound)', () => {
    const t = tokenizeWord('LO75)-*11(F&FH');
    expect(letter(t, ')').marks).toEqual([]);
    expect(letter(t, '(').marks).toEqual([acc('11'), { kind: 'vowel', code: 'F' }]);
  });
  it('across = (psa 8:7 `11=`): = does not end the prepositive context', () => {
    const t = tokenizeWord('11=T.AM:$IYL"81HW.');
    expect(t[0]).toEqual({ t: 'delim' });
    expect(letter(t, 'T').marks[0]).toEqual(acc('11'));
  });
  it('a run after a consonant in the same sub-word is postpositive/normal (attaches backward)', () => {
    const t = tokenizeWord('W:/HA75/N.A');
    expect(letter(t, 'H').marks).toEqual([{ kind: 'vowel', code: 'A' }, acc('75')]);
  });
  it('a trailing run with no consonant left in the sub-word is unknown, never dropped', () => {
    expect(tokenizeWord('B-73')).toEqual([{ t: 'letter', ch: 'B', marks: [] }, { t: 'maqaf' }, { t: 'unknown', raw: '73' }]);
  });
});

describe('brackets do not break mark attachment', () => {
  it('X]574: the 74 still belongs to X (est 1:6 w1)', () => {
    const t = tokenizeWord('X]574W.R05');
    expect(t[0]).toEqual({ t: 'letter', ch: 'X', marks: [acc('74')] });
    expect(t[1]).toEqual({ t: 'bracket', code: '5' });
    expect(letter(t, 'R').marks).toEqual([acc('05')]);
  });
  it('H]5A=L: the patach stays on H; in-word = is a delim (deu 32:6 w1)', () => {
    const t = tokenizeWord('H]5A=L:]-Y:HWFH03');
    expect(t.slice(0, 4)).toEqual([
      { t: 'letter', ch: 'H', marks: [{ kind: 'vowel', code: 'A' }] },
      { t: 'bracket', code: '5' },
      { t: 'delim' },
      { t: 'letter', ch: 'L', marks: [{ kind: 'vowel', code: ':' }] },
    ]);
    expect(t[4]).toEqual({ t: 'bracket', code: '-' });
    expect(letter(t, 'H', 2).marks).toEqual([acc('03')]);
  });
  it(']6 then vowel and accents stay on the preceding consonant (est 9:9 w11)', () => {
    const t = tokenizeWord('W]5AY:Z]6F75TF)00');
    expect(letter(t, 'W').marks).toEqual([{ kind: 'vowel', code: 'A' }]);
    expect(letter(t, 'Z').marks).toEqual([{ kind: 'vowel', code: 'F' }, acc('75')]);
  });
  it(']+ / ]- after shewa: bracket, the shewa stays a plain shewa', () => {
    const t = tokenizeWord('WA/Y.O94)M:]+RW.');
    expect(letter(t, 'M').marks).toEqual([{ kind: 'vowel', code: ':' }]);
    expect(t).toContainEqual({ t: 'bracket', code: '+' });
  });
  it(']N, ]3, ]L, ]q and lowercase codes are bracket tokens', () => {
    expect(tokenizeWord('L/O81W]N').at(-1)).toEqual({ t: 'bracket', code: 'N' });
    expect(tokenizeWord('**B.F)I73YM]a').at(-1)).toEqual({ t: 'bracket', code: 'a' });
    expect(tokenizeWord('MI/P.FNE75Y/KF00]3?!').slice(-3)).toEqual([{ t: 'bracket', code: '3' }, { t: 'linebreak' }, { t: 'colbreak' }]);
  });
  it('bracket codes made of digits never become accents (]4 after puncta 52)', () => {
    const t = tokenizeWord(')"52LF80Y52/W52]4?');
    expect(letter(t, ')').marks).toEqual([{ kind: 'vowel', code: '"' }, acc('52')]);
    expect(t.slice(-2)).toEqual([{ t: 'bracket', code: '4' }, { t: 'linebreak' }]);
  });
  it('a lone ] at word end is unknown', () => {
    expect(tokenizeWord('B]').at(-1)).toEqual({ t: 'unknown', raw: ']' });
  });
});

describe('digit runs', () => {
  it('04=05 splits into 04 and 05 on the same letter (1sa 12:3 w8)', () => {
    const t = tokenizeWord(')ET-$OWR04=05');
    expect(letter(t, 'R').marks).toEqual([acc('04'), acc('05')]);
    expect(t.at(-1)).toEqual({ t: 'delim' });
  });
  it('the 05 after = attaches to the same letter as the run before it', () => {
    const t = tokenizeWord('CIW./:KF74=05'); // the shewa after `/` is the vav's
    expect(letter(t, 'W').marks).toEqual([{ kind: 'dagesh', code: '.' }, { kind: 'vowel', code: ':' }]);
    expect(letter(t, 'K').marks).toEqual([{ kind: 'vowel', code: 'F' }, acc('74'), acc('05')]);
  });
  it('a 6-digit run splits left to right: 815253', () => {
    expect(tokenizeWord('B815253')[0]).toEqual({ t: 'letter', ch: 'B', marks: [acc('81'), acc('52'), acc('53')] });
  });
  it('an unmatched 2-digit code is unknown, odd leftovers are unknown', () => {
    expect(tokenizeWord('B99')).toEqual([{ t: 'letter', ch: 'B', marks: [] }, { t: 'unknown', raw: '99' }]);
    expect(tokenizeWord('B737')).toEqual([{ t: 'letter', ch: 'B', marks: [acc('73')] }, { t: 'unknown', raw: '7' }]);
  });
});

describe('other symbols', () => {
  it('_ is a carry mark: the following hiriq stays on the lamed (1ki 3:15 w6)', () => {
    const t = tokenizeWord('Y:RW.$FLA61_IM');
    expect(letter(t, 'L').marks).toEqual([{ kind: 'vowel', code: 'A' }, acc('61'), { kind: 'carry', code: '_' }, { kind: 'vowel', code: 'I' }]);
    expect(letter(t, 'M').marks).toEqual([]);
  });
  it('@ is a segstart token and does not end the prepositive context', () => {
    expect(tokenizeWord('@M"73T')[0]).toEqual({ t: 'segstart' });
    expect(tokenizeWord('@13M')).toEqual([{ t: 'segstart' }, { t: 'letter', ch: 'M', marks: [acc('13')] }]);
  });
  it('! is a colbreak token', () => {
    expect(tokenizeWord(')E$:K.O92L?!').slice(-2)).toEqual([{ t: 'linebreak' }, { t: 'colbreak' }]);
  });
  it(', is rafe (deu 5:17 w2)', () => {
    expect(tokenizeWord('T.,IR')[0]).toEqual({ t: 'letter', ch: 'T', marks: [{ kind: 'dagesh', code: '.' }, { kind: 'rafe', code: ',' }, { kind: 'vowel', code: 'I' }] });
  });
  it('# is the unpointed shin consonant', () => {
    expect(letter(tokenizeWord('YI&.F#KF73R'), '#')).toEqual({ t: 'letter', ch: '#', marks: [] });
  });
  it('a vowel with no consonant in its sub-word is unknown', () => {
    expect(tokenizeWord('B-A')).toEqual([{ t: 'letter', ch: 'B', marks: [] }, { t: 'maqaf' }, { t: 'unknown', raw: 'A' }]);
  });
  it('lowercase letters outside a bracket are unknown', () => {
    expect(tokenizeWord('Bq')).toEqual([{ t: 'letter', ch: 'B', marks: [] }, { t: 'unknown', raw: 'q' }]);
  });
});

describe('whole-word specials (Task 3 rulings.words)', () => {
  it('P and S are paragraph markers, not letters', () => {
    expect(tokenizeWord('P')).toEqual([{ t: 'para', kind: 'P' }]);
    expect(tokenizeWord('S')).toEqual([{ t: 'para', kind: 'S' }]);
    expect(tokenizeWord('P?')).toEqual([{ t: 'para', kind: 'P' }, { t: 'linebreak' }]);
  });
  it('standalone = is a gap word, =? keeps its line break', () => {
    expect(tokenizeWord('=')).toEqual([{ t: 'gap' }]);
    expect(tokenizeWord('=?')).toEqual([{ t: 'gap' }, { t: 'linebreak' }]);
  });
  it('N]8 is the inverted nun', () => {
    expect(tokenizeWord('N]8')).toEqual([{ t: 'invertedNun' }]);
  });
  it('a pointed P/S is a letter, not a paragraph marker', () => {
    expect(tokenizeWord('PE')[0]).toEqual({ t: 'letter', ch: 'P', marks: [{ kind: 'vowel', code: 'E' }] });
  });
});

describe('a blessing line\'s melody codes (T18A.TXT; tt-6jb)', () => {
  it('V01, V:04, Vl15 and V102 are accent marks on the letter before them, mid-word too', () => {
    expect(letter(tokenizeWord('B.F]-R:]+KW.V01'), 'W').marks).toContainEqual(acc('V01'));
    expect(letter(tokenizeWord('HAM.:BORFK:V:04'), 'K').marks).toEqual([{ kind: 'vowel', code: ':' }, acc('V:04')]);
    expect(letter(tokenizeWord('HF(OWLFMVl15'), 'M').marks).toEqual([acc('Vl15')]);
    expect(letter(tokenizeWord('):ELOH"YV13NW.'), 'Y').marks).toEqual([acc('V13')]);
    expect(letter(tokenizeWord('MFG"NV105'), 'N').marks).toEqual([acc('V105')]);
    expect(tokenizeWord('):ELOH"YV13NW.').some((t) => t.t === 'unknown')).toBe(false);
  });
  it('a V not followed by a code is still unknown', () => {
    expect(tokenizeWord('BV')).toContainEqual({ t: 'unknown', raw: 'V' });
  });
});
