// Reference b54 (tt-handoff/shots/b54/README.txt, SHA256SUMS verified): Noach, Haftarah "Sephardim and Chabad" (Isa 54:1–10),
// a fresh launch per style; the status bar after clicking 54:1 w1 (b54-noach-<style>-status.png). The five Ashkenazic
// styles read "(ISA 54:1)  Trope: MERCHA"; Sephardic - Syrian - Halab (Aleppo) reads "(ISA 54:1)  Trope: MA'ARIKH" (the
// style's ENCODING tradition names the trope, as in Tehillim's Sephardic - Syrian).
import { status, named } from '../helpers/status';

const H = (n: string) => named('Haftarah', n);
describe('b54: the status bar on Isa 54:1 w1 in six Haftarah styles', () => {
  for (const s of ['Ashkenazic - Binder', 'Ashkenazic - Weisberg', 'Ashkenazic - Spiro', 'Ashkenazic - Chabad', 'Ashkenazic - Eliot Vogel']) {
    it(`${s}: MERCHA`, () => expect(status('isa', 54, 1, 1, H(s))).toBe('(ISA 54:1)  Trope: MERCHA'));
  }
  it("Sephardic - Syrian - Halab (Aleppo): MA'ARIKH", () =>
    expect(status('isa', 54, 1, 1, H('Sephardic - Syrian - Halab (Aleppo)'))).toBe("(ISA 54:1)  Trope: MA'ARIKH"));
  it('positive control: the styles exist; w2 is not w1', () => {
    expect(H('Ashkenazic - Eliot Vogel').name).toBe('Ashkenazic - Eliot Vogel');
    expect(status('isa', 54, 1, 2, H('Ashkenazic - Binder'))).not.toBe('(ISA 54:1)  Trope: MERCHA');
  });
});
