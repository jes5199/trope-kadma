import { devRoute, isMobileRoute } from '../../tools/mobile-route-plugin';
import { READ_BASE, READ_HOME, READ_PREFIX, isInfoPath, oldMobileTarget, readingsParams, readingsUrl } from '../../src/mobile/base';

describe('the reader SPA fallback', () => {
  it.each([READ_HOME, READ_BASE, READ_PREFIX, `${READ_PREFIX}Noach`, `${READ_PREFIX}B'reisheet?v=1&speed=4`, `${READ_PREFIX}GEN.1.1-2.3`,
    `${READ_PREFIX}Lech%20L'cha~3?at=LEVI`, '/readings', '/readings/', '/readings?view=book&q=Noach'])(
    'serves mobile.html for %s', (u) => { expect(isMobileRoute(u)).toBe(true); });
  it.each(['/', '/index.html', '/mobile.html', '/content/readings.jsonl', `${READ_PREFIX}a/b.png`, '/src/mobile/main.tsx', '/fonts/SILEOT.ttf',
    '/reader', '/readings.jsonl', '/m/read/x', '/legacy/'])(
    'leaves %s alone', (u) => { expect(isMobileRoute(u)).toBe(false); });
});

describe('the Readings page address (base.ts)', () => {
  it('writes the view (By book only) and the search, and reads them back', () => {
    expect(readingsUrl({})).toBe('/readings');
    expect(readingsUrl({ view: 'calendar', q: '  ' })).toBe('/readings');
    expect(readingsUrl({ view: 'book', q: 'Noach' })).toBe('/readings?view=book&q=Noach');
    expect(readingsParams('?view=book&q=Lech+L%27cha')).toEqual({ view: 'book', q: "Lech L'cha" });
    expect(readingsParams('?view=junk')).toEqual({ q: '' });
    expect(devRoute('/readings?q=x')).toEqual({ serve: '/mobile.html' });
  });
  it.each(['/readings.jsonl', '/readings/a.png', '/readingsx'])('leaves %s alone', (u) => { expect(isMobileRoute(u)).toBe(false); });
});

describe('base.ts addresses', () => {
  it('the info page is / and /info', () => {
    expect(isInfoPath('/')).toBe(true);
    expect(isInfoPath('/info')).toBe(true);
    expect(isInfoPath('/read')).toBe(false);
    expect(isInfoPath('/info/')).toBe(false);
  });
  it('old /m addresses map to the same path under /read', () => {
    expect(oldMobileTarget('/m/read/X', '?v=1')).toBe('/read/X?v=1');
    expect(oldMobileTarget('/m/')).toBe('/read');
    expect(oldMobileTarget('/m')).toBe('/read');
    expect(oldMobileTarget('/m/read/')).toBe('/read');
    expect(oldMobileTarget('/m/other')).toBe('/read');
    expect(oldMobileTarget('/mobile')).toBeNull();
    expect(oldMobileTarget('/mm/read/x')).toBeNull();
    expect(oldMobileTarget('/read/X')).toBeNull();
  });
});

describe('the dev/preview server (workalike stays at /)', () => {
  it('keeps / and the workalike files for the workalike', () => {
    expect(devRoute('/')).toBeNull();
    expect(devRoute('/?x=1')).toBeNull();
    expect(devRoute('/index.html')).toBeNull();
    expect(devRoute('/src/main.tsx')).toBeNull();
  });
  it('serves mobile.html for the reader and /info, index.html for /legacy/', () => {
    expect(devRoute('/read')).toEqual({ serve: '/mobile.html' });
    expect(devRoute(`${READ_PREFIX}noach?speed=6`)).toEqual({ serve: '/mobile.html' });
    expect(devRoute(`${READ_PREFIX}genesis/1:1-5`)).toEqual({ serve: '/mobile.html' });
    expect(devRoute('/info')).toEqual({ serve: '/mobile.html' });
    expect(devRoute('/legacy/')).toEqual({ serve: '/index.html' });
  });
  it('301s old /m links and old reader addresses to the nice one, as the edge does', () => {
    expect(devRoute('/m/read/Noach?v=1&speed=6&at=LEVI')).toEqual({ redirect: '/read/noach?speed=6#sheini' });
    expect(devRoute(`${READ_PREFIX}Noach?v=1&speed=6&at=LEVI`)).toEqual({ redirect: '/read/noach?speed=6#sheini' });
    expect(devRoute(`${READ_PREFIX}bereshit`)).toEqual({ redirect: '/readings?q=bereshit', status: 302 });
    expect(devRoute('/m/?today=2026-12-04')).toEqual({ redirect: '/read?today=2026-12-04' });
    expect(devRoute('/m')).toEqual({ redirect: '/read' });
    expect(devRoute('/legacy')).toEqual({ redirect: '/legacy/' });
  });
});
