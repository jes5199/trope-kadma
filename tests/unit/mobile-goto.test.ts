// @vitest-environment happy-dom
// The Readings picker's Go to section (tt-ri6s.14 phase 2): goTo.ts on the real text and catalogue, and the picker
// showing it (debounced), opening a line through onGo, and carrying the versification tables' credit.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { readData } from '../helpers/data';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { absFromIso } from '../../src/core/calendar/hebrew';
import { goToFor, VERSIFICATION_CREDIT, type GoToEntry } from '../../src/mobile/goTo';
import { GO_TO_DEBOUNCE_MS, ReadingsPicker } from '../../src/mobile/ReadingsPicker';
import { readingsParams, readingsUrl } from '../../src/mobile/base';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const go = (q: string) => goToFor(q, catalog, db);

describe('goToFor', () => {
  it('a reference: the catalogue readings first, then the custom range', () => {
    const g = go('Gen 1:1')!;
    expect(g.entries.map((e) => e.kind)).toEqual(['reading', 'reading', 'reading', 'range']);
    expect(g.entries[0]).toMatchObject({ id: "B'reisheet", title: "B'reisheet: Shabbat" });
    expect(g.entries[0].sub).toMatch(/^Holds these verses · Genesis 1:1/);
    expect(g.entries[3]).toMatchObject({ kind: 'range', id: 'GEN.1.1-1.1', title: 'Genesis 1:1' });
    expect(g.entries[3].option.type).toBe('Torah'); // the custom range plays as a Torah reading
    expect(g.problems).toEqual([]);
  });
  it('Christian numbering: the note, and the MT verses', () => {
    const g = go('Mal 4:1')!;
    expect(g.notes).toEqual(['Malachi 4:1 (Christian numbering) = Malachi 3:19']);
    expect(g.entries.find((e) => e.kind === 'range')?.id).toBe('MAL.3.19-3.19');
  });
  it('a reference to nothing: no line, the reason', () => {
    expect(go('Gen 51')).toEqual({ entries: [], notes: [], problems: ['Genesis has 50 chapters.'] });
    expect(go('Daniel 3')?.problems).toEqual(["Daniel is not in this app's text."]);
  });
  it('a reading name: at most 3 lines, spellings the lists miss included', () => {
    expect(go('Mikeitz')!.entries[0]).toMatchObject({ kind: 'reading', id: 'Mikeitz' });
    expect(go('Miketz')!.entries[0].id).toBe('Mikeitz');
    expect(go('Chanukah')!.entries.length).toBeLessThanOrEqual(3);
  });
  it('nothing to show: empty text, or a name nothing matches', () => {
    expect(go('')).toBeNull();
    expect(go('   ')).toBeNull();
    expect(go('zzzz')).toBeNull();
  });
  it('/readings?q= carries a reference', () => {
    expect(readingsUrl({ q: 'Gen 1:1' })).toBe('/readings?q=Gen+1%3A1');
    expect(readingsParams('?q=Gen%201:1').q).toBe('Gen 1:1');
  });
});

describe('the picker', () => {
  let root: HTMLElement;
  let gone: GoToEntry[];
  const mount = async (initialQuery: string) => {
    await act(() => {
      render(h(ReadingsPicker, {
        catalog, db, today: absFromIso('2026-12-04'), locale: 'diaspora', view: 'calendar', onView: () => {},
        styleSlugFor: () => null, current: null, onPick: () => {}, onClose: () => {}, onGo: (e: GoToEntry) => { gone.push(e); },
        initialQuery,
      }), root);
    });
  };
  beforeEach(() => { root = document.createElement('div'); document.body.append(root); gone = []; });
  afterEach(() => { render(null, root); root.remove(); vi.useRealTimers(); });

  it('opens with the address\'s search read as a reference (/readings?q=Mal%204:1): the note, then the lines', async () => {
    await mount('Mal 4:1');
    const sec = root.querySelector('.m-rp-goto')!;
    expect(sec).not.toBeNull();
    expect(root.querySelector('.m-rp-list')!.firstElementChild).toBe(sec); // at the top
    expect(sec.querySelector('.m-rp-gonote')!.textContent).toBe('Malachi 4:1 (Christian numbering) = Malachi 3:19');
    const range = sec.querySelector<HTMLButtonElement>('button[data-go="range"]')!;
    expect(range.dataset.id).toBe('MAL.3.19-3.19');
    expect(range.querySelector('.m-rp-title')!.textContent).toBe('Malachi 3:19');
    await act(() => { range.click(); });
    expect(gone.map((e) => e.ref)).toEqual([{ kind: 'range', code: 'MAL', from: { ch: 3, v: 19 }, to: { ch: 3, v: 19 } }]);
  });
  it('reads the search only after it rests (debounced)', async () => {
    vi.useFakeTimers();
    await mount('');
    expect(root.querySelector('.m-rp-goto')).toBeNull();
    const input = root.querySelector<HTMLInputElement>('.m-rp-search')!;
    await act(() => { input.value = 'Gen 51'; input.dispatchEvent(new Event('input')); });
    expect(root.querySelector('.m-rp-goto')).toBeNull();
    await act(() => { vi.advanceTimersByTime(GO_TO_DEBOUNCE_MS - 10); });
    expect(root.querySelector('.m-rp-goto')).toBeNull();
    await act(() => { vi.advanceTimersByTime(20); });
    expect(root.querySelector('.m-rp-goproblem')?.textContent).toBe('Genesis has 50 chapters.');
  });
  it('a reading name offers the reading', async () => {
    await mount('Mikeitz');
    const first = root.querySelector<HTMLButtonElement>('.m-rp-goto button')!;
    expect(first.dataset).toMatchObject({ go: 'reading', id: 'Mikeitz' });
    // Go to is not one of the lists' sections: `.m-rp-sec` still starts with the lists (mobile-e2e reads the first one)
    expect(root.querySelector('.m-rp-goto')!.classList.contains('m-rp-sec')).toBe(false);
    expect(root.querySelector('.m-rp-sec h4')!.textContent).not.toBe('Go to');
  });
  it('credits the versification tables in its footer, linking the source and the licence', async () => {
    await mount('');
    const credit = root.querySelector('.m-rp-credit')!;
    expect(credit.textContent).toBe(VERSIFICATION_CREDIT.text);
    expect(VERSIFICATION_CREDIT.text).toBe('Verse numbering tables: Copenhagen Alliance versification data, CC BY-SA 4.0');
    expect([...credit.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      'https://github.com/Copenhagen-Alliance/versification-specification', 'https://creativecommons.org/licenses/by-sa/4.0/']);
  });
});
