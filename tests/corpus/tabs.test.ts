// M5 Task Y: tab labels by reading type, checked against every option of sedrot.xml.
import { CHAPTER_TAB_TYPES, parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { CHAPTER_VERSES } from '../../src/core/catalog/chapters';
import { expandRange } from '../../src/core/catalog/range';
import { parseReadings } from '../../src/core/readings';
import { rangeLabel } from '../../src/ui/AliyahTabs';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const readings = parseSedrot(readData('encodings/sedrot.xml'));
const options = readings.flatMap((r) => r.options);
const ALIYOT = new Set(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir', 'Chatan HaTorah', 'Chatan Bereisheet Bara']);
const opt = (reading: string, name: string): SedrotOption => {
  const o = readings.find((r) => r.name === reading)?.options.find((x) => x.name === name);
  if (!o) throw new Error(`no ${reading} / ${name}`);
  return o;
};
const verses = (rs: ReturnType<typeof expandRange>) => rs.map((r) => `${r.chapter}:${r.verse}`);

describe('CHAPTER_VERSES', () => {
  it('is the last real verse of every chapter in readings.jsonl, for every book a chapter-tab type uses', () => {
    const books = new Set(options.filter((o) => CHAPTER_TAB_TYPES.has(o.type)).flatMap((o) => o.parts.map((p) => p.range.book)));
    expect([...books].sort()).toEqual(['est', 'lam', 'psa', 'qoh', 'rut', 'sos']);
    for (const b of books) {
      expect(CHAPTER_VERSES[b].length, b).toBe(db.chapters(b).length);
      expect(CHAPTER_VERSES[b], b).toEqual(db.chapters(b).map((c) => db.lastVerse(b, c)));
    }
  });
});

describe('tab labels by reading type (docs/OBSERVED.md batch 3)', () => {
  it('Megillat Esther (one R1 = EST1:1-10:3) has "Ch. 1" … "Ch. 10", label only', () => {
    const tabs = tabParts(opt('Megillat Esther', 'Megillat Esther'));
    expect(tabs.map((t) => t.label)).toEqual(Array.from({ length: 10 }, (_, i) => `Ch. ${i + 1}`));
    expect(tabs.every((t) => t.hideRange)).toBe(true);
    expect(tabs[0].key).toBe('R1'); // the picker opens parts[0].key
    expect(tabs[9]).toMatchObject({ key: 'R1.10', range: { book: 'est', from: { ch: 10, v: 1 }, to: { ch: 10, v: 3 } } });
  });
  it('Psalm 150 has one tab "Ch. 150", label only', () => {
    expect(tabParts(opt('Tehillim by Chapter', 'Tehillim Chapter 150')).map((t) => [t.label, !!t.hideRange])).toEqual([['Ch. 150', true]]);
  });
  it('the Noach haftarah has "Section 1 / Isa. 54:1-55:5"', () => {
    const tabs = tabParts(opt('Noach', 'Most Ashkenazim'));
    expect(tabs.map((t) => [t.label, t.hideRange ? null : rangeLabel(t.range)])).toEqual([['Section 1', 'Isa. 54:1-55:5']]);
  });
  it('B\'reisheet keeps its aliyah names and the Maftir', () => {
    expect(tabParts(opt("B'reisheet", 'Shabbat')).map((t) => t.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir']);
  });
  it('a partial chapter tab shows its range (Demo Tehillim PSA150:1-150:3)', () => {
    expect(tabParts(opt('Demo - Tehillim', 'Demo - Tehillim')).map((t) => [t.label, !!t.hideRange])).toEqual([['Ch. 150', false]]);
  });
  it('a megillah repeat section has no tab of its own: Eichah R2=LAM5:21 rides on Ch. 5 (OBSERVED batch 10)', () => {
    const eichah = tabParts(opt('Megillot', 'Eichah (Lamentations)'));
    expect(eichah.map((t) => t.key)).toEqual(['R1', 'R1.2', 'R1.3', 'R1.4', 'R1.5']);
    expect(eichah.at(-1)).toMatchObject({ label: 'Ch. 5', hideRange: true, again: { key: 'R2', raw: 'LAM5:21-5:21' } });
    expect(eichah.slice(0, 4).every((t) => !t.again)).toBe(true);
    // Kohelet's R2=QOH12:13 the same way (UNVERIFIED: not seen)
    expect(tabParts(opt('Megillot', 'Kohelet (Ecclesiastes)')).at(-1)).toMatchObject({ label: 'Ch. 12', again: { raw: 'QOH12:13-12:13' } });
  });
  it('a haftarah keeps every section as a tab, with its RnNOTE (Shavuot Day 2; Shabbat HaGadol)', () => {
    const shav = readings.flatMap((r) => r.options).find((o) => o.name === 'Haftarah Day 2' && o.parts[0]?.raw === 'HAB2:20-2:20')!;
    expect(tabParts(shav).map((t) => [t.label, t.raw, t.note ?? null])).toEqual([
      ['Section 1', 'HAB2:20-2:20', null], ['Section 2', 'HAB3:1-3:19', 'Most congregations following the German and Italian rituals start here:']]);
    const hag = readings.flatMap((r) => r.options).find((o) => o.type === 'Haftarah' && o.parts.map((p) => p.raw).join() === 'MAL3:4-3:24,MAL3:23-3:23')!;
    expect(tabParts(hag).map((t) => t.label)).toEqual(['Section 1', 'Section 2']);
  });

  it('every option of sedrot.xml: labels follow its type; counts per type are pinned and non-zero', () => {
    const count: Record<string, number> = {};
    const bad: string[] = [];
    for (const o of options) {
      const tabs = tabParts(o);
      count[o.type] = (count[o.type] ?? 0) + tabs.length;
      const keys = tabs.map((t) => t.key);
      if (new Set(keys).size !== keys.length) bad.push(`${o.name}: duplicate keys ${keys}`);
      if (tabs[0]?.key !== o.parts[0]?.key) bad.push(`${o.name}: first tab ${tabs[0]?.key} is not parts[0] ${o.parts[0]?.key}`);
      for (const t of tabs) {
        const ok = CHAPTER_TAB_TYPES.has(o.type) ? t.label === `Ch. ${t.range.from.ch}` && t.range.from.ch === t.range.to.ch
          : o.type === 'Haftarah' ? /^Section [1-6]$/.test(t.label) && t.label.endsWith(t.key.slice(1))
          : ALIYOT.has(t.label) || !/^R\d$/.test(t.key) && t.label === t.key; // extras (STDMAFTIR …) pass through
        if (!ok) bad.push(`${o.type} ${o.name}: ${t.key} -> ${t.label}`);
      }
    }
    expect(bad).toEqual([]);
    expect(count).toEqual({
      Torah: count.Torah, Maftir: count.Maftir, HiHoliday: count.HiHoliday,
      // Esther 3 x 10 chapters + Demo; Eichah 3 x 5 + Demo (R2 rides on Ch. 5); Ruth 3x4, Shir 3x8, Kohelet 3x12 (R2 on
      // Ch. 12), 3 Demos.
      Haftarah: 411, Esther: 31, Eichah: 16, 'Ruth-Koheles-ShirHashirim': 75, Tehillim: 763,
    });
    for (const [t, n] of Object.entries(count)) expect(n, t).toBeGreaterThan(0);
  });

  it('a chapter-split part loses and gains no verse: its tabs expand to exactly the part\'s rows', () => {
    let n = 0;
    for (const o of options.filter((x) => CHAPTER_TAB_TYPES.has(x.type))) {
      const tabs = tabParts(o);
      for (const p of o.parts) {
        // a folded repeat section is carried by a tab as `again` (Eichah R2, Kohelet R2)
        const carrier = tabs.find((t) => t.again?.key === p.key);
        const mine = carrier ? [carrier.again!] : tabs.filter((t) => t.key === p.key || t.key.startsWith(`${p.key}.`));
        expect(mine.flatMap((t) => verses(expandRange(t.range, db))), `${o.name} ${p.key}`).toEqual(verses(expandRange(p.range, db)));
        n++;
      }
    }
    expect(n).toBe(225);
  });
});

// Bead tt-kmn: a holiday option (CYCLE 5) takes its reading's CYCLE 0 Maftir as the last tab.
describe('holiday Maftir tabs (CYCLE 5 options take the CYCLE 0 Maftir)', () => {
  const row = (o: SedrotOption) => tabParts(o).map((t) => `${t.key} ${t.raw}`);
  it('Simchat Torah "Ashkenazim and some Sephardim": Kohen … Chamishi, Chatan HaTorah, Chatan Bereishit Bara, Maftir NUM29:35-30:1 (m16-c-simchat-torah-open.png)', () => {
    expect(row(opt('Simchat Torah', 'Ashkenazim and some Sephardim'))).toEqual([
      'KOHEN DEU33:1-33:7', 'LEVI DEU33:8-33:12', 'SHLISHI DEU33:13-33:17', 'REVII DEU33:18-33:21', 'CHAMISHI DEU33:22-33:26',
      'CHATANHATORAH DEU33:27-34:12', 'CHATANBEREISHEETBARA GEN1:1-2:3', 'MAFTIR NUM29:35-30:1']);
    expect(row(opt('Simchat Torah', 'Some Sephardim')).at(-1)).toBe('MAFTIR NUM29:35-30:1');
    expect(tabParts(opt('Simchat Torah', 'Ashkenazim and some Sephardim')).slice(5).map((t) => t.label)).toEqual(['Chatan HaTorah', 'Chatan Bereisheet Bara', 'Maftir']);
  });
  it('Shabbat Rosh Hashanah Day 1-Holiday Melody (HiHoliday) ends with Maftir Num. 29:1-29:6 (m5-5-rh-open.png)', () => {
    const tabs = tabParts(opt('Rosh Hashanah', 'Shabbat Rosh Hashanah Day 1-Holiday Melody'));
    expect(tabs.map((t) => t.label)).toEqual(['Rishon', 'Sheini', 'Shlishi', "R'vi'i", 'Chamishi', 'Shishi', "Sh'vi'i", 'Maftir']);
    expect(tabs.at(-1)!.raw).toBe('NUM29:1-29:6');
  });
  it('the afternoon and weekday options (CYCLE 4) still get no Maftir', () => {
    expect(row(opt("B'reisheet", 'Weekday')).some((t) => t.startsWith('MAFTIR'))).toBe(false);
  });
});
