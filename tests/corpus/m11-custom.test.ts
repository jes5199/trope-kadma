// M11 custom readings against readings.jsonl: the Edit panel's lists, the catalogue entries the reader opens, and the
// strict import of an exchange file (.ttreading, our own format: docs/CUSTOM-READINGS.md) with hostile files.
import { parseReadings } from '../../src/core/readings';
import { tabParts } from '../../src/core/catalog/sedrot';
import {
  CUSTOM_PREFIX, chapterLimit, chapterList, customCatalog, pad2, rangeProblem, totalProblem, toChapterList, toVerseList, verseList, type CustomReading,
} from '../../src/core/custom/custom';
import { buildExchange, exchangeFileName, MAX_BYTES, NO_OPTIONS, parseExchange } from '../../src/core/custom/exchange';
import { rangeLabel } from '../../src/ui/AliyahTabs';
import { readData } from '../helpers/data';
import { importReading } from '../../src/ui/custom/importFile';
import { DEFAULT_PREFS } from '../../src/ui/store';
import type { ExportOptions } from '../../src/core/custom/exchange';
import type { Style } from '../../src/core/melody/tropedef';

const db = parseReadings(readData('readings.jsonl'));
const FULL: CustomReading = { name: 'Door Torah full', type: 'torah', slots: { KOHEN: 'GEN1:1-1:5', LEVI: 'GEN1:5-1:7', SHLISHI: 'GEN1:8-1:10',
  REVII: 'EXO20:1-20:4', CHAMISHI: 'LEV19:1-19:2', SHISHI: 'NUM6:22-7:2', SHVII: 'DEU34:10-34:12', MAFTIR: 'GEN50:24-50:26' } };

describe('the Edit panel lists (door msg 50622)', () => {
  it('positive control: the corpus is loaded (Genesis has 50 chapters with text)', () => {
    expect(chapterList(db, 'GEN')).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  });
  it('Haftarah chapters are only those with text: Isaiah as c25 shows', () => {
    expect(chapterList(db, 'ISA').map(pad2)).toEqual(['01', '06', '07', '09', '10', '11', '12', '27', '28', '29', '40', '41', '42', '43',
      '44', '49', '50', '51', '52', '54', '55', '56', '57', '58', '60', '61', '62', '63', '66']);
  });
  it('Hosea: 02 11 12 13 14 from the data (the original also lists 01, which has no text here: docs/OBSERVED.md M11)', () => {
    expect(chapterList(db, 'HOS').map(pad2)).toEqual(['02', '11', '12', '13', '14']);
  });
  it('High Holidays Torah chapters: the observed table (c41, c50, c51; door msgs 50632, 50639); whole-chapter verses', () => {
    const hh = chapterLimit('hh-torah');
    expect(chapterList(db, 'GEN', hh).map(pad2)).toEqual(['01', '02', '03', '04', '18', '21', '22', '50']);
    expect([chapterList(db, 'NUM', hh), chapterList(db, 'LEV', hh), chapterList(db, 'DEU', hh)]).toEqual([[29], [16, 19], [29, 30]]);
    expect(verseList(db, 'GEN', 18).length).toBe(33);
    expect(verseList(db, 'GEN', 3).length).toBe(24);
    expect(toChapterList(db, 'GEN', 3, hh)).toEqual([3, 4, 18, 21, 22, 50]);
    expect(chapterLimit('torah')).toBeUndefined();
    expect(chapterList(db, 'GEN', chapterLimit('torah')).length).toBe(50);
  });
  it('Isaiah 1: verses 01 … 31 (c26)', () => {
    expect(verseList(db, 'ISA', 1).map(pad2).slice(0, 3)).toEqual(['01', '02', '03']);
    expect(verseList(db, 'ISA', 1).length).toBe(31);
  });
  it('To chapter starts at the starting chapter; To verse at the starting verse in that chapter, else at 01 (c07)', () => {
    expect(toChapterList(db, 'GEN', 49)).toEqual([49, 50]);
    expect(toChapterList(db, 'ISA', 50)[0]).toBe(50);
    expect(toVerseList(db, 'GEN', 2, 2, 2)[0]).toBe(2);
    expect(toVerseList(db, 'GEN', 2, 2, 3).map(pad2).slice(0, 2)).toEqual(['01', '02']);
    expect(toVerseList(db, 'GEN', 2, 2, 3).length).toBe(24); // c07: 01 … 24
    expect(toVerseList(db, 'GEN', 1, 5, 1).every((v) => v >= 5)).toBe(true);
  });
  it('a slot range must exist, be of the type\'s books and not run backwards; overlaps are fine', () => {
    expect(rangeProblem(db, 'torah', 'GEN1:5-1:7')).toBeNull();
    expect(rangeProblem(db, 'torah', 'GEN1:5-1:4')).toMatch(/reversed/);
    expect(rangeProblem(db, 'torah', 'GEN51:1-51:2')).toMatch(/missing/);
    expect(rangeProblem(db, 'torah', 'ISA1:1-1:2')).toMatch(/not a book/);
    expect(rangeProblem(db, 'hh-torah', 'EXO1:1-1:2')).toMatch(/not a book/);
    expect(rangeProblem(db, 'haftarah', 'HOS1:1-1:2')).toMatch(/missing/);
    expect(rangeProblem(db, 'torah', 'gen1:1-1:2')).toMatch(/not a range/);
  });
});

describe('opening one: the catalogue entry', () => {
  const [r] = customCatalog([FULL], db);
  // c20 shows "Rishon / Gen. 1:1-1:5" … "Maftir / Gen. 50:24-50:26" (docs/OBSERVED.md M11); the other books' spelling is
  // R-TAB-ABBREV-CODE (ui/books.ts, reference b61: "Exo." gv/1b-opened.png, "Deu." b53 5a-deu1_12-top.png), "Ex."/"Deut." before.
  it('the title is the custom name, one tab per slot labelled as c20 shows', () => {
    expect(r.name).toBe(CUSTOM_PREFIX + 'Door Torah full');
    expect(r.title).toBe('Door Torah full');
    const tabs = tabParts(r.options[0]);
    expect(tabs.map((t) => `${t.label} / ${rangeLabel(t.range)}`)).toEqual([
      'Rishon / Gen. 1:1-1:5', 'Sheini / Gen. 1:5-1:7', 'Shlishi / Gen. 1:8-1:10', "R'vi'i / Exo. 20:1-20:4", 'Chamishi / Lev. 19:1-19:2',
      "Shishi / Num. 6:22-7:2", "Sh'vi'i / Deu. 34:10-34:12", 'Maftir / Gen. 50:24-50:26']);
  });
  it('a reading with no usable slot is not openable; a bad slot is left out', () => {
    expect(customCatalog([{ name: 'x', type: 'torah', slots: {} }], db)).toEqual([]);
    const [y] = customCatalog([{ name: 'y', type: 'torah', slots: { KOHEN: 'GEN1:1-1:2', LEVI: 'GEN60:1-60:2' } }], db);
    expect(y.options[0].parts.map((p) => p.key)).toEqual(['KOHEN']);
  });
});

describe('the exchange file (.ttreading): export → import', () => {
  const opts = { useMyMelody: true, hideMusic: true, hebrewInMusic: false };
  const melodies = { Torah: 'Ashkenazic - Common Melody' };
  const text = buildExchange({ reading: FULL, options: opts, melodies });
  const known = (t: string, n: string) => t === 'Torah' && n === 'Ashkenazic - Common Melody';
  const mutate = (f: (d: Record<string, any>) => void) => { const d = JSON.parse(text); f(d); return JSON.stringify(d); };
  const err = (s: string) => { const r = parseExchange(s, db, known); expect(r.ok).toBe(false); return r.ok ? '' : r.error; };

  it('round-trips the reading, the three options and the melodies', () => {
    const r = parseExchange(text, db, known);
    expect(r).toEqual({ ok: true, value: { reading: FULL, options: opts, melodies } });
    expect(JSON.parse(text)).toMatchObject({ format: 'tropetrainer-reading', version: 1 });
  });
  it('without "Use my melody setting" no melodies are written', () => {
    expect(JSON.parse(buildExchange({ reading: FULL, options: NO_OPTIONS, melodies }))).not.toHaveProperty('melodies');
  });
  it('the file name: the reading name with underscores', () => {
    expect(exchangeFileName('Door Torah full')).toBe('Door_Torah_full.ttreading');
    expect(exchangeFileName('../../etc/pass wd')).toBe('etcpass_wd.ttreading');
    expect(exchangeFileName('שבת')).toBe('custom_reading.ttreading');
  });
  it('hostile: huge, not JSON, wrong format/version, prototype keys, extra fields', () => {
    expect(err(' '.repeat(MAX_BYTES + 1))).toMatch(/larger/);
    expect(err('<READINGS><READING NAME="x" TYPE="Torah"/></READINGS>')).toMatch(/not JSON/);
    expect(err('[]')).toMatch(/not a custom reading/);
    expect(err(mutate((d) => { d.format = 'other'; }))).toMatch(/format/);
    expect(err(mutate((d) => { d.version = 2; }))).toMatch(/version 2/);
    expect(err(text.replace('"format"', '"__proto__": {"polluted": true}, "format"'))).toMatch(/unknown field "__proto__"/);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(err(mutate((d) => { d.licence = 'x'; }))).toMatch(/unknown field "licence"/);
    expect(err(mutate((d) => { d.reading.extra = 1; }))).toMatch(/unknown field/);
  });
  it('hostile: wrong type, slots of another type, bad ranges, no slots', () => {
    expect(err(mutate((d) => { d.reading.type = 'Torah'; }))).toMatch(/Unknown reading type/);
    expect(err(mutate((d) => { d.reading.type = 'haftarah'; }))).toMatch(/unknown field "KOHEN"/);
    expect(err(mutate((d) => { d.reading.slots.KOHEN = 'GEN1:5-1:1'; }))).toMatch(/reversed/);
    expect(err(mutate((d) => { d.reading.slots.KOHEN = 'GEN99:1-99:2'; }))).toMatch(/missing/);
    expect(err(mutate((d) => { d.reading.slots.KOHEN = 'ISA1:1-1:2'; }))).toMatch(/not a book/);
    expect(err(mutate((d) => { d.reading.slots.KOHEN = 7; }))).toMatch(/not a range/);
    expect(err(mutate((d) => { d.reading.slots = {}; }))).toMatch(/no verses/);
  });
  it('hostile: injected XML or markup in the name or a range', () => {
    expect(err(mutate((d) => { d.reading.slots.KOHEN = 'GEN1:1-1:5"/><READING NAME="x'; }))).toMatch(/not a range/);
    expect(err(mutate((d) => { d.reading.name = 'a\u0000b'; }))).toMatch(/control/);
    expect(err(mutate((d) => { d.reading.name = 'x'.repeat(65); }))).toMatch(/longer/);
    expect(err(mutate((d) => { d.reading.name = '   '; }))).toMatch(/empty/);
    // markup in a name is allowed as text: it is stored escaped (unit test) and only ever rendered as text
    const r = parseExchange(mutate((d) => { d.reading.name = '<img src=x onerror=alert(1)>'; }), db, known);
    expect(r.ok && r.value.reading.name).toBe('<img src=x onerror=alert(1)>');
  });
  it('hostile: options and melodies', () => {
    expect(err(mutate((d) => { d.options.hideMusic = 'yes'; }))).toMatch(/hideMusic/);
    expect(err(mutate((d) => { d.options.unlock = true; }))).toMatch(/unknown field "unlock"/);
    expect(err(mutate((d) => { d.melodies = { Torah: 'Nonexistent style' }; }))).toMatch(/No melody style/);
    expect(err(mutate((d) => { d.melodies = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`T${i}`, 's'])); }))).toMatch(/More than 8/);
    expect(err(mutate((d) => { d.options.useMyMelody = false; }))).toMatch(/without useMyMelody/);
  });
});

describe('the verse caps (MAX_SLOT_VERSES, MAX_TOTAL_VERSES)', () => {
  it('GEN1:1-50:26 (all of Genesis) is refused, in the form (rangeProblem) and in an import', () => {
    expect(rangeProblem(db, 'torah', 'GEN1:1-50:26')).toMatch(/at most 300/);
    const big = buildExchange({ reading: { name: 'Big', type: 'torah', slots: { KOHEN: 'GEN1:1-50:26' } }, options: NO_OPTIONS, melodies: {} });
    const r = parseExchange(big, db);
    expect(r.ok ? '' : r.error).toMatch(/at most 300/);
  });
  it('the longest real readings fit; the total is capped too', () => {
    expect(rangeProblem(db, 'torah', 'NUM32:1-32:42')).toBeNull(); // within the longest aliyah's size
    expect(rangeProblem(db, 'megillah', 'QOH1:1-12:14')).toBeNull(); // a whole Kohelet in one slot (222)
    const slots = { KOHEN: 'GEN1:1-10:32', LEVI: 'GEN11:1-20:18', SHLISHI: 'GEN21:1-28:22' }; // 3 slots, < 300 each
    expect(totalProblem(db, slots)).toMatch(/at most 750/);
    expect(totalProblem(db, { KOHEN: 'GEN1:1-10:32' })).toBeNull();
    const t = buildExchange({ reading: { name: 'Long', type: 'torah', slots }, options: NO_OPTIONS, melodies: {} });
    const r = parseExchange(t, db);
    expect(r.ok ? '' : r.error).toMatch(/at most 750/);
  });
});

describe('importing (ui/custom/importFile.ts)', () => {
  const style = { type: 'Torah', name: 'Ashkenazic - Sephardic Yerushalmi' } as unknown as Style;
  const prefs = { ...DEFAULT_PREFS, styles: { Torah: 'Ashkenazic - Common Melody' } };
  const file = (o: ExportOptions, m: Record<string, string> = {}) => buildExchange({ reading: FULL, options: o, melodies: m });
  it('saves the reading and applies only the ticked options', () => {
    const r = importReading(file({ useMyMelody: true, hideMusic: true, hebrewInMusic: true }, { Torah: style.name }), { db, list: [], prefs, styles: [style] });
    expect(r.ok && r.list).toEqual([FULL]);
    expect(r.ok && [r.prefs.styles.Torah, r.prefs.showMusic, r.prefs.hebrewUnderMusic]).toEqual([style.name, false, true]);
    const none = importReading(file(NO_OPTIONS), { db, list: [], prefs, styles: [style] });
    expect(none.ok && none.prefs).toEqual(prefs);
    expect(none.ok && none.message).toBe('Custom reading Door Torah full was imported.');
  });
  it('replaces a reading of the same name; refuses a new one past 64', () => {
    const r = importReading(file(NO_OPTIONS), { db, list: [{ ...FULL, slots: { KOHEN: 'GEN2:1-2:3' } }], prefs, styles: null });
    expect(r.ok && r.list).toEqual([FULL]);
    expect(r.ok && r.message).toMatch(/replaced/);
    expect(r.ok && r.replaces).toBe(true); // the form and the drop ask before storing it
    expect(importReading(file(NO_OPTIONS), { db, list: [], prefs, styles: null })).toMatchObject({ ok: true, replaces: false });
    const many = Array.from({ length: 64 }, (_, i) => ({ name: `r${i}`, type: 'torah' as const, slots: { KOHEN: 'GEN1:1-1:2' } }));
    const full = importReading(file(NO_OPTIONS), { db, list: many, prefs, styles: null });
    expect(full.ok).toBe(false);
    expect(full.ok ? '' : full.message).toMatch(/already 64/);
  });
  it('a melody the student lacks is refused', () => {
    const r = importReading(file({ ...NO_OPTIONS, useMyMelody: true }, { Torah: 'Made-up' }), { db, list: [], prefs, styles: [style] });
    expect(r.ok ? '' : r.message).toMatch(/No melody style "Made-up"/);
  });
});
