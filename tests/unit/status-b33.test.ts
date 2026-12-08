// Reference b33 3 (tt-handoff/shots/b33/README.txt 3a-3b; the status crops and screen halves, SHA256SUMS verified), Spiro
// chosen. Est 8:15 and 10:2 are the verses whose MELODY entry (w1-16, w1-14) is followed by an ATTRIB INVITATIONAL
// (w17-18, w15-17). The melody sings those words with the DEFAULT contexts (R-MELODY-KIND-DISPLACES, golden b30-6b),
// but the status bar keeps the ATTRIB's note (passages.ts melodyTips: the door30 ATTRIB-note path), as Jacobson's 8:14
// w10 does (b30 3a). The README's three spaces before the trope are the crop's rendering; the strings below use the
// status bar's own format (status-b30.test.ts).
import { status, named } from '../helpers/status';

describe('b33 3: Spiro, the INVITATIONAL note after a MELODY entry', () => {
  const S = named('Esther', 'Ashkenazic - Spiro');
  it('Est 8:15 w17 צָהֲלָה: the INVITATIONAL note and TIPCHA', () => {
    expect(status('est', 8, 15, 17, S)).toBe('(EST 8:15)  Trope: [Use INVITATIONAL melody for this word.]  TIPCHA');
  });
  it('Est 10:2 w15 לְמַלְכֵי: the INVITATIONAL note and TIPCHA', () => {
    expect(status('est', 10, 2, 15, S)).toBe('(EST 10:2)  Trope: [Use INVITATIONAL melody for this word.]  TIPCHA');
  });
  it('control: Est 8:15 w16 and 10:2 w14 (the MELODY entries\' last words) read the special-melody note', () => {
    expect(status('est', 8, 15, 16, S)).toBe('[A special melody is used for this verse.]');
    expect(status('est', 10, 2, 14, S)).toBe('[A special melody is used for this verse.]');
  });
});
