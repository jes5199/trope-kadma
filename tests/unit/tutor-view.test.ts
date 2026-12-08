// @vitest-environment happy-dom
// The Tutor page (src/ui/tutor/TutorView.tsx) against the reference's answers of msg 50739 (beads tt-gea, tt-drx):
// - test boxes filled in their trope group's colour with "Highlight trope group colors on Trope text" (2C-highlight-on.png
//   fuchsia; 10C-highlight-on.png Segol White);
// - "Next exercise" draws from an injected random source;
// - the controls are the original's bitmaps; nothing offers Intro.mas (the original never opens it).
import fs from 'node:fs';
import path from 'node:path';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseTraining } from '../../src/core/tutor/training';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { loadTropeNames } from '../../src/core/tropes/names';
import { DEFAULT_GROUP_COLORS } from '../../src/core/tropes/colors';
import { dataDir, readData } from '../helpers/data';
import { commonMelody } from '../helpers/melody';
import type { Style } from '../../src/core/melody/tropedef';

const file = (dir: string, name: string) => {
  const f = fs.readdirSync(path.join(dataDir, dir)).find((x) => x.toLowerCase() === name.toLowerCase());
  if (!f) throw new Error(`missing ${dir}/${name}`);
  return path.join(dataDir, dir, f);
};
vi.mock('../../src/ui/tutor/data', () => ({
  loadPage: async () => '<p>page</p>',
  loadExercises: async (n: string) => decodeText(new Uint8Array(fs.readFileSync(file('tutorials', `${n}.txt`)))),
}));
const { TutorView } = await import('../../src/ui/tutor/TutorView');

const torah = parseTraining(readData('encodings/training.xml')).find((s) => s.name === 'Torah Tutorial')!;
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const names = loadTropeNames(readData('encodings/tropenames3.xml'));
const at = (name: string) => { const i = torah.lessons.findIndex((l) => l.name === name); expect(i).toBeGreaterThanOrEqual(0); return i; };

let root: HTMLElement;
const flush = async () => { for (let k = 0; k < 5; k++) await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
// after Play the staff shows: it measures with ResizeObserver and waits for document.fonts (not in happy-dom)
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
if (!(document as { fonts?: unknown }).fonts) Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } });
let sungHandler: ((w: { verse: number; word: number } | null, mark: number | null) => void) | null = null;
async function mount(idx: number, o: { colorsOn?: boolean; rand?: () => number; style?: Style } = {}) {
  root = document.createElement('div');
  document.body.append(root);
  await act(() => {
    render(h(TutorView, {
      set: torah, idx, onNav: () => {}, heb, names, style: o.style ?? null, play: 'idle', speakOpts: () => ({}), startChant: () => {},
      stopChant: () => {}, setSungHandler: (f: typeof sungHandler) => { sungHandler = f; }, error: () => {}, api: { current: null },
      boxColors: { on: !!o.colorsOn, colors: { ...DEFAULT_GROUP_COLORS } }, rand: o.rand,
    }), root);
  });
  await flush();
}
const boxBgs = () => [...root.querySelectorAll<HTMLElement>('.tt-box')].map((b) => b.style.background.replace(/\s/g, ''));
const btn = (text: string) => [...root.querySelectorAll('button')].find((b) => b.textContent!.trim() === text)!;

beforeAll(() => {
  // the control bitmaps, served from the handed-over files
  vi.stubGlobal('fetch', async (url: string) => {
    const name = String(url).split('/').pop()!;
    return new Response(fs.readFileSync(file('media/controls', name)));
  });
});
afterAll(() => vi.unstubAllGlobals());
afterEach(() => { render(null, root); root.remove(); });

describe('test boxes in the trope group colours (tt-gea)', () => {
  it('2C with Highlight on: every box fuchsia (255,144,255), the selected first box darker (191,108,191)', async () => {
    await mount(at('Etnachta phrase trope symbol exercises'), { colorsOn: true });
    const bgs = boxBgs();
    expect(bgs.length).toBeGreaterThan(1);
    expect(bgs[0]).toBe('rgb(191,108,191)');
    expect(new Set(bgs.slice(1))).toEqual(new Set(['rgb(255,144,255)']));
    // tt-151: boxes on a group colour carry .grp (the selected one's outline drawn light, tutor.css)
    expect([...root.querySelectorAll('.tt-box')].every((b) => b.classList.contains('grp'))).toBe(true);
  });
  it('2C with Highlight off: no fill, the selected box grey', async () => {
    await mount(at('Etnachta phrase trope symbol exercises'));
    const bgs = boxBgs();
    expect(bgs[0]).toBe('rgb(200,200,200)');
    expect(new Set(bgs.slice(1))).toEqual(new Set(['']));
    expect(root.querySelectorAll('.tt-box.grp').length).toBe(0);
  });
  it('b5 sml-2 (door msg 50921): after Play the revealed words stay filled, the one sung last darker; Highlight off: no fill', async () => {
    const wordBgs = () => [...root.querySelectorAll<HTMLElement>('.tt-w')].map((b) => b.style.background.replace(/\s/g, ''));
    for (const on of [true, false]) {
      await mount(at('Etnachta phrase trope symbol exercises'), { colorsOn: on, style: commonMelody() });
      const n = root.querySelectorAll('.tt-box').length;
      await act(() => { btn('Play').click(); });
      expect(root.querySelectorAll('.tt-box').length).toBe(0);
      expect(root.querySelectorAll('.tt-w').length).toBe(n);
      await act(() => { sungHandler!({ verse: 0, word: n - 1 } as never, 1); });
      const bgs = wordBgs();
      if (on) expect(bgs).toEqual([...Array(n - 1).fill('rgb(255,144,255)'), 'rgb(191,108,191)']);
      else expect(new Set(bgs)).toEqual(new Set(['']));
      render(null, root); root.remove();
    }
    root = document.createElement('div'); document.body.append(root);
  });
  it('10C with Highlight on: Segol is White, so the boxes stay unfilled (white on the white pane)', async () => {
    await mount(at('Segol phrase trope symbol exercises'), { colorsOn: true });
    const bgs = boxBgs();
    expect(bgs.length).toBe(4); // 10C's first item: munach zarka munach segol (10C.png)
    expect(new Set(bgs.slice(1))).toEqual(new Set(['rgb(255,255,255)']));
  });
});

describe('Next exercise (tt-gea)', () => {
  it('draws from the injected random source', async () => {
    const seq = [0.99, 0, 0.5];
    await mount(at('Segol phrase trope symbol exercises'), { rand: () => seq.shift()! });
    const cur = () => Number(root.querySelector('.tt-line')!.getAttribute('data-exercise'));
    expect(cur()).toBe(0);
    await act(() => { btn('Next exercise').click(); });
    expect(cur()).toBe(12); // 0.99 of the 12 others: the last, the 7-box item
    expect(root.querySelectorAll('.tt-box').length).toBe(7);
    await act(() => { btn('Next exercise').click(); });
    expect(cur()).toBe(0);
    await act(() => { btn('Next exercise').click(); });
    expect(cur()).toBe(7);
  });
});

describe('the controls and the spoken introduction (tt-drx)', () => {
  it('the arrows and Stop are the original\'s bitmaps (PNG data URLs), the glow drawn only on hover', async () => {
    await mount(at('Segol phrase trope symbol exercises'));
    for (const k of ['up', 'down', 'right', 'stop']) {
      const imgs = root.querySelectorAll<HTMLImageElement>(`.tt-ico[data-icon="${k}"] img`);
      expect(imgs.length, k).toBe(k === 'stop' ? 1 : 2);
      expect(imgs[0].getAttribute('src'), k).toMatch(/^data:image\/png;base64,/);
    }
    expect(root.querySelector('.tt-arrow')).toBeNull(); // no CSS-shape arrows left
  });
  it('the Torah Introduction page offers no spoken introduction (the original never opens Intro.mas)', async () => {
    await mount(at('Introduction'));
    expect(root.textContent).not.toMatch(/introduction/i);
    expect(root.querySelectorAll('button').length).toBe(2); // Prev, Next
  });
});

describe('the Tutor dialog (R-TUTOR-DLG-KEEP, CONFIRMED by door msg 50739)', () => {
  const sets = parseTraining(readData('encodings/training.xml'));
  async function dialog(initial: { set: number; idx: number } | null) {
    const { TutorDialog } = await import('../../src/ui/tutor/TutorDialog');
    root = document.createElement('div');
    document.body.append(root);
    const opened: [number, number][] = [];
    await act(() => { render(h(TutorDialog, { sets, initial, onOpen: (s, i) => { opened.push([s, i]); }, onCancel: () => {} }), root); });
    return opened;
  }
  it('first open: nothing selected, no lessons (0-tutor-dialog-on-open.png); Open does nothing', async () => {
    const opened = await dialog(null);
    expect(root.querySelectorAll('input[name="tt-set"]').length).toBe(6);
    expect(root.querySelectorAll('input[name="tt-set"]:checked').length).toBe(0);
    expect(root.querySelectorAll('input[name="tt-lesson"]').length).toBe(0);
    await act(() => { btn('Open').click(); });
    expect(opened).toEqual([]);
  });
  it('reopened after a hidden page of Segol Phrases (10C): Torah Tutorial and Segol Phrases selected (dlg-reopen-same-session.png)', async () => {
    const opened = await dialog({ set: 0, idx: at('Segol phrase trope symbol exercises') });
    const checked = [...root.querySelectorAll<HTMLInputElement>('input:checked')].map((i) => i.parentElement!.textContent!.trim());
    expect(checked).toEqual(['Torah Tutorial', 'Segol Phrases']);
    await act(() => { btn('Open').click(); });
    expect(opened).toEqual([[0, at('Segol Phrases')]]);
  });
  it('b5 sml-4d (door msg 50921): picking a tutorial selects its first lesson, "Tips"; Open opens it', async () => {
    const opened = await dialog(null);
    await act(() => { root.querySelectorAll<HTMLInputElement>('input[name="tt-set"]')[0].click(); });
    const checked = [...root.querySelectorAll<HTMLInputElement>('input:checked')].map((i) => i.parentElement!.textContent!.trim());
    expect(checked).toEqual(['Torah Tutorial', 'Tips']);
    await act(() => { btn('Open').click(); });
    expect(opened).toEqual([[0, at('Tips')]]);
  });
});
