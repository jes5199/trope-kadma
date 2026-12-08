// Reference b51 (tt-handoff/shots/b51/README.txt, SHA256SUMS verified), the default Tehillim style (Sephardic - Syrian), Tehillim
// by Chapter, fresh launch. Item 1: Ps 58:9 11)"81$ET (w6 as the reference counts words; our ask said w5) "ei-shet" (a mugrash and a revia on one alef, no `=`) selected on
// the staff: ps58_9-eshet-status.png reads "(PSA 58:9) Trope: MUNACH". R-MUGRASH-LETTER (core/notation/tokenize.ts
// mugrashLetter) predicted it from 35:14 (b36 5); 58:9 is sung so in ps-book2 (speak-m5-gates: 58:9 exact). Item 3's
// status shots: Ps 68:36 w1 "(PSA 68:36) Trope: M'HUPACH with MERCHA" (ps68_36w1-status.png), w2 "REVIA KATAN"
// (ps68_36w2-status.png). The control: Ps 58:1 w1 "MERCHA" (ps58-w1-status.png).
import { status } from '../helpers/status';

describe('b51: the status bar on Ps 58:9 and 68:36', () => {
  it('58:9 w6 11)"81$ET (mugrash + revia on one letter, no `=`): MUNACH; w5 N"71PEL before it MERCHA', () => {
    expect([status('psa', 58, 9, 5), status('psa', 58, 9, 6)]).toEqual(['(PSA 58:9)  Trope: MERCHA', '(PSA 58:9)  Trope: MUNACH']);
  });
  it('control: 58:1 w1 MERCHA', () => expect(status('psa', 58, 1, 1)).toBe('(PSA 58:1)  Trope: MERCHA'));
  it("68:36 w1: M'HUPACH with MERCHA; w2: REVIA KATAN", () => {
    expect([status('psa', 68, 36, 1), status('psa', 68, 36, 2)]).toEqual(["(PSA 68:36)  Trope: M'HUPACH with MERCHA", '(PSA 68:36)  Trope: REVIA KATAN']);
  });
});
