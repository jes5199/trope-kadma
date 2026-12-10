// The info page's verse plays (jes, 2026-12-09): a tap (or Enter/Space: it is a <button>) on Genesis 1:1 under the
// large kadma chants that verse alone, as the reader chants /read/genesis/1:1 (infoChant.ts), each word lit in place as
// it is sung; a tap while it loads or plays stops it; a tap after the end plays it again. No other UI.
// LIGHT: this module is on the info page at load. The player, the text and the melodies (infoChant.ts) load on the first
// tap, or ahead of it on a pointerdown (the module alone on hover). The AudioContext is made and resumed inside the tap
// (iOS plays Web Audio only from a context resumed in a gesture; the player cannot be built there on the first tap, as
// it is not loaded yet, so it is handed this context), and the playback audio session is asked for there too
// (audioSession.ts preferPlayback, as the reader's Play: through the ring/silent switch). No Media Session.
import { preferPlayback } from './audioSession';

export type InfoPlayState = 'idle' | 'loading' | 'playing';
/** What a tap does: idle, play; loading or playing, stop. */
export const tapToggle = (s: InfoPlayState): 'play' | 'stop' => (s === 'idle' ? 'play' : 'stop');

export const WORD_CLASS = 'm-info-w';
export const SUNG_CLASS = 'sung';
export const PLAY_LABEL = 'Play Genesis 1:1';
export const STOP_LABEL = 'Stop Genesis 1:1';

/**
 * Wrap each word of the verse's text in a span (class m-info-w), in reading order, keeping every character and space
 * where it was (the text, and so the rendering, unchanged). Idempotent: a verse already wrapped returns its spans.
 */
export function wrapWords(verse: HTMLElement): HTMLElement[] {
  const have = [...verse.querySelectorAll<HTMLElement>(`.${WORD_CLASS}`)];
  if (have.length) return have;
  const doc = verse.ownerDocument;
  const walker = doc.createTreeWalker(verse, 4 /* NodeFilter.SHOW_TEXT */);
  const texts: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n as Text);
  const out: HTMLElement[] = [];
  for (const t of texts) {
    const parts = (t.data).split(/(\s+)/);
    if (!parts.some((p) => p && !/^\s+$/.test(p))) continue;
    const frag = doc.createDocumentFragment();
    for (const p of parts) {
      if (!p) continue;
      if (/^\s+$/.test(p)) { frag.append(doc.createTextNode(p)); continue; }
      const s = doc.createElement('span');
      s.className = WORD_CLASS;
      s.textContent = p;
      frag.append(s);
      out.push(s);
    }
    t.replaceWith(frag);
  }
  return out;
}

/** The motif word a sung word is: its place in the verse's reading order (`order`, the reader's word keys). -1: none
 *  (no word, or a word not in the order, or an order that is not one word per motif word: nothing is lit then). */
export function motifIndex(order: readonly string[], w: { verse: number; word: number } | null, nWords: number): number {
  if (!w || order.length !== nWords) return -1;
  return order.indexOf(`${w.verse}.${w.word}`);
}

type Mod = typeof import('./infoChant');
type Player = InstanceType<Mod['ChantPlayer']>;
export type InfoPlayDeps = { load(): Promise<Mod>; audioContext(): AudioContext | null; preferPlayback(): void };
const defaultDeps: InfoPlayDeps = {
  load: () => import('./infoChant'),
  audioContext: () => { try { return new AudioContext(); } catch { return null; } },
  preferPlayback: () => { preferPlayback(); },
};

/** Make the info page's verse button (button.m-info-verse) play. Returns its controller (for tests). */
export function setupInfoPlay(root: ParentNode, deps: InfoPlayDeps = defaultDeps) {
  const btn = root.querySelector<HTMLButtonElement>('button.m-info-verse');
  if (!btn) return null;
  const words = wrapWords(btn);
  let state: InfoPlayState = 'idle';
  let mod: Promise<Mod> | null = null;
  let player: Player | null = null;
  let ctx: AudioContext | null = null;
  let order: string[] = [];
  let lit = -1;
  let gen = 0;

  const light = (i: number) => {
    if (i === lit) return;
    if (lit >= 0) words[lit]?.classList.remove(SUNG_CLASS);
    lit = i;
    if (i >= 0) words[i]?.classList.add(SUNG_CLASS);
  };
  const set = (s: InfoPlayState) => {
    state = s;
    btn.dataset.state = s;
    btn.setAttribute('aria-label', s === 'idle' ? PLAY_LABEL : STOP_LABEL);
    if (s === 'idle') light(-1);
  };
  const module = () => {
    mod ??= deps.load();
    mod.catch(() => { mod = null; });
    return mod;
  };
  /** ahead of a tap: the module, and (`all`) the data and the engine */
  const preload = (all: boolean) => {
    module().then((m) => { if (all) { void m.loadGen11().catch(() => {}); ensurePlayer(m).warm(); } }, () => {});
  };
  const ensurePlayer = (m: Mod): Player => {
    player ??= new m.ChantPlayer({
      // mirrored as is: play() itself passes through 'idle' (its own stop) to 'loading'; a Stop leaves no later event
      state: (s) => set(s),
      sung: (w) => light(motifIndex(order, w, words.length)),
      error: (msg) => { console.warn(`Genesis 1:1: ${msg}`); },
    }, ctx ? { ctx } : {});
    return player;
  };

  const stop = () => { gen++; player?.stop(); set('idle'); };
  const play = async () => {
    // inside the gesture, before anything is awaited: the audio session and a running AudioContext (iOS)
    deps.preferPlayback();
    if (player) player.prime();
    else {
      ctx ??= deps.audioContext();
      if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
    }
    const my = ++gen;
    set('loading');
    try {
      const m = await module();
      if (my !== gen) return;
      const p = ensurePlayer(m);
      const g = await m.loadGen11();
      if (my !== gen) return;
      order = g.order;
      p.play(g.chant);
    } catch (e) {
      if (my !== gen) return;
      console.warn(`Genesis 1:1: ${(e as Error).message}`);
      set('idle');
    }
  };
  const tap = () => { if (tapToggle(state) === 'stop') stop(); else void play(); };

  set('idle');
  btn.addEventListener('click', tap);
  btn.addEventListener('pointerenter', () => preload(false), { once: true });
  btn.addEventListener('pointerdown', () => preload(true), { once: true });
  return { tap, get state() { return state; }, words };
}
