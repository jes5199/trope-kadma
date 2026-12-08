import { D, dur2ms, DEFAULT_BPM, xmlDurationLetter } from '../../src/core/melody/duration';

it('golden durations at bpm 46', () =>
  expect(['t', 't.', 's', 's.', 'e', 'e.', 'q', 'q.'].map((l) => dur2ms(l, 46))).toEqual([82, 122, 163, 245, 326, 489, 652, 978]));
it('default bpm is 46', () => expect(dur2ms('e', DEFAULT_BPM)).toBe(326));
// The pre-golden plan's "traced helper example" had e. at 72 = 312 (a half-to-even assumption). The speed captures
// settle the tie rule the other way: three exact ties, all rounded up (docs/M4-SPEED.md).
it('e at 72 bpm = 208; the tie e. at 72 (312.5) rounds up to 313', () => {
  expect(dur2ms('e', 72)).toBe(208);
  expect(dur2ms('e.', 72)).toBe(313);
});
it('the three ties in the speed captures round up: t. at 18 = 313, t. at 90 = 63, s. at 180 = 63', () => {
  expect([dur2ms('t.', 18), dur2ms('t.', 90), dur2ms('s.', 180)]).toEqual([313, 63, 63]);
});
it('s.. equals s.', () => expect(dur2ms('s..', 46)).toBe(dur2ms('s.', 46)));
it('alias letters and case', () => {
  expect(dur2ms('k', 46)).toBe(dur2ms('q', 46));
  expect(dur2ms('L.', 46)).toBe(dur2ms('e.', 46));
  expect(D.w).toBe(1);
  expect(D.o).toBe(0.015625);
});
it('unknown letter throws', () => expect(() => dur2ms('z', 46)).toThrow(/UnknownDuration/));
it('D1 stressed', () =>
  expect(['3', '4', '6', '8', '12', '16', '32', '10', '11', '5'].map((c) => xmlDurationLetter(c, 'stressed')))
    .toEqual(['q.', 'q', 'e.', 'e', 's.', 's', 't', 'e', 'e', 'q']));
it('D1 end to end in ms (golden: 8->326, 4->652, 6->489, 16->163)', () =>
  expect(['8', '4', '6', '16', '32', '3', '12'].map((c) => dur2ms(xmlDurationLetter(c, 'stressed'), 46)))
    .toEqual([326, 652, 489, 163, 82, 978, 245]));
it('pretonic behaves like stressed', () => expect(xmlDurationLetter('8', 'pretonic')).toBe('e'));
it('(UNVERIFIED H-D2) post-tonic 5 and 6 shorten one step', () => {
  expect(xmlDurationLetter('5', 'posttonic')).toBe('e.');
  expect(xmlDurationLetter('6', 'posttonic')).toBe('e');
  expect(xmlDurationLetter('4', 'posttonic')).toBe('q');
});
it('unobserved code throws', () => {
  expect(() => xmlDurationLetter('7', 'stressed')).toThrow(/UnknownDuration/);
  for (const c of ['2', '9', '14', '17', '18', '20', '24', '64', '']) expect(() => xmlDurationLetter(c, 'stressed')).toThrow(/UnknownDuration/);
});
