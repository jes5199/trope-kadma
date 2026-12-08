// @vitest-environment happy-dom
// tt-gu6 / tt-fqj, reference batch 17 item 5 (shots/b17/5c-toolbar-help-menu.png): the toolbar's Help ("?") opens a menu.
// The original's: "Help for this window", "Activate features", "Deactivate this software", "Check for updates",
// "About TropeTrainer(tm) software". Ours has no activation, deactivation or updates (jes: no restrictions), so it offers
// "Help for this window" (the guide at "TropeTrainer Main Window", 5c-help-window.png) and the About box.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { Toolbar } from '../../src/ui/Toolbar';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { onOpenHelp } from '../../src/ui/help/bus';
import { HELP_TOPIC } from '../../src/core/help/guide';

let root: HTMLElement;
async function mount() {
  root = document.createElement('div');
  root.className = 'app';
  document.body.append(root);
  const props = {
    onReadings() {}, prefs: DEFAULT_PREFS, setPrefs() {}, disabled: false, play: 'idle' as const,
    hearType: null, hearStyles: [], hearStyle: null, setHearStyle() {}, onPlay() {}, onStop() {},
  };
  await act(() => { render(h(Toolbar, props), root); });
}
afterEach(() => { render(null, root); root.remove(); });
const helpBtn = () => root.querySelector<HTMLElement>('.toolbar button.help')!;
const items = () => [...root.querySelectorAll<HTMLElement>('.help-menu [role="menuitem"]')];

describe('toolbar Help menu (b17 5c)', () => {
  it('"?" opens a menu: Help for this window, About (activation, deactivation and updates left out, deliberately)', async () => {
    await mount();
    expect(root.querySelector('.toolbar button.about')).toBeNull(); // no separate About button any more
    expect(items()).toEqual([]);
    await act(() => { helpBtn().click(); });
    expect(items().map((b) => b.textContent)).toEqual(['Help for this window', 'About TropeTrainer(tm) software']);
    expect(helpBtn().getAttribute('aria-expanded')).toBe('true');
  });
  it('the pointer over "?" opens nothing; only a click does (door batch 22 item 4, shots/b22/4-help-hover.png, 4-help-click.png)', async () => {
    await mount();
    const wrap = root.querySelector<HTMLElement>('.help-wrap')!;
    await act(() => { wrap.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' })); });
    await act(() => { helpBtn().dispatchEvent(new PointerEvent('pointerover', { pointerType: 'mouse', bubbles: true })); });
    expect(items()).toEqual([]);
    expect(helpBtn().getAttribute('aria-expanded')).toBe('false');
    await act(() => { helpBtn().click(); });
    expect(items().length).toBe(2);
  });
  it('"Help for this window" opens the guide at "TropeTrainer Main Window" and closes the menu', async () => {
    await mount();
    const opened: (string | null)[] = [];
    const off = onOpenHelp((p) => { opened.push(p); });
    try {
      await act(() => { helpBtn().click(); });
      await act(() => { items()[0].click(); });
      expect(opened).toEqual([HELP_TOPIC.main]);
      expect(HELP_TOPIC.main).toBe('MainWindow-TT6.html');
      expect(items()).toEqual([]);
    } finally { off(); }
  });
  it('"About TropeTrainer(tm) software" opens the About box', async () => {
    await mount();
    await act(() => { helpBtn().click(); });
    await act(() => { items()[1].click(); });
    expect(root.querySelector('.tt-about')).not.toBeNull();
    expect(items()).toEqual([]);
  });
});
