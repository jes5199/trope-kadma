// @vitest-environment happy-dom
// The toolbar panels' open/close (src/ui/dropPanel.ts), with and without "Don't auto-popup this or audio windows"
// (M6 part 2; review of m6-part2: a choice from a native list with the pointer outside closed a click-opened panel).
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { useDropPanel } from '../../src/ui/dropPanel';

let api: ReturnType<typeof useDropPanel>;
function C({ hover }: { hover: boolean }) {
  api = useDropPanel(false, hover);
  return h('div', { ...api.wrapProps, id: 'wrap' }, h('button', { ...api.btnProps, id: 'b' }), api.open ? h('div', { id: 'panel' }) : null);
}
const pe = (type: string) => Object.assign(new Event(type), { pointerType: 'mouse' }) as unknown as PointerEvent;
const tick = () => new Promise((r) => setTimeout(r, 5));

async function mount(hover: boolean) {
  const root = document.createElement('div');
  document.body.append(root);
  await act(() => { render(h(C, { hover }), root); });
  return root;
}
async function clickOpen() {
  await act(() => { api.wrapProps.onPointerEnter(pe('pointerenter')); });
  await act(() => { api.btnProps.onPointerDown(pe('pointerdown')); api.btnProps.onClick(); });
}

describe('useDropPanel', () => {
  it('auto-popup (default): hovering opens; a choice from a list with the pointer outside closes', async () => {
    const root = await mount(true);
    await act(() => { api.wrapProps.onPointerEnter(pe('pointerenter')); });
    expect(api.open).toBe(true);
    await act(() => { api.lp.onPointerDown(); api.wrapProps.onPointerLeave(pe('pointerleave')); });
    expect(api.open).toBe(true); // the native list is open: leaving does not close
    await act(async () => { api.lp.onChange(); await tick(); });
    expect(api.open).toBe(false);
    render(null, root);
  });

  describe('no auto-popup', () => {
    it('hovering does not open; a click opens; a click closes (6nr 9a-9c)', async () => {
      const root = await mount(false);
      await act(() => { api.wrapProps.onPointerEnter(pe('pointerenter')); });
      expect(api.open).toBe(false);
      await clickOpen();
      expect(api.open).toBe(true);
      await act(() => { api.btnProps.onPointerDown(pe('pointerdown')); api.btnProps.onClick(); });
      expect(api.open).toBe(false);
      render(null, root);
    });
    it('leaving the button-plus-panel area closes it, as with auto-popup (6nr 9d)', async () => {
      const root = await mount(false);
      await clickOpen();
      expect(api.open).toBe(true);
      await act(async () => { api.wrapProps.onPointerLeave(pe('pointerleave')); await tick(); });
      expect(api.open).toBe(false);
      // and coming back does not reopen it
      await act(() => { api.wrapProps.onPointerEnter(pe('pointerenter')); });
      expect(api.open).toBe(false);
      render(null, root);
    });
    it('leaving while a native list is open does not close; the choice then closes if the pointer is outside', async () => {
      const root = await mount(false);
      await clickOpen();
      await act(() => { api.lp.onPointerDown(); api.wrapProps.onPointerLeave(pe('pointerleave')); });
      expect(api.open).toBe(true);
      await act(async () => { api.lp.onChange(); await tick(); });
      expect(api.open).toBe(false);
      render(null, root);
    });
    it('Escape closes', async () => {
      const root = await mount(false);
      await clickOpen();
      await act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
      expect(api.open).toBe(false);
      render(null, root);
    });
    it('a press outside closes; a press inside does not', async () => {
      const root = await mount(false);
      await clickOpen();
      await act(() => { root.querySelector('#panel')!.dispatchEvent(new Event('pointerdown', { bubbles: true })); });
      expect(api.open).toBe(true);
      await act(() => { document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })); });
      expect(api.open).toBe(false);
      render(null, root);
    });
  });
});
