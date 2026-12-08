// @vitest-environment happy-dom
// tt-84i, reference batch 17 item 2 (shots/b17/2a..2e): the toolbar's Volume. Two rows of 6 bars between "−" and "+",
// "Voice" and "Instr." after them and "Volume" below; both default to 3 lit; the Voice row's − and + say "Click to set
// voice volume" (all toolbar tooltips: tests/unit/toolbar-tooltips.test.ts). The level → speak-string mapping is gated in tests/corpus/speak-speed.test.ts (GATE b17).
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { Toolbar } from '../../src/ui/Toolbar';
import { DEFAULT_PREFS, type Prefs } from '../../src/ui/store';

let root: HTMLElement;
let prefs: Prefs;
async function mount(p: Prefs = DEFAULT_PREFS) {
  prefs = p;
  root = document.createElement('div');
  document.body.append(root);
  const props = {
    onReadings() {}, prefs: p, setPrefs: (n: Prefs) => { prefs = n; }, disabled: false, play: 'idle' as const,
    hearType: null, hearStyles: [], hearStyle: null, setHearStyle() {}, onPlay() {}, onStop() {},
  };
  await act(() => { render(h(Toolbar, props), root); });
}
afterEach(() => { render(null, root); root.remove(); });
const row = (l: string) => root.querySelector<HTMLElement>(`.volume .vol-row[data-vol="${l}"]`)!;
const lit = (l: string) => row(l).querySelectorAll('.vol-bar span.on').length;

describe('Volume rows (b17 2a..2e)', () => {
  it('two rows of 6 bars, both 3 lit by default', async () => {
    await mount();
    for (const l of ['Voice', 'Instr.']) {
      expect(row(l).querySelectorAll('.vol-bar span').length).toBe(6);
      expect(lit(l)).toBe(3);
    }
  });
  it('the Voice row\'s − and + carry "Click to set voice volume" (2a; b53 1b: the tooltip shows after a click on either)', async () => {
    await mount();
    expect(row('Voice').querySelector<HTMLElement>('.dec')!.title).toBe('Click to set voice volume');
    expect(row('Voice').querySelector<HTMLElement>('.inc')!.title).toBe('Click to set voice volume');
  });
  it('the label follows its bar ("− ▮▮▮▮▮▮ + Voice"), "Volume" under the rows', async () => {
    await mount();
    const kids = [...row('Voice').children].map((c) => c.className);
    expect(kids).toEqual(['vol-btn dec', 'vol-bar', 'vol-btn inc', 'vol-label']);
    const vol = root.querySelector('.volume')!;
    expect(vol.lastElementChild!.className).toBe('vol-title');
  });
  it('"−" three times from the default gives 0 bars; "+" up to 6', async () => {
    await mount();
    for (let i = 0; i < 3; i++) {
      await act(() => { row('Voice').querySelector<HTMLElement>('.dec')!.click(); });
      await mount(prefs);
    }
    expect(prefs.voiceLevel).toBe(0);
    expect(lit('Voice')).toBe(0);
    await mount({ ...prefs, voiceLevel: 6 });
    expect(row('Voice').querySelector<HTMLButtonElement>('.inc')!.disabled).toBe(true);
  });
});
