// @vitest-environment happy-dom
// R-TOOLBAR-TIPS (tt-647g, reference batch 53 item 1, shots/b53/1-tooltips): under Wine the original shows a toolbar tooltip
// only right after a click, and only on some controls:
//   b-voice-minus-clicked-1s.png, b-voice-plus-restored.png  Voice − and +  "Click to set voice volume"
//   e-speed-plus-clicked-1s.png, e-speed-bar-clicked-1s.png   Speed + and bars "Click to set chanting speed"
//   e-instr-minus-clicked-*.png, e-instr-plus-clicked-1s.png, e-speed-minus-clicked-1s.png: none even after a click.
// Play, Readings, Stop, Print, Export and ? were only hovered (c-*.png), which shows nothing under Wine (a-hover-voice-
// minus.png: not even on Voice −), so whether they have one is UNKNOWN: ours invents none (no `title`).
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { Toolbar } from '../../src/ui/Toolbar';
import { DEFAULT_PREFS } from '../../src/ui/store';

let root: HTMLElement;
async function mount() {
  root = document.createElement('div');
  document.body.append(root);
  const props = {
    onReadings() {}, onRecent() {}, onExport() {}, onPrint() {}, prefs: DEFAULT_PREFS, setPrefs() {}, disabled: false,
    play: 'idle' as const, hearType: null, hearStyles: [], hearStyle: null, setHearStyle() {}, onPlay() {}, onStop() {},
  };
  await act(() => { render(h(Toolbar, props), root); });
}
afterEach(() => { render(null, root); root.remove(); });
const part = (row: string, sel: string) => root.querySelector<HTMLElement>(`.vol-row[data-vol="${row}"] ${sel}`)!;
const tip = (el: Element) => el.getAttribute('title');
const button = (cls: string) => root.querySelector<HTMLElement>(`.toolbar .tb.${cls}`)!;

describe('R-TOOLBAR-TIPS: the toolbar tooltips the original was seen to show, and no others (b53 item 1)', () => {
  it('Voice − and +: "Click to set voice volume"', async () => {
    await mount();
    expect([tip(part('Voice', '.dec')), tip(part('Voice', '.inc'))]).toEqual(['Click to set voice volume', 'Click to set voice volume']);
  });
  it('Speed + and bars: "Click to set chanting speed"; Speed −: none (none even after a click)', async () => {
    await mount();
    expect(tip(part('Speed', '.inc'))).toBe('Click to set chanting speed');
    expect(tip(part('Speed', '.vol-bar'))).toBe('Click to set chanting speed');
    expect(tip(part('Speed', '.dec'))).toBeNull();
  });
  it('Instr. − and +: none (none even after a click); the Instr. and Voice bars: none (not seen)', async () => {
    await mount();
    expect([tip(part('Instr.', '.dec')), tip(part('Instr.', '.inc')), tip(part('Instr.', '.vol-bar')), tip(part('Voice', '.vol-bar'))])
      .toEqual([null, null, null, null]);
  });
  it('no row-wide tooltip: a row\'s title would cover the parts that have none', async () => {
    await mount();
    const rows = [...root.querySelectorAll('.vol-row')];
    expect(rows.length).toBe(3); // positive control: Speed, Voice, Instr.
    expect(rows.map(tip)).toEqual([null, null, null]);
  });
  it('Play, Readings, Stop, Print, Export, ?: none (unknown under Wine; no invented texts)', async () => {
    await mount();
    const els = ['play', 'stop', 'print', 'export', 'help'].map(button);
    els.push([...root.querySelectorAll<HTMLElement>('.toolbar .tb')].find((b) => b.textContent === 'Readings')!);
    expect(els.every(Boolean)).toBe(true); // positive control: all six found
    expect(els.map(tip)).toEqual([null, null, null, null, null, null]);
  });
});
