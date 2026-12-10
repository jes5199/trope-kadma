import { describe, expect, it } from 'vitest';
import { fixWhen } from '../../src/mobile/fixWhen';

const AT = new Date('2026-12-09T08:17:09Z');
describe('fixWhen (the info page Early test card)', () => {
  it('under 24 hours: the time of day in Pacific time', () => {
    expect(fixWhen(AT, new Date('2026-12-09T08:30:00Z'))).toBe('fixed at 12:17 AM Pacific time');
    expect(fixWhen(AT, new Date('2026-12-10T08:17:08Z'))).toBe('fixed at 12:17 AM Pacific time');
  });
  it('24 hours or more: the Pacific date', () => {
    expect(fixWhen(AT, new Date('2026-12-10T08:17:09Z'))).toBe('fixed on 9 December 2026');
    expect(fixWhen(AT, new Date('2026-12-12T00:00:00Z'))).toBe('fixed on 9 December 2026');
  });
  it('a clock behind the fix shows the date', () => {
    expect(fixWhen(AT, new Date('2026-12-08T00:00:00Z'))).toBe('fixed on 9 December 2026');
  });
});
