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
    expect(r(`${S}${READ_PREFIX}noach`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}${READ_PREFIX}mikeitz/haftarah?melody=syrian&speed=6`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}${READ_PREFIX}genesis/1:1-2:3`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}${READ_PREFIX}1-kings/7:40-50`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}/read/x/y.js`)).toEqual({ pass: true });
    expect(r(`${S}/assets/main-abc.js`)).toEqual({ pass: true });
    expect(r(`${S}/vendor/dectalk/US002.ttt`)).toEqual({ pass: true });
    expect(r(`${S}/mobile.html`)).toEqual({ pass: true });
    expect(r(`${S}/manifest.webmanifest`)).toEqual({ pass: true }); // mobile.html's <link rel="manifest">: the static file
    expect(r(`${S}/reader`)).toEqual({ pass: true });
    // the manifest's icons, the apple-touch-icon and the Media Session artwork: the static files
    for (const px of [96, 192, 512]) expect(r(`${S}/img/icon-${px}.png`)).toEqual({ pass: true });
  });
  it("slice 1's /m links 301 to the same path under /read, as its nice address, in one hop", () => {
    expect(r(`${S}/m/read/Noach?v=1`)).toEqual({ redirect: `${S}/read/noach`, status: 301 });
    expect(r(`${S}/m/read/GEN.1.1-2.3?v=1&speed=6&at=LEVI`)).toEqual({ redirect: `${S}/read/genesis/1:1-2:3?speed=6`, status: 301 });
    expect(r(`${S}/m/read/Noach?v=1&style=ashkenazic-binder&speed=8&colors=1&size=l&at=LEVI`))
      .toEqual({ redirect: `${S}/read/noach?melody=binder&speed=8&size=l#sheini`, status: 301 });
    expect(r(`${S}/m/read/X?v=1`)).toEqual({ redirect: `${S}/readings?q=X`, status: 302 });
    expect(r(`${S}/m/`)).toEqual({ redirect: `${S}/read`, status: 301 });
    expect(r(`${S}/m`)).toEqual({ redirect: `${S}/read`, status: 301 });
    expect(r(`${S}/m/?today=2026-12-04`)).toEqual({ redirect: `${S}/read?today=2026-12-04`, status: 301 });
    expect(r(`${S}/m/read/`)).toEqual({ redirect: `${S}/read`, status: 301 });
    expect(r(`${S}/mobile`)).toEqual({ pass: true });
  });
  // nice URLs (niceUrl.ts, jes 2026-12-08): an old reader address 301s to its nice one in one hop, the tab in the Location's
  // #fragment (browsers take a Location's fragment; scripts/mobile-e2e.ts checks it in a real browser)
  it.each([
    [`/read/B'reisheet?at=LEVI&v=1&style=ashkenazic-common-melody&speed=4&colors=1&size=m`, '/read/breisheet#sheini'],
    ['/read/Chanukah~11', '/read/chanukah/day-3-weekday-ashkenazim'],
    ['/read/Chanukah~45', '/read/chanukah/haftarah-shabbat-chanukah-ii'],
    ['/read/GEN.1.1-1.5', '/read/genesis/1:1-5'],
    ['/read/GEN.1.1-1.31', '/read/genesis/1'],
    ['/read/1KI.7.40-7.50', '/read/1-kings/7:40-50'],
    ['/read/Mikeitz~8', '/read/mikeitz/haftarah'],
    ['/read/Mikeitz?v=1&style=sephardic-syrian-halab-aleppo&speed=6&colors=1&size=m&at=SHISHI', '/read/mikeitz?melody=syrian&speed=6#shishi'],
    ['/read/Mikeitz~2~m15?v=1&speed=4&colors=1&size=l&pitch=-2&instr=1&midi=19&layout=text&at=MAFTIR',
      '/read/mikeitz/triennial-1/maftir-chanukah-day-3?size=l&pitch=-2&instr=on&instrument=church-organ&layout=text#maftir'],
    ['/read/Megillat%20Esther?at=R1.3', '/read/esther#ch-3'],
    ['/read/Noach?at=KOHEN', '/read/noach'],
    ['/read/Noach?v=1&speed=4&colors=1&size=m', '/read/noach'],
    ['/read/Mikeitz', '/read/mikeitz'],
    ['/read/genesis/1:1-31', '/read/genesis/1'],
    ['/read/mikeitz/shabbat', '/read/mikeitz'],
    ['/read/haftarah/mikeitz', '/read/mikeitz/haftarah'],
    ['/read/mikeitz?speed=6&melody=sephardic-syrian-halab-aleppo', '/read/mikeitz?melody=syrian&speed=6'],
  ])('old or other-spelt %s 301s to %s', (from, to) => {
    expect(r(`${S}${from}`)).toEqual({ redirect: `${S}${to}`, status: 301 });
    expect(r(`${S}${to}`)).toEqual({ asset: '/mobile' }); // and the nice one is served, never redirected again
  });
  it('a path that names nothing, or more than one reading, 302s to the Readings search', () => {
    expect(r(`${S}/read/chanukah/day-3`)).toEqual({ redirect: `${S}/readings?q=chanukah+day+3`, status: 302 });
    expect(r(`${S}/read/bereshit`)).toEqual({ redirect: `${S}/readings?q=bereshit`, status: 302 });
    expect(r(`${S}/read/devarim`)).toEqual({ redirect: `${S}/readings?q=devarim`, status: 302 });
  });
  it('a nice address with needless escapes (%3A, %2C) is served, never redirected to itself', () => {
    expect(r(`${S}/read/genesis/1%3A1-5`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}/read/noach?play=rishon%2Csheini`)).toEqual({ asset: '/mobile' });
  });
  it('an old id with no nice form is served as it is (the app still reads the old form)', () => {
    expect(r(`${S}/read/Nitzavim~2`)).toEqual({ asset: '/mobile' });
    expect(r(`${S}/read/Noach~99?v=1`)).toEqual({ asset: '/mobile' });
  });
  it('/legacy/ is the workalike', () => {
    expect(r(`${S}/legacy`)).toEqual({ redirect: `${S}/legacy/`, status: 301 });
    expect(r(`${S}/legacy/`)).toEqual({ asset: '/' });
  });
});
