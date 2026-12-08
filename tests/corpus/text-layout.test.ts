// Bead tt-wi9 (paragraph layout by WRAPPED) and the Maftir tab's heading (bonus-maftir-tab-display.png).
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { renderVerse } from '../../src/core/notation/render';
import { CONTINUES_EARLIER, CONTINUES_LATER, continuesEarlier, continuesLater, drawnLineBreaks, layoutLines, paragraphLayout, tabHeading } from '../../src/ui/layout';
import { resolveSelection } from '../../src/ui/store';
import { bookName } from '../../src/ui/books';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const readings = parseSedrot(readData('encodings/sedrot.xml'));
const opt = (reading: string, name: string): SedrotOption => {
  const o = readings.find((r) => r.name === reading)?.options.find((x) => x.name === name);
  if (!o) throw new Error(`no ${reading} / ${name}`);
  return o;
};

describe('paragraph layout (tt-wi9)', () => {
  it('observed: Eichah, Ruth and the Noach haftarah are a paragraph; Esther, Torah and Psalms are not', () => {
    expect(paragraphLayout(opt('Megillot', 'Eichah (Lamentations)'))).toBe(true);
    expect(paragraphLayout(opt('Megillot', 'Megillat Ruth'))).toBe(true);
    expect(paragraphLayout(opt('Noach', 'Most Ashkenazim'))).toBe(true);
    expect(paragraphLayout(opt('Megillat Esther', 'Megillat Esther'))).toBe(false);
    expect(paragraphLayout(opt("B'reisheet", 'Shabbat'))).toBe(false);
    expect(paragraphLayout(opt('Tehillim by Chapter', 'Tehillim Chapter 150'))).toBe(false);
  });
  it('UNVERIFIED (by WRAPPED): Shir HaShirim is a paragraph, Kohelet is not', () => {
    expect(paragraphLayout(opt('Megillot', 'Shir HaShirim (Song of Songs)'))).toBe(true);
    expect(paragraphLayout(opt('Megillot', 'Kohelet (Ecclesiastes)'))).toBe(false);
  });
  it('by type across sedrot.xml: every Eichah, Ruth and Shir HaShirim option is a paragraph; Kohelet, Esther, Torah are not', () => {
    const tally: Record<string, string> = {};
    for (const o of readings.flatMap((r) => r.options)) {
      const k = `${o.type}:${o.parts[0]?.range.book}`;
      const v = paragraphLayout(o) ? 'para' : 'lines';
      tally[k] = tally[k] && tally[k] !== v ? 'mixed' : v;
    }
    expect([tally['Eichah:lam'], tally['Ruth-Koheles-ShirHashirim:rut'], tally['Ruth-Koheles-ShirHashirim:sos'], tally['Ruth-Koheles-ShirHashirim:qoh'],
      tally['Esther:est'], tally['Torah:gen']]).toEqual(['para', 'para', 'para', 'lines', 'lines', 'lines']);
  });
  it('a WRAPPED="FALSE" option drops the data\'s line breaks even with the line-breaks preference on; "TRUE" keeps them', () => {
    const x = (w: string) => parseSedrot(`<SEDROT><READING NAME="r"><OPTION TYPE="Eichah" WRAPPED="${w}" NAME="o" R1="LAM1:1-1:3"/></READING></SEDROT>`)[0].options[0];
    expect([drawnLineBreaks(x('FALSE'), true), drawnLineBreaks(x('False'), true), drawnLineBreaks(x('TRUE'), true), drawnLineBreaks(x('TRUE'), false)])
      .toEqual([false, false, true, false]);
  });
  it('Eichah 1:1-3 as the view lays it out (line-breaks preference on) is one flowing run: the data\'s line breaks are not drawn', () => {
    const verses = [1, 2, 3].map((v) => ({ chapter: 1, verse: v, words: renderVerse(db.verse('lam', 1, v)!.text, { book: 'lam' }) }));
    expect(layoutLines(verses, true).length).toBeGreaterThan(3); // the data breaks Eichah into poetic lines
    const para = layoutLines(verses, drawnLineBreaks(opt('Megillot', 'Eichah (Lamentations)'), true));
    expect(para).toHaveLength(1);
    expect(para[0].filter((p) => p.vn).map((p) => p.vn)).toEqual(['1:1', '2', '3']); // verse numbers inline
  });
});

describe('Maftir tab: "(Reading continues with an earlier verse:)"', () => {
  it("B'reisheet Shabbat: the Maftir 6:5-8 repeats Sh'vi'i's last verses", () => {
    expect(continuesEarlier(tabParts(opt("B'reisheet", 'Shabbat')), 'MAFTIR')).toBe(true);
  });
  it("not on the other tabs, and not on Simchat Torah's Maftir (Num. after Gen.)", () => {
    const tabs = tabParts(opt("B'reisheet", 'Shabbat'));
    expect(tabs.filter((t) => continuesEarlier(tabs, t.key)).map((t) => t.key)).toEqual(['MAFTIR']);
    expect(continuesEarlier(tabParts(opt('Simchat Torah', 'Ashkenazim and some Sephardim')), 'MAFTIR')).toBe(false);
  });
});

describe('tab headings (docs/OBSERVED.md batch 10)', () => {
  const all = readings.flatMap((r) => r.options);
  it('Shabbat HaGadol Section 2 (MAL3:23 after MAL3:4-24): "(Reading continues with an earlier verse:)"', () => {
    const hag = all.find((o) => o.type === 'Haftarah' && o.parts.map((p) => p.raw).join() === 'MAL3:4-3:24,MAL3:23-3:23')!;
    expect(tabHeading(tabParts(hag), 'R2')).toBe(CONTINUES_EARLIER);
    expect(tabHeading(tabParts(hag), 'R1')).toBeNull();
  });
  it('Shavuot Day 2 Section 2: its R2NOTE in parentheses', () => {
    const shav = all.find((o) => o.name === 'Haftarah Day 2' && o.parts[0]?.raw === 'HAB2:20-2:20')!;
    expect(tabHeading(tabParts(shav), 'R2')).toBe('(Most congregations following the German and Italian rituals start here:)');
  });
  it("B'reisheet Maftir: the label; no other B'reisheet tab", () => {
    const tabs = tabParts(opt("B'reisheet", 'Shabbat'));
    expect(tabs.map((t) => tabHeading(tabs, t.key))).toEqual([null, null, null, null, null, null, null, CONTINUES_EARLIER]);
  });
});

// reference msg 50724 (shots $TT_HANDOFF/shots/gv/): the three readings opened with their date-specific Maftir.
describe('tab headings with a date-specific Maftir (gv/1c, 2c, 2d, 3c)', () => {
  /** The tabs of `reading`'s annual Torah option `option` opened with its Maftir option `maftir` (as the picker opens it). */
  const tabsWith = (reading: string, option: string, maftir: string) => {
    const r = readings.find((x) => x.name === reading)!;
    const optionIdx = r.options.findIndex((o) => o.type === 'Torah' && o.cycle === '0' && o.name === option);
    const maftirIdx = r.options.findIndex((o) => o.type === 'Maftir' && o.name === maftir);
    const res = resolveSelection(readings, { reading, optionIdx, partKey: 'MAFTIR', maftirIdx });
    if (!res.ok) throw new Error(res.message);
    return tabParts(res.option);
  };
  const headings = (tabs: ReturnType<typeof tabsWith>) => tabs.map((t) => `${t.key} ${t.raw} ${tabHeading(tabs, t.key)}`);
  it('Mishpatim Shabbat Shekalim: the Maftir EXO30:11 after Sh\'vi\'i EXO24:18 continues with a LATER verse (1c)', () => {
    const tabs = tabsWith('Mishpatim', 'Shabbat', 'Shabbat Shekalim');
    expect(headings(tabs).slice(-2)).toEqual(['SHVII EXO23:26-24:18 null', `MAFTIR EXO30:11-30:16 ${CONTINUES_LATER}`]);
  });
  it('Mikeitz + Rosh Chodesh + Chanukah Day 6: Sh\'vi\'i NUM28:9 after GEN44:17 has none (another book, 2c); the Maftir NUM7:42 after NUM28:15 continues with an EARLIER verse (2d)', () => {
    const tabs = tabsWith('Mikeitz', 'Shabbat Mikeitz+Rosh Chodesh', 'Chanukah Day 6');
    expect(headings(tabs).slice(-3)).toEqual(['SHISHI GEN43:16-44:17 null', 'SHVII NUM28:9-28:15 null',
      `MAFTIR NUM7:42-7:47 ${CONTINUES_EARLIER}`]);
    // the book heading is the TAB's book (ReadingView: part.range.book): "[Numbers]" on Sh'vi'i (2c), "[Genesis]" before
    expect(tabs.map((t) => bookName(t.range.book))).toEqual([...Array(6).fill('Genesis'), 'Numbers', 'Numbers']);
  });
  it('Tazria+M\'tzora Shabbat Rosh Chodesh: the Maftir NUM28:9 after LEV15:33 has none (another book, 3c)', () => {
    const tabs = tabsWith("Tazria+M'tzora", 'Shabbat', 'Shabbat Rosh Chodesh');
    expect(headings(tabs).slice(-2)).toEqual(['SHVII LEV15:16-15:33 null', 'MAFTIR NUM28:9-28:15 null']);
  });
  it('no LATER label on a tab that follows on: the next verse, or v1 of the next chapter; none on the ordinary aliyot', () => {
    const tabs = tabsWith('Mishpatim', 'Shabbat', 'Shabbat Shekalim'); // EXO21:19 → 21:20 … 22:3 → 22:4 … 23:5 → 23:6
    expect(tabs.slice(0, -1).filter((t) => continuesLater(tabs, t.key))).toEqual([]);
    const at = (from: string, to: string) => [from, to].map((raw, i) => ({ ...tabs[i], key: `K${i}`, raw,
      range: { book: 'exo', from: { ch: +raw.split(/[:-]/)[0], v: +raw.split(/[:-]/)[1] }, to: { ch: +raw.split(/[:-]/)[2], v: +raw.split(/[:-]/)[3] } } }));
    expect(continuesLater(at('1:1-1:5', '1:6-1:9'), 'K1')).toBe(false);
    expect(continuesLater(at('1:1-1:5', '2:1-2:9'), 'K1')).toBe(false);
    expect(continuesLater(at('1:1-1:5', '1:7-1:9'), 'K1')).toBe(true);
    expect(continuesLater(at('1:1-1:5', '2:2-2:9'), 'K1')).toBe(true);
    expect(continuesLater(at('1:1-1:5', '1:5-1:9'), 'K1')).toBe(false); // earlier, not later
  });
  // R-CONTINUES-LATER confirmed by batch 5 (reference msg 50921, shots/b5/yhk-2a, 2b, 2c): on a fast day's aliyah, a
  // haftarah section and a triennial year's annual Maftir, not only on a date-specific Maftir.
  const opened = (reading: string, find: (o: SedrotOption) => boolean, extra: { annualMaftir?: true } = {}) => {
    const r = readings.find((x) => x.name === reading)!;
    const optionIdx = r.options.findIndex(find);
    expect(optionIdx, reading).toBeGreaterThanOrEqual(0);
    const res = resolveSelection(readings, { reading, optionIdx, partKey: tabParts(r.options[optionIdx])[0].key, ...extra });
    if (!res.ok) throw new Error(res.message);
    const tabs = tabParts(res.option);
    return tabs.map((t) => `${t.raw} ${tabHeading(tabs, t.key)}`);
  };
  it('b5 yhk-2a: Tenth of Tevet, Public Fast Day: Levi EXO34:1 after Kohen EXO32:14', () => {
    expect(opened('Tenth of Tevet', (o) => o.type === 'Torah' && o.name === 'Public Fast Day'))
      .toEqual(['EXO32:11-32:14 null', `EXO34:1-34:3 ${CONTINUES_LATER}`, 'EXO34:4-34:10 null']);
  });
  it('b5 yhk-2b: Yitro\'s haftarah (Most Ashkenazim): Section 2 ISA9:5 after Section 1 ends at ISA7:6', () => {
    const h = opened('Yitro', (o) => o.type === 'Haftarah' && o.name === 'Most Ashkenazim');
    expect(h).toHaveLength(2);
    expect(h[1]).toMatch(new RegExp(`^ISA9:5-9:6 ${CONTINUES_LATER.replace(/[()]/g, '\\$&')}$`));
  });
  it('b5 yhk-2c: Vayigash, triennial year 1 with "Use annual maftir": the annual Maftir GEN47:25 after Sh\'vi\'i', () => {
    const h = opened('Vayigash', (o) => o.type === 'Torah' && o.cycle === '1', { annualMaftir: true });
    expect(h.at(-1)).toMatch(/^GEN47:25-/);
    expect(h.at(-1)!.endsWith(CONTINUES_LATER)).toBe(true);
  });
});
