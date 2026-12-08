// Reference b61 (tt-handoff/shots/b61/README.txt, SHA256SUMS verified): the status bar of each Hanukkah 5787 reading as opened,
// its first word selected, Common Melody, Diaspora (b61-*-status.png; the same line at the foot of b61-*-full.png).
//   1Ki 7:40 w1 וַיַּ֣עַשׂ           "(1KI 7:40)  Trope: MUNACH"    b61-1kgs7-chanukah2-status.png
//   Num 7:18 w1 בַּיּוֹם֙ (Day 2)     "(NUM 7:18)  Trope: PASHTA"    b61-num7-day2-status.png
//   Num 7:30 w1 (Day 4)              "(NUM 7:30)  Trope: PASHTA"    b61-num7-day4-status.png
//   Num 7:54 w1 (Mikeitz Maftir)     "(NUM 7:54)  Trope: PASHTA"    b61-mikeitz-maftir-day8-status.png
//   Num 28:1 w1 וַיְדַבֵּ֥ר (Day 7)    "(NUM 28:1)  Trope: MERCHA"    b61-day7-rc-status.png
import { status, named } from '../helpers/status';

const CM = 'Ashkenazic - Common Melody';
const CASES: [string, number, number, string, string][] = [
  ['1ki', 7, 40, 'Haftarah', '(1KI 7:40)  Trope: MUNACH'],
  ['num', 7, 18, 'Torah', '(NUM 7:18)  Trope: PASHTA'],
  ['num', 7, 30, 'Torah', '(NUM 7:30)  Trope: PASHTA'],
  ['num', 7, 54, 'Torah', '(NUM 7:54)  Trope: PASHTA'],
  ['num', 28, 1, 'Torah', '(NUM 28:1)  Trope: MERCHA'],
];
describe('b61: the status bar on the first word of each Hanukkah reading (Common Melody)', () => {
  it.each(CASES)('%s %i:%i w1 (%s): %s', (book, ch, vs, type, want) => expect(status(book, ch, vs, 1, named(type, CM))).toBe(want));
  it('positive control: the styles exist; w2 is not w1', () => {
    expect(named('Haftarah', CM).name.trim()).toBe(CM);
    expect(named('Torah', CM).name.trim()).toBe(CM);
    expect(status('num', 28, 1, 2, named('Torah', CM))).not.toBe('(NUM 28:1)  Trope: MERCHA');
    expect(status('1ki', 7, 40, 2, named('Haftarah', CM))).not.toBe('(1KI 7:40)  Trope: MUNACH');
  });
});
