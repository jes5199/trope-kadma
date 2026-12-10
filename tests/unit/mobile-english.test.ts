// @vitest-environment happy-dom
// The modern view's English translation (src/mobile/english.ts): two settings, under the staff (`enStaff`, default on)
// and in the text pane (`enText`, default off): links, storage, old saved defaults; the text view drawing each verse's
// `xlat` under it, the staff each phrase under its notes; the lit phrase; the data's English-only rows (text only); and
// nothing for a verse with no translation.
import { h, render } from 'preact';
import { readData } from '../helpers/data';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { DEFAULT_PROFILE, decodeProfile, encodeProfile, type ReadingRef } from '../../src/mobile/profile';
import { parseRoute, routeUrl } from '../../src/mobile/niceUrl';
import { DEFAULTS_KEY, DEFAULT_DEFAULTS, defaultsWith, loadDefaults, profileFromDefaults, saveDefaults } from '../../src/mobile/storage';
import { openRef, type Opened } from '../../src/mobile/reading';
import { TextView } from '../../src/mobile/TextView';
import { paletteColors } from '../../src/mobile/settings';
import { englishOnly, tabRows } from '../../src/ui/store';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { tabStaff } from '../../src/ui/tabStaff';
import { stripDraws } from '../../src/mobile/staffStrip';
import { StaffView, createSungStore } from '../../src/mobile/StaffView';
import { rowPhrases, staffPhrases } from '../../src/mobile/english';
import { arial } from '../helpers/arial';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };
const range = (code: string, fc: number, fv: number, tc: number, tv: number): ReadingRef => ({ kind: 'range', code, from: { ch: fc, v: fv }, to: { ch: tc, v: tv } });
const tabRowsOf = (o: Opened) => { const t = tabRows(o.tabs[0], db); if ('error' in t) throw new Error(t.error); return t.rows; };
const open = (r: ReadingRef) => { const o = openRef(r, catalog, db); if ('error' in o) throw new Error(o.error); return o as Opened; };

describe('the two English settings', () => {
  it('under the staff on, in the text pane off, by default (profile and saved defaults)', () => {
    expect([DEFAULT_PROFILE.enStaff, DEFAULT_PROFILE.enText]).toEqual([true, false]);
    expect([DEFAULT_DEFAULTS.enStaff, DEFAULT_DEFAULTS.enText]).toEqual([true, false]);
    const d = loadDefaults(mem());
    expect([d.enStaff, d.enText]).toEqual([true, false]);
  });
  it('travel in a link only when not their default, each on its own', () => {
    expect(encodeProfile(DEFAULT_PROFILE)).not.toMatch(/en[st]=/);
    const flipped = { ...DEFAULT_PROFILE, enStaff: false, enText: true };
    expect(encodeProfile(flipped)).toMatch(/&ens=0&ent=1$/);
    expect(decodeProfile(new URLSearchParams(encodeProfile(flipped)))).toMatchObject({ enStaff: false, enText: true });
    expect(decodeProfile(new URLSearchParams('v=1&ent=1'))).toMatchObject({ enStaff: true, enText: true });
    expect(decodeProfile(new URLSearchParams('v=1&ens=x&ent=x'))).toMatchObject({ enStaff: true, enText: false });
    const ref = range('GEN', 1, 1, 1, 5);
    const url = routeUrl({ reading: ref, at: null, profile: flipped });
    expect(url).toMatch(/[?&]english-staff=off&english-text=on$/);
    expect(parseRoute(url.split('?')[0], `?${url.split('?')[1]}`).profile).toMatchObject({ enStaff: false, enText: true });
    expect(routeUrl({ reading: ref, at: null, profile: DEFAULT_PROFILE })).not.toMatch(/english/);
  });
  it('each persists in the saved defaults, off and on again, independently', () => {
    const s = mem();
    const mine = (d: typeof DEFAULT_DEFAULTS) => profileFromDefaults(d, 'Torah');
    let d = defaultsWith(DEFAULT_DEFAULTS, 'Torah', { ...mine(DEFAULT_DEFAULTS), enStaff: false });
    saveDefaults(d, s);
    expect(loadDefaults(s)).toMatchObject({ enStaff: false, enText: false });
    d = defaultsWith(d, 'Torah', { ...mine(d), enText: true });
    saveDefaults(d, s);
    expect(loadDefaults(s)).toMatchObject({ enStaff: false, enText: true });
    expect(mine(loadDefaults(s))).toMatchObject({ enStaff: false, enText: true });
    d = defaultsWith(d, 'Torah', { ...mine(d), enStaff: true, enText: false });
    saveDefaults(d, s);
    expect(loadDefaults(s)).toMatchObject({ enStaff: true, enText: false });
  });
  it('defaults saved before they existed (no keys, with or without the layout version) resolve to staff on, text off', () => {
    const s = mem();
    const { enStaff: _a, enText: _b, ...old } = DEFAULT_DEFAULTS;
    for (const saved of [{ ...old, lv: 2 }, old, { ...old, layout: 'text', lv: 2, colors: false }]) {
      s.m.set(DEFAULTS_KEY, JSON.stringify(saved));
      expect(loadDefaults(s)).toMatchObject({ enStaff: true, enText: false });
    }
    // and their other choices stay
    expect(loadDefaults(s)).toMatchObject({ layout: 'text', colors: false });
  });
});

describe('the English in the text pane (TextView english = enText)', () => {
  const draw = (o: Opened, extra: Record<string, unknown> = {}, tabIdx = 0) => {
    const root = document.createElement('div');
    render(h(TextView, { part: o.tabs[tabIdx], db, closing: undefined, colors: true, palette: paletteColors('v5'), pausal: false, px: 32,
      sung: null, selected: null, onTap: () => {}, ...extra }), root);
    return root;
  };
  const gen = open(range('GEN', 1, 1, 1, 5));
  const xlat = (ch: number, v: number) => db.verses.find((r) => r.book === 'gen' && r.chapter === ch && r.verse === v)!.xlat;

  it('Gen 1:1-5: one English line per verse, after it, the ^ gone, LTR, lang en', () => {
    const root = draw(gen, { english: true });
    const ens = [...root.querySelectorAll('p.m-en')];
    expect(ens.map((e) => e.getAttribute('data-verse'))).toEqual(['1:1', '1:2', '1:3', '1:4', '1:5']);
    expect(xlat(1, 2)).toContain('^'); // positive control: the source has phrase marks
    for (const [i, e] of ens.entries()) {
      expect(e.getAttribute('lang')).toBe('en');
      expect(e.getAttribute('dir')).toBe('ltr');
      expect(e.textContent).toBe(xlat(1, i + 1).split('^').map((c) => c.trim()).join(' '));
      expect(e.textContent).not.toContain('^');
      expect(e.previousElementSibling?.classList.contains('m-verse')).toBe(true);
      expect(e.querySelector('[role=button], [data-key]')).toBeNull(); // not a tap target
    }
    expect(ens[1].querySelectorAll('.m-en-ph').length).toBe(xlat(1, 2).split('^').length);
  });
  it('absent when off (and by default when the prop is not given)', () => {
    expect(draw(gen, { english: false }).querySelector('.m-en')).toBeNull();
    expect(draw(gen).querySelector('.m-en')).toBeNull();
    // the Hebrew words are the same either way
    expect(draw(gen, { english: true }).querySelectorAll('[data-key]').length).toBe(draw(gen, { english: false }).querySelectorAll('[data-key]').length);
  });
  it('the English stays plain: no phrase lit for a selected or a sung word (jes)', () => {
    expect(draw(gen, { english: true }).querySelector('.m-en-ph.cur')).toBeNull();
    const sel = draw(gen, { english: true, selected: '1.0' });
    expect(sel.querySelectorAll('.m-en-ph').length).toBeGreaterThan(1);
    expect(sel.querySelector('.m-en-ph.cur')).toBeNull();
    const n = sel.querySelectorAll('[data-key^="1."]').length;
    expect(draw(gen, { english: true, selected: '0.0', sung: `1.${n - 1}` }).querySelector('.m-en-ph.cur')).toBeNull();
  });
  it('a verse with no translation in the data (Hab 2:18-19, a Go to range) shows none, and no error', () => {
    // every catalogue reading's verses are translated; only verses outside them have none (Hab 2:1-19, Neh 7:1-71, ...)
    const hab = open(range('HAB', 2, 18, 2, 20));
    const root = draw(hab, { english: true });
    expect(root.querySelectorAll('p.m-verse').length).toBe(3);
    expect([...root.querySelectorAll('p.m-en')].map((e) => e.getAttribute('data-verse'))).toEqual(['2:20']);
    expect(root.querySelector('.m-error')).toBeNull();
  });
  it('Psalms, megillot and haftarot have it', () => {
    const named = (n: string) => open({ kind: 'catalog', reading: n, optionIdx: 0 });
    for (const [what, o] of [['Tehillim', named('Demo - Tehillim')], ['Esther', open(range('EST', 1, 1, 1, 3))], ['Isaiah', open(range('ISA', 66, 1, 66, 3))]] as const) {
      const root = draw(o, { english: true });
      expect(root.querySelectorAll('p.m-en').length, what).toBe(root.querySelectorAll('p.m-verse').length);
    }
  });
  it("the data's English-only rows: Shir HaShirim 8:13 after the reading's last verse, only with English on", () => {
    const sos = catalog.find((r) => r.name === 'Megillat Shir HaShirim (Song of Songs)')!;
    const o = open({ kind: 'catalog', reading: sos.name, optionIdx: 0 });
    const last = o.tabs.length - 1;
    const eo = englishOnly(o.option, o.tabs[last], db);
    expect(eo.after.map((e) => `${e.chapter}:${e.verse}`)).toEqual(['8:13']);
    const on = draw(o, { english: true, englishOnly: eo }, last);
    const only = on.querySelectorAll('.m-en-only');
    expect(only.length).toBe(1);
    expect(only[0].getAttribute('data-en-only')).toBe('8:13');
    expect(only[0].previousElementSibling?.getAttribute('data-verse')).toBe('8:14');
    expect(draw(o, { english: false, englishOnly: eo }, last).querySelector('.m-en-only')).toBeNull();
  });
});

describe('the English under the staff (StaffView english = enStaff)', () => {
  const common = parseTropedefs(readData('encodings/tropedef.xml'), 'tropedef.xml')[0];
  const gen = open(range('GEN', 1, 1, 1, 5));
  const st = tabStaff(gen.tabs[0], db, common, gen.option.type, { tabs: gen.tabs });
  if ('error' in st) throw new Error(st.error);
  const phrases = rowPhrases(st.rows, 'gen');
  const draws = stripDraws(st.items, st.rows, st.decor, arial);
  const drawStaff = (extra: Record<string, unknown> = {}) => {
    const root = document.createElement('div');
    render(h(StaffView, { tab: gen.tabs[0].key, items: st.items, rows: st.rows, decor: st.decor, againEv: st.againEv, sung: createSungStore(),
      selected: null, onTap: () => {}, scale: 1.1, book: 'gen', ...extra }), root);
    return root;
  };

  it('every phrase of Gen 1:1-5, in order, each starting at its first note, the text the classic pane\'s chunks', () => {
    const all = draws.flatMap((d) => staffPhrases(d, phrases));
    const want = phrases.flatMap((p, v) => (p ? p.chunks.map((c, i) => ({ key: `${v}.${i}`, text: c.join(' ') })) : []));
    expect(want.length).toBeGreaterThan(10);
    expect(all.map((p) => ({ key: p.key, text: p.text }))).toEqual(want);
    for (const d of draws) {
      for (const p of staffPhrases(d, phrases)) {
        const first = d.hits.filter((x) => x.note && phrases[x.verse]?.ofWord[x.word] === p.phrase && x.verse === p.verse);
        expect(p.x).toBe(Math.min(...first.map((x) => x.bx1)));
      }
      const xs = staffPhrases(d, phrases).map((p) => p.x);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
    }
  });
  it('drawn below each system, LTR, lang en; absent when off', () => {
    const on = drawStaff({ english: true });
    const bands = [...on.querySelectorAll('.m-sys')];
    expect(bands.length).toBe(draws.length);
    for (const b of bands) {
      expect(b.firstElementChild?.tagName.toLowerCase()).toBe('svg');
      const en = b.querySelector('.m-staff-en');
      expect(en?.previousElementSibling?.tagName.toLowerCase()).toBe('svg');
      expect(en?.getAttribute('lang')).toBe('en');
      expect(en?.getAttribute('dir')).toBe('ltr');
    }
    expect(on.querySelector('.m-staff-en-ph')?.textContent).toBe(phrases[0]!.chunks[0].join(' '));
    expect(drawStaff({ english: false }).querySelector('.m-staff-en')).toBeNull();
    expect(drawStaff().querySelector('.m-staff-en')).toBeNull();
  });
  it('the English under the staff stays plain: no phrase marked for a selected or a sung word (jes)', () => {
    expect(drawStaff({ english: true }).querySelector('.m-staff-en-ph.cur')).toBeNull();
    const sel = drawStaff({ english: true, selected: '1.0' });
    expect(sel.querySelectorAll('.m-staff-en-ph').length).toBeGreaterThan(1);
    expect(sel.querySelector('.m-staff-en-ph.cur')).toBeNull();
    const store = createSungStore();
    const lastNote = st.items.filter((it) => it.kind === 'note' && it.verse === 1).at(-1)!;
    store.set({ tab: gen.tabs[0].key, offset: 0, local: lastNote.ev });
    const sung = drawStaff({ english: true, selected: '0.0', sung: store });
    expect(sung.querySelector('.m-staff-en-ph.cur')).toBeNull();
  });
  it('a verse with no translation (Hab 2:18-19) has none under the staff, the translated one has', () => {
    const hab = open(range('HAB', 2, 18, 2, 20));
    const p = rowPhrases(tabRowsOf(hab), 'hab');
    expect(p.map((x) => !!x)).toEqual([false, false, true]);
  });
});
