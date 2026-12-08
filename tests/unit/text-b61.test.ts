// @vitest-environment happy-dom
// Reference b61 (tt-handoff/shots/b61/README.txt, SHA256SUMS verified): the Hanukkah 5787 readings as opened, Common Melody,
// Diaspora, every tab ticked. Transcribed from b61-*-tabs.png (the tab row) and b61-*-full.png (the window at the first
// word, which is selected; the Mikeitz shot is scrolled to the Maftir tab, so its title is off the top):
//   1 "Haftarah: Shabbat Chanukah II" (the line names the reading: no "Chanukah: "), "[1 Kings]", one tab
//     "Section 1 / 1Ki. 7:40-7:50"; 7:45 carries the small red ketiv האהל beside the green qere האלה;
//   2 "Chanukah: Day 2 Weekday - Ashkenazim", "[Numbers]", Rishon / Num. 7:18-7:20, Sheini / Num. 7:21-7:23, Shlishi / Num. 7:24-7:29;
//   3 "Chanukah: Day 4 Weekday - Ashkenazim", "[Numbers]", Num. 7:30-7:32 / 7:33-7:35 / 7:36-7:41;
//   4 Mikeitz "Shabbat: Chanukah Day 8": eight tabs Gen. 41:1-41:14 … Gen. 43:30-44:17, Maftir / Num. 7:54-8:4 (current);
//     above 7:54 the blue "[Numbers]" (another book: no "(Reading continues …)" label, as gv/2c), the boxed מפטיר beside
//     7:54's first word בַּיּוֹם;
//   5 "Chanukah: Day 7 Weekday - Rosh Chodesh", "[Numbers]", Num. 28:1-28:5 / 28:6-28:10 / 28:11-28:15, R'vi'i / Num. 7:48-7:53.
// Rules the shots brought (src/ui/books.ts): R-TAB-ABBREV-CODE (the tab's book is the sedrot code, "1Ki.", "Num.",
// "Gen."; ours wrote "I Kings" for 1Ki, and "Ex."/"Deut." where gv/1b and b53 5a show "Exo."/"Deu."), R-BOOK-HEAD-NUMERAL
// ("[1 Kings]", as b54b's "[1 Samuel]"; ours "[I Kings]"). Known difference kept: tt-8vek (the verse label "(7) :40").
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotOption, type SedrotReading } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { pickerRows, rowOptions } from '../../src/core/calendar/picker';
import { DEFAULT_PREFS, resolveSelection, type Prefs } from '../../src/ui/store';
import { ReadingView } from '../../src/ui/ReadingView';
import { AliyahTabs, rangeLabel } from '../../src/ui/AliyahTabs';
import { CONTINUES_EARLIER, MAFTIR_LABEL } from '../../src/ui/layout';
import { docParts, docTab, readingDoc } from '../../src/ui/doc';
import { bookAbbrev, bookHeading } from '../../src/ui/books';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const letters = (s: string | null | undefined) => (s ?? '').replace(/[^א-ת]/g, '');
const prefs: Prefs = { ...DEFAULT_PREFS, showEnglish: false };

function opened(label: string, iso: string, line: string): { reading: SedrotReading; option: SedrotOption } {
  const c = absFromIso(iso);
  const row = pickerRows(c - 400, c + 400, 'diaspora', 'all').find((x) => x.label === label && x.abs === c)!;
  const reading = catalog.find((r) => r.name === row.reading)!;
  const it = rowOptions(row, reading, 'diaspora').groups.flatMap((g) => g.items).find((i) => i.label === line)!;
  const maftirIdx = it.maftir ? reading.options.indexOf(it.maftir) : undefined;
  const r = resolveSelection(catalog, { reading: reading.name, optionIdx: it.optionIdx, partKey: tabParts(reading.options[it.optionIdx])[0].key,
    ...(maftirIdx !== undefined && { maftirIdx }) });
  if (!r.ok) throw new Error(r.message);
  return { reading, option: r.option };
}

type Case = { k: string; row: [string, string]; line: string; active: string; title: string | null; book: string; firstWord: string;
  tabs: string[] };
const CH: [string, string] = ['Chanukah', '2026-12-05'];
const CASES: Case[] = [
  { k: '1kgs7-chanukah2', row: CH, line: 'Haftarah: Shabbat Chanukah II', active: 'R1', title: 'Haftarah: Shabbat Chanukah II', book: '[1 Kings]', firstWord: 'ויעש',
    tabs: ['Section 1 / 1Ki. 7:40-7:50'] },
  { k: 'num7-day2', row: CH, line: 'Day 2 Weekday - Ashkenazim', active: 'KOHEN', title: 'Chanukah: Day 2 Weekday - Ashkenazim', book: '[Numbers]', firstWord: 'ביום',
    tabs: ['Rishon / Num. 7:18-7:20', 'Sheini / Num. 7:21-7:23', 'Shlishi / Num. 7:24-7:29'] },
  { k: 'num7-day4', row: CH, line: 'Day 4 Weekday - Ashkenazim', active: 'KOHEN', title: 'Chanukah: Day 4 Weekday - Ashkenazim', book: '[Numbers]', firstWord: 'ביום',
    tabs: ['Rishon / Num. 7:30-7:32', 'Sheini / Num. 7:33-7:35', 'Shlishi / Num. 7:36-7:41'] },
  { k: 'mikeitz-maftir-day8', row: ['Mikeitz', '2026-12-12'], line: 'Shabbat: Chanukah Day 8', active: 'MAFTIR', title: null, book: '[Numbers]', firstWord: 'ביום',
    tabs: ['Rishon / Gen. 41:1-41:14', 'Sheini / Gen. 41:15-41:38', 'Shlishi / Gen. 41:39-41:52', "R'vi'i / Gen. 41:53-42:18", 'Chamishi / Gen. 42:19-43:15',
      'Shishi / Gen. 43:16-43:29', "Sh'vi'i / Gen. 43:30-44:17", 'Maftir / Num. 7:54-8:4'] },
  { k: 'day7-rc', row: CH, line: 'Day 7 Weekday - Rosh Chodesh', active: 'KOHEN', title: 'Chanukah: Day 7 Weekday - Rosh Chodesh', book: '[Numbers]', firstWord: 'וידבר',
    tabs: ['Rishon / Num. 28:1-28:5', 'Sheini / Num. 28:6-28:10', 'Shlishi / Num. 28:11-28:15', "R'vi'i / Num. 7:48-7:53"] },
];

describe('b61: the tab rows (b61-*-tabs.png): every tab ticked, the current one as opened', () => {
  for (const C of CASES) {
    it(`${C.k}: ${C.tabs.length} tab(s), ${C.active} current`, async () => {
      const { option } = opened(C.row[0], C.row[1], C.line);
      expect(tabParts(option).map((t) => `${t.label} / ${rangeLabel(t.range)}`)).toEqual(C.tabs);
      const el = document.createElement('div');
      document.body.append(el);
      await act(() => { render(h(AliyahTabs, { option, active: C.active, onPick: () => {}, ticked: {}, onManage: () => {} }), el); });
      expect([...el.querySelectorAll('.tab')].map((t) => `${t.querySelector('.tab-name')!.textContent} / ${t.querySelector('.tab-range')!.textContent}`)).toEqual(C.tabs);
      expect([...el.querySelectorAll<HTMLInputElement>('input[type=checkbox]')].every((b) => b.checked)).toBe(true);
      expect([...el.querySelectorAll('.tab.on .tab-name')].map((x) => x.textContent)).toEqual([C.tabs[tabParts(option).findIndex((t) => t.key === C.active)].split(' / ')[0]]);
      render(null, el);
      el.remove();
    });
  }
});

describe('b61: the text pane as opened (b61-*-full.png)', () => {
  for (const C of CASES.filter((c) => c.k !== 'mikeitz-maftir-day8')) {
    it(`${C.k}: "${C.title}", "${C.book}", ${C.firstWord} first`, async () => {
      const { reading, option } = opened(C.row[0], C.row[1], C.line);
      const parts = docParts(option, {}, null);
      const part = parts[0];
      const el = document.createElement('div');
      document.body.append(el);
      await act(() => { render(h(ReadingView, { db, reading, option, part, parts, prefs, selected: null, onSelect: () => {}, sung: null }), el); });
      expect(el.querySelector('h1.title')!.textContent).toBe(C.title);
      expect(el.querySelector('.book-row .book')!.textContent).toBe(C.book);
      const first = el.querySelector('.hebrew .w')!;
      expect(first.getAttribute('data-key')).toBe('0.0');
      expect(letters(first.textContent)).toContain(C.firstWord);
      render(null, el);
      el.remove();
    });
  }
  it('1Ki 7:45: the qere הָאֵלֶּה with the small ketiv האהל beside it (b61-1kgs7-chanukah2-full.png, line 5/6)', async () => {
    const { reading, option } = opened(CH[0], CH[1], 'Haftarah: Shabbat Chanukah II');
    const parts = docParts(option, {}, null);
    const el = document.createElement('div');
    document.body.append(el);
    await act(() => { render(h(ReadingView, { db, reading, option, part: parts[0], parts, prefs, selected: null, onSelect: () => {}, sung: null }), el); });
    const kt = [...el.querySelectorAll('.hebrew .kt')];
    expect(kt.map((k) => letters(k.textContent))).toEqual(['האהל']);
    const w = kt[0].closest('.cell')!.querySelector('.w')!;
    expect(w.getAttribute('data-key')!.split('.')[0]).toBe('5'); // 7:45, the sixth verse
    expect(letters(w.textContent)).toContain('האלה');
    render(null, el);
    el.remove();
  });
  it('Mikeitz Maftir 7:54: "[Numbers]" above it (no "(Reading continues …)"), the boxed מפטיר before בַּיּוֹם', async () => {
    const { reading, option } = opened('Mikeitz', '2026-12-12', 'Shabbat: Chanukah Day 8');
    // only Sh'vi'i and the Maftir drawn (the whole reading's DOM is too large for happy-dom); the heading is taken against
    // the drawn tab before, Sh'vi'i GEN43:30-44:17, as with every tab drawn
    const parts = docParts(option, Object.fromEntries(tabParts(option).map((t) => [t.key, t.key === 'SHVII' || t.key === 'MAFTIR'])), null);
    const d = readingDoc(parts, db, tabParts(option));
    expect(readingDoc(docParts(option, {}, null), db, tabParts(option)).runs.map((r) => [r.tab, r.heading, r.bookHead]).at(-1)).toEqual(['MAFTIR', null, 'num']);
    expect(d.runs.map((r) => [r.tab, r.heading, r.bookHead])).toEqual([['SHVII', null, null], ['MAFTIR', null, 'num']]);
    const m = docTab(d, 'MAFTIR')!;
    expect(m.box).toBe(MAFTIR_LABEL);
    const el = document.createElement('div');
    document.body.append(el);
    const part = parts.find((t) => t.key === 'MAFTIR')!;
    await act(() => { render(h(ReadingView, { db, reading, option, part, parts, prefs, selected: null, onSelect: () => {}, sung: null }), el); });
    expect([...el.querySelectorAll<HTMLElement>('.book-head .book')].map((b) => [b.dataset.text, b.closest('.book-head')!.getAttribute('data-tab-start')])).toEqual([['[Numbers]', 'MAFTIR']]);
    expect([...el.querySelectorAll<HTMLElement>('.continues:not(.book-head)')].map((x) => x.dataset.text)).not.toContain(CONTINUES_EARLIER);
    const box = [...el.querySelectorAll<HTMLElement>('.section-box')].map((b) => [b.dataset.box, b.closest('.cell')!.querySelector('.w')!.getAttribute('data-key')]);
    expect(box).toEqual([[MAFTIR_LABEL, `${m.start}.0`]]);
    const w = el.querySelector(`.w[data-key="${m.start}.0"]`)!;
    expect(letters(w.textContent)).toContain('ביום');
    render(null, el);
    el.remove();
  });
  it('the rules: R-TAB-ABBREV-CODE and R-BOOK-HEAD-NUMERAL, with the books other shots show', () => {
    expect(['gen', 'exo', 'num', 'deu', 'isa', '1sa', '1ki', '2ki'].map(bookAbbrev)).toEqual(['Gen.', 'Exo.', 'Num.', 'Deu.', 'Isa.', '1Sa.', '1Ki.', '2Ki.']);
    expect(['1ki', '1sa', 'num', 'gen'].map(bookHeading)).toEqual(['[1 Kings]', '[1 Samuel]', '[Numbers]', '[Genesis ]']);
  });
});
