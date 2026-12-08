// Reference b56 (tt-handoff/shots/b56/README.txt, SHA256SUMS verified): the status bar after a tab's first word is selected,
// read off b56-*-status.png, staff-end/e56-*-status.png and 4-num35_5-status.png (21 shots):
//   Num 36:11 w1 (Mattot+Masei Maftir): "GERESH" in Spiro, Chabad, Common Melody, Avery/Binder, Weisberg, J.Jacobson,
//     N.Schwartz; "GEREISH" in Sephardic - Moses Gaster(Spanish-Portuguese) (its encoding's name).
//   Exo 40:34 w1 (P'kudei Maftir): "MERCHA" in Common, Avery/Binder, Weisberg, Spiro, J.Jacobson, Chabad, Rosowsky;
//     "MA'ARICH" in Sephardic - Yerushalmi.
//   Num 35:5 w1 (Shishi, Common Melody, clicked on the staff): "GERSHAYIM".
import { status, named } from '../helpers/status';

const T = (n: string) => named('Torah', n);
const NUM = ['Ashkenazic - Spiro', 'Ashkenazic - Chabad', 'Ashkenazic - Common Melody', 'Ashkenazic - Avery/Binder', 'Ashkenazic - Weisberg',
  'Ashkenazic - J.Jacobson', 'Ashkenazic - N.Schwartz'];
const EXO = ['Ashkenazic - Common Melody', 'Ashkenazic - Avery/Binder', 'Ashkenazic - Weisberg', 'Ashkenazic - Spiro', 'Ashkenazic - J.Jacobson',
  'Ashkenazic - Chabad', 'Ashkenazic - Rosowsky'];
describe('b56: the status bar on the Maftir tabs\' first words and Num 35:5 w1', () => {
  for (const s of NUM) it(`Num 36:11 w1, ${s}: GERESH`, () => expect(status('num', 36, 11, 1, T(s))).toBe('(NUM 36:11)  Trope: GERESH'));
  it('Num 36:11 w1, Sephardic - Moses Gaster(Spanish-Portuguese): GEREISH', () =>
    expect(status('num', 36, 11, 1, T('Sephardic - Moses Gaster(Spanish-Portuguese)'))).toBe('(NUM 36:11)  Trope: GEREISH'));
  for (const s of EXO) it(`Exo 40:34 w1, ${s}: MERCHA`, () => expect(status('exo', 40, 34, 1, T(s))).toBe('(EXO 40:34)  Trope: MERCHA'));
  it("Exo 40:34 w1, Sephardic - Yerushalmi: MA'ARICH", () =>
    expect(status('exo', 40, 34, 1, T('Sephardic - Yerushalmi'))).toBe("(EXO 40:34)  Trope: MA'ARICH"));
  it('Num 35:5 w1, Common Melody: GERSHAYIM', () =>
    expect(status('num', 35, 5, 1, T('Ashkenazic - Common Melody'))).toBe('(NUM 35:5)  Trope: GERSHAYIM'));
  it('positive control: the styles exist; w2 is not w1', () => {
    for (const s of [...NUM, ...EXO]) expect(T(s).name.trim()).toBe(s);
    expect(status('num', 36, 11, 2, T('Ashkenazic - Spiro'))).not.toBe('(NUM 36:11)  Trope: GERESH');
  });
});
