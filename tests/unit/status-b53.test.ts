// Reference b53 item 5d (tt-handoff/shots/b53/README.txt, SHA256SUMS verified), Tehillim by Chapter > Chapter 119, the default
// Tehillim style (Sephardic - Syrian), the status bar of a selected word (cited facts; no speech capture):
//   119:61  w4 11T.O71WRF]-T/:KF81  "(PSA 119:61) Trope: MUNACH with REVIA GADOL"   (5d-ps119_61w4-sel-status.png)
//   119:109 w4 11W:/TO71WRF]-T/:KF81 "(PSA 119:109) Trope: MERCHA with REVIA MUGRASH" (5d-ps119_109w4-sel-status.png)
// R-MUGRASH-LETTER widened (core/notation/tokenize.ts mugrashLetter): 11 and 71 on one letter, with no `=`, read as a
// MUNACH, as 11 and 81 do (b36 5, b51 1). 119:61's T is the data's only letter with 11 and 71; on 119:109 they stand on
// two letters (as 40:9, sung AFTER=MUGRASH). Item 5c's status bar on Ps 146:1's separate empty unit "(PSA 146:1) Trope:"
// is not ours (we have no such unit; R-PSALM-EMPTY-SYL, pinned).
import { status } from '../helpers/status';

describe('b53 5d: the status bar on Ps 119:61 and 119:109', () => {
  it('119:61 w4 (11 and 71 on one letter): MUNACH with REVIA GADOL', () => {
    expect(status('psa', 119, 61, 4)).toBe('(PSA 119:61)  Trope: MUNACH with REVIA GADOL');
  });
  it('control: 119:109 w4 (11 on W, 71 on T): MERCHA with REVIA MUGRASH', () => {
    expect(status('psa', 119, 109, 4)).toBe('(PSA 119:109)  Trope: MERCHA with REVIA MUGRASH');
  });
});
