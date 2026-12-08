// @vitest-environment happy-dom
// The start-up About box (b7 1-splash-masked.png, reference msg 51002): the original shows its About box ~3.5 s after start,
// for ~7 s, until the main window is ready, and a click, Escape or Return do not dismiss it. Ours (an UNVERIFIED
// adaptation): shown at start with our About box's content, closed at the later of 7 s and the content being loaded,
// never by input, and it does not block the page (pointer-events: none). What you see "Show the About box at start".
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { SPLASH_MIN_MS, Splash, splashWanted } from '../../src/ui/Splash';
import { CREDITS } from '../../src/ui/AboutBox';
import { DEFAULT_PREFS } from '../../src/ui/store';

let root: HTMLElement;
beforeEach(() => { vi.useFakeTimers(); root = document.createElement('div'); document.body.append(root); });
afterEach(() => { render(null, root); root.remove(); vi.useRealTimers(); });

function mount(ready: boolean) {
  const done: number[] = [];
  act(() => { render(h(Splash, { ready, onDone: () => done.push(Date.now()) }), root); });
  return done;
}

describe('Splash (start-up About box)', () => {
  it('shows our About content (the credits), no vendor registration, no Close button', () => {
    mount(true);
    const box = root.querySelector('.tt-splash')!;
    expect(box).not.toBeNull();
    expect(box.textContent).toContain(CREDITS[0].name);
    expect(box.textContent).not.toMatch(/Serial|registered to|Kinnor/i);
    expect(box.querySelector('button')).toBeNull();
  });
  it('stays for 7 s when the content is already loaded; Escape, Return and a click do not close it', () => {
    const done = mount(true);
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    act(() => { (root.querySelector('.tt-splash') as HTMLElement).click(); });
    act(() => { vi.advanceTimersByTime(SPLASH_MIN_MS - 1); });
    expect(done).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(1); });
    expect(done).toHaveLength(1);
  });
  it('stays past 7 s until the content is loaded, then closes', () => {
    const done: number[] = [];
    const el = (ready: boolean) => h(Splash, { ready, onDone: () => done.push(1) });
    act(() => { render(el(false), root); });
    act(() => { vi.advanceTimersByTime(SPLASH_MIN_MS + 5000); });
    expect(done).toHaveLength(0);
    act(() => { render(el(true), root); });
    expect(done).toHaveLength(1);
  });
  it('does not block the page: pointer-events none', () => {
    mount(true);
    expect((root.querySelector('.tt-splash-wrap') as HTMLElement).style.pointerEvents).toBe('none');
  });
  it('wanted: on by default; off by the pref, ?nosplash, or under automation unless ?splash', () => {
    expect(DEFAULT_PREFS.showSplash).toBe(true);
    expect(splashWanted(DEFAULT_PREFS, '', false)).toBe(true);
    expect(splashWanted({ ...DEFAULT_PREFS, showSplash: false }, '', false)).toBe(false);
    expect(splashWanted(DEFAULT_PREFS, '?nosplash', false)).toBe(false);
    expect(splashWanted(DEFAULT_PREFS, '?today=2026-12-04', true)).toBe(false);
    expect(splashWanted(DEFAULT_PREFS, '?splash', true)).toBe(true);
  });
});
