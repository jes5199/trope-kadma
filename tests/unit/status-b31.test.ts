// Reference b31 3 (tt-handoff/shots/b31/README.txt item 3; 3a-weisberg-num10_15-w1-status.png, 3b-jacobson-num33_15-w1-status.png
// and -screen-half.png; SHA256SUMS verified). The notes come from the chosen style's MELODY entries (passages.ts melodyTips).
import { status, underlined, nWords, upTo, named } from '../helpers/status';

describe('b31 3b: J.Jacobson Num 33:15 (ATTRIB JOURNEYS1)', () => {
  const J = named('Torah', 'Ashkenazic - J.Jacobson');
  it('w1 וַיִּסְעוּ: the JOURNEYS1 note and TIPCHA; the verse underlined (ATTRIB w1–99)', () => {
    expect(status('num', 33, 15, 1, J)).toBe('(NUM 33:15)  Trope: [Use JOURNEYS1 melody for this word.]  TIPCHA');
    expect(underlined('num', 33, 15, J)).toEqual(upTo(1, nWords('num', 33, 15)));
  });
  it('Num 33:16 (ATTRIB JOURNEYS2) reads JOURNEYS2', () => {
    expect(status('num', 33, 16, 1, J)).toMatch(/^\(NUM 33:16\) {2}Trope: \[Use JOURNEYS2 melody for this word\.\] {2}/);
  });
});

describe('b31 3a: Weisberg Num 10:15 (Journeys TIP)', () => {
  const W = named('Torah', 'Ashkenazic - Weisberg');
  it('w1 וְעַל־צְבָא: the Journeys note and KADMA with KATON', () => {
    expect(status('num', 10, 15, 1, W)).toBe("(NUM 10:15)  Trope: [Chanted with 'Journeys' melody.]  KADMA with KATON");
  });
});
