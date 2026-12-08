// M4 T3/T4: the multi-part mark map of one Play call (playChant): each mark knows its part, its verse and word in
// that part's rows, and its event index within the part (the staff's mark for that tab).
import { playChant, generatorChant } from '../../src/ui/chant';
import { melodyFor } from '../../src/core/melody/events';
import { CHANT_OPTS } from '../../src/ui/chant';
import { commonMelody, gen } from '../helpers/melody';

const style = commonMelody();
const A = [gen(1, 1), gen(1, 2)], B = [gen(1, 3)], C = [gen(6, 5), gen(6, 6)];

describe('playChant: several parts as one call', () => {
  const nA = melodyFor(A, style, CHANT_OPTS).length, nB = melodyFor(B, style, CHANT_OPTS).length;
  const c = playChant([A, B, C], null, style);

  it('positive control: the parts have events', () => expect(nA > 20 && nB > 10).toBe(true));

  it('marks run on across parts; each mark names its part and its index within the part', () => {
    expect(c.first).toBe(0);
    expect(c.marks.size).toBe(c.notes.length);
    expect(c.marks.get(0)).toEqual({ part: 0, verse: 0, word: 0, local: 0 });
    expect(c.marks.get(nA - 1)).toMatchObject({ part: 0, verse: 1, local: nA - 1 });
    expect(c.marks.get(nA)).toEqual({ part: 1, verse: 0, word: 0, local: 0 });
    expect(c.marks.get(nA + nB)).toEqual({ part: 2, verse: 0, word: 0, local: 0 });
    for (const [m, w] of c.marks) expect(w.local, `mark ${m}`).toBe(m - (w.part === 0 ? 0 : w.part === 1 ? nA : nA + nB));
  });

  it("a part's (verse, word, local) equal its own single-part chant (what its tab's text and staff show)", () => {
    const solo = generatorChant(B, style);
    for (const [m, w] of solo.marks) expect(c.marks.get(nA + m), `B mark ${m}`).toEqual({ ...w, part: 1, local: m });
  });

  it('a start word cuts the string there; marks before it are not in the map, numbers are kept', () => {
    const s = playChant([A, B], { verse: 1, word: 2 }, style);
    expect(s.first).toBeGreaterThan(0);
    expect(s.marks.get(s.first)).toEqual({ part: 0, verse: 1, word: 2, local: s.first });
    expect(s.marks.has(s.first - 1)).toBe(false);
    expect(s.text).toContain(`[jh-][:index mark ${s.first}][`);
    expect(s.text).not.toContain(`[:index mark ${s.first - 1}]`);
    // the notes stay indexed by mark (the Instr. track looks notes[mark] up)
    expect(s.notes).toEqual(c.notes.slice(0, s.notes.length));
  });

  it('a verse repeated in a later part (the maftir) maps to the later part', () => {
    const r = playChant([C, C], null, style);
    const half = r.marks.size / 2;
    expect(r.marks.get(half)).toEqual({ part: 1, verse: 0, word: 0, local: 0 });
  });
});
