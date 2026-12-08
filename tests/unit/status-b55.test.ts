// Reference b55 (tt-handoff/shots/b55/README.txt, SHA256SUMS verified): B'har+B'chukotai, the Maftir tab (Lev 27:32–34), a
// fresh launch per style; the status bar after clicking 27:32 w1 (b55-lev27-<style>-status.png). The six Ashkenazic
// Torah styles read "(LEV 27:32)  Trope: MAPACH"; Sephardic - Syrian - Halab (Aleppo) reads "(LEV 27:32)  Trope:
// SHOFAR M'HUPAKH" (the SEPHARDIC encoding's name, as b54's MA'ARIKH).
import { status, named } from '../helpers/status';

const T = (n: string) => named('Torah', n);
const ASHK = ['Ashkenazic - Binder Mod 2', 'Ashkenazic - Weisberg', 'Ashkenazic - Spiro', 'Ashkenazic - J.Jacobson', 'Ashkenazic - Chabad', 'Ashkenazic - Landau'];
describe('b55: the status bar on Lev 27:32 w1 in seven Torah styles', () => {
  for (const s of ASHK) it(`${s}: MAPACH`, () => expect(status('lev', 27, 32, 1, T(s))).toBe('(LEV 27:32)  Trope: MAPACH'));
  it("Sephardic - Syrian - Halab (Aleppo): SHOFAR M'HUPAKH", () =>
    expect(status('lev', 27, 32, 1, T('Sephardic - Syrian - Halab (Aleppo)'))).toBe("(LEV 27:32)  Trope: SHOFAR M'HUPAKH"));
  it('positive control: the styles exist; w2 is not w1', () => {
    for (const s of ASHK) expect(T(s).name.trim()).toBe(s);
    expect(status('lev', 27, 32, 2, T('Ashkenazic - Landau'))).not.toBe('(LEV 27:32)  Trope: MAPACH');
  });
});
