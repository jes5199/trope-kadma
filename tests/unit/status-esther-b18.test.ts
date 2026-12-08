// Reference b18 3 and b26 (tt-handoff/shots/b18/README.txt 3, b26/README.txt 1-2; the status crops, screen halves): Esther's
// special-melody notes and underlines under Jacobson and Spiro, and the fresh-launch status texts of b26. The b19 "(EST
// 11:1)" and Binder 1:1 note were an after-tutorial session state (b26 3): not modelled.
import { status, underlined, nWords, upTo, named, def } from '../helpers/status';

describe('b18 3, b26: Esther notes and underlines', () => {
  const J = named('Esther', 'Ashkenazic - Jacobson'), S = named('Esther', 'Ashkenazic - Spiro'), B = def('est');
  it('the styles (positive control)', () => {
    expect(B.name.trim()).toBe('Ashkenazic - Binder: No detours');
    expect([J, S].map((s) => !!s)).toEqual([true, true]);
  });
  for (const [n, st] of [['Jacobson', J], ['Spiro', S]] as const) {
    it(`${n}: Est 1:7 w4 the EICHAH note and TIPCHA; w4–w6 underlined`, () => {
      expect(status('est', 1, 7, 4, st)).toBe('(EST 1:7)  Trope: [Use EICHAH melody for this word.]  TIPCHA');
      expect(underlined('est', 1, 7, st)).toEqual([4, 5, 6]);
    });
    it(`${n}: Est 2:4 w11 the special-melody note alone (no ref, no trope); the whole verse underlined`, () => {
      expect(status('est', 2, 4, 11, st)).toBe('[A special melody is used for this verse.]');
      expect(underlined('est', 2, 4, st)).toEqual(upTo(1, nWords('est', 2, 4)));
    });
  }
  it('b26 1: Binder (fresh launch) 1:1 TIPCHA, 2:1 PASHTA, 10:2 MAPACH, no note', () => {
    expect([status('est', 1, 1, 1, B), status('est', 2, 1, 1, B), status('est', 10, 2, 1, B)])
      .toEqual(['(EST 1:1)  Trope: TIPCHA', '(EST 2:1)  Trope: PASHTA', '(EST 10:2)  Trope: MAPACH']);
  });
  it('b26 2: Jacobson 1:1 w1 TIPCHA, 1:22 w1 MAPACH; w11 and w15 the special-melody note; w11 to the end underlined', () => {
    expect([status('est', 1, 1, 1, J), status('est', 1, 22, 1, J)]).toEqual(['(EST 1:1)  Trope: TIPCHA', '(EST 1:22)  Trope: MAPACH']);
    expect([status('est', 1, 22, 11, J), status('est', 1, 22, 15, J)]).toEqual(['[A special melody is used for this verse.]', '[A special melody is used for this verse.]']);
    const n = nWords('est', 1, 22);
    expect(n).toBe(17);
    expect(underlined('est', 1, 22, J)).toEqual(upTo(11, n));
  });
});

