// @vitest-environment happy-dom
// b8 2c-2e (shots/b8): "Add current text" with a Gen 1:5 word selected draws no Kohen node though its tracks are
// counted (Levi GEN2:4 = 31); "Clear track list" asks "Are you sure you want to delete all tracks?" first.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { ExportDialog } from '../../src/ui/ExportDialog';
import type { ExportReading } from '../../src/ui/exportTracks';
import type { ReadingsDb } from '../../src/core/readings';

const verses = (labels: string[]) => labels.map((label, verse) => ({ verse, label }));
const reading = { label: "B'reisheet: Shabbat", sections: [
  { key: 'KOHEN', label: 'Kohen', hidden: true, verses: verses(['GEN1:5', 'GEN1:6', 'GEN1:7']) },
  { key: 'LEVI', label: 'Levi', verses: verses(['GEN2:4', 'GEN2:5']) },
] } as unknown as ExportReading;

let root: HTMLElement, cleared = 0;
function mount() {
  root = document.createElement('div');
  document.body.append(root);
  cleared = 0;
  act(() => {
    render(h(ExportDialog, { db: {} as ReadingsDb, readings: [reading], onAdd: null, onDelete: () => {}, onClear: () => { cleared++; },
      onClose: () => {} }), root);
  });
}
afterEach(() => { act(() => render(null, root)); root.remove(); vi.restoreAllMocks(); });

it('a section begun mid-way has no node; its tracks still count (Levi starts at 4 here, 31 in the original)', () => {
  mount();
  expect(root.querySelector('.ex-status')!.textContent).toBe('Exporting 5 tracks');
  const sections = [...root.querySelectorAll('.ex-section')].map((r) => r.textContent!.replace(/[+−]/g, ''));
  expect(sections).toEqual(['Levi']);
  act(() => { root.querySelector<HTMLElement>('.ex-section .ex-box')!.click(); });
  expect([...root.querySelectorAll('.ex-track')].map((r) => r.textContent)).toEqual(['GEN2:44', 'GEN2:55']);
});

it('Clear track list asks first; No keeps the list, Yes clears it', () => {
  mount();
  const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  act(() => { root.querySelector<HTMLElement>('.ex-clear')!.click(); });
  expect(ask).toHaveBeenLastCalledWith('Are you sure you want to delete all tracks?');
  expect(cleared).toBe(0);
  act(() => { root.querySelector<HTMLElement>('.ex-clear')!.click(); });
  expect(cleared).toBe(1);
});
