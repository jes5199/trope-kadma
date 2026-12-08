// The mobile reader's tab info bar (owner request) and book heading (owner request): every tab label the catalogue and the
// custom readings can produce has a description, and every book a tab can show has both heading names.
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts, type Part } from '../../src/core/catalog/sedrot';
import { CUSTOM_TYPES, customCatalog } from '../../src/core/custom/custom';
import { BOOK_CODES } from '../../src/core/catalog/range';
import { BOOK_IDS, bookNames } from '../../src/mobile/bookNames';
import { FIXED, rangeLabel, tabDescription, tabInfo } from '../../src/mobile/tabInfo';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));

/** Every tab of every catalogue option and every custom type's slots (each slot filled with a range of its first book). */
function allTabs(): Part[] {
  const out: Part[] = [];
  for (const r of catalog) for (const o of r.options) {
    try { out.push(...tabParts(o)); } catch { /* an unexpandable range: no tabs (known data issues) */ }
  }
  for (const t of CUSTOM_TYPES) {
    const book = t.books[0];
    const slots = Object.fromEntries(t.slots.map((s, i) => [s.key, `${book.code}1:${i + 1}-1:${i + 1}`]));
    for (const e of customCatalog([{ name: `test ${t.id}`, type: t.id, slots }], db)) for (const o of e.options) { const t = tabParts(o); customN += t.length; out.push(...t); }
  }
  return out;
}
let customN = 0;
const tabs = allTabs();

describe('tab info (src/mobile/tabInfo.ts)', () => {
  it('walks a real corpus: aliyot, sections, chapters, Simchat Torah and custom readings are all there', () => {
    const labels = new Set(tabs.map((t) => t.label));
    expect(tabs.length).toBeGreaterThan(2000);
    expect(customN).toBeGreaterThanOrEqual(CUSTOM_TYPES.length);
    for (const l of ['Rishon', "Sh'vi'i", 'Maftir', 'Section 1', 'Section 2', 'Ch. 1', 'Ch. 150', 'Chatan HaTorah', 'Chatan Bereisheet Bara'])
      expect(labels, l).toContain(l);
  });
  it('every label a tab can carry has a non-empty description', () => {
    const missing = [...new Set(tabs.filter((t) => !tabDescription(t.label, t.range.book)?.trim()).map((t) => `${t.label} (${t.range.book})`))];
    expect(missing).toEqual([]);
    for (const [k, v] of Object.entries(FIXED)) expect(v.length, k).toBeGreaterThan(20);
  });
  it('an unknown label gets null, not an empty description', () => {
    expect(tabDescription('Whatever', 'gen')).toBeNull();
    expect(tabInfo({ key: 'X', label: 'Whatever', range: { book: 'gen', from: { ch: 1, v: 1 }, to: { ch: 1, v: 2 } }, raw: '' })).toBeNull();
  });
  it('the range line', () => {
    expect(rangeLabel({ book: 'gen', from: { ch: 37, v: 1 }, to: { ch: 37, v: 11 } })).toBe('Gen. 37:1–11');
    expect(rangeLabel({ book: 'deu', from: { ch: 33, v: 27 }, to: { ch: 34, v: 12 } })).toBe('Deu. 33:27–34:12') // R-TAB-ABBREV-CODE (b61);
    expect(rangeLabel({ book: '1ki', from: { ch: 7, v: 40 }, to: { ch: 7, v: 40 } })).toBe('1Ki. 7:40') // R-TAB-ABBREV-CODE (b61);
    const eichah = tabs.find((t) => t.again && t.range.book === 'lam')!;
    expect(tabInfo(eichah)?.range).toBe('Lam. 5:1–22, then 5:21 again');
    expect(tabInfo(eichah)?.text).toMatch(/^Chapter 5 of the Book of Lamentations, read on Tisha B'Av\.$/);
  });
});

describe('book heading names (src/mobile/bookNames.ts)', () => {
  it('39 books, each with a pointed Hebrew name and an English one', () => {
    expect(BOOK_IDS).toHaveLength(39);
    expect(new Set(BOOK_IDS).size).toBe(39);
    for (const id of BOOK_IDS) {
      const n = bookNames(id)!;
      expect(n.he, id).toMatch(/[א-ת]/);
      expect(n.he, id).toMatch(/[ְ-ּ]/); // pointed
      expect(n.en, id).toMatch(/^[1-3A-Z]/); // "1 Samuel": R-BOOK-HEAD-NUMERAL (b61)
      expect(n.en, id).not.toBe(id);
    }
    expect(bookNames('gen')).toEqual({ he: 'בְּרֵאשִׁית', en: 'Genesis' });
    expect(bookNames('zec')).toEqual({ he: 'זְכַרְיָה', en: 'Zechariah' });
    expect(bookNames('xyz')).toBeNull();
  });
  it('every book the catalogue can show (and every book code) has its names', () => {
    const shown = new Set(tabs.map((t) => t.range.book));
    expect(shown.size).toBeGreaterThan(25);
    for (const id of [...shown, ...Object.values(BOOK_CODES)]) expect(bookNames(id), id).not.toBeNull();
  });
});
