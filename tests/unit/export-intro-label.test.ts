// @vitest-environment happy-dom
// tt-4lj (b7 6-4lj-*, reference msg 51002): the original's export tree has NO Intro track ("Exporting 146 tracks" for
// B'reisheet: Shabbat, the verse count; Levi GEN2:4 = track 31). Our "Add intro" stays, labelled as a port-only extra.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { ExportDialog } from '../../src/ui/ExportDialog';
import type { ReadingsDb } from '../../src/core/readings';

it('the Export dialog\'s "Add intro" is marked port only, off by default', () => {
  const root = document.createElement('div');
  document.body.append(root);
  act(() => {
    render(h(ExportDialog, { db: {} as ReadingsDb, readings: [], onAdd: null, onDelete: () => {}, onClear: () => {}, onClose: () => {} }), root);
  });
  const label = root.querySelector('.ex-intro') as HTMLLabelElement;
  expect(label.textContent).toMatch(/\(port only\)/);
  expect(label.title).toMatch(/no Intro track/i);
  expect(label.classList.contains('ours')).toBe(true);
  expect((label.querySelector('input') as HTMLInputElement).checked).toBe(false);
  render(null, root); root.remove();
});
