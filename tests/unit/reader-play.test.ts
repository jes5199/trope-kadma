// tt-1j8: the hotkey dispatch and the selection model of readerPlay.ts (the byte gates are in
// tests/corpus/speak-range-play.test.ts).
import { PlayGen, arrowSel, clickSel, groupEnd, hotkey, isRange, playSpan, rangeKeys, requestFor, runPlay, span, spaceSel, wordOrder, type KeyTarget } from '../../src/ui/readerPlay';
import type { Chant } from '../../src/ui/chant';
import type { WordGroup } from '../../src/core/tropes/colors';

const K = (key: string, mods: Partial<{ shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean; repeat: boolean }> = {}) =>
  ({ key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...mods });
const BODY: KeyTarget = { tag: 'BODY', editable: false };
const WORD: KeyTarget = { tag: 'SPAN', editable: false, role: 'button' };

describe('hotkey dispatch', () => {
  it('F2 stop, F3 repeat, F4 group, F5 play, Space toggle, arrows', () => {
    expect(['F2', 'F3', 'F4', 'F5', ' ', 'ArrowLeft', 'ArrowRight'].map((k) => hotkey(K(k), BODY, false)))
      .toEqual(['stop', 'repeat', 'group', 'play', 'toggle', 'next', 'prev']);
    expect(hotkey(K('ArrowLeft', { shiftKey: true }), WORD, false)).toBe('extendNext');
    expect(hotkey(K('ArrowRight', { shiftKey: true }), WORD, false)).toBe('extendPrev');
    expect(hotkey(K(' '), WORD, false)).toBe('toggle'); // on a focused word: Space plays from it (spaceSel)
  });
  it('nothing while a modal is open', () => {
    for (const k of ['F2', 'F3', 'F4', 'F5', ' ', 'ArrowLeft']) expect(hotkey(K(k), BODY, true), k).toBeNull();
  });
  it('nothing while typing (input, textarea, select, contenteditable)', () => {
    for (const t of [{ tag: 'INPUT', editable: false }, { tag: 'textarea', editable: false }, { tag: 'SELECT', editable: false }, { tag: 'DIV', editable: true }])
      for (const k of ['F2', 'F5', ' ', 'ArrowLeft']) expect(hotkey(K(k), t, false), `${t.tag} ${k}`).toBeNull();
  });
  it('Space and the arrows are a native control\'s own (a focused button); the F keys still work there', () => {
    const btn = { tag: 'BUTTON', editable: false };
    expect(hotkey(K(' '), btn, false)).toBeNull();
    expect(hotkey(K('ArrowLeft'), btn, false)).toBeNull();
    expect(hotkey(K('F5'), btn, false)).toBe('play');
    expect(hotkey(K('F2'), btn, false)).toBe('stop');
  });
  it('modifiers: Ctrl/Alt/Meta never; Shift only with the arrows; a held Space does not toggle again', () => {
    expect(hotkey(K('F5', { ctrlKey: true }), BODY, false)).toBeNull();
    expect(hotkey(K(' ', { altKey: true }), BODY, false)).toBeNull();
    expect(hotkey(K('F3', { shiftKey: true }), BODY, false)).toBeNull();
    expect(hotkey(K(' ', { repeat: true }), BODY, false)).toBeNull();
    for (const k of ['F2', 'F3', 'F4', 'F5']) expect(hotkey(K(k, { repeat: true }), BODY, false), `held ${k}`).toBeNull();
    expect(hotkey(K('ArrowLeft', { repeat: true, shiftKey: true }), BODY, false)).toBe('extendNext'); // a held arrow keeps going
    expect(hotkey(K('a'), BODY, false)).toBeNull();
  });
  it('the plays they start: F5 and Space Play; F3 repeat; F4 to end of Trope Group (never the button\'s item)', () => {
    expect(requestFor('play')).toEqual({ kind: 'play' });
    expect(requestFor('toggle')).toEqual({ kind: 'play' });
    expect(requestFor('repeat')).toEqual({ kind: 'mode', mode: 'repeat' });
    expect(requestFor('group')).toEqual({ kind: 'mode', mode: 'group' });
    expect(requestFor('stop')).toBeNull();
  });
});

// Two verses: v0 words 0-2 group 1, 3-4 group 2; v1 words 0-1 group 3, word 2 a paragraph marker (no group).
const g = (id: number): WordGroup => ({ key: 'X', id });
const GROUPS = [[g(1), g(1), g(1), g(2), g(2)], [g(3), g(3), null]];
const ORDER = wordOrder(GROUPS);

describe('the selection model', () => {
  it('word order skips words with no group', () => expect(ORDER).toEqual(['0.0', '0.1', '0.2', '0.3', '0.4', '1.0', '1.1']));
  it('click selects one word; Shift+click extends from the anchor; Shift+click with nothing selected selects', () => {
    const a = clickSel(null, '0.1', false);
    expect(a).toEqual({ anchor: '0.1', focus: '0.1' });
    expect(isRange(a)).toBe(false);
    const b = clickSel(a, '1.0', true);
    expect(b).toEqual({ anchor: '0.1', focus: '1.0' });
    expect(rangeKeys(b, ORDER)).toEqual(['0.1', '0.2', '0.3', '0.4', '1.0']);
    expect(clickSel(b, '0.3', true)).toEqual({ anchor: '0.1', focus: '0.3' });
    expect(clickSel(b, '0.3', false)).toEqual({ anchor: '0.3', focus: '0.3' });
    expect(clickSel(null, '0.3', true)).toEqual({ anchor: '0.3', focus: '0.3' });
  });
  it('a range made backwards (Shift+click before the anchor) spans the same words in reading order', () => {
    const s = clickSel(clickSel(null, '0.4', false), '0.1', true);
    expect(rangeKeys(s, ORDER)).toEqual(['0.1', '0.2', '0.3', '0.4']);
    expect(span(s)).toEqual({ from: { verse: 0, word: 1 }, to: { verse: 0, word: 4 } });
  });
  it('Shift+Left ×3 from bara (Left = forward in the Hebrew) = bara…ha-shamayim, across a verse end too', () => {
    let s = clickSel(null, '0.1', false);
    for (let i = 0; i < 3; i++) s = arrowSel(s, ORDER, true, true)!;
    expect(s).toEqual({ anchor: '0.1', focus: '0.4' });
    s = arrowSel(s, ORDER, true, true)!;
    expect(s.focus).toBe('1.0');
    s = arrowSel(s, ORDER, false, true)!; // Shift+Right takes one back
    expect(s.focus).toBe('0.4');
  });
  it('plain arrows move one word and collapse a range; both clamp at the ends', () => {
    expect(arrowSel(clickSel(null, '0.0', false), ORDER, false, false)).toEqual({ anchor: '0.0', focus: '0.0' });
    expect(arrowSel(clickSel(null, '1.1', false), ORDER, true, false)).toEqual({ anchor: '1.1', focus: '1.1' });
    expect(arrowSel({ anchor: '0.1', focus: '0.3' }, ORDER, true, false)).toEqual({ anchor: '0.4', focus: '0.4' });
    expect(arrowSel(null, ORDER, true, false)).toEqual({ anchor: '0.0', focus: '0.0' });
  });
  it('a key not in the tab (stale) gives no range', () => {
    expect(rangeKeys({ anchor: '9.9', focus: '0.1' }, ORDER)).toEqual([]);
    expect(rangeKeys({ anchor: '0.1', focus: '9.9' }, ORDER)).toEqual(['0.1']);
  });
});

describe('what each request plays (playSpan)', () => {
  const one = clickSel(null, '0.1', false), rng = { anchor: '0.1', focus: '0.4' };
  const I = Infinity;
  it('trope group end: the last word of the group, within the verse', () => {
    expect(groupEnd(GROUPS, { verse: 0, word: 0 })).toEqual({ verse: 0, word: 2 });
    expect(groupEnd(GROUPS, { verse: 0, word: 3 })).toEqual({ verse: 0, word: 4 });
    expect(groupEnd(GROUPS, { verse: 1, word: 2 })).toEqual({ verse: 1, word: 2 }); // no group: itself
  });
  it('Play: nothing → the whole call; one word → to the end; a range → the range once', () => {
    expect(playSpan({ kind: 'play' }, null, GROUPS, 2)).toEqual({ start: null, end: null, repeat: false });
    expect(playSpan({ kind: 'play' }, one, GROUPS, 2)).toEqual({ start: { verse: 0, word: 1 }, end: null, repeat: false });
    expect(playSpan({ kind: 'play' }, rng, GROUPS, 2)).toEqual({ start: { verse: 0, word: 1 }, end: { verse: 0, word: 4 }, repeat: false });
  });
  it('the menu items, from the selected word', () => {
    expect(playSpan({ kind: 'mode', mode: 'aliyah' }, one, GROUPS, 2).end).toEqual({ verse: I, word: I }); // the tab's end (readerChant: its last verse, or its folded repeat's)
    expect(playSpan({ kind: 'mode', mode: 'verse' }, one, GROUPS, 2).end).toEqual({ verse: 0, word: I });
    expect(playSpan({ kind: 'mode', mode: 'group' }, one, GROUPS, 2).end).toEqual({ verse: 0, word: 2 });
    expect(playSpan({ kind: 'mode', mode: 'word' }, one, GROUPS, 2).end).toEqual({ verse: 0, word: 1 });
    expect(playSpan({ kind: 'mode', mode: 'word' }, rng, GROUPS, 2)).toMatchObject({ start: { verse: 0, word: 1 }, end: { verse: 0, word: 1 } });
  });
  it('repeat: a range repeats the range; one word its trope group (to the group end)', () => {
    expect(playSpan({ kind: 'mode', mode: 'repeat' }, rng, GROUPS, 2)).toEqual({ start: { verse: 0, word: 1 }, end: { verse: 0, word: 4 }, repeat: true });
    expect(playSpan({ kind: 'mode', mode: 'repeat' }, one, GROUPS, 2)).toEqual({ start: { verse: 0, word: 1 }, end: { verse: 0, word: 2 }, repeat: true });
  });
  it('a double-click plays that word alone, whatever is selected', () => {
    expect(playSpan({ kind: 'dbl', key: '1.1' }, rng, GROUPS, 2)).toEqual({ start: { verse: 1, word: 1 }, end: { verse: 1, word: 1 }, repeat: false });
  });
  it('to the end of the aliyah from a folded repeat\'s word (verse ≥ nMain) runs to the repeat\'s end', () => {
    expect(playSpan({ kind: 'mode', mode: 'aliyah' }, clickSel(null, '2.0', false), GROUPS, 2).end).toEqual({ verse: I, word: I });
  });
});

describe('Space on a focused word (spaceSel)', () => {
  it('a word outside the selection becomes the selection: Space acts on the word a keyboard user Tabbed to', () => {
    expect(spaceSel(clickSel(null, '0.0', false), ORDER, '1.0')).toEqual({ anchor: '1.0', focus: '1.0' });
    expect(spaceSel(null, ORDER, '0.3')).toEqual({ anchor: '0.3', focus: '0.3' });
  });
  it('a word inside the selection keeps it (Shift+click leaves focus on the range\'s end: Space plays the range)', () => {
    const r = { anchor: '0.1', focus: '0.4' };
    expect(spaceSel(r, ORDER, '0.4')).toBe(r);
    expect(spaceSel(r, ORDER, '0.2')).toBe(r);
  });
  it('focus not on a word: the selection as it is', () => {
    const r = { anchor: '0.1', focus: '0.4' };
    expect(spaceSel(r, ORDER, null)).toBe(r);
    expect(spaceSel(r, ORDER, '9.9')).toBe(r);
  });
});

describe('one play during a pending load (runPlay + PlayGen, as App.onPlay and Stop use them)', () => {
  const C = (n: string) => ({ text: n, marks: new Map(), notes: [] }) as unknown as Chant;
  function deferred<T>() { let res!: (v: T) => void; const p = new Promise<T>((r) => { res = r; }); return { p, res }; }
  function app() {
    const gen = new PlayGen();
    const log: string[] = [];
    let repeat: Chant | null = null;
    const start = (name: string, rep: boolean, load: Promise<string>) => runPlay({
      gen, load: () => load, build: () => ({ chant: C(name), repeat: rep }),
      play: (c) => log.push(`play ${c.text}`), setRepeat: (c) => { repeat = c; }, idle: (m) => log.push(`idle${m ? ` ${m}` : ''}`),
    });
    const stop = () => { gen.cancel(); repeat = null; log.push('stop'); };
    return { start, stop, log, repeat: () => repeat };
  }
  it('F3 then F2 before the load finishes: nothing plays and no repeat is armed (no endless loop)', async () => {
    const a = app(), d = deferred<string>();
    const run = a.start('F3', true, d.p);
    a.stop();
    d.res('styles');
    await run;
    expect(a.log).toEqual(['stop']);
    expect(a.repeat()).toBeNull();
  });
  it('F3 then F5 before the loads finish: only F5 plays, once, and nothing repeats', async () => {
    const a = app(), d1 = deferred<string>(), d2 = deferred<string>();
    const r1 = a.start('F3', true, d1.p);
    const r2 = a.start('F5', false, d2.p);
    d2.res('x'); d1.res('x');
    await Promise.all([r1, r2]);
    expect(a.log).toEqual(['play F5']);
    expect(a.repeat()).toBeNull();
  });
  it('control: F3 alone plays and arms the repeat; F2 afterwards disarms it', async () => {
    const a = app(), d = deferred<string>();
    const run = a.start('F3', true, d.p);
    d.res('x');
    await run;
    expect(a.log).toEqual(['play F3']);
    expect(a.repeat()?.text).toBe('F3');
    a.stop();
    expect(a.repeat()).toBeNull();
  });
  it('a failed load reports, unless stopped meanwhile', async () => {
    const a = app();
    await a.start('F5', false, Promise.reject(new Error('no engine')));
    expect(a.log).toEqual(['idle Cannot chant: no engine']);
    const b = app(), d = deferred<string>();
    const run = b.start('F5', false, d.p.then(() => { throw new Error('late'); }));
    b.stop();
    d.res('x');
    await run;
    expect(b.log).toEqual(['stop']);
  });
});
