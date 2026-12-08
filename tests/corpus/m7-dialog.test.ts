// @vitest-environment happy-dom
// The Select reading dialog under happy-dom (review of m7-picker): keyboard use, modal behaviour, and scrolling the
// selected row into view. Reads sedrot.xml, hence corpus.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { SelectReading, type PickerSession } from '../../src/ui/SelectReading';
import type { Selection } from '../../src/ui/selection';
import { readData } from '../helpers/data';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const ROW = 30, LIST = 440;

// happy-dom does no layout: give every element a 30px box stacked in its parent, lists 440px tall, and log the
// scrollTop writes together with the row that was selected when each was made.
const scrolls: Array<{ list: string; top: number; on: string }> = [];
const tops = new WeakMap<Element, number>();
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'offsetTop', { configurable: true,
    get(this: HTMLElement) { return this.parentElement ? Array.prototype.indexOf.call(this.parentElement.children, this) * ROW : 0; } });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { return ROW; } });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return LIST; } });
  Object.defineProperty(HTMLElement.prototype, 'scrollTop', { configurable: true,
    get(this: HTMLElement) { return tops.get(this) ?? 0; },
    set(this: HTMLElement, v: number) {
      tops.set(this, v);
      scrolls.push({ list: this.classList.contains('sr-opts') ? 'opts' : 'rows', top: v,
        on: this.querySelector('.sr-row.on')?.textContent ?? '' });
    } });
});

let app: HTMLElement, mount: HTMLElement, opener: HTMLButtonElement;
const picked: Selection[] = [];
let closed = 0;
function open(reading: string, fromPicker = false, today = '2026-12-04', session?: PickerSession) {
  history.replaceState(null, '', `/?today=${today}`);
  localStorage.clear();
  document.body.innerHTML = '';
  app = document.createElement('div'); app.className = 'app';
  opener = document.createElement('button'); opener.textContent = 'Readings';
  mount = document.createElement('div');
  app.append(opener, mount); document.body.append(app);
  opener.focus();
  picked.length = 0; closed = 0; scrolls.length = 0;
  act(() => {
    render(h(SelectReading, { catalog, current: { reading, optionIdx: 0, partKey: 'KOHEN' }, fromPicker,
      onClose: () => { closed++; }, onPick: (s: Selection) => { picked.push(s); }, session }), mount);
  });
}
const rowsBox = () => mount.querySelector<HTMLElement>('.sr-list:not(.sr-opts)')!;
const optsBox = () => mount.querySelector<HTMLElement>('.sr-opts')!;
const selRow = () => mount.querySelector('.sr-col:first-child .sr-row.on')!.textContent;
const selOpt = () => mount.querySelector('.sr-opts .sr-row.on')!.textContent;
const key = (el: HTMLElement, k: string, extra: KeyboardEventInit = {}) =>
  act(() => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra })); });
/** The scrollTop that centres the selected row of the left list. */
const centredTop = () => {
  const on = rowsBox().querySelector<HTMLElement>('.sr-row.on')!;
  return Math.max(0, on.offsetTop - (LIST - ROW) / 2);
};
const lastRowScroll = () => scrolls.filter((s) => s.list === 'rows').at(-1);

afterEach(() => { act(() => render(null, mount)); });

describe('keyboard and modal', () => {
  it('focus starts in the left list; the app behind is inert', () => {
    open('Nothing');
    expect(document.activeElement).toBe(rowsBox());
    expect(rowsBox().getAttribute('role')).toBe('listbox');
    expect(opener.inert).toBe(true);
    expect(rowsBox().getAttribute('aria-activedescendant')).toBe(mount.querySelector('.sr-row.on')!.id);
  });
  it('arrows, Home/End and PageUp/PageDown move the row; the option list moves too; Enter opens the chosen option', () => {
    open('Nothing');
    expect(selRow()).toBe('Vayeishev5-Dec-2026');
    key(rowsBox(), 'ArrowDown');
    expect(selRow()).toBe('Chanukah5-Dec-2026 > 12-Dec-2026');
    key(rowsBox(), 'ArrowUp'); key(rowsBox(), 'ArrowUp');
    expect(selRow()).toBe('Vayishlach28-Nov-2026');
    key(rowsBox(), 'Home');
    expect(selRow()).toBe('Chayei Sarah15-Nov-2025');
    key(rowsBox(), 'End');
    expect(selRow()).toBe('Vayishlach18-Dec-2027');
    key(rowsBox(), 'PageUp');
    expect(selRow()).not.toBe('Vayishlach18-Dec-2027');
    key(rowsBox(), 'Home'); key(rowsBox(), 'PageDown');
    expect(mount.querySelectorAll('.sr-col:first-child .sr-row')[10].classList.contains('on')).toBe(true);
    key(rowsBox(), 'Home');
    // Chayei Sarah 15-Nov-2025: Shabbat preselected; ArrowDown in the options → the afternoon option.
    expect(selOpt()).toBe('Shabbat');
    optsBox().focus();
    key(optsBox(), 'ArrowDown');
    expect(selOpt()).toBe("Shabbat afternoon (Tol'dot)");
    expect(optsBox().getAttribute('aria-activedescendant')).toBe(mount.querySelector('.sr-opts .sr-row.on')!.id);
    key(optsBox(), 'Enter');
    expect(picked).toHaveLength(1);
    const want = catalog.find((r) => r.name === 'Chayei Sarah')!.options.findIndex((o) => o.name === "Shabbat afternoon (Tol'dot)");
    expect(picked[0]).toMatchObject({ reading: 'Chayei Sarah', optionIdx: want });
  });
  it('Tab stays inside the dialog; Escape closes it; focus goes back to the opener', () => {
    open('Nothing');
    const inDialog = () => mount.querySelector('.sr')!.contains(document.activeElement);
    for (let i = 0; i < 40; i++) { key(document.activeElement as HTMLElement, 'Tab'); expect(inDialog()).toBe(true); }
    key(document.activeElement as HTMLElement, 'Tab', { shiftKey: true });
    expect(inDialog()).toBe(true);
    key(rowsBox(), 'Escape');
    expect(closed).toBe(1);
    act(() => render(null, mount));
    expect(document.activeElement).toBe(opener);
    expect(opener.inert).toBe(false);
  });
  it('"Browse all readings…" lists the catalogue, triennial and demo options included, and opens one', () => {
    open('Nothing');
    act(() => { mount.querySelector<HTMLElement>('.sr-browse')!.click(); });
    const cats = [...mount.querySelectorAll('.sr-bcol[aria-label=Categories] button')].map((b) => b.textContent);
    expect(cats).toContain('Demo');
    act(() => { [...mount.querySelectorAll<HTMLElement>('.sr-bcol[aria-label=Readings] button')].find((b) => b.textContent === 'Vayakhel')!.click(); });
    const opt = [...mount.querySelectorAll<HTMLElement>('.sr-bcol[aria-label=Options] button')].find((b) => b.textContent!.startsWith('Shabbat Triennial year 2'))!;
    expect(opt).toBeTruthy();
    act(() => { opt.click(); });
    expect(picked[0].reading).toBe('Vayakhel');
    expect(catalog.find((r) => r.name === 'Vayakhel')!.options[picked[0].optionIdx].cycle).toMatch(/^2/);
  });
});

describe('scrolling the selected row into view', () => {
  it('on opening: centred on Vayeishev 5-Dec-2026, about 77 rows down', () => {
    open('Nothing');
    expect(lastRowScroll()).toEqual({ list: 'rows', top: centredTop(), on: 'Vayeishev5-Dec-2026' });
    expect(centredTop()).toBeGreaterThan(70 * ROW);
  });
  it("on opening with an open reading: centred on the opening row, not the reading's (b8 1a)", () => {
    open("B'reisheet");
    expect(lastRowScroll()).toEqual({ list: 'rows', top: centredTop(), on: 'Vayeishev5-Dec-2026' });
  });
  it('after +year: centred on the new selection, not the old index', () => {
    open('Nothing');
    act(() => { mount.querySelector<HTMLElement>('[aria-label="Next year"]')!.click(); });
    expect(lastRowScroll()!.on).toBe(selRow());
    expect(lastRowScroll()!.top).toBe(centredTop());
  });
  it('±year follows the selected row (door batch 17): r8 −1 then +4; b17 −3 .. +2 on 5-Dec-2026', () => {
    const btn = (l: string) => act(() => { mount.querySelector<HTMLElement>(`[aria-label="${l}"]`)!.click(); });
    const labels = () => ['range-from', 'range-to'].map((t) => mount.querySelector(`[data-testid="${t}"]`)!.textContent);
    open('Nothing');
    btn('Previous year');
    expect(labels()).toEqual(['23-Nov.-2024', '2-Jan.-2027']); // centred on Vayeishev 13-Dec-2025, the r8 capture
    for (let i = 0; i < 4; i++) btn('Next year');
    expect(labels()).toEqual(['12-Nov.-2028', '22-Dec.-2030']);
    open('Nothing', false, '2026-12-05');
    for (const want of [['25-Nov.-2024', '4-Jan.-2027'], ['7-Dec.-2023', '15-Jan.-2026'], ['18-Nov.-2022', '27-Dec.-2024']]) {
      btn('Previous year');
      expect(labels()).toEqual(want);
    }
    for (let i = 0; i < 3; i++) btn('Next year');
    expect(labels()).toEqual(['15-Nov.-2025', '25-Dec.-2027']);
    btn('Next year');
    expect(labels()).toEqual(['5-Dec.-2026', '13-Jan.-2029']);
    btn('Next year');
    expect(labels()).toEqual(['24-Nov.-2027', '2-Jan.-2030']);
  });
  it('±year follows a row the user selected (UNVERIFIED: assumed as for the list\'s own selection)', () => {
    const labels = () => ['range-from', 'range-to'].map((t) => mount.querySelector(`[data-testid="${t}"]`)!.textContent);
    open('Nothing', false, '2026-12-05');
    expect(selRow()).toBe('Chanukah5-Dec-2026 > 12-Dec-2026');
    key(rowsBox(), 'ArrowUp');
    expect(selRow()).toBe('Vayeishev5-Dec-2026');
    act(() => { mount.querySelector<HTMLElement>('[aria-label="Previous year"]')!.click(); });
    expect(labels()).toEqual(['23-Nov.-2024', '2-Jan.-2027']); // Vayeishev 13-Dec-2025, not Chanukah 15-Dec-2025
  });
  // Reference batch 22 item 1 (shots/b22/1*.png, clock 7-Dec-2026): a clicked parasha row, then ±year; the dialog keeps its
  // range across Cancel and reopen in a session.
  it("b22: ±year moves a clicked row to the same parasha, split or combined; the selection moves when the range stays", () => {
    const labels = () => ['range-from', 'range-to'].map((t) => mount.querySelector(`[data-testid="${t}"]`)!.textContent);
    const btn = (l: string) => act(() => { mount.querySelector<HTMLElement>(`[aria-label="${l}"]`)!.click(); });
    const click = (t: string) => act(() => {
      [...mount.querySelectorAll<HTMLElement>('.sr-col:first-child .sr-row')].find((r) => r.textContent === t)!.click(); });
    const session: PickerSession = { centre: null };
    open('Nothing', false, '2026-12-07', session);
    expect(labels()).toEqual(['17-Nov.-2025', '27-Dec.-2027']); // 1a
    click('Vayakhel6-Mar-2027');
    btn('Next year');
    expect([labels(), selRow()]).toEqual([['6-Mar.-2027', '14-Apr.-2029'], "Vayakhel+P'kudei25-Mar-2028"]); // 1c
    btn('Previous year');
    expect([labels(), selRow()]).toEqual([['14-Feb.-2026', '25-Mar.-2028'], "P'kudei13-Mar-2027"]); // 1d
    // Cancel and reopen: the range is kept
    act(() => render(null, mount));
    open('Nothing', false, '2026-12-07', session);
    expect(labels()).toEqual(['14-Feb.-2026', '25-Mar.-2028']);
    click("M'tzora17-Apr-2027"); // 1e
    btn('Next year');
    expect([labels(), selRow()]).toEqual([['10-Apr.-2027', '19-May-2029'], "Tazria+M'tzora29-Apr-2028"]); // 1f
    btn('Previous year');
    expect([labels(), selRow()]).toEqual([['21-Mar.-2026', '29-Apr.-2028'], "M'tzora17-Apr-2027"]); // 1g
    click("Tazria+M'tzora18-Apr-2026"); // 1h
    btn('Next year');
    expect([labels(), selRow()]).toEqual([['21-Mar.-2026', '29-Apr.-2028'], "M'tzora17-Apr-2027"]); // 1i: range unchanged
    btn('Next year');
    expect([labels(), selRow()]).toEqual([['10-Apr.-2027', '19-May-2029'], "Tazria+M'tzora29-Apr-2028"]); // 1j
    // Without a session (as the other tests) a reopen starts from today
    act(() => render(null, mount));
    open('Nothing', false, '2026-12-07');
    expect(labels()).toEqual(['17-Nov.-2025', '27-Dec.-2027']);
  });
  it('Today at offset 0 re-centres the selection after the user moved away', () => {
    open('Nothing');
    key(rowsBox(), 'Home');
    expect(selRow()).toBe('Chayei Sarah15-Nov-2025');
    scrolls.length = 0;
    act(() => { [...mount.querySelectorAll<HTMLElement>('.sr-btn')].find((b) => b.textContent!.includes('Today'))!.click(); });
    expect(selRow()).toBe('Vayeishev5-Dec-2026');
    expect(lastRowScroll()).toEqual({ list: 'rows', top: centredTop(), on: 'Vayeishev5-Dec-2026' });
  });
});

describe('the cycle dropdown and "Use annual maftir" (tt-j9w, door msg 50635)', () => {
  const cycleSel = () => mount.querySelector<HTMLSelectElement>('.sr-cycle select')!;
  const box = () => mount.querySelector<HTMLInputElement>('.sr-cycle input[type=checkbox]')!;
  const details = () => mount.querySelector('[data-testid=details]')!.textContent!.split('\n');
  const openBtn = () => [...mount.querySelectorAll<HTMLButtonElement>('.sr-act')].find((b) => b.textContent === 'Open')!;
  it('defaults to Annual, unticked; year 2 renames the line and changes Details; the box swaps the Maftir; both persist', () => {
    open('Vayishlach');
    act(() => { [...mount.querySelectorAll<HTMLElement>('.sr-col:first-child .sr-row')].find((r) => r.textContent === 'Vayishlach28-Nov-2026')!.click(); });
    expect(selRow()).toBe('Vayishlach28-Nov-2026');
    expect([...cycleSel().options].map((o) => o.textContent)).toEqual([
      'Annual (Complete) reading', 'Triennial reading - year 1', 'Triennial reading - year 2', 'Triennial reading - year 3']);
    expect(cycleSel().selectedIndex).toBe(0);
    expect(box().checked).toBe(false);
    expect(selOpt()).toBe('Shabbat');
    act(() => { cycleSel().value = '2'; cycleSel().dispatchEvent(new Event('change', { bubbles: true })); });
    expect(selOpt()).toBe('Shabbat Triennial year 2');
    expect(details().slice(0, 2)).toEqual(['Vayishlach: Shabbat Triennial year 2', 'Torah']);
    expect(details().at(3)).toBe('Kohen: GEN34:1-34:4');
    expect(details().at(-1)).toBe('Maftir: GEN35:12-35:15');
    act(() => { openBtn().click(); });
    expect(catalog.find((r) => r.name === 'Vayishlach')!.options[picked[0].optionIdx].cycle).toBe('2');
    expect(picked[0].annualMaftir).toBeUndefined();
    act(() => { box().click(); });
    expect(details().at(-1)).toBe('Maftir: GEN36:40-36:43');
    act(() => { openBtn().click(); });
    expect(picked[1]).toEqual({ ...picked[0], annualMaftir: true });
    expect(JSON.parse(localStorage.getItem('tt.picker')!)).toMatchObject({ cycle: 2, annualMaftir: true });
  });
});

describe('the cycle dropdown follows the row (R-CYCLE-FOLLOWS-ROW, tt-v3k1, door batch 53 item 2, shots/b53/2-cycle)', () => {
  const cycleSel = () => mount.querySelector<HTMLSelectElement>('.sr-cycle select')!;
  const shown = () => cycleSel().options[cycleSel().selectedIndex].textContent;
  /** Click a left-list row by its text (scrolling is ours to skip: the reference wheeled the list between steps). */
  const click = (text: string) => act(() => {
    const r = [...mount.querySelectorAll<HTMLElement>('.sr-col:first-child .sr-row')].find((x) => x.textContent === text);
    if (!r) throw new Error(`no row ${text}`);
    r.click();
  });
  it('year 1 on Chanukah 2025, then each row shows its Torah cycle\'s year (H at every step), the middle list agreeing', () => {
    open('Nothing', false, '2026-12-08'); // the reference's clock; range 18-Nov-2025 .. 28-Dec-2027
    click('Chanukah15-Dec-2025 > 22-Dec-2025'); // s0a
    expect(shown()).toBe('Annual (Complete) reading');
    act(() => { cycleSel().value = '1'; cycleSel().dispatchEvent(new Event('change', { bubbles: true })); }); // s0c
    expect(shown()).toBe('Triennial reading - year 1');
    const steps: Array<[string, string, string]> = [
      ["Sh'mot10-Jan-2026", 'Triennial reading - year 1', 'Shabbat Triennial year 1'], // s1-shmot-2026.png
      ["R'eh8-Aug-2026", 'Triennial reading - year 1', 'Shabbat Triennial year 1'], // s2-reeh-2026.png
      ["Ha'azinu19-Sep-2026", 'Triennial reading - year 1', 'Shabbat Triennial year 1'], // s3-haazinu-2026.png
      ["B'reisheet10-Oct-2026", 'Triennial reading - year 2', 'Shabbat Triennial year 2'], // s4-breisheet-2026.png
      ['Chanukah5-Dec-2026 > 12-Dec-2026', 'Triennial reading - year 2', 'Day 1 (Shabbat Vayeishev Triennial year 2)'], // s5
      ["Sh'mot2-Jan-2027", 'Triennial reading - year 2', 'Shabbat Triennial year 2'], // s6-shmot-2027.png
      ['Chanukah15-Dec-2025 > 22-Dec-2025', 'Triennial reading - year 1', 'Day 1 Weekday'], // s7-chanukah-2025.png
      ["R'eh8-Aug-2026", 'Triennial reading - year 1', 'Shabbat Triennial year 1'], // s8a-reeh-2026.png
      ["R'eh28-Aug-2027", 'Triennial reading - year 2', 'Shabbat Triennial year 2'], // s8b-reeh-2027.png
    ];
    const seen = steps.map(([text]) => { click(text); return [text, shown(), selOpt()]; });
    expect(seen).toEqual(steps);
    expect(JSON.parse(localStorage.getItem('tt.picker')!)).toMatchObject({ cycle: 1, cycleFrom: 5786 });
  });
});

describe('reopening Readings (R-PICKER-REOPEN, b5 yhk-1a/1b, door msg 50921)', () => {
  it('a reading opened from the picker (Vayeitzei, plain Shabbat): the upcoming Shabbat, Vayeishev 5-Dec-2026', () => {
    open('Vayeitzei', true);
    expect(selRow()).toBe('Vayeishev5-Dec-2026');
  });
  it('the same reading open otherwise (at launch, Recent): the same, not its own row (b8 1a)', () => {
    open('Vayeitzei');
    expect(selRow()).toBe('Vayeishev5-Dec-2026');
  });
  it("b6 yhk-r1/r2 (5-Dec-2026, B'reisheet from Recent): today's row, Chanukah 5-Dec-2026 > 12-Dec-2026", () => {
    open("B'reisheet", false, '2026-12-05');
    expect(selRow()).toBe('Chanukah5-Dec-2026 > 12-Dec-2026');
    open("B'reisheet", true, '2026-12-05');
    expect(selRow()).toBe('Chanukah5-Dec-2026 > 12-Dec-2026');
  });
  it("b8 1a (3-Dec-2026, B'reisheet from Recent, no row contains the day): the next Shabbat, Vayeishev 5-Dec-2026", () => {
    open("B'reisheet", false, '2026-12-03');
    expect(selRow()).toBe('Vayeishev5-Dec-2026');
  });
  it('b8 1b (10-Dec-2026, inside Chanukah and Rosh Chodesh Tevet): the later row, Rosh Chodesh Tevet', () => {
    open("B'reisheet", false, '2026-12-10');
    expect(selRow()).toBe('Rosh Chodesh Tevet10-Dec-2026/11-Dec-2026');
  });
  // b10 1a-1e (shots/b10): a weekday holiday row before the next Shabbat is "the next row" too.
  const from = () => mount.querySelector('[data-testid="range-from"]')!.textContent;
  it("b10 1b (Sat 17-Jul-2027): today's Shabbat, Chukkat+Balak", () => {
    open("B'reisheet", false, '2027-07-17');
    expect(selRow()).toBe('Chukkat+Balak17-Jul-2027');
    expect(selOpt()).toBe('Shabbat');
  });
  it('b10 1c/1d/1a (Sun 18, Mon 19, Wed 21-Jul-2027): the Fast of Tammuz Thu 22-Jul, not Shabbat Pinchas', () => {
    for (const d of ['2027-07-18', '2027-07-19', '2027-07-21']) {
      open("B'reisheet", false, d);
      expect(selRow(), d).toBe('Fast of Tammuz22-Jul-2027');
      expect(selOpt(), d).toBe('Public Fast Day');
    }
    expect(from()).toBe('1-July-2026');
  });
  it('b10 1e control (Sun 25-Jul-2027, no holiday before Shabbat): Mattot+Masei 31-Jul-2027', () => {
    open("B'reisheet", false, '2027-07-25');
    expect(selRow()).toBe('Mattot+Masei31-Jul-2027');
    expect(selOpt()).toBe('Shabbat');
    expect(from()).toBe('5-July-2026');
  });
});
