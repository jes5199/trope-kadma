// @vitest-environment happy-dom
// M10 Help: the viewer (src/ui/help/HelpViewer.tsx), rendered in happy-dom over the handed-over guide: non-modal (reference
// batch 17: nothing inert, keys outside it reach the app), where focus goes on close, Tab inside it, the tree's
// tabbable row, and Search after a failed fetch. (From the m10-help review's scratch test.)
import fs from 'node:fs';
import path from 'node:path';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { indexRows, parseIndex, parseToc } from '../../src/core/help/guide';
import { HelpViewer } from '../../src/ui/help/HelpViewer';
import { dataDir } from '../helpers/data';

const H = path.join(dataDir, 'help');
const files = fs.readdirSync(H);
let failing: RegExp | null = null;
globalThis.fetch = (async (u: string) => {
  const f = files.find((x) => `/content/help/${encodeURIComponent(x.toLowerCase())}` === u);
  if (!f || (failing && failing.test(u))) return new Response(null, { status: 404, statusText: 'Not Found' });
  return new Response(fs.readFileSync(path.join(H, f)), { status: 200 });
}) as never;

const toc = parseToc(fs.readFileSync(path.join(H, 'uhtoc.xml'), 'utf8'));
const data = { toc, index: indexRows(parseIndex(fs.readFileSync(path.join(H, 'uhindex.xml'), 'utf8')), toc) };
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 50)); });
const key = (el: EventTarget, k: string, o: KeyboardEventInit = {}) =>
  act(() => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o })); });

/** An app like ours: a toolbar (a panel's button, the transport's Play / Stop), the reading, an already-inert
 *  element (as the Manage sections dialog leaves the rest), and the host the viewer renders in. */
function mount() {
  document.body.innerHTML = '';
  const app = document.createElement('div');
  app.className = 'app';
  app.innerHTML = `<header class="toolbar"><div class="menu-wrap"><button class="tb panel-btn">What you hear</button></div>
    <div class="transport"><button class="tb play">Play</button><button class="tb stop">Stop</button></div></header>
    <main class="reading"><button class="word">w</button><div class="tutor"><button class="tt-ctl stop">Stop</button></div></main>
    <div class="already-inert"></div><div class="host"></div>`;
  document.body.append(app);
  const q = <T extends HTMLElement>(s: string) => app.querySelector<T>(s)!;
  q('.already-inert').inert = true;
  return { app, q, host: q('.host') };
}

afterEach(async () => { failing = null; await act(() => { render(null, document.querySelector('.host') ?? document.body); }); });

describe('HelpViewer: non-modal (door batch 17 item 4, shots/b17/4b: words, Play and Stop work with Help open)', () => {
  it('makes nothing inert: the reading, the panels and the transport stay usable; the window is not aria-modal', async () => {
    const { q, host } = mount();
    let closed = 0;
    await act(() => { render(h(HelpViewer, { data, start: 'AudioSettings.html', onClose: () => { closed++; } }), host); });
    await settle();
    for (const s of ['.panel-btn', '.word', '.transport', '.tutor .tt-ctl.stop']) expect(q(s).closest('[inert]'), s).toBeNull();
    expect(host.querySelector('.hv')!.getAttribute('aria-modal')).toBe('false');
    let clicks = 0;
    q('.word').addEventListener('click', () => { clicks++; });
    q('.word').click();
    expect(clicks).toBe(1);
    await act(() => { render(null, host); });
    expect(q('.already-inert').inert).toBe(true);
    expect(document.querySelectorAll('[inert]').length).toBe(1);
    expect(closed).toBe(0);
  });
  it('keys with focus in the app reach the app (the viewer only takes keys pressed inside it)', async () => {
    const { q, host } = mount();
    let closed = 0, seen = 0;
    const other = () => { seen++; };
    document.addEventListener('keydown', other);
    try {
      await act(() => { render(h(HelpViewer, { data, start: 'AudioSettings.html', onClose: () => { closed++; } }), host); });
      await settle();
      q('.word').focus();
      await key(q('.word'), 'F5');
      await key(q('.word'), 'Escape');
      expect(seen).toBe(2);
      expect(closed).toBe(0);
      const row = host.querySelector<HTMLElement>('.hv-tree [tabindex="0"]')!;
      row.focus();
      await key(row, 'Escape');
      expect(closed).toBe(1);
      expect(seen).toBe(2);
    } finally {
      document.removeEventListener('keydown', other);
    }
  });
});

describe('HelpViewer: focus', () => {
  it('returns focus to the opener, or to the panel\'s toolbar button when the opener (inside the closed panel) is gone', async () => {
    const { q, host } = mount();
    q('.word').focus();
    await act(() => { render(h(HelpViewer, { data, start: null, onClose: () => {} }), host); });
    await settle();
    await act(() => { render(null, host); });
    expect(document.activeElement).toBe(q('.word'));

    const gone = document.createElement('button');
    await act(() => { render(h(HelpViewer, { data, start: null, onClose: () => {}, returnFocus: { el: gone, fallback: q('.panel-btn') } }), host); });
    await settle();
    await act(() => { render(null, host); });
    expect(document.activeElement).toBe(q('.panel-btn'));
  });
});

describe('HelpViewer: keys', () => {
  it('Tab from the tree reaches the page pane (a page with no links still scrolls by keyboard), and wraps', async () => {
    const { host } = mount();
    await act(() => { render(h(HelpViewer, { data, start: 'AudioSettings.html', onClose: () => {} }), host); });
    await settle();
    expect(host.querySelectorAll('.hv-doc [tabindex="0"]').length).toBe(0); // AudioSettings has no links
    const row = host.querySelector<HTMLElement>('.hv-tree [tabindex="0"]')!;
    row.focus();
    await key(row, 'Tab');
    expect(document.activeElement).toBe(host.querySelector('.hv-page'));
    const last = Array.from(host.querySelectorAll<HTMLElement>('.hv-bottom button')).filter((b) => !b.hasAttribute('disabled')).pop()!;
    last.focus();
    await key(last, 'Tab');
    expect(document.activeElement).toBe(host.querySelector('.hv-close'));
  });

  it('after Collapse all the tree still has one tabbable row: the shown page\'s chapter', async () => {
    const { host } = mount();
    await act(() => { render(h(HelpViewer, { data, start: 'AudioSettings.html', onClose: () => {} }), host); });
    await settle();
    const tab0 = () => Array.from(host.querySelectorAll('.hv-tree [tabindex="0"]')).map((e) => e.textContent?.replace(/^[+−]/, '').trim());
    expect(tab0()).toEqual(['Adjusting Audio options']);
    await act(() => { host.querySelector<HTMLElement>('[aria-label="Collapse all"]')!.click(); });
    expect(tab0()).toEqual(['Viewing and Hearing readings']);
  });
});

describe('HelpViewer: Search', () => {
  it('a failed page fetch is not cached: the next search retries and finds', async () => {
    const { host } = mount();
    await act(() => { render(h(HelpViewer, { data, start: 'AudioSettings.html', onClose: () => {} }), host); });
    await settle();
    failing = /license%20agreement/;
    await act(() => { host.querySelector<HTMLElement>('.hv-tab[aria-label="Search"]')!.click(); });
    const input = host.querySelector<HTMLInputElement>('.hv-search input')!;
    const type = async (v: string) => {
      input.value = v;
      await act(() => { input.dispatchEvent(new Event('input', { bubbles: true })); });
      await settle();
    };
    const search = async () => { await act(() => { host.querySelector<HTMLElement>('.hv-search-go')!.click(); }); await settle(); };
    await type('warranty');
    expect(host.querySelectorAll('.hv-search .hv-item').length).toBe(0); // b17: nothing until the search button
    expect(host.querySelector('.hv-search')!.textContent).not.toMatch(/could not|Searching/i);
    await search();
    expect(host.querySelector('.hv-search')!.textContent).toMatch(/could not/i);
    failing = null;
    await search(); // the same words again: a retry
    const found = Array.from(host.querySelectorAll('.hv-search .hv-item')).map((e) => e.textContent);
    expect(found).toContain('License Agreement');
  });
});

describe('HelpViewer: a fresh window and Home (door batch 22 items 5 and 6, shots/b22/5c, 6a, 6b)', () => {
  const expanded = (host: HTMLElement) => [...host.querySelectorAll('.hv-ch[aria-expanded="true"] .hv-label')].map((e) => e.textContent);
  const selected = (host: HTMLElement) => [...host.querySelectorAll('.hv-tree [aria-selected="true"] .hv-label')].map((e) => e.textContent);
  it('What you see > Help, fresh: only "Viewing and Hearing readings" expanded, "Adjusting Viewing options" selected', async () => {
    const { host } = mount();
    await act(() => { render(h(HelpViewer, { data, start: 'ViewOptions.html', onClose: () => {} }), host); });
    await settle();
    expect(expanded(host)).toEqual(['Viewing and Hearing readings']);
    expect(selected(host)).toEqual(['Adjusting Viewing options']);
  });
  it('Home collapses every book and selects nothing; a topic clicked afterwards is selected', async () => {
    const { host } = mount();
    await act(() => { render(h(HelpViewer, { data, start: 'ViewOptions.html', onClose: () => {} }), host); });
    await settle();
    await act(() => { host.querySelector<HTMLElement>('[aria-label="Expand all"]')!.click(); });
    expect(expanded(host).length).toBe(toc.chapters.length);
    await act(() => { host.querySelector<HTMLElement>('[aria-label="Home"]')!.click(); });
    await settle();
    expect(expanded(host)).toEqual([]);
    expect(selected(host)).toEqual([]);
    expect(host.querySelectorAll('.hv-tree [tabindex="0"]').length).toBe(1); // the tree is still reachable by Tab
    await act(() => { host.querySelector<HTMLElement>('.hv-ch[data-row="c2"]')!.click(); });
    await act(() => { [...host.querySelectorAll<HTMLElement>('.hv-pg')].find((e) => e.textContent === 'Adjusting Audio options')!.click(); });
    await settle();
    expect(selected(host)).toEqual(['Adjusting Audio options']);
    expect(expanded(host)).toEqual(['Viewing and Hearing readings']);
  });
});
