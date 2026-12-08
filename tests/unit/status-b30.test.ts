// Reference b30 3 (tt-handoff/shots/b30/README.txt 3a-3b; the status crops, screen halves, SHA256SUMS verified). The notes
// come from the reading's chosen style's MELODY entries, the same entries the melody sings (passages.ts melodyTips,
// melodyAttribs): Jacobson's EST8:14 `ATTRIB VALUE="INVITATIONAL"` w10–13, Weisberg's NUM33:42 `TIP "Chanted with
// 'Journeys' melody."` w1–99.
import { status, underlined, nWords, upTo, named, db, rendered, real } from '../helpers/status';
import { verseTropes } from '../../src/ui/layout';
import { wordInfo } from '../../src/ui/wordInfo';
import { tabWords } from '../../src/ui/readerPlay';

describe('b30 3a: Jacobson Est 8:14 (INVITATIONAL)', () => {
  const J = named('Esther', 'Ashkenazic - Jacobson');
  it('w10 the INVITATIONAL note and MERCHA; w10 to the end underlined', () => {
    expect(status('est', 8, 14, 10, J)).toBe('(EST 8:14)  Trope: [Use INVITATIONAL melody for this word.]  MERCHA');
    const n = nWords('est', 8, 14);
    expect(n).toBe(13);
    expect(underlined('est', 8, 14, J)).toEqual(upTo(10, n));
  });
  it('Est 8:15 underlined to its end (w17-18 by ATTRIB INVITATIONAL, after the MELODY w1-16), 8:16 w1-6', () => {
    expect(underlined('est', 8, 15, J)).toEqual(upTo(1, nWords('est', 8, 15)));
    expect(underlined('est', 8, 16, J)).toEqual(upTo(1, 6));
  });
});

describe('b30 3b: Weisberg Num 33:42 (Journeys TIP)', () => {
  const W = named('Torah', 'Ashkenazic - Weisberg');
  it('w1 TIPCHA and w2 ETNACHTA with the Journeys note; the verse underlined', () => {
    expect(status('num', 33, 42, 1, W)).toBe("(NUM 33:42)  Trope: [Chanted with 'Journeys' melody.]  TIPCHA");
    expect(status('num', 33, 42, 2, W)).toBe("(NUM 33:42)  Trope: [Chanted with 'Journeys' melody.]  ETNACHTA");
    expect(underlined('num', 33, 42, W)).toEqual(upTo(1, nWords('num', 33, 42)));
  });
});

// b30 4 (4a-ps1_3-w4-*, 4b-ps30_10-w4-*): two more two-word oleh ve-yoreds, each ONE selection box with the status
// "OLEH-VEYORED", like Ps 31:19 (b18 2c, status-b18.test.ts; layout.ts boxHead).
describe('b30 4: Ps 1:3 עַל־פַּלְגֵי מָיִם and Ps 30:10 אֵל שָׁחַת are ONE box each', () => {
  for (const [ch, vs] of [[1, 3], [30, 10]] as const) {
    const ws = rendered('psa', ch, vs), tr = verseTropes(ws, true), ix = real('psa', ch, vs);
    const info = (n: number) => wordInfo('psa', [{ chapter: ch, verse: vs, words: ws, tropes: tr }], 0, ix[n - 1])!;
    it(`Ps ${ch}:${vs}: w4 ends with the oleh (60; 1:3's maqaf group also has 75 on עַל), w5 has the yored (71) (positive control)`, () => {
      expect([ws[ix[3]].accents.at(-1), ws[ix[4]].accents]).toEqual(['60', ['71']]);
    });
    it(`Ps ${ch}:${vs}: w4 and w5 select the same box (w4's key), status OLEH-VEYORED; w5 is no stop of its own`, () => {
      expect([info(4).key, info(5).key]).toEqual([`0.${ix[3]}`, `0.${ix[3]}`]);
      expect([status('psa', ch, vs, 4), status('psa', ch, vs, 5)]).toEqual([`(PSA ${ch}:${vs})  Trope: OLEH-VEYORED`, `(PSA ${ch}:${vs})  Trope: OLEH-VEYORED`]);
      const { order } = tabWords([db.verse('psa', ch, vs)!], 1, 'psa');
      expect(order).toContain(`0.${ix[3]}`);
      expect(order).not.toContain(`0.${ix[4]}`);
    });
  }
});
