import {
  DEFAULTS_KEY, DEFAULT_DEFAULTS, RECENT_KEY, RECENT_MAX, addRecent, cleanDefaults, cleanRecent, defaultsWith, loadDefaults, loadRecent,
  profileFromDefaults, saveDefaults, saveRecent, type RecentShared,
} from '../../src/mobile/storage';
import { DEFAULT_PROFILE } from '../../src/mobile/profile';
import { READ_PREFIX } from '../../src/mobile/base';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };

describe('mobile storage: defaults', () => {
  it('round-trips', () => {
    const s = mem();
    const d = { ...DEFAULT_DEFAULTS, styles: { Torah: 'ashkenazic-binder' }, speed: 9, colors: false, size: 'xl' as const, layout: 'both' as const };
    expect(saveDefaults(d, s)).toBe(true);
    expect(loadDefaults(s)).toEqual(d);
  });
  it('empty, corrupt or mistyped storage gives the defaults, field by field', () => {
    const s = mem();
    expect(loadDefaults(s)).toEqual(DEFAULT_DEFAULTS);
    s.m.set(DEFAULTS_KEY, '{not json');
    expect(loadDefaults(s)).toEqual(DEFAULT_DEFAULTS);
    s.m.set(DEFAULTS_KEY, JSON.stringify({ styles: { Torah: 'Bad Slug', Haftarah: 'ok-slug', X: 3 }, speed: 99, colors: 'no', size: 'm' }));
    expect(loadDefaults(s)).toEqual({ ...DEFAULT_DEFAULTS, styles: { Haftarah: 'ok-slug' }, speed: 13, colors: true, size: 'm' });
    s.m.set(DEFAULTS_KEY, JSON.stringify({ layout: 'sideways' }));
    expect(loadDefaults(s).layout).toBe('both');
    // owner request: defaults saved before Both became the default (no lv) get Both; saved since, their choice stays
    s.m.set(DEFAULTS_KEY, JSON.stringify({ layout: 'text' }));
    expect(loadDefaults(s).layout).toBe('both');
    s.m.set(DEFAULTS_KEY, JSON.stringify({ layout: 'text', lv: 2 }));
    expect(loadDefaults(s).layout).toBe('text');
    expect(cleanDefaults([1, 2])).toEqual(DEFAULT_DEFAULTS);
    expect(loadDefaults(null)).toEqual(DEFAULT_DEFAULTS);
  });
  it('a throwing storage is survived', () => {
    const bad = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } };
    expect(loadDefaults(bad)).toEqual(DEFAULT_DEFAULTS);
    expect(saveDefaults(DEFAULT_DEFAULTS, bad)).toBe(false);
  });
  it('profileFromDefaults takes the style of the reading TYPE and every tab', () => {
    const d = { ...DEFAULT_DEFAULTS, styles: { Torah: 'ashkenazic-binder' }, speed: 2, colors: false, size: 's' as const };
    expect(profileFromDefaults(d, 'Torah')).toEqual({ ...DEFAULT_PROFILE, style: 'ashkenazic-binder', speed: 2, tabs: null, colors: false, size: 's' });
    expect(profileFromDefaults(d, 'Esther').style).toBeNull();
    expect(profileFromDefaults(DEFAULT_DEFAULTS, null)).toEqual(DEFAULT_PROFILE);
  });
  it('defaultsWith keeps other TYPEs and drops the tabs', () => {
    const d = { ...DEFAULT_DEFAULTS, styles: { Torah: 'a', Esther: 'b' }, speed: 4, colors: true, size: 'm' as const };
    const n = defaultsWith(d, 'Torah', { ...DEFAULT_PROFILE, style: 'c', speed: 8, tabs: ['KOHEN'], colors: false, size: 'l' });
    expect(n).toEqual({ ...DEFAULT_DEFAULTS, styles: { Torah: 'c', Esther: 'b' }, speed: 8, colors: false, size: 'l' });
    expect(defaultsWith(d, 'Torah', { ...DEFAULT_PROFILE }).styles).toEqual({ Esther: 'b' });
    expect(d.styles.Torah).toBe('a'); // not mutated
  });
});

describe('mobile storage: recent shared', () => {
  const e = (i: number, url = `${READ_PREFIX}noach?speed=${i}`): RecentShared => ({ url, label: `L${i}`, opened: 1000 + i });
  it('newest first, deduped by url, capped', () => {
    let l: RecentShared[] = [];
    for (let i = 0; i < 14; i++) l = addRecent(l, e(i));
    expect(l).toHaveLength(RECENT_MAX);
    expect(l[0].label).toBe('L13');
    l = addRecent(l, { ...e(5), opened: 5000, label: 'again' });
    expect(l[0]).toEqual({ url: e(5).url, label: 'again', opened: 5000 });
    expect(l.filter((x) => x.url === e(5).url)).toHaveLength(1);
  });
  it('round-trips and cleans what it loads', () => {
    const s = mem();
    const l = [e(2), e(1)];
    saveRecent(l, s);
    expect(loadRecent(s)).toEqual(l);
    s.m.set(RECENT_KEY, JSON.stringify([e(1), { url: 'https://evil/', label: 'x', opened: 1 }, { url: `${READ_PREFIX}X`, label: 3, opened: 1 },
      null, 'str', e(1), { ...e(3) }, { url: `${READ_PREFIX}Y`, label: 'y', opened: Infinity }]));
    expect(loadRecent(s)).toEqual([e(3), e(1)]);
    // slice 1's entries (/m/read/...) carry over under READ_PREFIX (the move); a bare /m/ entry names no reading: dropped
    s.m.set(RECENT_KEY, JSON.stringify([{ url: '/m/read/Noach?v=1&speed=3', label: 'old', opened: 9 }, { url: '/m/', label: 'home', opened: 8 }]));
    expect(loadRecent(s)).toEqual([{ url: `${READ_PREFIX}noach?speed=3`, label: 'old', opened: 9 }]);
    // old-form entries become their nice address (niceUrl.ts); one whose settings are all default is no shared profile now
    s.m.set(RECENT_KEY, JSON.stringify([{ url: `${READ_PREFIX}Mikeitz?v=1&style=sephardic-syrian-halab-aleppo&speed=6&colors=1&size=m`, label: 'a', opened: 9 },
      { url: `${READ_PREFIX}Noach?v=1&speed=4&colors=1&size=m`, label: 'b', opened: 8 }, { url: `${READ_PREFIX}noach?speed=6`, label: 'c', opened: 7 }]));
    expect(loadRecent(s).map((x) => x.url)).toEqual([`${READ_PREFIX}mikeitz?melody=syrian&speed=6`, `${READ_PREFIX}noach?speed=6`]);
    s.m.set(RECENT_KEY, '"nope"');
    expect(loadRecent(s)).toEqual([]);
    expect(cleanRecent({})).toEqual([]);
  });
});
