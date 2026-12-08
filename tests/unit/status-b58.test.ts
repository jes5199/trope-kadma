// Reference b58 (tt-handoff/shots/b58/README.txt, SHA256SUMS verified): the status bar, read off the 13 status shots.
//   The chapter tab's first word, its style as captured: Est 4:1 w1 "[Use EICHAH melody for this word.]  REVIA" in Chabad
//   (b58-est4-chabad-status.png) and Jacobson (staff/e58-est4-jacobson-status.png), "… REVII" in Spiro (e58-est4-spiro-
//   status.png: Spiro's name for it); Ruth 1:1 w1 "REVIA" in Rosowsky/JTS (b58-ruth1-rosowskyjts-status.png), "REVII" in
//   Spiro (staff/e58-ruth1-spiro-status.png); Lam 5:1 w1 "MAPACH" in Rosen/JTS (b58-lam5-rosenjts-status.png, staff/
//   e58-, f58-lam5-rosenjts-status.png).
//   1:1 w1 of each megillah in its default style (text/6-*-status.png): Esther TIPCHA (Binder: No detours), Ruth REVII,
//   Shir MERCHA, Kohelet PASHTA (Spiro), Eichah "MUNACH LEGARMEH" (Spiro).
import { db, status, styles } from '../helpers/status';
import { chosenStyle } from '../../src/core/melody/styles';
import { renderVerse } from '../../src/core/notation/render';
import { verseTropes } from '../../src/ui/layout';

const st = (type: string, name?: string) => chosenStyle(styles, type, name)!;
const EST = 'Esther', RKS = 'Ruth-Koheles-ShirHashirim', LAM = 'Eichah';
const CASES: Array<[string, number, number, string, string | undefined, string]> = [
  ['est', 4, 1, EST, 'Ashkenazic - Chabad', '(EST 4:1)  Trope: [Use EICHAH melody for this word.]  REVIA'],
  ['est', 4, 1, EST, 'Ashkenazic - Jacobson', '(EST 4:1)  Trope: [Use EICHAH melody for this word.]  REVIA'],
  ['est', 4, 1, EST, 'Ashkenazic - Spiro', '(EST 4:1)  Trope: [Use EICHAH melody for this word.]  REVII'],
  ['rut', 1, 1, RKS, 'Ashkenazic - Rosowsky/JTS', '(RUT 1:1)  Trope: REVIA'],
  ['rut', 1, 1, RKS, 'Ashkenazic - Spiro', '(RUT 1:1)  Trope: REVII'],
  ['lam', 5, 1, LAM, 'Ashkenazic - Rosen/JTS', '(LAM 5:1)  Trope: MAPACH'],
  ['est', 1, 1, EST, undefined, '(EST 1:1)  Trope: TIPCHA'],
  ['rut', 1, 1, RKS, undefined, '(RUT 1:1)  Trope: REVII'],
  ['sos', 1, 1, RKS, undefined, '(SOS 1:1)  Trope: MERCHA'],
  ['qoh', 1, 1, RKS, undefined, '(QOH 1:1)  Trope: PASHTA'],
  ['lam', 1, 1, LAM, undefined, '(LAM 1:1)  Trope: MUNACH LEGARMEH'],
];
describe('b58: the status bar on the megillot\'s first words', () => {
  it.each(CASES)('%s %i:%i w1, %s %s', (book, ch, v, type, name, want) => {
    const s = st(type, name);
    if (name) expect(s.name.trim()).toBe(name);
    expect(status(book, ch, v, 1, s)).toBe(want);
  });
  it('positive control: the default styles are the README\'s (Esther Binder: No detours; Ruth/Shir/Kohelet and Eichah Spiro); w2 is not w1', () => {
    expect([st(EST).name, st(RKS).name, st(LAM).name]).toEqual(['Ashkenazic - Binder: No detours ', 'Ashkenazic - Spiro', 'Ashkenazic - Spiro']);
    expect(status('lam', 1, 1, 2, st(LAM))).not.toBe('(LAM 1:1)  Trope: MUNACH LEGARMEH');
  });
  it('Lam 1:1 איכה ׀ is a legarmeh before REVIA (R-LEGARMEH-REVIA keeps it one), unlike Ruth 1:2 בניו ׀ before a PASHTA', () => {
    const t = (b: string, c: number, v: number) => verseTropes(renderVerse(db.verse(b, c, v)!.text, { book: b }), false);
    expect(t('lam', 1, 1)[0]).toMatchObject({ name: 'MUNACH', beforePesik: true });
    expect(t('lam', 1, 1)[0]!.paseqOnly).toBeUndefined();
    expect(t('rut', 1, 2).find((x) => x?.beforePesik)).toMatchObject({ name: 'MUNACH', paseqOnly: true });
  });
});
