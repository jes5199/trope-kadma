import { describe, it, expect } from 'vitest';
import { route } from '../../deploy/edge';
import { READINGS_PATH, READ_HOME, READ_PREFIX, readingsUrl } from '../../src/mobile/base';

const r = (u: string) => route(new URL(u));
const S = 'https://tropekadma.com';
describe('deploy/edge.ts routing (the move: / info, /read reader, /legacy/ workalike)', () => {
  it('www 301s to the apex, path and query kept', () => {
    expect(r('https://www.tropekadma.com/read/x?v=1')).toEqual({ redirect: `${S}/read/x?v=1`, status: 301 });
  });
  it('/ (and /info) is the info page: mobile.html', () => {
    expect(r(`${S}/`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}/info`)).toEqual({ asset: '/mobile' });
  });
  it('/readings (the Readings page, its view and search in the query) is mobile.html', () => {
    expect(READINGS_PATH).toBe('/readings');
    expect(r(`${S}/readings`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}/readings/`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}${readingsUrl({ view: 'book', q: 'Noach' })}`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}/readings/x.js`)).toEqual({ pass: true });
    expect(r(`${S}/readingsx`)).toEqual({ pass: true });
  });
  it('/read and /read/<id> are the reader: mobile.html; files under it pass', () => {
    expect(READ_HOME).toBe('/read');
    expect(r(`${S}/read`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}/read/`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}${READ_PREFIX}GEN.1.1-2.3?v=1`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}${READ_PREFIX}Lech%20L'cha~3?at=LEVI`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}/read/x/y.js`)).toEqual({ pass: true });
    expect(r(`${S}/assets/main-abc.js`)).toEqual({ pass: true });
    expect(r(`${S}/vendor/dectalk/US002.ttt`)).toEqual({ pass: true });
    expect(r(`${S}/mobile.html`)).toEqual({ pass: true });
    expect(r(`${S}/reader`)).toEqual({ pass: true });
  });
  it("slice 1's /m links 301 to the same path under /read", () => {
    expect(r(`${S}/m/read/X?v=1`)).toEqual({ redirect: `${S}/read/X?v=1`, status: 301 });
    expect(r(`${S}/m/read/GEN.1.1-2.3?v=1&speed=6&at=LEVI`)).toEqual({ redirect: `${S}/read/GEN.1.1-2.3?v=1&speed=6&at=LEVI`, status: 301 });
    expect(r(`${S}/m/`)).toEqual({ redirect: `${S}/read`, status: 301 });
    expect(r(`${S}/m`)).toEqual({ redirect: `${S}/read`, status: 301 });
    expect(r(`${S}/m/?today=2026-12-04`)).toEqual({ redirect: `${S}/read?today=2026-12-04`, status: 301 });
    expect(r(`${S}/m/read/`)).toEqual({ redirect: `${S}/read`, status: 301 });
    expect(r(`${S}/mobile`)).toEqual({ pass: true });
  });
  it('/legacy/ is the workalike', () => {
    expect(r(`${S}/legacy`)).toEqual({ redirect: `${S}/legacy/`, status: 301 });
    expect(r(`${S}/legacy/`)).toEqual({ asset: '/' });
  });
});
