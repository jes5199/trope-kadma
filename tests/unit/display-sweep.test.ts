// @vitest-environment happy-dom
// Display sweep (2026-12-04): three small things the original draws, read from the reference's shots.
//  - tt-6nl: the ketiv label at half the text size. b2/2-text-33-4.png (Gen 33:4 צוארו beside צַוָּארָיו: 5 letters
//    73 px vs 6 letters 170 px, a tsadi 28 px vs 59 px tall) and jd2/eichah5-end.png (Lam 5:21 ונשוב 37 px vs
//    וְנָשׁוּבָה 89 px): about 0.5 in both; 6nr/1c (Deut 33:2 אשדת) agrees.
//  - tt-2ct: End of Book draws a horizontal rule across the column above the reading's last line (en6/4,
//    4b: Gen 50:26 on Vaychi Maftir), with the trope-group highlight on only (b55 8: none with it off).
//  - tt-eed: with "Stack major trope groups" on, the paragraph marks פ / ס are drawn after the verse's last word
//    (6nr/10a-gen1-f5: פ after Gen 1:5; 10c-num22-f1: ס after Num 22:1). Other layouts still draw none.
import fs from 'node:fs';
import path from 'node:path';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { ReadingView } from '../../src/ui/ReadingView';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { renderVerse } from '../../src/core/notation/render';
import { layoutLines, stackLines, type LaidVerse } from '../../src/ui/layout';
import { loadPrefs } from '../../src/ui/store';
import { readData } from '../helpers/data';

const sedrot = parseSedrot(readData('encodings/sedrot.xml'));
const rows = readData('readings.jsonl').split('\n');
const dbOf = (re: RegExp) => parseReadings(rows.filter((l) => re.test(l)).join('\n'));

function mount(reading: string, optionType: string, key: string, re: RegExp, over: Record<string, unknown>, closing?: object) {
  const r = sedrot.find((x) => x.name === reading)!;
  const option = r.options.find((o) => o.type === optionType)!;
  const part = tabParts(option).find((t) => t.key === key)!;
  const el = document.createElement('div');
  document.body.append(el);
  act(() => {
    render(h(ReadingView, { db: dbOf(re), reading: r, option, part, prefs: { ...loadPrefs({ getItem: () => null }), ...over },
      selected: null, onSelect: () => {}, sung: null, closing }), el);
  });
  return el;
}

describe('tt-6nl: the ketiv label size', () => {
  it('is half the text size, set once on its wrapper', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/styles.css'), 'utf8');
    const sizes = [...css.matchAll(/^\.kt\s*\{([^}]*)\}/gm)].flatMap((m) => [...m[1].matchAll(/font-size:\s*([^;]+)/g)].map((x) => x[1].trim()));
    expect(sizes).toEqual(['0.5em']);
    // not again per letter (the old quarter-size bug)
    expect(css).not.toMatch(/\.ketiv\s*\{[^}]*font-size/);
  });
});

describe('tt-2ct: End of Book rule', () => {
  const gen50 = /"book": "gen", "chapter": 50,/;
  it('draws the rule above the last line of a part that ends its book (Vaychi Maftir, Gen 50:26), trope-group highlight on', () => {
    const el = mount('Vaychi', 'Maftir', 'MAFTIR', gen50, { tropeColors: true }, { endOfAliyah: false, endOfBook: true });
    const ls = [...el.querySelectorAll('.hebrew .line')];
    expect(ls.length).toBeGreaterThan(1);
    expect(ls.map((l) => l.classList.contains('eob'))).toEqual(ls.map((_, i) => i === ls.length - 1));
    render(null, el);
  });
  it('R-EOB-RULE-HIGHLIGHT (door b55 8): none with the highlight off, pausal colours on (Lev 27:34, the Maftir)', () => {
    const el = mount("B'har+B'chukotai", 'Maftir', 'MAFTIR', /"book": "lev", "chapter": 27,/, { tropeColors: false, pausalColors: true }, { endOfAliyah: false, endOfBook: true });
    const ls = [...el.querySelectorAll('.hebrew .line')];
    expect(ls.length).toBeGreaterThan(1);
    expect(el.querySelectorAll('.eob').length).toBe(0);
    render(null, el);
  });
  it('draws none at an aliyah end (control)', () => {
    const el = mount('Vaychi', 'Maftir', 'MAFTIR', gen50, { tropeColors: true }, { endOfAliyah: true });
    expect(el.querySelectorAll('.line').length).toBeGreaterThan(1);
    expect(el.querySelectorAll('.eob').length).toBe(0);
    render(null, el);
  });
  it('the stylesheet draws it as a rule across the line\'s top', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/styles.css'), 'utf8');
    expect(css).toMatch(/\.line\.eob\s*\{[^}]*border-top:\s*1px solid/);
  });
});

describe('tt-eed: paragraph marks in the stacked layout', () => {
  const db = parseReadings(rows.filter((l) => /"book": "(gen", "chapter": 1|num", "chapter": 22),/.test(l)).join('\n'));
  const laid = (book: string, ch: number, vs: number[]): LaidVerse[] =>
    vs.map((v) => ({ chapter: ch, verse: v, words: renderVerse(db.verse(book, ch, v)!.text, { book }) }));
  it('marks the piece before a P/S word (Gen 1:5 P, 1:8 P, Num 22:1 S; Gen 1:4 none)', () => {
    const g = layoutLines(laid('gen', 1, [4, 5, 6, 7, 8]), false).flat();
    expect(g.filter((p) => p.pmark).map((p) => [p.verse, p.pmark])).toEqual([[1, 'P'], [4, 'P']]);
    expect(g.filter((p) => p.verse === 1).at(-1)!.pmark).toBe('P');
    const n = stackLines(laid('num', 22, [1, 2]), () => 0).flat();
    expect(n.filter((p) => p.pmark).map((p) => [p.verse, p.pmark])).toEqual([[0, 'S']]);
  });
  const gen1 = /"book": "gen", "chapter": [12],/;
  it('draws פ after Gen 1:5 when stacked, at the end of its line', () => {
    const el = mount("B'reisheet", 'Torah', 'KOHEN', gen1, { stackGroups: true });
    const pm = [...el.querySelectorAll<HTMLElement>('.pmark')];
    expect(pm.length).toBeGreaterThan(0);
    expect(pm.every((m) => m.textContent === 'פ')).toBe(true);
    const first = pm[0].closest('.line')!;
    expect(first.querySelector('.w:last-of-type')).not.toBeNull();
    expect([...first.querySelectorAll('.cell')].at(-1)!.contains(pm[0])).toBe(true);
    // the mark is no word: not selectable, no button
    expect(pm[0].closest('.w, [role=button]')).toBeNull();
    render(null, el);
  });
  it('draws none in the other layouts (control: the shots show nothing for P there)', () => {
    const el = mount("B'reisheet", 'Torah', 'KOHEN', gen1, { stackGroups: false });
    expect(el.querySelectorAll('.w').length).toBeGreaterThan(50);
    expect(el.querySelectorAll('.pmark').length).toBe(0);
    render(null, el);
  });
});
