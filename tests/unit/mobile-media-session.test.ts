// The phone's media controls (src/mobile/mediaSession.ts): the verse steps of previoustrack / nexttrack, the playback
// state, the handlers (each set alone, cleared after), the silent Now Playing keeper, and the icons the artwork names.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ARTWORK, MEDIA_ACTIONS, nowPlayingKeeper, playbackStateFor, setHandlers, silentLoopUri, stepVerse, verseStarts, type MediaAction } from '../../src/mobile/mediaSession';

// three tabs: A has verses 0..2 (verse 1 starts at word 1: its word 0 is not a stop), B has verse 0 only, C none
const ORDERS: Record<string, string[]> = { A: ['0.0', '0.1', '0.2', '1.1', '1.2', '2.0'], B: ['0.0', '0.3'], C: [] };
const TABS = ['A', 'B', 'C'];
const orderOf = (t: string) => ORDERS[t] ?? [];

describe('verseStarts', () => {
  it("is each verse's first word, in order", () => {
    expect(verseStarts(ORDERS.A)).toEqual(['0.0', '1.1', '2.0']);
    expect(verseStarts([])).toEqual([]);
  });
});

describe('stepVerse', () => {
  it('nexttrack: the next verse in the tab, from anywhere in a verse', () => {
    expect(stepVerse(1, { tab: 'A', key: '0.0' }, TABS, orderOf)).toEqual({ tab: 'A', key: '1.1' });
    expect(stepVerse(1, { tab: 'A', key: '0.2' }, TABS, orderOf)).toEqual({ tab: 'A', key: '1.1' });
    expect(stepVerse(1, { tab: 'A', key: '1.2' }, TABS, orderOf)).toEqual({ tab: 'A', key: '2.0' });
  });
  it("nexttrack from the tab's start (no cursor) is its second verse", () => {
    expect(stepVerse(1, { tab: 'A', key: null }, TABS, orderOf)).toEqual({ tab: 'A', key: '1.1' });
  });
  it("nexttrack from the tab's last verse is the next tab's first; at the reading's end, nothing", () => {
    expect(stepVerse(1, { tab: 'A', key: '2.0' }, TABS, orderOf)).toEqual({ tab: 'B', key: '0.0' });
    expect(stepVerse(1, { tab: 'B', key: '0.3' }, TABS, orderOf)).toEqual({ tab: 'C', key: null });
    expect(stepVerse(1, { tab: 'C', key: null }, TABS, orderOf)).toBeNull();
  });
  it('previoustrack: the previous verse in the tab', () => {
    expect(stepVerse(-1, { tab: 'A', key: '2.0' }, TABS, orderOf)).toEqual({ tab: 'A', key: '1.1' });
    expect(stepVerse(-1, { tab: 'A', key: '1.2' }, TABS, orderOf)).toEqual({ tab: 'A', key: '0.0' });
  });
  it("previoustrack from the tab's first verse is the previous tab's last verse; at the reading's first, its start", () => {
    expect(stepVerse(-1, { tab: 'B', key: '0.3' }, TABS, orderOf)).toEqual({ tab: 'A', key: '2.0' });
    expect(stepVerse(-1, { tab: 'A', key: '0.2' }, TABS, orderOf)).toEqual({ tab: 'A', key: '0.0' });
    expect(stepVerse(-1, { tab: 'A', key: null }, TABS, orderOf)).toEqual({ tab: 'A', key: '0.0' });
  });
});

describe('playbackStateFor', () => {
  it("is 'playing' while chanting or loading, 'paused' after a pause, 'none' when idle", () => {
    expect(playbackStateFor('playing', false)).toBe('playing');
    expect(playbackStateFor('loading', false)).toBe('playing');
    expect(playbackStateFor('idle', true)).toBe('paused');
    expect(playbackStateFor('idle', false)).toBe('none');
  });
});

describe('setHandlers', () => {
  it('sets each action alone (an unsupported one is skipped, the rest still set) and clears them', () => {
    const live = new Map<string, unknown>();
    const ms = { setActionHandler(a: string, h: unknown) { if (a === 'stop') throw new TypeError('not supported'); live.set(a, h); } };
    const calls: MediaAction[] = [];
    const handlers = Object.fromEntries(MEDIA_ACTIONS.map((a) => [a, () => calls.push(a)]));
    const r = setHandlers(ms as unknown as MediaSession, handlers);
    expect(r.set).toEqual(['play', 'pause', 'previoustrack', 'nexttrack']);
    (live.get('pause') as () => void)();
    (live.get('nexttrack') as () => void)();
    expect(calls).toEqual(['pause', 'nexttrack']);
    r.clear();
    expect([...live.values()].every((h) => h === null)).toBe(true);
  });
});

describe('nowPlayingKeeper', () => {
  it('plays one looping silent element (once while playing) and pauses it', () => {
    const made: { loop: boolean; src: string; paused: boolean; plays: number; attrs: Record<string, string> }[] = [];
    const make = () => {
      const el = { loop: false, src: '', paused: true, plays: 0, attrs: {} as Record<string, string>,
        setAttribute(k: string, v: string) { el.attrs[k] = v; }, play() { el.paused = false; el.plays++; return Promise.resolve(); }, pause() { el.paused = true; } };
      made.push(el);
      return el as unknown as HTMLAudioElement;
    };
    const k = nowPlayingKeeper(make);
    k.pause(); // nothing made yet: nothing to pause
    expect(made.length).toBe(0);
    k.play(); k.play();
    expect(made.length).toBe(1);
    expect(made[0]).toMatchObject({ loop: true, paused: false, plays: 1, attrs: { playsinline: '' } });
    expect(made[0].src.startsWith('data:audio/wav;base64,')).toBe(true);
    k.pause();
    expect(made[0].paused).toBe(true);
    k.play();
    expect(made[0].plays).toBe(2);
  });
  it('a refused play does not throw', async () => {
    const k = nowPlayingKeeper(() => ({ loop: false, src: '', paused: true, setAttribute() {}, play: () => Promise.reject(new Error('NotAllowedError')), pause() {} }) as unknown as HTMLAudioElement);
    expect(() => k.play()).not.toThrow();
    await Promise.resolve();
  });
});

describe('silentLoopUri', () => {
  it('is a 1 s 8 kHz 8-bit WAV of silence', () => {
    const bin = atob(silentLoopUri().split(',')[1]);
    expect(bin.slice(0, 4)).toBe('RIFF');
    expect(bin.slice(8, 12)).toBe('WAVE');
    expect(bin.length).toBe(44 + 8000);
    expect([...bin.slice(44)].every((c) => c.charCodeAt(0) === 0x80)).toBe(true);
  });
});

describe('the icons (artwork, manifest, apple-touch-icon)', () => {
  const root = path.resolve(import.meta.dirname, '../..');
  const pngSize = (file: string) => { const b = fs.readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  it('every icon the artwork and the manifest name is a PNG of its stated size under public/', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/manifest.webmanifest'), 'utf8')) as { icons: { src: string; sizes: string }[] };
    const all = [...ARTWORK, ...manifest.icons];
    expect(manifest.icons.map((i) => i.sizes)).toEqual(['192x192', '512x512']);
    expect(all.length).toBe(5);
    for (const i of all) {
      const [w, h] = (i.sizes ?? '').split('x').map(Number);
      expect(pngSize(path.join(root, 'public', i.src))).toEqual([w, h]);
    }
  });
  it("mobile.html's apple-touch-icon is one of them", () => {
    const html = fs.readFileSync(path.join(root, 'mobile.html'), 'utf8');
    const href = html.match(/<link rel="apple-touch-icon" href="([^"]+)"/)?.[1];
    expect(href).toBe('/img/icon-192.png');
    expect(fs.existsSync(path.join(root, 'public', href!))).toBe(true);
  });
});
