// The mobile text's headings (owner request) are the classic pane's heading items (ui/doc.ts readingDoc, ui/books.ts
// bookHeading), cut to the tab shown: src/mobile/headings.ts. Literal expectations per tab, and the classic document's
// own items where they sit (a mid-reading book change: Simchat Torah Deu 34:12 → Gen 1:1).
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { readingDoc } from '../../src/ui/doc';
import { CONTINUES_EARLIER } from '../../src/ui/layout';
import { bookHeadEnglish, tabHeadings } from '../../src/mobile/headings';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const opt = (reading: string, i = 0): SedrotOption => catalog.find((r) => r.name === reading)!.options[i];
const texts = (o: SedrotOption, key: string) => tabHeadings(tabParts(o), key, db).map((h) => h.text);

describe('mobile headings = the classic pane\'s heading items', () => {
  it("B'reisheet: [Genesis ] over every tab; the aliyah box from Sheini on", () => {
    const o = opt("B'reisheet");
    expect(texts(o, 'KOHEN')).toEqual(['[Genesis ]']);
    expect(texts(o, 'LEVI')).toEqual(['[Genesis ]', 'שני']);
    expect(texts(o, 'SHLISHI')).toEqual(['[Genesis ]', 'שלישי']);
    expect(tabHeadings(tabParts(o), 'KOHEN', db)[0]).toEqual({ at: 0, kind: 'book', text: '[Genesis ]', book: 'gen' });
    expect(bookHeadEnglish('[Genesis ]')).toBe('Genesis');
  });
  it('Simchat Torah: Deuteronomy, then Genesis where the classic document changes book, with the inline section labels', () => {
    const o = opt('Simchat Torah');
    const doc = readingDoc(tabParts(o), db, tabParts(o));
    const gen = doc.tabs.find((t) => t.key === 'CHATANBEREISHEETBARA')!;
    // the classic document itself: a book head where Genesis starts, and the section label there
    expect(doc.runs.find((r) => r.from === gen.start)?.bookHead).toBe('gen');
    expect(gen.label).toBe('חתן בראשית ברא');
    expect(texts(o, 'KOHEN')).toEqual(['[Deuteronomy]']);
    expect(texts(o, 'CHATANHATORAH')).toEqual(['[Deuteronomy]', 'חתן התורה']);
    expect(texts(o, 'CHATANBEREISHEETBARA')).toEqual(['[Genesis ]', 'חתן בראשית ברא']);
    expect(tabHeadings(tabParts(o), 'CHATANBEREISHEETBARA', db).map((h) => h.kind)).toEqual(['book', 'label']);
  });
  it('a haftarah: its prophetic book', () => {
    const o = catalog.flatMap((r) => r.options).find((x) => x.type === 'Haftarah' && tabParts(x)[0]?.range.book === 'zec')!;
    expect(texts(o, tabParts(o)[0].key)[0]).toBe('[Zechariah]');
  });
  it("a megillah's folded repeat: \"(Reading continues with an earlier verse:)\" before it, as the classic run", () => {
    const o = catalog.flatMap((r) => r.options).find((x) => x.type === 'Eichah' && tabParts(x).some((t) => t.again))!;
    const tab = tabParts(o).find((t) => t.again)!;
    const hs = tabHeadings(tabParts(o), tab.key, db);
    expect(hs[0]).toMatchObject({ at: 0, kind: 'book', text: '[Eichah/Lamentations]' });
    const note = hs.find((h) => h.kind === 'note')!;
    expect(note.text).toBe(CONTINUES_EARLIER);
    expect(note.at).toBe(tab.range.to.v - tab.range.from.v + 1);
  });
  it('an unknown tab: none', () => {
    expect(tabHeadings(tabParts(opt("B'reisheet")), 'NOPE', db)).toEqual([]);
  });
});
