import {
  DEFAULT_PROFILE, canonicalProfile, decodeProfile, decodeReadingId, encodeProfile, encodeReadingId, routeUrl as legacyRouteUrl, parseRoute as parseLegacyRoute,
  slugify, type LinkProfile, type ReadingRef,
} from '../../src/mobile/profile';
import { parseRoute, profileKey, routeUrl } from '../../src/mobile/niceUrl';
import { READ_HOME, READ_PREFIX } from '../../src/mobile/base';

/** the route of an address, both forms (niceUrl.ts) */
const at = (url: string) => { const u = new URL(url, 'http://x'); return parseRoute(u.pathname, u.search, u.hash); };
/** the route of an OLD-form address, as the old reader read it */
const atOld = (url: string) => { const u = new URL(url, 'http://x'); return parseLegacyRoute(u.pathname, u.search); };

describe('mobile profile: readingId', () => {
  const refs: ReadingRef[] = [
    { kind: 'catalog', reading: "B'reisheet", optionIdx: 0 },
    { kind: 'catalog', reading: 'Lech L\'cha', optionIdx: 3 },
    { kind: 'catalog', reading: 'Mishpatim', optionIdx: 0, maftirIdx: 15 },
    { kind: 'catalog', reading: 'Noach', optionIdx: 4, annualMaftir: true },
    { kind: 'catalog', reading: 'Megillat Shir HaShirim (Song of Songs)', optionIdx: 1 },
    { kind: 'range', code: 'GEN', from: { ch: 1, v: 1 }, to: { ch: 2, v: 3 } },
    { kind: 'range', code: '1KI', from: { ch: 18, v: 46 }, to: { ch: 19, v: 21 } },
  ];
  it.each(refs)('round-trips %j through the id, the old address and the nice one', (r) => {
    expect(decodeReadingId(encodeReadingId(r))).toEqual(r);
    expect(atOld(legacyRouteUrl({ reading: r, at: null, profile: null })).reading).toEqual(r);
    // Lech L'cha~3 is a Maftir option alone: its address now opens the Torah option with that Maftir (niceUrl.ts)
    if (r.kind === 'range' || r.reading !== "Lech L'cha") {
      expect(at(routeUrl({ reading: r, at: null, profile: null })).reading).toEqual(r);
      expect(at(legacyRouteUrl({ reading: r, at: null, profile: null })).reading).toEqual(r);
    } else expect(at(routeUrl({ reading: r, at: null, profile: null }))).toEqual({ reading: { ...r, optionIdx: 2 }, at: 'MAFTIR', profile: null, version: null });
  });
  it('the old form wrote option 0 with no suffix, and readable apostrophes', () => {
    expect(legacyRouteUrl({ reading: refs[0], at: null, profile: null })).toBe(`${READ_PREFIX}B'reisheet`);
    expect(legacyRouteUrl({ reading: refs[1], at: 'LEVI', profile: null })).toBe(`${READ_PREFIX}Lech%20L'cha~3?at=LEVI`);
    expect(encodeReadingId(refs[5])).toBe('GEN.1.1-2.3');
  });
  it.each(['', '~1', 'Noach~x', 'Noach~1~q', 'Noach~1~m', 'Noach~1~2~3', 'GEN.2.3-1.1', 'GEN.0.1-1.2', 'x'.repeat(300)])(
    'refuses %j', (s) => { expect(decodeReadingId(s)).toBeNull(); });
});

describe('mobile profile: params', () => {
  const p: LinkProfile = { ...DEFAULT_PROFILE, style: 'ashkenazic-common-melody', speed: 7, tabs: ['KOHEN', 'MAFTIR'], colors: false, size: 'l' };
  it('round-trips a full profile', () => {
    expect(decodeProfile(new URLSearchParams(encodeProfile(p)))).toEqual(p);
    expect(encodeProfile(p)).toBe('v=1&style=ashkenazic-common-melody&speed=7&tabs=KOHEN,MAFTIR&colors=0&size=l');
  });
  it('layout (slice 4; Both the default since 2026-12-08): written only when not both, read back; absent or unknown = both', () => {
    const text: LinkProfile = { ...p, layout: 'text' };
    expect(encodeProfile(text)).toBe('v=1&style=ashkenazic-common-melody&speed=7&tabs=KOHEN,MAFTIR&colors=0&size=l&layout=text');
    expect(encodeProfile({ ...p, layout: 'both' })).not.toContain('layout');
    expect(decodeProfile(new URLSearchParams(encodeProfile(text)))).toEqual(text);
    expect(decodeProfile(new URLSearchParams('layout=staff')).layout).toBe('staff');
    expect(decodeProfile(new URLSearchParams('layout=music')).layout).toBe('both');
    expect(decodeProfile(new URLSearchParams('v=1')).layout).toBe('both');
    expect(decodeProfile(new URLSearchParams('layout=text')).layout).toBe('text');
  });
  it('round-trips the defaults', () => {
    expect(decodeProfile(new URLSearchParams(encodeProfile(DEFAULT_PROFILE)))).toEqual(DEFAULT_PROFILE);
  });
  it('a missing param takes its default; unknown ones are ignored', () => {
    expect(decodeProfile(new URLSearchParams('v=1&speed=9&zzz=1'))).toEqual({ ...DEFAULT_PROFILE, speed: 9 });
  });
  it.each([
    'speed=99', 'speed=-1', 'speed=4.5', 'speed=abc', 'colors=yes', 'size=huge', 'style=Not%20A%20Slug', 'style=-x-',
    'tabs=,,,', 'tabs=kohen', 'layout=Staff', 'layout=', 'tabs=%3Cscript%3E', 'style=' + 'a'.repeat(200),
  ])('garbage %j falls back to the default', (q) => {
    expect(decodeProfile(new URLSearchParams(q))).toEqual(DEFAULT_PROFILE);
  });
  it('drops bad and duplicate tab keys only', () => {
    expect(decodeProfile(new URLSearchParams('tabs=KOHEN,bad,KOHEN,R2')).tabs).toEqual(['KOHEN', 'R2']);
  });
  it('canonicalProfile resets invalid fields', () => {
    expect(canonicalProfile({ ...DEFAULT_PROFILE, style: 'Bad Slug', speed: 40, tabs: [], colors: true, size: 'zz' as never, layout: 'x' as never })).toEqual(DEFAULT_PROFILE);
    expect(canonicalProfile(p)).toEqual(p);
  });
});

describe('mobile profile: routes (the old form, still read)', () => {
  it('a profile is present exactly when v is', () => {
    expect(atOld(`${READ_PREFIX}Noach?speed=9`).profile).toBeNull();
    expect(atOld(`${READ_PREFIX}Noach?v=1&speed=9`).profile).toEqual({ ...DEFAULT_PROFILE, speed: 9 });
    expect(at(`${READ_PREFIX}Noach?v=1&speed=9`).profile).toEqual({ ...DEFAULT_PROFILE, speed: 9 });
    expect(atOld(`${READ_PREFIX}Noach?v=1`).version).toBe(1);
    // the nice reading of the same: a profile all at its defaults is written bare, so it is the reader's own
    expect(at(`${READ_PREFIX}Noach?v=1`)).toMatchObject({ profile: null, version: null });
  });
  it('a later version still opens, best effort', () => {
    const r = at(`${READ_PREFIX}Noach?v=7&speed=2&newthing=1`);
    expect(r.version).toBe(7);
    expect(r.profile).toEqual({ ...DEFAULT_PROFILE, speed: 2 });
  });
  it('the home and anything unreadable has no reading', () => {
    for (const u of [READ_HOME, `${READ_PREFIX}`, `${READ_PREFIX}%E0%A4%A`, `${READ_PREFIX}a/b`, `${READ_HOME}other`, `${READ_PREFIX}Noach~zz`]) expect(at(u).reading).toBeNull();
  });
  it('round-trips a whole route, tab included, in both forms', () => {
    const r = { reading: { kind: 'catalog' as const, reading: 'Noach', optionIdx: 2 }, at: 'SHLISHI',
      profile: { ...DEFAULT_PROFILE, style: 'ashkenazic-binder', tabs: ['LEVI'] } };
    for (const back of [at(routeUrl(r)), at(legacyRouteUrl(r)), atOld(legacyRouteUrl(r))]) {
      expect({ reading: back.reading, at: back.at, profile: back.profile }).toEqual(r);
    }
  });
  it('a garbage tab is dropped', () => {
    expect(at(`${READ_PREFIX}Noach?at=%3Cx%3E`).at).toBeNull();
  });
  it('the profile key ignores the tab', () => {
    const ref = { kind: 'catalog' as const, reading: 'Noach', optionIdx: 0 };
    expect(profileKey(ref, DEFAULT_PROFILE)).toBe(routeUrl({ reading: ref, at: null, profile: DEFAULT_PROFILE }));
    expect(profileKey(ref, { ...DEFAULT_PROFILE, speed: 6 })).toBe(`${READ_PREFIX}noach?speed=6`);
    expect(profileKey(ref, DEFAULT_PROFILE)).not.toMatch(/at=|#/);
  });
  it('fuzz: random strings never throw and always give a canonical route', () => {
    let seed = 7;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed; };
    const chars = "abcXYZ019~.-_/%?&=',;: א";
    for (let i = 0; i < 2000; i++) {
      const s = Array.from({ length: rnd() % 30 }, () => chars[rnd() % chars.length]).join('');
      const r = (() => { try { return at(`${READ_PREFIX}${s}?v=1&${s}`); } catch { return at(READ_HOME); } })();
      const again = at(routeUrl(r));
      expect(again.reading).toEqual(r.reading);
      if (r.reading) expect(again.profile).toEqual(r.profile);
    }
  });
});

describe('slugify', () => {
  it('makes URL slugs of style names', () => {
    expect(slugify('Ashkenazic - Common Melody')).toBe('ashkenazic-common-melody');
    expect(slugify('Ashkenazic - Binder: No detours ')).toBe('ashkenazic-binder-no-detours');
    expect(slugify('Sephardic - Syrian')).toBe('sephardic-syrian');
  });
});
