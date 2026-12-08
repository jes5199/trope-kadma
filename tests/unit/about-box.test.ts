// @vitest-environment happy-dom
// tt-f6r: the About box lists every shipped font, the SoundFont and its player, each with a licence link to a file that
// ships in public/, the Culmus source offer, and DECtalk as research-only. No vendor branding or registration text.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AboutBox, CREDITS } from '../../src/ui/AboutBox';

const PUB = join(__dirname, '../../public');
let root: HTMLElement;
let closed = 0;
beforeEach(async () => {
  root = document.createElement('div');
  document.body.append(root);
  closed = 0;
  await act(() => { render(h(AboutBox, { onClose: () => { closed++; } }), root); });
});
afterEach(() => { render(null, root); root.remove(); });

describe('About box', () => {
  it('every licence link names a file that ships in public/', () => {
    const links = [...root.querySelectorAll('a')].map((a) => a.getAttribute('href')!);
    expect(links.length).toBeGreaterThanOrEqual(6);
    for (const l of links) expect(existsSync(join(PUB, l)), l).toBe(true);
  });
  it('every licence file under public/fonts/LICENSES and public/soundfont is linked', () => {
    const shipped = [
      ...readdirSync(join(PUB, 'fonts/LICENSES')).filter((f) => f.endsWith('.txt') && f !== 'README.txt').map((f) => `/fonts/LICENSES/${f}`),
      ...readdirSync(join(PUB, 'soundfont')).filter((f) => f.endsWith('.txt')).map((f) => `/soundfont/${f}`),
    ];
    expect(shipped.length).toBeGreaterThanOrEqual(6);
    const links = new Set(CREDITS.flatMap((c) => c.files.map((f) => f.href)));
    for (const f of shipped) expect(links.has(f), f).toBe(true);
  });
  it('names each font listed in the fonts README', () => {
    const text = root.textContent!;
    const readme = readFileSync(join(PUB, 'fonts/LICENSES/README.txt'), 'utf8');
    const names = [...readme.matchAll(/^- \S+ \(([^,)]+)/gm)].map((m) => m[1]);
    expect(names).toEqual(['Ezra SIL', 'Stam Ashkenaz CLM', 'Noto Music', 'TT Ink Letters', 'TT Ink Marks', 'TT Ink Meteg',
      'TT Hebrew Centred', 'TT Ink Letters Centred', 'TT Ink Marks Centred', 'TT Ink Meteg Centred']);
    for (const n of names) expect(text).toContain(n);
    // one credit per font (tt-0id): each README font is a credit's whole name, not a part of a list
    const credits = new Set(CREDITS.map((c) => c.name.replace(/ \(.*\)$/, '')));
    for (const n of names) expect(credits.has(n), n).toBe(true);
  });
  it('offers the Culmus source and marks DECtalk research-only', () => {
    const text = root.textContent!;
    expect(text).toContain('https://sourceforge.net/projects/culmus');
    expect(text).toMatch(/DECtalk[^]*Research use only/);
    expect(text).toContain('TimGM6mb');
    expect(text).toContain('spessasynth');
  });
  it('carries no vendor branding or registration text', () => {
    expect(root.textContent!).not.toMatch(/Kinnor|regist|serial|copyright ©/i);
  });
  it('Close and Escape close it', async () => {
    await act(() => { [...root.querySelectorAll('button')].find((b) => b.textContent === 'Close')!.click(); });
    await act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(closed).toBe(2);
  });
});
