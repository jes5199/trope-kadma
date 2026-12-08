// Reference b57 (tt-handoff/shots/b57/README.txt, SHA256SUMS verified): the status bar, read off the 22 status shots:
//   Deu 33:27 w1 (Simchat Torah, Chatan HaTorah's first word): "PASHTA" in Kreinces (b57-deu33-kreinces-status.png and
//     staff-end/g57-deu34-kreinces-status.png), Common Melody (f57-, g57-), Avery/Binder, Weisberg, Spiro, J.Jacobson,
//     Chabad; "KADMA" in Sephardic - Syrian - Halab (Aleppo) (g57-deu34-halab-status.png: its tradition's name for it).
//   Deu 34:12's last word (ישראל, clicked on its last staff note, Common Melody): "SILLUQ" (3-deu34_12-lastword-status.png).
//   The High Holiday tabs' first words (hh/*-status.png): Num 29:7 "TELISHA KETANA" (Jacobson HH), Deu 29:9 "KADMA"
//     (Chabad HH), Lev 16:1 "MAPACH" (Spiro HH), Gen 21:1 "TEVIR" (Binder HH).
// (tutor/8-t19-status.png is the tutor's Lesson Controls row, not a status bar.)
import { status, named, nWords } from '../helpers/status';

const T = (n: string) => named('Torah', n);
const HH = (n: string) => named('HiHoliday', n);
const ASH = ['Ashkenazic - Kreinces', 'Ashkenazic - Common Melody', 'Ashkenazic - Avery/Binder', 'Ashkenazic - Weisberg', 'Ashkenazic - Spiro',
  'Ashkenazic - J.Jacobson', 'Ashkenazic - Chabad'];
describe('b57: the status bar at Deuteronomy\'s end and on the High Holiday tabs', () => {
  for (const s of ASH) it(`Deu 33:27 w1, ${s}: PASHTA`, () => expect(status('deu', 33, 27, 1, T(s))).toBe('(DEU 33:27)  Trope: PASHTA'));
  it('Deu 33:27 w1, Sephardic - Syrian - Halab (Aleppo): KADMA', () =>
    expect(status('deu', 33, 27, 1, T('Sephardic - Syrian - Halab (Aleppo)'))).toBe('(DEU 33:27)  Trope: KADMA'));
  it('Deu 34:12, the last word, Common Melody: SILLUQ', () =>
    expect(status('deu', 34, 12, nWords('deu', 34, 12), T('Ashkenazic - Common Melody'))).toBe('(DEU 34:12)  Trope: SILLUQ'));
  it('Num 29:7 w1, Jacobson High Holiday: TELISHA KETANA', () =>
    expect(status('num', 29, 7, 1, HH('Ashkenazic - Jacobson High Holiday'))).toBe('(NUM 29:7)  Trope: TELISHA KETANA'));
  it('Deu 29:9 w1, Chabad High Holiday: KADMA', () =>
    expect(status('deu', 29, 9, 1, HH('Ashkenazic - Chabad High Holiday'))).toBe('(DEU 29:9)  Trope: KADMA'));
  it('Lev 16:1 w1, Spiro High Holiday: MAPACH', () =>
    expect(status('lev', 16, 1, 1, HH('Ashkenazic - Spiro High Holiday'))).toBe('(LEV 16:1)  Trope: MAPACH'));
  it('Gen 21:1 w1, Binder High Holiday: TEVIR', () =>
    expect(status('gen', 21, 1, 1, HH('Ashkenazic - Binder High Holiday'))).toBe('(GEN 21:1)  Trope: TEVIR'));
  it('positive control: the styles exist; 34:12 has its words; w2 of 33:27 is not w1\'s', () => {
    for (const s of ASH) expect(T(s).name.trim()).toBe(s);
    expect(nWords('deu', 34, 12)).toBeGreaterThan(5);
    expect(status('deu', 33, 27, 2, T('Ashkenazic - Kreinces'))).not.toBe('(DEU 33:27)  Trope: PASHTA');
  });
});
