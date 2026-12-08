// @vitest-environment happy-dom
// The ketiv label (the small red margin label before its qere) is NOT a click target in the original (reference msg 50725,
// golden jd2-3-ketiv-dblclick-5-21rep: a double-click on the 5:21 repeat's label played the tab's default first word,
// LAM 5:1, the selection unchanged). Ours: a click or double-click on a .kt selects and plays nothing, the label is no
// Tab stop or button, and its letters are not text-selectable (styles.css .kt user-select: none).
import fs from 'node:fs';
import path from 'node:path';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { ReadingView, type WordInfo } from '../../src/ui/ReadingView';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { parseReadings } from '../../src/core/readings';
import { loadPrefs } from '../../src/ui/store';
import { readData } from '../helpers/data';

const reading = parseSedrot(readData('encodings/sedrot.xml')).find((r) => r.name === 'Megillat Eichah (Lamentations)')!;
const option = reading.options[0];
const part = tabParts(option).find((t) => t.key === 'R1.5')!;
const db = parseReadings(readData('readings.jsonl').split('\n').filter((l) => /"book": "lam", "chapter": 5,/.test(l)).join('\n'));

it('a click or double-click on a ketiv label selects and plays nothing; on a word it does (positive control)', async () => {
  const el = document.createElement('div');
  document.body.append(el);
  const sel: WordInfo[] = [], act2: WordInfo[] = [];
  await act(() => {
    render(h(ReadingView, { db, reading, option, part, prefs: loadPrefs({ getItem: () => null }), selected: null,
      onSelect: (w: WordInfo) => { sel.push(w); }, onActivate: (w: WordInfo) => { act2.push(w); }, sung: null }), el);
  });
  const kt = [...el.querySelectorAll<HTMLElement>('.kt')];
  expect(kt.length).toBe(7); // 6 in Ch. 5 and the folded repeat 5:21's
  for (const k of kt) {
    expect(k.closest('.w, [role=button], [tabindex]')).toBeNull();
    expect(k.querySelector('[role], [tabindex]')).toBeNull();
    k.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    k.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  }
  expect(sel).toEqual([]);
  expect(act2).toEqual([]);
  // positive control: the qere next to it is a word
  const w = kt[kt.length - 1].parentElement!.querySelector<HTMLElement>('.w')!;
  w.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  w.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  expect(sel.length).toBe(1);
  expect(act2.length).toBe(1);
  render(null, el);
});

it('the stylesheet makes the label\'s letters unselectable', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/styles.css'), 'utf8');
  const rules = [...css.matchAll(/^\.kt\s*\{([^}]*)\}/gm)].map((m) => m[1]).join(';');
  expect(rules).toMatch(/(^|;)\s*user-select:\s*none/);
});
