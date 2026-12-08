// Reference b36 5 (tt-handoff/shots/b36/README.txt 5; ps35-14-w1..w6-status.png, SHA256SUMS verified), the default Tehillim
// style: Ps 35:14 stepped word by word with Left from 35:1 w1. w4 K.A/):ABEL-11)"81M carries a mugrash (11) and a revia
// (81) on its alef, written without the `=` the data puts there in its 120 other such words: the original names it
// MUNACH (R-MUGRASH-LETTER, core/notation/tokenize.ts mugrashLetter), and sings it so (golden ps-book1 35:14).
// The README's spacing is the crop's rendering; the strings use the status bar's own format (status-b30.test.ts).
import { status } from '../helpers/status';

describe('b36 5: the status bar on Ps 35:14', () => {
  const NAMES = ['MUNACH', 'DECHI', 'ATNACH', 'MUNACH', 'MERCHA', 'SILLUQ'];
  NAMES.forEach((n, k) => {
    it(`w${k + 1}: ${n}`, () => expect(status('psa', 35, 14, k + 1)).toBe(`(PSA 35:14)  Trope: ${n}`));
  });
  it('control: a mugrash on its revia\'s letter WITH the `=` (Ps 49:20 w4 (AD-11=N"81CAX) stays REVIA MUGRASH', () => {
    expect(status('psa', 49, 20, 4)).toBe('(PSA 49:20)  Trope: REVIA MUGRASH');
  });
});
