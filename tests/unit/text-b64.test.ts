// @vitest-environment happy-dom
// Reference b64 (tt-handoff/shots/b64/README.txt, SHA256SUMS verified): classic Custom readings, type Torah, only the Rishon
// slot set, the name box left at its placeholder, nothing saved, Open; Common Melody, Diaspora. Transcribed from
// b64-*-opened.png (the window as opened, the first word selected), b64-*-first-status.png and b64-*-last-status.png
// (the selection stepped with Left past the end: it stops on the last word):
//   1 GEN1:1-1:1    "Customized reading", one tab "Rishon / Gen. 1:1-1:1", "[Genesis ]";  "(GEN 1:1)  Trope: TIPCHA" … "(GEN 1:1)  Trope: SILLUQ"
//   2 GEN1:5-1:5    "Rishon / Gen. 1:5-1:5", "[Genesis ]";  "(GEN 1:5)  Trope: KADMA" … "(GEN 1:5)  Trope: [On Simchat Torah: Chanted with 'Festive' melody.]  SILLUQ"
//   3 GEN1:1-1:5    "Rishon / Gen. 1:1-1:5";  "(GEN 1:1)  Trope: TIPCHA" … the Simchat Torah note on 1:5 as in 2
//   4 GEN1:29-2:3   "Rishon / Gen. 1:29-2:3";  "(GEN 1:29)  Trope: MUNACH" … "(GEN 2:3)  Trope: SILLUQ"
//   5 DEU34:10-34:12 "Rishon / Deu. 34:10-34:12", "[Deuteronomy]";  "(DEU 34:10)  Trope: KADMA" … "(DEU 34:12)  Trope: SILLUQ"
// Rule the shots brought: R-CUSTOM-UNSAVED-TITLE (core/custom/custom.ts openedName: ours titled an unnamed one "Custom
// reading"). The verse label at the range's start ("(1) 1:", "(1) 5:", "(1) 29:", "(34) 10:") is the known difference
// tt-8vek (ours "1:1", "1:5", …).
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseReadings } from '../../src/core/readings';
import { tabParts } from '../../src/core/catalog/sedrot';
import { customCatalog, openedName, UNSAVED_TITLE } from '../../src/core/custom/custom';
import { DEFAULT_PREFS, type Prefs } from '../../src/ui/store';
import { ReadingView } from '../../src/ui/ReadingView';
import { AliyahTabs, rangeLabel } from '../../src/ui/AliyahTabs';
import { docParts } from '../../src/ui/doc';
import { readData } from '../helpers/data';
import { status, named, nWords, underlined } from '../helpers/status';

const db = parseReadings(readData('readings.jsonl'));
const letters = (s: string | null | undefined) => (s ?? '').replace(/[^א-ת]/g, '');
const prefs: Prefs = { ...DEFAULT_PREFS, showEnglish: false };
const CM = 'Ashkenazic - Common Melody';
const ST = "[On Simchat Torah: Chanted with 'Festive' melody.]";

/** What the form's Open makes of an unnamed single-slot Torah reading (useCustom openReading: openedName, customCatalog). */
const opened = (range: string) => {
  const [reading] = customCatalog([openedName({ name: '', type: 'torah', slots: { KOHEN: range } })], db);
  return { reading, option: reading.options[0] };
};

type Case = { k: string; range: string; tab: string; book: string; firstWord: string;
  first: [string, number, number, string]; last: [string, number, number, string] };
const CASES: Case[] = [
  { k: '1-gen1_1', range: 'GEN1:1-1:1', tab: 'Rishon / Gen. 1:1-1:1', book: '[Genesis ]', firstWord: 'בראשית',
    first: ['gen', 1, 1, '(GEN 1:1)  Trope: TIPCHA'], last: ['gen', 1, 1, '(GEN 1:1)  Trope: SILLUQ'] },
  { k: '2-gen1_5', range: 'GEN1:5-1:5', tab: 'Rishon / Gen. 1:5-1:5', book: '[Genesis ]', firstWord: 'ויקרא',
    first: ['gen', 1, 5, '(GEN 1:5)  Trope: KADMA'], last: ['gen', 1, 5, `(GEN 1:5)  Trope: ${ST}  SILLUQ`] },
  { k: '3-gen1_1-5', range: 'GEN1:1-1:5', tab: 'Rishon / Gen. 1:1-1:5', book: '[Genesis ]', firstWord: 'בראשית',
    first: ['gen', 1, 1, '(GEN 1:1)  Trope: TIPCHA'], last: ['gen', 1, 5, `(GEN 1:5)  Trope: ${ST}  SILLUQ`] },
  { k: '4-gen1_29-2_3', range: 'GEN1:29-2:3', tab: 'Rishon / Gen. 1:29-2:3', book: '[Genesis ]', firstWord: 'ויאמר',
    first: ['gen', 1, 29, '(GEN 1:29)  Trope: MUNACH'], last: ['gen', 2, 3, '(GEN 2:3)  Trope: SILLUQ'] },
  { k: '5-deu34_10-12', range: 'DEU34:10-34:12', tab: 'Rishon / Deu. 34:10-34:12', book: '[Deuteronomy]', firstWord: 'ולא',
    first: ['deu', 34, 10, '(DEU 34:10)  Trope: KADMA'], last: ['deu', 34, 12, '(DEU 34:12)  Trope: SILLUQ'] },
];

describe('b64: a custom range as opened (b64-*-opened.png)', () => {
  it('R-CUSTOM-UNSAVED-TITLE: an unnamed reading opens as "Customized reading"; a named one keeps its name', () => {
    expect(UNSAVED_TITLE).toBe('Customized reading');
    expect(openedName({ name: '  ', type: 'torah', slots: {} }).name).toBe('Customized reading');
    expect(openedName({ name: ' Door Torah 1 ', type: 'torah', slots: {} }).name).toBe('Door Torah 1');
  });
  for (const C of CASES) {
    it(`${C.k}: the one tab "${C.tab}", ticked and current`, async () => {
      const { option } = opened(C.range);
      expect(tabParts(option).map((t) => `${t.label} / ${rangeLabel(t.range)}`)).toEqual([C.tab]);
      const el = document.createElement('div');
      document.body.append(el);
      await act(() => { render(h(AliyahTabs, { option, active: 'KOHEN', onPick: () => {}, ticked: {}, onManage: () => {} }), el); });
      expect([...el.querySelectorAll('.tab')].map((t) => `${t.querySelector('.tab-name')!.textContent} / ${t.querySelector('.tab-range')!.textContent}`)).toEqual([C.tab]);
      expect([...el.querySelectorAll<HTMLInputElement>('input[type=checkbox]')].map((b) => b.checked)).toEqual([true]);
      expect([...el.querySelectorAll('.tab.on .tab-name')].map((x) => x.textContent)).toEqual(['Rishon']);
      render(null, el);
      el.remove();
    });
    it(`${C.k}: "Customized reading", "${C.book}", ${C.firstWord} first`, async () => {
      const { reading, option } = opened(C.range);
      const parts = docParts(option, {}, null);
      const el = document.createElement('div');
      document.body.append(el);
      await act(() => { render(h(ReadingView, { db, reading, option, part: parts[0], parts, prefs, selected: null, onSelect: () => {}, sung: null }), el); });
      expect(el.querySelector('h1.title')!.textContent).toBe('Customized reading');
      expect([...el.querySelectorAll('.book')].map((b) => b.textContent)).toEqual([C.book]);
      const first = el.querySelector('.hebrew .w')!;
      expect(first.getAttribute('data-key')).toBe('0.0');
      expect(letters(first.textContent)).toContain(C.firstWord);
      render(null, el);
      el.remove();
    });
  }
});

describe('b64: the status bar on the first and the last word (b64-*-first-status.png, b64-*-last-status.png)', () => {
  for (const C of CASES) {
    it(`${C.k}: first "${C.first[3]}", last "${C.last[3]}"`, () => {
      const [fb, fc, fv, fw] = C.first, [lb, lc, lv, lw] = C.last;
      expect(status(fb, fc, fv, 1, named('Torah', CM))).toBe(fw);
      expect(status(lb, lc, lv, nWords(lb, lc, lv), named('Torah', CM))).toBe(lw);
    });
  }
  it('positive control: the note covers 1:5 from the underlined ויהי־ערב (b64-2-gen1_5-opened.png) to the end, not before it', () => {
    const n = nWords('gen', 1, 5);
    const u = underlined('gen', 1, 5, named('Torah', CM));
    expect(u.at(-1)).toBe(n);
    expect(u).toEqual([8, 9, 10, 11]); // ויהי־ערב ויהי־בקר יום אחד
    expect(status('gen', 1, 5, u[0] - 1, named('Torah', CM))).not.toContain('Simchat');
    expect(status('gen', 1, 4, nWords('gen', 1, 4), named('Torah', CM))).toBe('(GEN 1:4)  Trope: SILLUQ');
  });
});
