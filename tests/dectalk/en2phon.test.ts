import { describe, it, expect } from 'vitest';
import { parseCmudict, cmuToDectalk, englishToDectalk } from '../../src/dectalk/en2phon';

const dict = parseCmudict(['hello HH AH0 L OW1', 'hello(2) HH EH0 L OW1', 'world W ER1 L D', "don't D OW1 N T",
  'one W AH1 N', 'two T UW1', 'x EH1 K S', 'y W AY1', 'z Z IY1'].join('\n'));

describe('en2phon', () => {
  it('maps CMU phones with primary stress', () => expect(cmuToDectalk(['HH', 'AH0', 'L', 'OW1'])).toBe("hx ax lx 'ow"));
  it('keeps the first pronunciation', () => expect(dict.get('hello')).toEqual(['HH', 'AH0', 'L', 'OW1']));
  it('spoken punctuation sits outside the brackets', () =>
    expect(englishToDectalk('Hello, world.', dict).text).toBe("[:phon arpa on] [:lang us] [hx ax lx 'ow] , [w 'er lx d] ."));
  it('hyphens and em dashes are spoken as -', () =>
    expect(englishToDectalk('hello-world—one', dict).text).toBe("[:phon arpa on] [:lang us] [hx ax lx 'ow] - [w 'er lx d] - [w 'ah n]"));
  it('can drop punctuation', () =>
    expect(englishToDectalk('Hello, world.', dict, { spokenPunctuation: false }).text).toBe("[:phon arpa on] [:lang us] [hx ax lx 'ow] [w 'er lx d]"));
  it('handles apostrophes, digits and unknown words', () => {
    const r = englishToDectalk("Don’t 12 xyz", dict);
    expect(r.text).toContain("[d 'ow n t]");
    expect(r.text).toContain("[w 'ah n] [t 'uw]");
    expect(r.unknown).toEqual(['xyz']);
  });
});
