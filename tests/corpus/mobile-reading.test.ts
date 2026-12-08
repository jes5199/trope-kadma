// The mobile UI's reading lookups (src/mobile/reading.ts) and style slugs (profile.ts slugify) against the real data.
import { parseReadings } from '../../src/core/readings';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES } from '../../src/core/melody/styles';
import { gregorianToAbs } from '../../src/core/calendar/hebrew';
import { openRef, thisWeek } from '../../src/mobile/reading';
import { slugify, decodeReadingId, encodeReadingId } from '../../src/mobile/profile';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));

describe('mobile reading lookups', () => {
  it('positive control: the catalogue and styles are loaded', () => {
    expect(catalog.length).toBeGreaterThan(90);
    expect(styles.length).toBeGreaterThan(20);
  });
  it("this week's reading on 4-Dec-2026 is Vayeishev's Shabbat line (as the picker preselects)", () => {
    const ref = thisWeek(catalog, gregorianToAbs({ y: 2026, m: 12, d: 4 }), 'diaspora');
    expect(ref?.reading).toBe('Vayeishev');
    const o = openRef(ref!, catalog, db);
    expect('error' in o ? o.error : o.tabs[0].key).toBe('KOHEN');
  });
  it('opens a catalogue option with its tabs and title', () => {
    const o = openRef({ kind: 'catalog', reading: "B'reisheet", optionIdx: 0 }, catalog, db);
    if ('error' in o) throw new Error(o.error);
    expect(o.tabs.map((t) => t.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
    expect(o.styleType).toBe('Torah');
    expect(o.title).toContain("B'reisheet");
  });
  it('opens a custom range as one tab, typed by its book', () => {
    const t = openRef(decodeReadingId('GEN.1.1-2.3')!, catalog, db);
    if ('error' in t) throw new Error(t.error);
    expect(t.tabs).toHaveLength(1);
    expect(t.styleType).toBe('Torah');
    const e = openRef(decodeReadingId('EST.1.1-1.5')!, catalog, db);
    expect('error' in e ? e.error : e.styleType).toBe('Esther');
    const h = openRef(decodeReadingId('ISA.40.1-40.5')!, catalog, db);
    expect('error' in h ? h.error : h.styleType).toBe('Haftarah');
  });
  it('says what is wrong with a ref it cannot open', () => {
    const bad = [openRef({ kind: 'catalog', reading: 'Nope', optionIdx: 0 }, catalog, db),
      openRef({ kind: 'catalog', reading: 'Noach', optionIdx: 999 }, catalog, db),
      openRef(decodeReadingId('PSA.1.1-1.3')!, catalog, db), openRef(decodeReadingId('GEN.1.1-1.999')!, catalog, db),
      openRef(decodeReadingId('ZZZ.1.1-1.3')!, catalog, db)];
    for (const b of bad) expect('error' in b).toBe(true);
  });
  it('every catalogue reading name round-trips as a readingId', () => {
    for (const r of catalog) for (let i = 0; i < r.options.length; i++) {
      const ref = { kind: 'catalog' as const, reading: r.name, optionIdx: i };
      expect(decodeReadingId(encodeReadingId(ref))).toEqual(ref);
    }
  });
  it('style slugs are unique within each TYPE', () => {
    const seen = new Map<string, string>();
    for (const s of styles) {
      const k = `${s.type}/${slugify(s.name)}`;
      expect(seen.get(k), `${s.name} vs ${seen.get(k)}`).toBeUndefined();
      expect(slugify(s.name)).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      seen.set(k, s.name);
    }
  });
});
