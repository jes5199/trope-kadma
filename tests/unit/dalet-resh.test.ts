// @vitest-environment happy-dom
// tt-0id: "Put vowels under stems of Dalet and Resh", unticked by default (reference batch 15, shots/b15). In the original's
// default font nothing moves: the vowel under ד/ר is always under the stem (Ezra SIL's own anchors). Only in the pointed
// column of the "STaM:Left<|>Tropes:Right" font, unticked, it is centred (b15/3a-3d): there the column gets the class
// dr-centred, which sets the centred text face and the three centred ink fonts together (scripts/build-ink-fonts.py;
// tests/unit/ink-fonts.test.ts; each ink layer must shape as the word it lies on).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { ReadingView } from '../../src/ui/ReadingView';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { loadPrefs } from '../../src/ui/store';
import { readData } from '../helpers/data';
import { VOWELS_UNDER_STEMS_TIP } from '../../src/ui/see';

const reading = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === 'Megillat Eichah (Lamentations)')!;
const option = reading.options[0];
const part = tabParts(option).find((t) => t.key === 'R1.5')!;
const db = parseReadings(readData('readings.jsonl').split('\n').filter((l) => /"book": "lam", "chapter": 5,/.test(l)).join('\n'));
const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/styles.css'), 'utf8');
const tutorCss = fs.readFileSync(path.resolve(__dirname, '../../src/ui/tutor/tutor.css'), 'utf8');

async function classes(vowelsUnderStems: boolean | undefined, hebrewFont?: string): Promise<string[]> {
  const el = document.createElement('div');
  document.body.append(el);
  const base = loadPrefs({ getItem: () => null });
  const prefs = hebrewFont ? { ...base, hebrewFont: hebrewFont as typeof base.hebrewFont } : base;
  await act(() => {
    render(h(ReadingView, { db, reading, option, part, prefs: vowelsUnderStems === undefined ? prefs : { ...prefs, vowelsUnderStems },
      selected: null, onSelect: () => {}, sung: null }), el);
  });
  const out = [...el.querySelectorAll('.hebrew')].map((e) => e.className);
  render(null, el);
  el.remove();
  return out;
}
/** The declarations of a rule whose selector is exactly `sel`. */
const rule = (text: string, sel: string) => [...text.replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].trim() === sel).map((m) => m[2]).join(';');
const decl = (body: string, prop: string) => new RegExp(`(?:^|;)\\s*${prop.replace(/-/g, '\\-')}:\\s*([^;]+)`).exec(body)?.[1].trim();

describe('tt-0id: vowels under the stems of Dalet and Resh', () => {
  it('unticked by default, with the original\'s tooltip', () => {
    expect(loadPrefs({ getItem: () => null }).vowelsUnderStems).toBe(false);
    // reference batch 16 (shots/b16/3-tooltip-full.png): the whole tooltip
    expect(VOWELS_UNDER_STEMS_TIP).toBe('When checked, vowels under Dalet and Resh are moved to the right, under the stem. '
      + 'When unchecked, the vowels are centered under the letter. Some find the unchecked option easier to read.');
  });
  it('the default font: no column is centred, ticked or not', async () => {
    const off = await classes(undefined), on = await classes(true);
    expect(off.length).toBeGreaterThan(0); // positive control: the reading is drawn
    expect([...off, ...on].filter((c) => /\bdr-centred\b/.test(c))).toEqual([]);
  });
  it('STaM:Left<|>Tropes:Right: unticked, its pointed column (only) is centred; ticked, nothing is', async () => {
    const off = await classes(false, 'stam-left'), on = await classes(true, 'stam-left');
    expect(off.filter((c) => /\btrope-col\b/.test(c))).toHaveLength(1); // positive control: the pointed column is there
    expect(off.filter((c) => /\bdr-centred\b/.test(c))).toEqual(off.filter((c) => /\btrope-col\b/.test(c)));
    expect(on.filter((c) => /\bdr-centred\b/.test(c))).toEqual([]);
  });
  it('the default faces are Ezra SIL and its ink fonts; dr-centred sets the four centred ones', () => {
    const root = rule(css, ':root'), cen = rule(css, '.dr-centred');
    expect(decl(root, '--hebrew')).toMatch(/^'Ezra SIL',/);
    expect([decl(root, '--ink-letters'), decl(root, '--ink-marks'), decl(root, '--ink-meteg')])
      .toEqual(["'TT Ink Letters'", "'TT Ink Marks'", "'TT Ink Meteg'"]);
    expect(decl(cen, '--hebrew')).toMatch(/^'TT Hebrew Centred',/);
    expect([decl(cen, '--ink-letters'), decl(cen, '--ink-marks'), decl(cen, '--ink-meteg')])
      .toEqual(["'TT Ink Letters Centred'", "'TT Ink Marks Centred'", "'TT Ink Meteg Centred'"]);
  });
  it('the reader\'s and the tutor\'s ink layers take their font from the variables, never a fixed face', () => {
    expect(decl(rule(css, '.w.layered .ink-letters'), 'font-family')).toBe('var(--ink-letters)');
    expect(decl(rule(css, '.w.layered .ink-marks'), 'font-family')).toBe('var(--ink-marks)');
    expect(decl(rule(css, '.w.layered .ink-meteg'), 'font-family')).toBe('var(--ink-meteg)');
    expect(decl(rule(tutorCss, '.tt-layered .tt-ink-letters'), 'font-family')).toBe('var(--ink-letters)');
    expect(decl(rule(tutorCss, '.tt-layered .tt-ink-marks'), 'font-family')).toBe('var(--ink-marks)');
    expect(decl(rule(tutorCss, '.tt-layered .tt-ink-meteg'), 'font-family')).toBe('var(--ink-meteg)');
  });
  it('every face named is declared with a file that ships', () => {
    const faces = new Map([...css.matchAll(/@font-face\s*\{[^}]*font-family:\s*'([^']+)'[^}]*url\('([^']+)'\)/g)].map((m) => [m[1], m[2]]));
    for (const f of ['TT Hebrew Centred', 'TT Ink Letters Centred', 'TT Ink Marks Centred', 'TT Ink Meteg Centred', 'Ezra SIL', 'TT Ink Letters', 'TT Ink Marks', 'TT Ink Meteg']) {
      expect(faces.get(f), f).toBeDefined();
      expect(fs.existsSync(path.resolve(__dirname, '../../public', `.${faces.get(f)}`)), f).toBe(true);
    }
  });
});

// tt-kkp (reference batch 16, shots/b16): in the centred faces only the VOWEL under ד/ר moves; every other mark below stays where
// Ezra SIL puts it (meteg: Lev 10:6; dehi: Ps 10:2; munah: Gen 1:1). Reference batch 20 (shots/b20): a vowel under a ד with a
// DAGESH does not move at all, yetiv or not (Deut 1:2, 2:1, 1:36, 1:19), while one under a ד without a dagesh does (Deut
// 1:1), and accents never move (tipcha, munach, mercha, tevir, etnachta, telisha gedola, meteg). There is no shaper in node, so
// scripts/build-ink-fonts.py shapes these words with HarfBuzz in Ezra SIL and in the centred face and writes the ink
// boxes to the fixture, with the sha256 of every font it describes: the fixture is only evidence for these exact bytes.
describe('tt-kkp: the centred faces move only the vowel', () => {
  type G = { name: string; cluster: number; stock: [number, number]; centred: [number, number]; below: boolean };
  const fx = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/dr-centred-shaping.json'), 'utf8')) as {
    gap: number; fonts: Record<string, string>; words: Record<string, { text: string; glyphs: G[] }> };
  const DR = ['dalet', 'resh', 'daletdagesh', 'reshdagesh', 'daletrafe'];
  const VOWELS = /^(sheva|hiriq|tsere|segol|patah|qamats|qubuts|qamatsqatan|hataf\w*)$/;
  /** The glyphs of a word, each with dx = its move (centred - stock) and whether it is a vowel under ד/ר. */
  const word = (key: string) => {
    const w = fx.words[key];
    expect(w, key).toBeDefined();
    const drClusters = new Set(w.glyphs.filter((g) => DR.includes(g.name)).map((g) => g.cluster));
    return w.glyphs.map((g) => ({ ...g, dx: g.centred[0] - g.stock[0], drVowel: VOWELS.test(g.name) && drClusters.has(g.cluster) }));
  };
  const moved = (gs: ReturnType<typeof word>) => gs.filter((g) => g.dx !== 0).map((g) => g.name);

  it('the fixture describes the fonts that ship', () => {
    const files = ['SILEOT.ttf', 'TTHebrewCentred.ttf', 'TTInkLettersCentred.ttf', 'TTInkMarksCentred.ttf', 'TTInkMetegCentred.ttf'];
    for (const f of files) {
      const sha = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname, '../../public/fonts', f))).digest('hex');
      expect(fx.fonts[f], f).toBe(sha);
    }
  });
  it('a vowel alone under ר/ד is centred on the letter\'s ink (Gen 1:1 הָאָרֶץ: the segol under ר)', () => {
    for (const key of ['resh qamats', 'dalet qamats']) {
      const gs = word(key), base = gs.find((g) => DR.includes(g.name))!, v = gs.find((g) => g.drVowel)!;
      expect(v.dx).toBeLessThan(-250); // moved left, off the stem
      expect(Math.abs((v.centred[0] + v.centred[1]) / 2 - (base.centred[0] + base.centred[1]) / 2)).toBeLessThanOrEqual(1);
    }
    const g = word('Gen 1:1 haarets');
    expect(moved(g)).toEqual(['segol']);
    expect(g.find((x) => x.dx !== 0)!.drVowel).toBe(true);
  });
  it('Lev 10:6 רָאשֵׁיכֶם: the qamats moves, the meteg stays', () => {
    const gs = word('Lev 10:6 rasheichem');
    expect(moved(gs)).toEqual(['qamats']);
    expect(gs.find((g) => g.name === 'qamats')!.drVowel).toBe(true);
    expect(gs.find((g) => g.name === 'qamats')!.dx).toBeLessThan(0);
    expect(gs.find((g) => g.name === 'meteg')!.dx).toBe(0);
  });
  it('Ps 10:2 רָשָׁע: the qamats under ר moves (all the way), the dehi stays', () => {
    const gs = word('Ps 10:2 rasha');
    expect(gs.filter((g) => g.dx !== 0).map((g) => [g.name, g.drVowel])).toEqual([['qamats', true]]);
    expect(gs.find((g) => g.dx !== 0)!.dx).toBe(word('resh qamats').find((g) => g.drVowel)!.dx);
    expect(gs.find((g) => g.name === 'dehi')!.dx).toBe(0);
  });
  it('Deut 1:19 דֶּרֶךְ: the segol under ר moves; the ד (dagesh, yetiv) keeps its segol, and the yetiv stays', () => {
    const gs = word('Deut 1:19 derech');
    const dalet = gs.find((g) => g.name === 'daletdagesh')!, resh = gs.find((g) => g.name === 'resh')!;
    const segolOf = (b: G) => gs.find((g) => g.name === 'segol' && g.cluster === b.cluster)!;
    expect(segolOf(resh).dx).toBeLessThan(0);
    expect(segolOf(dalet).dx).toBe(0);
    expect(gs.find((g) => g.name === 'yetiv')!.dx).toBe(0);
    expect(moved(gs)).toEqual(['segol']);
  });
  it('Gen 1:1 בָּרָא: the qamats under ר moves, the munah stays', () => {
    const gs = word('Gen 1:1 bara');
    expect(gs.filter((g) => g.dx !== 0).map((g) => [g.name, g.drVowel])).toEqual([['qamats', true]]);
    expect(gs.find((g) => g.name === 'munah')!.dx).toBe(0);
  });
  // reference batch 20 (shots/b20/README.txt): the ד's that keep their vowel all carry a dagesh; the one that moves has none
  const dageshWords: [string, string, string][] = [
    ['Deut 1:2 derech', 'segol', 'tipeha'], ['Deut 2:1 derech', 'segol', 'munah'], ['Deut 1:36 darach', 'qamats', 'meteg']];
  for (const [key, vowel, mark] of dageshWords) {
    it(`${key}: the ד with a dagesh keeps its ${vowel} (no yetiv); the ${mark} stays; the vowel under ר moves`, () => {
      const gs = word(key);
      const d = gs.find((g) => g.name === 'daletdagesh')!, r = gs.find((g) => g.name === 'resh')!;
      expect(gs.find((g) => g.name === vowel && g.cluster === d.cluster)!.dx).toBe(0);
      expect(gs.find((g) => g.name === mark && g.cluster === d.cluster)!.dx).toBe(0);
      const rv = gs.filter((g) => g.drVowel && g.cluster === r.cluster);
      expect(rv).toHaveLength(1);
      expect(rv[0].dx).toBeLessThan(-250); // alone under the ר: the full shift
      expect(gs.filter((g) => g.dx !== 0)).toEqual(rv);
    });
  }
  it('Deut 1:1 וְדִי: the ד without a dagesh moves its hiriq; the mercha and the vav\'s sheva stay', () => {
    const gs = word('Deut 1:1 vedi');
    expect(gs.filter((g) => g.dx !== 0).map((g) => [g.name, g.drVowel])).toEqual([['hiriq', true]]);
    expect(gs.find((g) => g.name === 'hiriq')!.dx).toBeLessThan(0);
  });
  it('a ר vowel moves beside any accent, which stays: Deut 2:10 tevir, 2:24 etnachta, 3:19 telisha gedola', () => {
    for (const [key, acc] of [['Deut 2:10 verav', 'tevir'], ['Deut 2:24 rash', 'etnahta'], ['Deut 3:19 rak', 'telishagedola']]) {
      const gs = word(key);
      expect(gs.filter((g) => g.dx !== 0).map((g) => [g.name, g.drVowel]), key).toEqual([[gs.find((g) => g.drVowel)!.name, true]]);
      expect(gs.find((g) => g.name === acc)!.dx, key).toBe(0);
    }
    // the telisha is above, so nothing clamps the patah: the full shift
    expect(word('Deut 3:19 rak').find((g) => g.drVowel)!.dx).toBe(-311);
  });
  it('Gen 16:13 רֳאִי: the hataf qamats under ר moves as one glyph; the alef\'s hiriq and the etnachta stay', () => {
    const gs = word('Gen 16:13 roi');
    expect(gs.filter((g) => g.dx !== 0).map((g) => [g.name, g.drVowel])).toEqual([['hatafqamats', true]]);
    expect(gs.find((g) => g.name === 'hatafqamats')!.dx).toBeLessThan(0);
  });
  // reference batch 52 (shots/b52/README.txt): the two b20 inferences, VERIFIED. A yetiv on a ר without a dagesh: the patah
  // moves 3 px and the yetiv stays (Deut 15:5 w1, 4:6 w15). A ר with a dagesh: the qamats stays, as do 15 other vowels'
  // 3 px moves in the same shots (Ps 52:5 w2).
  for (const key of ['Deut 15:5 rak', 'Deut 4:6 rak']) {
    it(`${key} רַ֚ק (b52): the patah under the ר moves the full shift; the yetiv stays`, () => {
      const gs = word(key);
      expect(gs.find((g) => g.name === 'resh'), key).toBeDefined(); // no dagesh
      expect(gs.filter((g) => g.dx !== 0).map((g) => [g.name, g.drVowel])).toEqual([['patah', true]]);
      expect(gs.find((g) => g.name === 'patah')!.dx).toBe(-311); // the yetiv lies to its right: nothing clamps
      expect(gs.find((g) => g.name === 'yetiv')!.dx).toBe(0);
    });
  }
  it('Ps 52:5 רָּ֣ע (b52): the ר with a dagesh keeps its qamats; the munah stays; nothing moves', () => {
    const gs = word('Ps 52:5 ra');
    const r = gs.find((g) => g.name === 'reshdagesh')!;
    expect(r).toBeDefined();
    const q = gs.find((g) => g.name === 'qamats')!;
    expect([q.cluster, q.drVowel]).toEqual([r.cluster, true]); // positive control: it is the ר's vowel
    expect(q.dx).toBe(0);
    expect(gs.find((g) => g.name === 'munah')!.dx).toBe(0);
    expect(moved(gs)).toEqual([]);
  });
  it('every fixture word: each vowel under a ד/ר without a dagesh moves, none under one with a dagesh does', () => {
    let n = 0;
    for (const key of Object.keys(fx.words)) {
      const gs = word(key);
      const base = new Map(gs.filter((g) => DR.includes(g.name)).map((g) => [g.cluster, g.name]));
      for (const g of gs.filter((x) => x.drVowel)) {
        n++;
        if (/dagesh$/.test(base.get(g.cluster)!)) expect(g.dx, `${key} ${g.name}`).toBe(0);
        else expect(g.dx, `${key} ${g.name}`).toBeLessThan(0);
      }
    }
    expect(n).toBeGreaterThanOrEqual(20); // positive control: the fixture's ד/ר vowels were all seen
  });
  it('no two marks below come closer than the gap the build keeps, or than they are in Ezra SIL', () => {
    expect(fx.gap).toBeGreaterThan(0);
    for (const key of Object.keys(fx.words)) {
      const below = word(key).filter((g) => g.below);
      for (let i = 0; i < below.length; i++) {
        for (let j = i + 1; j < below.length; j++) {
          const gap = (p: [number, number], q: [number, number]) => Math.max(p[0], q[0]) - Math.min(p[1], q[1]);
          expect(gap(below[i].centred, below[j].centred), `${key}: ${below[i].name} / ${below[j].name}`)
            .toBeGreaterThanOrEqual(Math.min(fx.gap, gap(below[i].stock, below[j].stock)));
        }
      }
    }
  });
});
