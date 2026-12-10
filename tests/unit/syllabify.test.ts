import fs from 'node:fs'; import path from 'node:path';
import { tokenizeWord } from '../../src/core/notation/tokenize';
import { analyzeWord, syllabifyWord, sig, NAME_SPELLINGS, type SylCtx } from '../../src/core/syllables/syllabify';

const syl = (w: string, ctx: SylCtx = { lastWordOfVerse: false }) => syllabifyWord(tokenizeWord(w), ctx);
const last = { lastWordOfVerse: true };

// Step 1. The live HebChar capture (sibling feasibility:docs/evidence/hebchar-syllabicate-capture.txt,
// DECODED block). The 15 captured words are Deut 33:1–2 in order (`W:/ZO74)T HA/B.:RFKF81H ):A$E63R
// B."RA71K: MO$E91H )I71Y$ HF/):ELOHI73YM )ET-B.:N"74Y YI&:RF)"92L LI/P:N"73Y MOWT/O75W00 WA/Y.O)MA81R
// Y:HWF62H MI/S.IYNA71Y B.F)03 W:/ZFRA70X`). Each `=== WORD len=N ===` holds the whole word, prefix
// included, as chars 0..N; the dump never shows i=0 (capture caveat), so char 0 — the prefix W:/ HA/
// LI/ WA/ MI/, or the stem's first letter — is skipped here. Y:HWFH has no records at all (it takes
// the IsNameOfHashem path; tested below). W:/ZFRAX was cut off after i=1.
// Each expected string lists chars 1..N as `*` (StartOfSyllable) + Cons + Vowel + <VowelSound>.
const CAPTURE: Array<[string, string]> = [
  ['W:/ZO74)T', '*ZO<O> ) T'],
  ['HA/B.:RFKF81H', '*B:<AX> *RF<AH> *KF<AH> H'],
  ['):A$E63R', '*$E<EH> R'],
  ['B."RA71K:', '*RA<AH> K:'],
  ['MO$E91H', '*$E<EH> H'],
  [')I71Y$', 'Y $'],
  ['HF/):ELOHI73YM', '*):E<E1> *LO<O> *HI<IY> Y M'],
  [')ET-B.:N"74Y', 'T *B:<AX> *N"<EY> Y'],
  ['YI&:RF)"92L', '&: *RF<AH> *)"<EY> L'],
  ['LI/P:N"73Y', 'P: *N"<EY> Y'],
  ['MOWT/O75W00', 'W *TO<O> W'],
  ['WA/Y.O)MA81R', '*YO<O> ) *MA<AH> R'],
  ['MI/S.IYNA71Y', '*SI<IY> Y *NA<AH> Y'],
  ['B.F)03', ')'],
  ['W:/ZFRA70X', '*ZF<AH>'],
];
const dumpChars = (w: string) => {
  const toks = tokenizeWord(w);
  const { chars } = analyzeWord(toks);
  const starts = new Set(syllabifyWord(toks).map((s) => s.letters[0]));
  return chars.map((c) => `${starts.has(c.tok) ? '*' : ''}${c.ch}${c.vowel}${c.sound ? `<${c.sound}>` : ''}`);
};
describe('HebChar capture (Deut 33:1–2, chars 1..N)', () => {
  for (const [w, want] of CAPTURE) {
    it(w, () => {
      const got = dumpChars(w).slice(1);
      const n = want.split(' ').length;
      expect(got.slice(0, n).join(' ')).toBe(want);
    });
  }
  it('Y:HWF62H (no capture records: IsNameOfHashem) reads Adonai', () => expect(sig(syl('Y:HWF62H'))).toBe("A1 O AH'"));
  it('the capture syllable shapes', () => {
    expect(sig(syl('ZO)T'))).toBe('O');
    expect(sig(syl('B.:RFKFH'))).toBe('AX AH AH');
    expect(sig(syl('RAK:'))).toBe('AH');
    expect(sig(syl('):ELOHIYM'))).toBe('E1 O IY');
    expect(sig(syl('Y.O)MAR'))).toBe('O AH');
    expect(sig(syl('S.IYNAY'))).toBe('IY AH');
    expect(sig(syl('$ER'))).toBe('EH');
    expect(sig(syl('$EH'))).toBe('EH');
  });
});

// Step 2. Hand-labelled golden fixture (tests/fixtures/golden/gen1-1-5.json): every word of Gen 1:1–1:5.
type FMark = { kind: string; vowel?: string; stressed?: boolean; verse?: number; word?: number; syl?: number };
const fx = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/golden/gen1-1-5.json'), 'utf8')) as
  { verses: Array<{ verse: number; words: string[] }>; marks: FMark[] };
describe('golden Gen 1:1–1:5 (118 syllables)', () => {
  const want = new Map<string, Array<{ vowel: string; stressed: boolean }>>();
  for (const m of fx.marks) {
    if (m.kind !== 'note') continue;
    const k = `${m.verse}:${m.word}`;
    if (!want.has(k)) want.set(k, []);
    const ws = want.get(k)!;
    if (ws.length === m.syl) ws.push({ vowel: m.vowel!, stressed: !!m.stressed });
    else expect(ws.length, `fixture mark order at ${k}`).toBe(m.syl! + 1);
  }
  it('the fixture holds 118 syllables', () => expect([...want.values()].reduce((a, s) => a + s.length, 0)).toBe(118));
  for (const v of fx.verses) {
    const lastWord = v.words.map((w) => tokenizeWord(w).some((t) => t.t === 'letter')).lastIndexOf(true);
    v.words.forEach((w, i) => {
      it(`1:${v.verse} word ${i} ${w}`, () => {
        const got = syl(w, { lastWordOfVerse: i === lastWord });
        const exp = want.get(`${v.verse}:${i}`) ?? [];
        expect(got.length).toBe(exp.length);
        expect(got.map((s) => s.vowel)).toEqual(exp.map((s) => s.vowel));
        expect(got.findIndex((s) => s.stressed)).toBe(exp.findIndex((s) => s.stressed));
        expect(sig(got)).toBe(exp.map((s) => s.vowel + (s.stressed ? "'" : '')).join(' '));
      });
    });
  }
  it('B.:]5/R")$I73YT = AX|EY|IY*', () => expect(sig(syl('B.:]5/R")$I73YT'))).toBe("AX EY IY'"));
  it('HF75Y:TF71H: shewa after meteg-qamats is vocal', () => expect(sig(syl('HF75Y:TF71H'))).toBe("AH AX AH'"));
  it('WA75/Y:HIY-)O75WR00: silent shewa after patach; one unit', () =>
    expect(sig(syl('WA75/Y:HIY-)O75WR00', last))).toBe("AH IY O'"));
  it('W:/R74W.XA: furtive patach', () => expect(syl('W:/R74W.XA').map((s) => s.kind)).toEqual(['shewa', 'full', 'furtive']));
  it('MI/K.FL-M:LA)K:T./O80W: qamats qatan', () => expect(sig(syl('MI/K.FL-M:LA)K:T./O80W'))).toBe("IY O AX AH O'"));
  it('LF92Y:LFH: shewa after the stressed vowel is silent', () => expect(sig(syl('LF92Y:LFH'))).toBe("AH' AH"));
  it('WA/Y.IQ:RF63): silent shewa after hiriq', () => expect(sig(syl('WA/Y.IQ:RF63)'))).toBe("AH IY AH'"));
  it('(AL-P.:N"74Y: shewa at a maqaf sub-word start is vocal', () => expect(sig(syl('(AL-P.:N"74Y'))).toBe("AH AX EY'"));
  it('W./B"71YN: the conjunction shureq is a syllable', () => expect(sig(syl('W./B"71YN'))).toBe("U EY'"));
  it('TO33HW.03: double pashta stresses the first sign', () => expect(sig(syl('TO33HW.03'))).toBe("O' U"));
});

describe('vowel rules beyond 1:1–1:5 (golden Gen 1:6–6:8)', () => {
  it('W5 dagesh forte after a vowel: HA/M.:)ORO73T (1:16)', () => expect(sig(syl('HA/M.:)ORO73T'))).toBe("AH AX O O'"));
  it('W7 tsere/holam + meteg are long: T."75L:DI74Y (3:16), YO75D:("73Y (3:5)', () => {
    expect(sig(syl('T."75L:DI74Y'))).toBe("EY AX IY'");
    expect(sig(syl('YO75D:("73Y'))).toBe("O AX EY'");
  });
  it('W7 holam-vav without meteg is long: TOWL:DO94WT (2:4)', () => expect(sig(syl('TOWL:DO94WT'))).toBe("O AX O'"));
  it('W7 patach/hiriq + meteg stay short: T.A75D:$"70) (1:11), YI75H:YE73H (1:29)', () => {
    expect(sig(syl('T.A75D:$"70)'))).toBe("AH EY'");
    expect(sig(syl('YI75H:YE73H'))).toBe("IY EH'");
  });
  it('W7 the conjunction W./ is short: W./L:/MIQ:W"71H (1:10)', () => expect(sig(syl('W./L:/MIQ:W"71H'))).toBe("U IY EY'"));
  it('W7 a stem shureq is long: $75W.B/:KF03 (3:19)', () => expect(sig(syl('$75W.B/:KF03'))).toBe("U AX AH'"));
  it('W skips quiescent aleph: M:LA)K:T./O73W (2:2), T.O75)K:AL/E80N.FH (3:17)', () => {
    expect(sig(syl('M:LA)K:T./O73W'))).toBe("AX AH O'");
    expect(sig(syl('T.O75)K:AL/E80N.FH'))).toBe("O AX EH' AH");
  });
  it('H1 hint ]+ makes a shewa vocal: W.95/L:]+/HAB:D.I80YL]N (1:18)', () => expect(sig(syl('W.95/L:]+/HAB:D.I80YL]N'))).toBe("U AX AH IY'"));
  it('H1 hint ]- makes a shewa silent: )FKF75L:]-T.F00 (3:11)', () => expect(sig(syl(')FKF75L:]-T.F00', last))).toBe("AH AH' AH"));
  it('H2 hint ]+ after F is qamats qatan: YIM:$F]+L-B./F75K:00 (3:16)', () => expect(sig(syl('YIM:$F]+L-B./F75K:00', last))).toBe("IY O AH'"));
  it('Q2 qamats before a quiescent aleph or a shureq onset is gadol: QF74RF) (1:5), )FR70W.R (3:14)', () => {
    expect(sig(syl('QF74RF)'))).toBe("AH' AH");
    expect(sig(syl(')FR70W.R'))).toBe("AH U'");
  });
  it('Q2h qamats before a quiescent H inside a word is gadol: B.EN-P.:DFHC75W.R00 (Num 10:23, golden b31-3a `D AH H`)', () =>
    expect(sig(syl('B.EN-P.:DFHC75W.R00', last))).toBe("EH AX AH U'"));
  it('V3 chatef under a non-guttural reads AX: W.75/Z:AHA91B (2:12)', () => expect(sig(syl('W.75/Z:AHA91B'))).toBe("U AX AH'"));
  it('N1 divine name after a vowelled prefix: LA75/YHWF75H00 (4:3)', () => expect(sig(syl('LA75/YHWF75H00', last))).toBe("A1 O AH'"));
  it('N1 Y:HOWF63H with holam (3:14)', () => expect(sig(syl('Y:HOWF63H'))).toBe("A1 O AH'"));
  it('(R-SYL N1, verified tt-z46: tests/corpus/rsyl-verified.test.ts) Y:HWIH reads Elohim', () => expect(sig(syl('Y:HWI71H'))).toBe("E1 O IY'"));
  // R-NAME-ELOHIM-PREFIX (golden b36-3 Ps 68:21 `V AX | L EY | E1 | L O | H 'IY M`): before an Elohim-read name the prefix
  // keeps its own vowel and the silent yod carries E1; before Adonai the prefix vowel is still the name's A1 (LA/ above)
  it('R-NAME-ELOHIM-PREFIX: W:/L"/YHWI71H keeps the tsere, the yod sings E1 (Ps 68:21)', () => expect(sig(syl('W:/L"/YHWI71H'))).toBe("AX EY E1 O IY'"));
  // R-NAME-SHUREQ-PREFIX (golden b65b-2 / ps-book1 Ps 26:1 `U B A1<0>` in one mark): a shureq conjunction right before the
  // prefix that carries the name's A1 holds that prefix in its own syllable; the counter-case is a shureq ending the word
  // before (m506-book4 Ps 98:4 HFRI79Y(W. LA/YHWFH `U | L A1`), which is another word
  it('R-NAME-SHUREQ-PREFIX: W./BA/YHWF71H is three syllables, the U holding the prefix bet (Ps 26:1)', () => {
    const s = syl('W./BA/YHWF71H');
    expect(sig(s)).toBe("U O AH'");
    expect(s.map((x) => x.letters)).toEqual([[0, 4], [5, 5], [6, 7]]); // W. / B A / Y, then H, then W F H
  });
  it('R-NAME-SHUREQ-PREFIX red: a vav with a patach (WA/YHWFH) or with a shewa keeps the prefix syllable', () => {
    expect(sig(syl('WA/YHWF71H'))).toBe("A1 O AH'");
    expect(sig(syl('W:/BA/YHWF71H'))).toBe("AX A1 O AH'");
  });
  it('N1 the spelling table holds every corpus form', () => expect(Object.keys(NAME_SPELLINGS)).toContain('LA/YHWFH'));
});

describe('structure', () => {
  it('letters: token ranges cover the word; shureq takes its onset', () => {
    const toks = tokenizeWord('TO33HW.03');
    expect(syllabifyWord(toks).map((s) => s.letters)).toEqual([[0, 0], [1, 2]]);
  });
  it('maqaf sub-words and morphemes are recorded', () => {
    const s = syl(')ET-HF/)O73WR');
    expect(s.map((x) => [x.subword, x.morpheme])).toEqual([[0, 0], [1, 1], [1, 2]]);
  });
  it('(R-SYL K1, verified tt-z46: tests/corpus/rsyl-verified.test.ts) a ketiv word is not read', () => expect(syl('*Y:HIY')).toEqual([]));
  it('(R-SYL C1, verified tt-z46: tests/corpus/rsyl-verified.test.ts) the carried hiriq of Jerusalem is its own syllable', () =>
    expect(sig(syl('Y:RW.$FLA61_IM'))).toBe("AX U AH AH' IY"));
  it('a paragraph marker has no syllables', () => expect(syl('P?')).toEqual([]));
});
