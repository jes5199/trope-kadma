// @vitest-environment happy-dom
// The Jewish Calendar dialog (tt-9n3) inside Select reading, under happy-dom: the Calendar button, the opening month
// (the selected reading's, as in shots/j9w/j9w-3-calendar.png), the arrows, Today, the keyboard, the modal behaviour,
// and Open reading selecting the day's row and option back in Select reading. Reads sedrot.xml, hence corpus.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseSedrot } from '../../src/core/catalog/sedrot';
import { SelectReading } from '../../src/ui/SelectReading';
import { readData } from '../helpers/data';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));

let app: HTMLElement, mount: HTMLElement;
let closed = 0;
function open() {
  history.replaceState(null, '', '/?today=2026-12-04');
  localStorage.clear();
  document.body.innerHTML = '';
  app = document.createElement('div'); app.className = 'app';
  const opener = document.createElement('button');
  mount = document.createElement('div');
  app.append(opener, mount); document.body.append(app);
  opener.focus();
  closed = 0;
  act(() => {
    render(h(SelectReading, { catalog, current: { reading: 'Nothing', optionIdx: 0, partKey: 'KOHEN' },
      onClose: () => { closed++; }, onPick: () => {} }), mount);
  });
}
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => mount.querySelector<T>(sel);
const click = (el: HTMLElement | null) => act(() => { el!.click(); });
const key = (el: Element, k: string, extra: KeyboardEventInit = {}) =>
  act(() => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra })); });
const button = (text: string, root: ParentNode = mount) =>
  [...root.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent!.replace(/[▦⌖]/, '') === text) ?? null;
const header = () => `${$('[data-testid=cal-title]')!.textContent} / ${$('[data-testid=cal-hebrew]')!.textContent}`;
const selCell = () => $('.cal-cell.on')!.dataset.day;
const selRow = () => $('.sr-col:first-child .sr-row.on')!.textContent;
const selOpt = () => $('.sr-opts .sr-row.on')!.textContent;

/** Select reading with Pesach 2026 selected, then the Calendar button. */
function openCalendar() {
  open();
  click([...mount.querySelectorAll<HTMLElement>('.sr-row')].find((r) => r.textContent === 'Pesach2-Apr-2026 > 9-Apr-2026')!);
  click(button('Calendar'));
}

afterEach(() => { act(() => render(null, mount)); });

describe('the Calendar button', () => {
  it('opens the calendar on the selected reading\'s month and day (j9w-3-calendar.png: Pesach 2026)', () => {
    openCalendar();
    expect($('.cal')).toBeTruthy();
    expect(header()).toBe('Apr. 2026 / Nisan 5786/Iyyar 5786');
    expect(selCell()).toBe('2');
    expect(document.activeElement).toBe($('.cal-grid'));
    expect($<HTMLElement>('.sr')!.inert).toBe(true);
  });
  it('opens on December 2026 with Vayeishev (Sat 5-Dec) selected when that is Select reading\'s row (shot 9n3-1-from-dialog.png)', () => {
    open();
    expect(selRow()).toBe('Vayeishev5-Dec-2026');
    click(button('Calendar'));
    expect(header()).toBe('Dec. 2026 / Kislev 5787/Tevet 5787');
    expect(selCell()).toBe('5');
    expect($('.cal-cell.on')!.textContent).toBe('25 Kislev5VayeishevChanukah Day 1');
    expect($('.cal-cell[data-day="4"]')!.textContent).toBe('24 Kislev4Erev Chanukah');
    expect($('.cal-cell[data-day="4"] .cal-bottom')!.classList.contains('cal-r')).toBe(false);
  });
  it('Month ▼ selects day 1 of the new month (shot 9n3-2-sep2026.png); Sept. 2026\'s notes are black on line 4', () => {
    open();
    click(button('Calendar'));
    for (let i = 0; i < 3; i++) click($('.cal [aria-label="Previous month"]'));
    expect([header(), selCell()]).toEqual(['Sept. 2026 / Elul 5786/Tishrei 5787', '1']);
    const l4 = (d: number) => $(`.cal-cell[data-day="${d}"] .cal-l4`)!;
    expect([l4(5).textContent, l4(5).classList.contains('cal-r'), l4(19).textContent]).toEqual(['Slichot(A)', false, 'Shabbat Shuva']);
  });
  it('shows the cells\' labels', () => {
    openCalendar();
    expect($('.cal-cell[data-day="4"]')!.textContent).toContain('Pesach intermed. 1');
    expect($('.cal-cell[data-day="18"]')!.textContent).toBe("1 Iyyar18Eve Omer 17Tazria+M'tzoraRosh Chodesh");
  });
  it('arrows, Today and the keyboard move the month and the day', () => {
    openCalendar();
    key($('.cal-grid')!, 'ArrowRight');
    expect(selCell()).toBe('3');
    key($('.cal-grid')!, 'ArrowUp');
    expect([header(), selCell()]).toEqual(['Mar. 2026 / Adar 5786/Nisan 5786', '27']);
    click($('.cal [aria-label="Next month"]'));
    expect([header(), selCell()]).toEqual(['Apr. 2026 / Nisan 5786/Iyyar 5786', '1']);
    click($('.cal [aria-label="Next year"]'));
    expect(header()).toMatch(/^Apr\. 2027 \/ /);
    click($('.cal [aria-label="Previous year"]')); click($('.cal [aria-label="Previous month"]'));
    expect(header()).toMatch(/^Mar\. 2026/);
    click(button('Today', $('.cal')!));
    expect([header(), selCell()]).toEqual(['Dec. 2026 / Kislev 5787/Tevet 5787', '4']);
  });
  it('Tab stays inside; Escape closes the calendar only, and focus goes back to the Calendar button', () => {
    openCalendar();
    const inCal = () => $('.cal')!.contains(document.activeElement);
    for (let i = 0; i < 20; i++) { key(document.activeElement!, 'Tab'); expect(inCal()).toBe(true); }
    key(document.activeElement!, 'Escape');
    expect($('.cal')).toBeNull();
    expect(closed).toBe(0);
    expect(document.activeElement).toBe(button('Calendar'));
    expect($<HTMLElement>('.sr')!.inert).toBe(false);
  });
  it('Open reading (shots 9n3-3a/3b): the range centres on the day, the row and its FIRST option line are selected', () => {
    openCalendar();
    click($('.cal-cell[data-day="6"]'));
    click(button('Open reading'));
    expect($('.cal')).toBeNull();
    expect(closed).toBe(0);
    expect([$('[data-testid=range-from]')!.textContent, $('[data-testid=range-to]')!.textContent]).toEqual(['17-Mar.-2025', '26-Apr.-2027']);
    expect(selRow()).toBe('Pesach2-Apr-2026 > 9-Apr-2026');
    expect(selOpt()).toBe('Diaspora - Day 1 (Weekday)');
  });
  it('a double-click on a Monday opens the next Shabbat\'s parasha row on its preselected line (UNVERIFIED); a day without a reading cannot open', () => {
    openCalendar();
    click($('.cal-cell[data-day="14"]'));
    expect(button('Open reading')!.hasAttribute('disabled')).toBe(true);
    act(() => { $('.cal-cell[data-day="13"]')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
    expect(selRow()).toBe("Tazria+M'tzora18-Apr-2026");
    expect(selOpt()).toBe('Shabbat Rosh Chodesh');
  });
  it('a day outside the range moves the range (Pesach 2030)', () => {
    openCalendar();
    for (let i = 0; i < 4; i++) click($('.cal [aria-label="Next year"]'));
    click($('.cal-cell[data-day="18"]')); // 18-Apr-2030, Pesach Day 1
    click(button('Open reading'));
    expect(selRow()).toMatch(/^Pesach18-Apr-2030/);
  });
});
