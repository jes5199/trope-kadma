// @vitest-environment happy-dom
// The info page's verse plays Genesis 1:1 (src/mobile/infoPlay.ts, infoChant.ts): the call, the word mapping, the toggle.
import fs from 'node:fs';
import path from 'node:path';
import { parseReadings } from '../../src/core/readings';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle } from '../../src/core/melody/styles';
import { parseRoute } from '../../src/mobile/niceUrl';
import { GEN_1_1, gen11 } from '../../src/mobile/infoChant';
import { PLAY_LABEL, STOP_LABEL, SUNG_CLASS, motifIndex, setupInfoPlay, tapToggle, wrapWords, type InfoPlayDeps } from '../../src/mobile/infoPlay';
import { readData, readEvidence } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const all = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const torahFile = parseTropedefs(readData(`encodings/${TROPEDEF_FILES[0]}`), TROPEDEF_FILES[0]);
const SOURCE = fs.readFileSync(path.resolve(__dirname, '../../mobile.html'), 'utf8');
const infoDoc = () => {
  document.body.innerHTML = new DOMParser().parseFromString(SOURCE, 'text/html').getElementById('info')!.outerHTML; // #info alone: no module script
  return document.getElementById('info')!;
};

describe('the call: Gen 1:1 alone, as the reader plays /read/genesis/1:1', () => {
  const r = gen11(db, torahFile);
  if ('error' in r) throw new Error(r.error);
  it('GEN_1_1 is the range the address /read/genesis/1:1 opens', () => {
    expect(parseRoute('/read/genesis/1:1', '').reading).toEqual(GEN_1_1);
  });
  it('the Torah default from tropedef.xml alone is the reader\'s (all three files): Ashkenazic - Common Melody', () => {
    expect(chosenStyle(torahFile, 'Torah', undefined)).toEqual(chosenStyle(all, 'Torah', undefined));
    expect(chosenStyle(all, 'Torah', undefined)!.name.trim()).toBe('Ashkenazic - Common Melody');
  });
  it('BYTE GATE: the speak string is door b64\'s capture of GEN1:1-1:1 (b64-1-gen1_1.txt), byte for byte', () => {
    expect(r.chant.text).toBe(readEvidence('b64-1-gen1_1.txt'));
  });
  it('red: the whole call of Gen 1:1 opening B\'reisheet is not it (the instrument can fail)', () => {
    expect(r.chant.text).not.toBe(readEvidence('b64-3-gen1_1-5.txt'));
  });
  it('the verse has seven words in reading order, and every sung mark is one of them, in order, all seven', () => {
    expect(r.order).toEqual(['0.0', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6']);
    const seq = [...r.chant.marks.keys()].sort((a, b) => a - b).map((k) => motifIndex(r.order, r.chant.marks.get(k)!, 7));
    expect(seq.every((i) => i >= 0)).toBe(true);
    expect([...new Set(seq)]).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});

describe('the motif words (wrapWords, motifIndex)', () => {
  it('wraps the seven Hebrew words of the motif, the text unchanged, the group spans kept; again: the same spans', () => {
    const info = infoDoc();
    const btn = info.querySelector<HTMLElement>('button.m-info-verse')!;
    const before = btn.innerHTML.replace(/<[^>]+>/g, '');
    const w = wrapWords(btn);
    expect(w.map((s) => s.textContent)).toEqual(['בְּרֵאשִׁ֖ית', 'בָּרָ֣א', 'אֱלֹהִ֑ים', 'אֵ֥ת', 'הַשָּׁמַ֖יִם', 'וְאֵ֥ת', 'הָאָֽרֶץ׃']);
    expect(btn.textContent).toBe(before);
    expect(btn.querySelectorAll('.etn .m-info-w').length).toBe(3);
    expect(btn.querySelectorAll('.sof .m-info-w').length).toBe(4);
    expect(wrapWords(btn)).toEqual(w);
    expect(info.querySelector('.m-info-kadma .m-info-w')).toBeNull();
  });
  it('motifIndex: a word of the order is its place; none, unknown, or a count that does not match: -1', () => {
    const order = ['0.0', '0.1', '0.2'];
    expect(motifIndex(order, { verse: 0, word: 2 }, 3)).toBe(2);
    expect(motifIndex(order, { verse: 0, word: 9 }, 3)).toBe(-1);
    expect(motifIndex(order, null, 3)).toBe(-1);
    expect(motifIndex(order, { verse: 0, word: 0 }, 4)).toBe(-1);
  });
});

describe('the toggle', () => {
  it('tapToggle: idle plays; loading or playing stops', () => {
    expect([tapToggle('idle'), tapToggle('loading'), tapToggle('playing')]).toEqual(['play', 'stop', 'stop']);
  });

  type Cb = { state(s: string): void; sung(w: { verse: number; word: number } | null, m: number | null): void; error(m: string): void };
  const fake = () => {
    const log: string[] = [];
    let cb: Cb | null = null;
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => { release = r; });
    class ChantPlayer {
      constructor(c: Cb, o: { ctx?: unknown }) { cb = c; log.push(`new(${o.ctx ? 'ctx' : 'none'})`); }
      prime() { log.push('prime'); }
      warm() { log.push('warm'); }
      play(c: { text: string }) { log.push(`play:${c.text}`); cb!.state('idle'); cb!.state('loading'); }
      stop() { log.push('stop'); cb!.state('idle'); }
    }
    const ctx = { state: 'suspended', resume() { log.push('resume'); return Promise.resolve(); } };
    const mod = { ChantPlayer, loadGen11: async () => { await gate; return { chant: { text: 'GEN11' }, order: ['0.0', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6'] }; } };
    const deps: InfoPlayDeps = {
      load: async () => mod as never,
      audioContext: () => { log.push('ctx'); return ctx as never; },
      preferPlayback: () => { log.push('session'); },
    };
    return { log, deps, cb: () => cb!, release };
  };
  const flush = () => new Promise((r) => setTimeout(r, 0));

  it('a tap: the audio session and a resumed AudioContext inside the tap, then the call; words light as sung; a tap stops', async () => {
    const info = infoDoc();
    const f = fake();
    const c = setupInfoPlay(info, f.deps)!;
    const btn = info.querySelector<HTMLButtonElement>('button.m-info-verse')!;
    expect([c.state, btn.getAttribute('aria-label')]).toEqual(['idle', PLAY_LABEL]);
    btn.click();
    // synchronously, in the gesture: nothing loaded yet, but the session asked for and the context resumed
    expect(f.log).toEqual(['session', 'ctx', 'resume']);
    expect([c.state, btn.dataset.state, btn.getAttribute('aria-label')]).toEqual(['loading', 'loading', STOP_LABEL]);
    f.release();
    await flush();
    expect(f.log).toEqual(['session', 'ctx', 'resume', 'new(ctx)', 'play:GEN11']);
    f.cb().state('playing');
    f.cb().sung({ verse: 0, word: 0 }, 0);
    expect(c.words.map((w) => w.classList.contains(SUNG_CLASS))).toEqual([true, false, false, false, false, false, false]);
    f.cb().sung({ verse: 0, word: 4 }, 12);
    expect(info.querySelectorAll(`.${SUNG_CLASS}`).length).toBe(1);
    expect(c.words[4].classList.contains(SUNG_CLASS)).toBe(true);
    btn.click(); // a second tap while playing: stop
    expect([c.state, btn.getAttribute('aria-label'), info.querySelectorAll(`.${SUNG_CLASS}`).length]).toEqual(['idle', PLAY_LABEL, 0]);
    expect(f.log.at(-1)).toBe('stop');
  });

  it('after the end a tap plays again (the player primed in the tap); a tap while loading cancels the play', async () => {
    const info = infoDoc();
    const f = fake();
    f.release();
    const c = setupInfoPlay(info, f.deps)!;
    c.tap();
    await flush();
    f.cb().state('playing');
    f.cb().sung({ verse: 0, word: 6 }, 22);
    f.cb().state('idle'); // the end
    expect([c.state, info.querySelectorAll(`.${SUNG_CLASS}`).length]).toEqual(['idle', 0]);
    f.log.length = 0;
    c.tap();
    expect(f.log).toEqual(['session', 'prime']);
    await flush();
    expect(f.log).toEqual(['session', 'prime', 'play:GEN11']);
    f.cb().state('idle');
    f.log.length = 0;
    c.tap(); // loading
    c.tap(); // stop before the load finishes
    await flush();
    expect(f.log.filter((l) => l.startsWith('play'))).toEqual([]);
    expect(c.state).toBe('idle');
  });

  it('Enter and Space: the verse is a native <button>, so the keyboard toggles it as a click', () => {
    const info = infoDoc();
    const btn = info.querySelector('.m-info-verse')!;
    expect([btn.tagName, btn.getAttribute('type')]).toEqual(['BUTTON', 'button']);
  });
});
