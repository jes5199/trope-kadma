// @vitest-environment happy-dom
// tt-tzv: Tehillim by Book's tab rows as the original (shots/b9/tabs-book1..5*.png, README.txt; reference msg 51070).
// Books 1 (40 tabs) and 5 (44): plain chapter numbers, no tick boxes, the row filled. Books 3 / 4 (17) and Book 2 (32:
// PSA41-72, confirmed by reference batch 13 item 1: Book 2 opens on PSA 41:1): ticked "Ch. N".
// Reference batch 13 items 2-3 (shots/b13/README.txt): the switch is by count, not width; on a plain row a left click
// anywhere on a tab (its left edge included) or a right click jumps to that chapter, and no menu opens. Reference b19 4: on a
// ticked row a right click is a left click too (the label jumps, the tick box opens Manage sections).
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseSedrot, tabParts, type SedrotOption } from '../../src/core/catalog/sedrot';
import { AliyahTabs, plainTabs } from '../../src/ui/AliyahTabs';
import { readData } from '../helpers/data';

const readings = parseSedrot(readData('encodings/sedrot.xml'));
const book = (n: number): SedrotOption => {
  const o = readings.find((r) => r.name === 'Tehillim by Book')?.options.find((x) => x.name === `Tehillim Book ${n}`);
  if (!o) throw new Error(`no Tehillim Book ${n}`);
  return o;
};

async function mount(option: SedrotOption, onPick: (k: string) => void = () => {}, onManage: () => void = () => {}) {
  const root = document.createElement('div');
  document.body.append(root);
  const first = tabParts(option)[0].key;
  await act(() => { render(h(AliyahTabs, { option, active: first, onPick, ticked: {}, onManage }), root); });
  return root;
}
const labels = (root: Element) => [...root.querySelectorAll('.tab button')].map((b) => b.textContent);

describe('Tehillim by Book tab rows (tt-tzv)', () => {
  it('positive control: the five books have 40, 32, 17, 17 and 44 tabs', () => {
    expect([1, 2, 3, 4, 5].map((n) => tabParts(book(n)).length)).toEqual([40, 32, 17, 17, 44]);
  });
  it('the rule: plain for the 40- and 44-tab rows, ticked for 32 and fewer', () => {
    expect([1, 2, 3, 4, 5].map((n) => plainTabs(tabParts(book(n))))).toEqual([true, false, false, false, true]);
  });
  it('Book 1: plain numbers 1..40, no tick boxes, the first tab current', async () => {
    const root = await mount(book(1));
    expect(root.querySelector('.tabs')!.classList.contains('plain')).toBe(true);
    expect(root.querySelectorAll('input[type=checkbox]').length).toBe(0);
    expect(labels(root)).toEqual(Array.from({ length: 40 }, (_, i) => String(i + 1)));
    expect(root.querySelector('.tab.on button')!.textContent).toBe('1');
  });
  it('Book 5: plain numbers 107..150', async () => {
    const root = await mount(book(5));
    expect(root.querySelectorAll('input[type=checkbox]').length).toBe(0);
    expect(labels(root)).toEqual(Array.from({ length: 44 }, (_, i) => String(107 + i)));
  });
  it('Books 2 and 3: ticked "Ch. N" tabs, one tick box each', async () => {
    for (const [n, first, count] of [[2, 41, 32], [3, 73, 17]]) {
      const root = await mount(book(n));
      expect(root.querySelector('.tabs')!.classList.contains('plain')).toBe(false);
      expect(root.querySelectorAll('input[type=checkbox]').length).toBe(count);
      expect(labels(root)).toEqual(Array.from({ length: count }, (_, i) => `Ch. ${first + i}`));
    }
  });
  it('b13-3: on a plain row a click on a tab’s left edge, or a right click, jumps to the chapter; nothing else', async () => {
    const picked: string[] = [];
    let managed = 0;
    const root = await mount(book(1), (k) => picked.push(k), () => { managed++; });
    const tabs = [...root.querySelectorAll('.tab')];
    const keys = tabParts(book(1)).map((p) => p.key);
    // the tab's own box (its padding, left of the number), not the number's button
    await act(() => { tabs[4].dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    const ctx = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    await act(() => { tabs[2].querySelector('button')!.dispatchEvent(ctx); });
    expect(picked).toEqual([keys[4], keys[2]]);
    expect(ctx.defaultPrevented).toBe(true); // no browser menu either
    expect(managed).toBe(0);
  });
  it('b13-3: a ticked row keeps its tick box opening Manage sections (control)', async () => {
    let managed = 0;
    const picked: string[] = [];
    const root = await mount(book(3), (k) => picked.push(k), () => { managed++; });
    await act(() => { root.querySelector<HTMLInputElement>('input[type=checkbox]')!.click(); });
    expect(managed).toBe(1);
    expect(picked).toEqual([]);
  });
  it('b19 4: on a ticked row (Book 2) a right click acts as a left click: the label jumps to Ch. 50 (4a), the tick box opens Manage sections (4b); no browser menu', async () => {
    let managed = 0;
    const picked: string[] = [];
    const root = await mount(book(2), (k) => picked.push(k), () => { managed++; });
    const keys = tabParts(book(2)).map((p) => p.key);
    const tabs = [...root.querySelectorAll('.tab')];
    expect(tabs[9].querySelector('button')!.textContent).toMatch(/^Ch\. 50/);
    const onLabel = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    await act(() => { tabs[9].querySelector('.tab-name')!.dispatchEvent(onLabel); });
    expect(picked).toEqual([keys[9]]);
    expect(managed).toBe(0);
    const onBox = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    await act(() => { tabs[9].querySelector('input[type=checkbox]')!.dispatchEvent(onBox); });
    expect(managed).toBe(1);
    expect(picked).toEqual([keys[9]]);
    expect([onLabel.defaultPrevented, onBox.defaultPrevented]).toEqual([true, true]);
  });
  it('b30 5: the Torah aliyah row too (Mattot+Masei, Shabbat): right click on the Chamishi label jumps to it (NUM 33:50, 5a), on its tick box opens Manage sections (5b); no browser menu', async () => {
    const torah = readings.find((r) => r.name === 'Mattot+Masei')!.options.find((o) => o.type === 'Torah' && o.name === 'Shabbat')!;
    const parts = tabParts(torah);
    const k = parts.findIndex((p) => /Chamishi/.test(p.label));
    expect([k, parts[k].range.from.ch, parts[k].range.from.v]).toEqual([4, 33, 50]); // positive control
    let managed = 0;
    const picked: string[] = [];
    const root = await mount(torah, (x) => picked.push(x), () => { managed++; });
    expect(root.querySelector('.tabs')!.classList.contains('plain')).toBe(false);
    const tab = root.querySelectorAll('.tab')[k];
    const onLabel = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    await act(() => { tab.querySelector('.tab-name')!.dispatchEvent(onLabel); });
    expect([picked, managed]).toEqual([[parts[k].key], 0]);
    const onBox = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    await act(() => { tab.querySelector('input[type=checkbox]')!.dispatchEvent(onBox); });
    expect([picked, managed]).toEqual([[parts[k].key], 1]);
    expect([onLabel.defaultPrevented, onBox.defaultPrevented]).toEqual([true, true]);
  });
});
