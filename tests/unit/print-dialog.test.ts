// @vitest-environment happy-dom
// tt-10f: the Print dialog (src/ui/PrintOptions.tsx) against m704-4-print-dialog.png: its controls and defaults, Print
// Hebrew / Print Music handing back the edited settings, Cancel and Escape discarding them.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { PrintOptions, type PrintKind } from '../../src/ui/PrintOptions';
import { DEFAULT_PRINT, type PrintPrefs } from '../../src/ui/print';

let root: HTMLElement;
let printed: [PrintKind, PrintPrefs][];
let cancelled: number;
async function mount(value: PrintPrefs = DEFAULT_PRINT) {
  root = document.createElement('div');
  document.body.append(root);
  printed = []; cancelled = 0;
  await act(() => { render(h(PrintOptions, { value, onPrint: (k, p) => printed.push([k, p]), onCancel: () => { cancelled++; } }), root); });
}
const q = <T extends Element = HTMLInputElement>(sel: string) => root.querySelector(sel) as unknown as T;
const btn = (text: string) => [...root.querySelectorAll('button')].find((b) => b.textContent === text)!;
async function type(sel: string, v: string) {
  const el = q(sel);
  el.value = v;
  await act(() => { el.dispatchEvent(new Event('input', { bubbles: true })); });
}
afterEach(() => { render(null, root); root.remove(); });

describe('Print dialog', () => {
  it('shows the original’s controls with the defaults', async () => {
    await mount();
    expect(q('.ms-title').textContent).toBe('Print');
    expect([...root.querySelectorAll('.pr-left button')].map((b) => b.textContent))
      .toEqual(['Print Hebrew (and translation)', 'Print Music', 'Cancel', 'Help']);
    expect(q('legend').textContent).toBe('Printer settings');
    expect(q('[name=lrMargin]').value).toBe('0.5');
    expect(q('[name=tbMargin]').value).toBe('0.5');
    const [portrait, landscape] = [...root.querySelectorAll<HTMLInputElement>('[name=align]')];
    expect([portrait.checked, landscape.checked]).toEqual([true, false]);
    expect(q('[name=saturation]').value).toBe('5');
    expect(q('[name=fontScale]').value).toBe('1');
    expect(root.textContent).toContain('(>1x will override Torah text formatting)');
    expect(q('[name=copies]').value).toBe('1');
    expect(q('[name=fromPage]').disabled).toBe(true);
    expect(q<HTMLSelectElement>('[name=which]').value).toBe('All selected pages');
    expect(q('[name=extraBlank]').checked).toBe(false);
    expect(root.textContent).toContain('Emit extra blank page (for multi-copy 2-sided printing of printouts with odd number of pages)');
  });

  it('Print Hebrew hands back the edited settings', async () => {
    await mount();
    await type('[name=lrMargin]', '1');
    await type('[name=tbMargin]', 'oops'); // ignored: stays 0.5
    await act(() => { root.querySelectorAll<HTMLInputElement>('[name=align]')[1].click(); });
    await type('[name=saturation]', '8');
    await type('[name=fontScale]', '1.5');
    await act(() => { q('[name=extraBlank]').click(); });
    await act(() => { btn('Print Hebrew (and translation)').click(); });
    expect(printed).toEqual([['hebrew', { ...DEFAULT_PRINT, lrMargin: 1, landscape: true, saturation: 8, fontScale: 1.5, extraBlank: true }]]);
  });

  it('Print Music; the page range fields open with "Print"', async () => {
    await mount({ ...DEFAULT_PRINT, saturation: 2 });
    await act(() => { root.querySelectorAll<HTMLInputElement>('[name=range]')[1].click(); });
    expect(q('[name=fromPage]').disabled).toBe(false);
    await type('[name=fromPage]', '2');
    await type('[name=copies]', '2');
    expect(root.querySelector('.pr-hint')?.textContent).toBe("Set these in the browser's print dialog: Copies: 2; Pages: 2–end.");
    await act(() => { btn('Print Music').click(); });
    expect(printed).toEqual([['music', { ...DEFAULT_PRINT, saturation: 2, copies: 2, allPages: false, fromPage: 2 }]]);
  });

  it('Cancel and Escape print nothing', async () => {
    await mount();
    await act(() => { btn('Cancel').click(); });
    await act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(cancelled).toBe(2);
    expect(printed).toEqual([]);
  });
});
