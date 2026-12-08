import { hz, pitchNumber, transposition } from '../../src/core/melody/pitch';
import { parseTropedefs } from '../../src/core/melody/tropedef';

const names = ['c', 'd', 'e', 'f', 'g', 'a', 'b-', 'b', 'C', 'D'];

it('golden 207 config: T=+1 (AUDIOPITCHBEND 1, voice 0)', () => {
  const T = 1;
  expect(names.map((p) => hz(pitchNumber(p)!.base, T))).toEqual([138, 155, 174, 185, 207, 233, 247, 261, 277, 311]);
});
it('golden 147 config: T=-5 (voice -6)', () => {
  expect(hz(67, -5)).toBe(147);
  expect(names.map((p) => hz(pitchNumber(p)!.base, -5))).toEqual([98, 110, 123, 131, 147, 165, 174, 185, 196, 220]);
});
it('integer division truncates', () => expect(hz(68, 0)).toBe(207)); // Round(415.30)=415, 415\2=207
it('unknown token is null', () => {
  expect(pitchNumber('False')).toBeNull();
  expect(pitchNumber('')).toBeNull();
  expect(pitchNumber('H')).toBeNull();
});
it('quarter-tone suffix', () => {
  expect(pitchNumber('e/')).toEqual({ base: 64, frac: -128 });
  expect(pitchNumber('e,')).toEqual({ base: 64, frac: -128 });
  expect(pitchNumber('ex')).toEqual({ base: 64, frac: 128 });
  expect(pitchNumber('e+')).toEqual({ base: 64, frac: 128 });
  expect(pitchNumber('e%')).toEqual({ base: 64, frac: 0 });
});
it('register tables and accidentals', () => {
  expect(['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((p) => pitchNumber(p)!.base)).toEqual([72, 74, 76, 77, 79, 81, 83]);
  expect(['3', '4', '5', '6', '7', '1', '2'].map((p) => pitchNumber(p)!.base)).toEqual([48, 50, 52, 53, 55, 57, 59]);
  expect(pitchNumber('b-')!.base).toBe(70);
  expect(pitchNumber('g#')!.base).toBe(68);
  expect(pitchNumber('Bb')!.base).toBe(82);
  expect(pitchNumber('2-')!.base).toBe(58);
});
it('transposition = voice + pitch control + AUDIOPITCHBEND', () => {
  const [a, b] = parseTropedefs('<TROPEDEFS><TROPEDEF NAME="a" AUDIOPITCHBEND="1"/><TROPEDEF NAME="b"/></TROPEDEFS>', 'x');
  expect(transposition(a, 0)).toBe(1);
  expect(transposition(a, -6)).toBe(-5);
  expect(transposition(b, 6, 2)).toBe(8); // absent AUDIOPITCHBEND -> 0 (UNVERIFIED)
});
