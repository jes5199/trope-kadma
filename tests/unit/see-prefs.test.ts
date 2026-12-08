// "What you see" prefs: old stored prefs (before M6) and bad values load as the defaults (src/ui/store.ts, see.ts).
import { loadPrefs } from '../../src/ui/store';
import { DEFAULT_SEE } from '../../src/ui/see';
import { DEFAULT_GROUP_COLORS } from '../../src/core/tropes/colors';

const load = (o: unknown) => loadPrefs({ getItem: () => JSON.stringify(o) });

describe('See prefs migration', () => {
  it('prefs stored before M6 (no See keys) get the See defaults and keep their own values', () => {
    const p = load({ lineBreaks: false, showUnknown: true, tropeColors: false, speed: 3 });
    expect(p.lineBreaks).toBe(false);
    expect(p.showUnknown).toBe(true);
    expect(p.showEnglish).toBe(DEFAULT_SEE.showEnglish);
    expect(p.showMusic).toBe(true);
    expect(p.underlineMelodies).toBe(true);
    expect(p.hebrewSize).toBe(30);
    expect(p.groupColors).toEqual(DEFAULT_GROUP_COLORS);
  });
  it('groupColors null, an array, or with an unknown colour name: the defaults for what is bad, the rest kept', () => {
    expect(load({ groupColors: null }).groupColors).toEqual(DEFAULT_GROUP_COLORS);
    expect(load({ groupColors: ['Red'] }).groupColors).toEqual(DEFAULT_GROUP_COLORS);
    const g = load({ groupColors: { SOF_PASUK: 'Chartreuse', ETNACHTA: 'Red', BOGUS: 'Red' } }).groupColors;
    expect(g.SOF_PASUK).toBe(DEFAULT_GROUP_COLORS.SOF_PASUK);
    expect(g.ETNACHTA).toBe('Red');
    expect('BOGUS' in g).toBe(false);
  });
  it('"Show doubled accents once" (tt-woc): off by default (both copies, as the original), kept when stored, a bad value reset', () => {
    expect(DEFAULT_SEE.doubledOnce).toBe(false);
    expect(load({}).doubledOnce).toBe(false);
    expect(load({ doubledOnce: true }).doubledOnce).toBe(true);
    expect(load({ doubledOnce: 'yes' }).doubledOnce).toBe(false);
  });
  it('out-of-range sizes and an unknown font reset', () => {
    const p = load({ hebrewSize: 500, xlatSize: 'big', musicSpaces: -3, hebrewFont: 'comic' });
    expect([p.hebrewSize, p.xlatSize, p.musicSpaces, p.hebrewFont]).toEqual([96, 15, 0, 'tropes']);
  });
});
