// Nice reader addresses (src/mobile/niceUrl.ts; jes 2026-12-08): the app's side. The whole-catalogue proof is
// scripts/nice-urls-proof.ts (precheck runs it); the edge's 301s are in edge-route.test.ts.
import { canonicalAddress, parseRoute, profileKey, routeUrl } from '../../src/mobile/niceUrl';
import { DEFAULT_PROFILE, type CatalogRef } from '../../src/mobile/profile';

const go = (url: string) => { const u = new URL(url, 'http://x'); return { route: parseRoute(u.pathname, u.search, u.hash), canonical: canonicalAddress(u.pathname, u.search, u.hash) }; };
const mikeitz: CatalogRef = { kind: 'catalog', reading: 'Mikeitz', optionIdx: 0 };

describe('nice URLs: what the app writes', () => {
  it('a reading, its tab in the hash (not the first), its settings only when not the default', () => {
    expect(routeUrl({ reading: mikeitz, at: null, profile: null })).toBe('/read/mikeitz');
    expect(routeUrl({ reading: mikeitz, at: 'KOHEN', profile: null })).toBe('/read/mikeitz');
    expect(routeUrl({ reading: mikeitz, at: 'SHISHI', profile: null })).toBe('/read/mikeitz#shishi');
    expect(routeUrl({ reading: mikeitz, at: 'SHISHI', profile: { ...DEFAULT_PROFILE, style: 'sephardic-syrian-halab-aleppo', speed: 6 } }))
      .toBe('/read/mikeitz?melody=syrian&speed=6#shishi');
    expect(routeUrl({ reading: { kind: 'catalog', reading: 'Mikeitz', optionIdx: 8 }, at: null, profile: null })).toBe('/read/mikeitz/haftarah');
    expect(routeUrl({ reading: { kind: 'range', code: '1KI', from: { ch: 7, v: 40 }, to: { ch: 7, v: 50 } }, at: null, profile: null })).toBe('/read/1-kings/7:40-50');
    expect(routeUrl({ reading: null, at: null, profile: null })).toBe('/read');
  });
  it('a shared profile that is all defaults (its melody the default too) is written bare', () => {
    expect(routeUrl({ reading: mikeitz, at: null, profile: { ...DEFAULT_PROFILE, style: 'ashkenazic-common-melody' } })).toBe('/read/mikeitz');
    expect(profileKey(mikeitz, { ...DEFAULT_PROFILE, size: 'l' })).toBe('/read/mikeitz?size=l');
  });
  it('an id with no nice form keeps the old one', () => {
    expect(routeUrl({ reading: { kind: 'catalog', reading: 'Nitzavim', optionIdx: 2 }, at: null, profile: null })).toBe('/read/Nitzavim~2');
  });
});

describe('nice URLs: what the app reads, and rewrites (history.replaceState)', () => {
  it('a canonical address reads as itself', () => {
    expect(go('/read/mikeitz?melody=syrian&speed=6#shishi')).toEqual({
      route: { reading: mikeitz, at: 'SHISHI', profile: { ...DEFAULT_PROFILE, style: 'sephardic-syrian-halab-aleppo', speed: 6 }, version: 1 }, canonical: null });
    expect(go('/read/esther#ch-3').route).toMatchObject({ reading: { reading: 'Megillat Esther' }, at: 'R1.3' });
  });
  it.each([
    ["/read/B'reisheet?at=LEVI&v=1&speed=8&colors=1&size=m", '/read/breisheet?speed=8#sheini'],
    ['/read/Chanukah~45', '/read/chanukah/haftarah-shabbat-chanukah-ii'],
    ['/read/GEN.1.1-1.5', '/read/genesis/1:1-5'],
    ['/read/mikeitz#KOHEN', '/read/mikeitz'],
    ['/read/mikeitz#levi', '/read/mikeitz#sheini'],
    ['/read/mikeitz#SHISHI', '/read/mikeitz#shishi'],
    ['/read/mikeitz#nonsense', '/read/mikeitz'],
    ['/read/Mikeitz/Haftarah', '/read/mikeitz/haftarah'],
    ['/read/mikeitz?speed=4', '/read/mikeitz'],
    ['/read/mikeitz?colors=0&fbclid=x', '/read/mikeitz?colors=off'],
    ['/read/bereshit', '/readings?q=bereshit'],
    ['/read/chanukah/day-3', '/readings?q=chanukah+day+3'],
  ])('%s -> %s', (from, to) => {
    expect(go(from).canonical).toBe(to);
    expect(go(to).canonical).toBeNull();
  });
  it('the route of an old address is the route of its nice one', () => {
    const a = go("/read/B'reisheet?at=LEVI&v=1&speed=8&colors=1&size=m").route, b = go('/read/breisheet?speed=8#sheini').route;
    expect(a).toEqual(b);
    // an all-default shared profile reads as the reader's own, as its (bare) nice address does
    expect(go('/read/Mikeitz?v=1&speed=4&colors=1&size=m').route).toEqual(go('/read/mikeitz').route);
  });
});
