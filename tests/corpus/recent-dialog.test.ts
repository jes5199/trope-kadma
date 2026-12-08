// @vitest-environment happy-dom
// The Recent dialog (tt-ymn, tt-h5l; reference msg 50706, shots/m704/): the labels the reader's title gives each kind of
// reading (m704-1a/1b), reopening on the first tab (1e), and the dialog under happy-dom: its title, buttons, Delete
// greyed until an entry is chosen, Open/Delete reporting the entry, Escape, the modal behaviour; and Select reading's
// "Reopen recent" and Help (1g). Reads sedrot.xml and training.xml, hence corpus.
import { h, render, type VNode } from 'preact';
import { act } from 'preact/test-utils';
import { parseSedrot, type SedrotReading } from '../../src/core/catalog/sedrot';
import { parseTraining } from '../../src/core/tutor/training';
import { firstTabKey, resolveSelection } from '../../src/ui/store';
import { recentLabel, recentReading, reopenSelection, EMPTY_RECENT, addReading, addTutorial, tutorialLabel, type RecentLists } from '../../src/ui/recent';
import { RecentDialog } from '../../src/ui/RecentDialog';
import { SelectReading } from '../../src/ui/SelectReading';
import { onOpenHelp } from '../../src/ui/help/bus';
import type { Selection } from '../../src/ui/selection';
import { readData } from '../helpers/data';

const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const sets = parseTraining(readData('encodings/training.xml'));

const optIdx = (reading: string, f: (name: string) => boolean) => {
  const r = catalog.find((x) => x.name === reading)!;
  const i = r.options.findIndex((o) => f(o.name));
  if (i < 0) throw new Error(`${reading}: no option among ${r.options.map((o) => o.name).join(' | ')}`);
  return i;
};
const label = (s: Omit<Selection, 'partKey'>, cat: SedrotReading[] = catalog) => {
  const first = firstTabKey(cat, s);
  const r = resolveSelection(cat, { ...s, partKey: first ?? '' });
  if (!r.ok) throw new Error(r.message);
  return recentReading({ ...s, partKey: r.part.key }, recentLabel(r.reading, r.option)).label;
};

describe('labels (the reader\'s title: "<name>: <option>", no date, no tab)', () => {
  it('a parasha\'s Shabbat reading: "Vayeitzei: Shabbat" (m704-1b)', () => {
    expect(label({ reading: 'Vayeitzei', optionIdx: optIdx('Vayeitzei', (n) => n === 'Shabbat') })).toBe('Vayeitzei: Shabbat');
  });
  it('a special haftarah, named as the picker\'s line: "M\'tzora: Haftarah: Shabbat HaGadol" (m704-1a)', () => {
    expect(label({ reading: "M'tzora", optionIdx: optIdx("M'tzora", (n) => n === 'Shabbat HaGadol') }))
      .toBe("M'tzora: Haftarah: Shabbat HaGadol");
  });
  it('a psalm: "Tehillim by Chapter: Tehillim Chapter 150" (m704-1a)', () => {
    expect(label({ reading: 'Tehillim by Chapter', optionIdx: optIdx('Tehillim by Chapter', (n) => n === 'Tehillim Chapter 150') }))
      .toBe('Tehillim by Chapter: Tehillim Chapter 150');
  });
  it('a Torah reading with a date-specific Maftir: the picker\'s line name (OUR CHOICE, as the title shows it)', () => {
    const maftirIdx = optIdx('Mishpatim', (n) => /Shekalim/.test(n));
    expect(label({ reading: 'Mishpatim', optionIdx: optIdx('Mishpatim', (n) => n === 'Shabbat'), maftirIdx })).toBe('Mishpatim: Shabbat Shekalim');
  });
  it('a custom reading: its own name (the title it shows)', () => {
    const v = catalog.find((x) => x.name === 'Vayeitzei')!;
    const custom: SedrotReading = { name: 'Custom: my verses', title: 'My verses', options: [v.options[0]] };
    expect(label({ reading: 'Custom: my verses', optionIdx: 0 }, [...catalog, custom])).toBe('My verses');
  });
  it('a tutorial: "<tutorial>: <lesson>", as "Esther Tutorial: The melody of Etnachta trope phrases" (m704-1b)', () => {
    const s = sets.find((x) => x.name === 'Esther Tutorial')!;
    expect(s.lessons.map((l) => tutorialLabel(s.name, l.name))).toContain('Esther Tutorial: The melody of Etnachta trope phrases');
  });
});

describe('reopening', () => {
  it('goes to Rishon (the first tab), not the tab last viewed (m704-1e)', () => {
    const optionIdx = optIdx('Vayeitzei', (n) => n === 'Shabbat');
    const e = recentReading({ reading: 'Vayeitzei', optionIdx, partKey: 'SHLISHI' }, 'Vayeitzei: Shabbat');
    const s = reopenSelection(e, firstTabKey(catalog, e)!);
    expect(s).toEqual({ reading: 'Vayeitzei', optionIdx, partKey: 'KOHEN' });
    expect(resolveSelection(catalog, s).ok).toBe(true);
  });
  it('a reading no longer in the catalogue has no first tab', () => {
    expect(firstTabKey(catalog, { reading: 'Custom: gone', optionIdx: 0 })).toBeNull();
  });
});

// ---- the dialog ----
let app: HTMLElement, mount: HTMLElement;
const calls: string[] = [];
const lists: RecentLists = addTutorial(
  ['Vayeitzei: Shabbat', "B'reisheet: Shabbat", 'Shavuot: Haftarah Day 2'].reverse()
    .map((l, i) => recentReading({ reading: `R${i}`, optionIdx: 0, partKey: 'KOHEN' }, l)).reduce(addReading, EMPTY_RECENT),
  { label: 'Esther Tutorial: The melody of Etnachta trope phrases', set: 0, idx: 0 });
function mountWith(node: () => VNode<any>) { // eslint-disable-line @typescript-eslint/no-explicit-any
  document.body.innerHTML = '';
  app = document.createElement('div'); app.className = 'app';
  const opener = document.createElement('button');
  mount = document.createElement('div');
  app.append(opener, mount); document.body.append(app);
  opener.focus();
  calls.length = 0;
  act(() => { render(node(), mount); });
}
const openDialog = (l: RecentLists = lists) => mountWith(() => h(RecentDialog, {
  lists: l,
  onNewReading: () => calls.push('new reading'), onNewTutorial: () => calls.push('new tutorial'), onCalendar: () => calls.push('calendar'),
  onOpenReading: (i) => calls.push(`open reading ${i}`), onOpenTutorial: (i) => calls.push(`open tutorial ${i}`),
  onDeleteReading: (i) => calls.push(`delete reading ${i}`), onDeleteTutorial: (i) => calls.push(`delete tutorial ${i}`),
  onCancel: () => calls.push('cancel'),
}));
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => mount.querySelector<T>(sel);
const click = (el: HTMLElement | null) => act(() => { el!.click(); });
const button = (text: string, root: ParentNode = mount) =>
  [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.replace(/ ▾$/, '') === text) ?? null;
const group = (id: 'reading' | 'tutorial') => $(`[data-list=${id}]`)!;
const items = (id: 'reading' | 'tutorial') => [...group(id).querySelectorAll<HTMLElement>('[role=option]')];

afterEach(() => { if (mount) act(() => render(null, mount)); });

describe('the Recent dialog (m704-1a)', () => {
  it('is titled as the original\'s, with its three top buttons, two captioned lists, Cancel and Help', () => {
    openDialog();
    expect($('.rc-title')!.textContent).toBe('TropeTrainer(tm) Recently opened readings and tutorials');
    expect([...mount.querySelectorAll('.rc-top button')].map((b) => b.textContent)).toEqual(['Open new reading', 'Open new tutorial', 'Open calendar']);
    expect([...mount.querySelectorAll('.rc-cap')].map((c) => c.textContent)).toEqual(['Open recent reading', 'Open recent tutorial']);
    expect([...mount.querySelectorAll('.rc-bottom button')].map((b) => b.textContent)).toEqual(['Cancel', 'Help']);
    expect(items('reading').map((e) => e.textContent)).toEqual(['Vayeitzei: Shabbat', "B'reisheet: Shabbat", 'Shavuot: Haftarah Day 2']);
    expect(items('tutorial').map((e) => e.textContent)).toEqual(['Esther Tutorial: The melody of Etnachta trope phrases']);
  });
  it('greys Delete until an entry is chosen, then deletes that entry', () => {
    openDialog();
    const del = button('Delete', group('reading'))!;
    expect(del.disabled).toBe(true);
    expect(button('Delete', group('tutorial'))!.disabled).toBe(true);
    click(items('reading')[1]);
    expect(items('reading')[1].getAttribute('aria-selected')).toBe('true');
    expect(del.disabled).toBe(false);
    expect(button('Delete', group('tutorial'))!.disabled).toBe(true);
    click(del);
    expect(calls).toEqual(['delete reading 1']);
    expect(del.disabled).toBe(true);
  });
  it('opens the chosen entry (Open, double-click, Enter); Open with none chosen does nothing', () => {
    openDialog();
    click(button('Open', group('reading')));
    expect(calls).toEqual([]);
    click(items('reading')[2]);
    click(button('Open', group('reading')));
    act(() => { items('tutorial')[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
    act(() => { group('reading').querySelector('.rc-list')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })); });
    act(() => { group('reading').querySelector('.rc-list')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    expect(calls).toEqual(['open reading 2', 'open tutorial 0', 'open reading 1']);
  });
  it('reports the top buttons and Cancel; Escape cancels; Help opens the guide at "Open Recent Readings and Tutorials"', () => {
    openDialog();
    const pages: (string | null)[] = [];
    const off = onOpenHelp((p) => pages.push(p));
    for (const t of ['Open new reading', 'Open new tutorial', 'Open calendar', 'Cancel', 'Help']) click(button(t));
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
    off();
    expect(calls).toEqual(['new reading', 'new tutorial', 'calendar', 'cancel', 'cancel']);
    expect(pages).toEqual(['Navigator-TT6.html']);
  });
  it('is modal: the app behind is inert while open, and not after', () => {
    openDialog();
    const opener = app.firstElementChild as HTMLElement;
    expect(opener.inert).toBe(true);
    expect(document.activeElement).toBe(group('reading').querySelector('.rc-list'));
    act(() => render(null, mount));
    expect(opener.inert).toBe(false);
  });
});

describe('Select reading (tt-h5l)', () => {
  const openPicker = (onRecent?: () => void) => mountWith(() => h(SelectReading, {
    catalog, current: { reading: "B'reisheet", optionIdx: 0, partKey: 'KOHEN' }, onClose: () => calls.push('close'), onPick: () => {}, onRecent,
  }));
  it('"Reopen recent" asks for the Recent dialog (m704-1g)', () => {
    history.replaceState(null, '', '/?today=2026-12-04');
    openPicker(() => calls.push('recent'));
    const b = button('Reopen recent')!;
    expect(b.disabled).toBe(false);
    click(b);
    expect(calls).toEqual(['recent']);
  });
  it('Help opens the guide at "Selecting a new reading"', () => {
    openPicker();
    const pages: (string | null)[] = [];
    const off = onOpenHelp((p) => pages.push(p));
    const help = button('Help')!;
    expect(help.disabled).toBe(false);
    click(help);
    off();
    expect(pages).toEqual(['SelectReading-TT6.html']);
  });
});
