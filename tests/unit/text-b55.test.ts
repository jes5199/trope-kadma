// @vitest-environment happy-dom
// Reference b55 item 8 (tt-handoff/shots/b55/8-lev27-maftir-trope-colours-full.png, -scrolled.png; SHA256SUMS verified):
// B'har+B'chukotai (Shabbat, annual), the Maftir tab (Lev 27:32–34) after Sh'vi'i (27:16–34), Common Melody, pausal
// colours on, the trope-group highlight off (8-seepanel-ticked.png). The text pane shows:
//   - "(Reading continues with an earlier verse:)" above 27:32 (right-aligned, the Maftir repeats Sh'vi'i's verses);
//   - a vertical boxed מפטיר just right of 27:32's first word וְכׇל־מַעְשַׂר (before it, in reading order);
//   - 27:34 to its last word סִינָי׃ and NOTHING after it: no end-of-book marking in the text pane (no rule, no text).
// Ours: the document of Sh'vi'i + Maftir (only those two ticked: a whole reading's DOM is ~300 MB in happy-dom).
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts } from '../../src/core/catalog/sedrot';
import { DEFAULT_PREFS, type Prefs } from '../../src/ui/store';
import { ReadingView } from '../../src/ui/ReadingView';
import { CONTINUES_EARLIER, MAFTIR_LABEL } from '../../src/ui/layout';
import { docParts, docTab, readingDoc } from '../../src/ui/doc';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const r = catalog.find((x) => x.name === "B'har+B'chukotai")!;
const option = r.options.find((o) => o.type === 'Torah' && o.name === 'Shabbat')!;
const ticked = Object.fromEntries(tabParts(option).map((t) => [t.key, t.key === 'SHVII' || t.key === 'MAFTIR']));
const prefs: Prefs = { ...DEFAULT_PREFS, showEnglish: false, pausalColors: true, tropeColors: false };

describe("b55 8: the text pane at B'har+B'chukotai's Maftir (Lev 27:32–34)", () => {
  const parts = docParts(option, ticked, null);
  const d = readingDoc(parts, db, tabParts(option));
  it('positive control: the document is Sh\'vi\'i 27:16–34, then the Maftir 27:32–34 as its own run', () => {
    expect(d.tabs.map((t) => t.key)).toEqual(['SHVII', 'MAFTIR']);
    const m = docTab(d, 'MAFTIR')!;
    expect([d.rows[m.start].chapter, d.rows[m.start].verse, d.rows.at(-1)!.verse]).toEqual([27, 32, 34]);
    expect(d.runs.map((x) => [x.tab, x.heading])).toEqual([['SHVII', null], ['MAFTIR', CONTINUES_EARLIER]]);
    expect(m.box).toBe(MAFTIR_LABEL);
  });
  it('drawn: the heading above 27:32, the boxed מפטיר before its first word, and nothing after 27:34\'s last word', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const part = parts.find((t) => t.key === 'MAFTIR')!;
    await act(() => { render(h(ReadingView, { db, reading: r, option, part, parts, prefs, selected: null, onSelect: () => {}, sung: null }), el); });
    const m = docTab(d, 'MAFTIR')!;
    const heads = [...el.querySelectorAll<HTMLElement>('.continues')];
    expect(heads.map((x) => [x.dataset.text, x.getAttribute('data-tab-start')])).toEqual([[CONTINUES_EARLIER, 'MAFTIR']]);
    const box = [...el.querySelectorAll<HTMLElement>('.section-box')].map((b) => [b.dataset.box, b.closest('.cell')!.querySelector('.w')!.getAttribute('data-key')]);
    expect(box).toEqual([[MAFTIR_LABEL, `${m.start}.0`]]);
    const ws = [...el.querySelectorAll('.hebrew .w')];
    const lastV = d.rows.length - 1;
    const lastW = ws.at(-1)!;
    expect(lastW.getAttribute('data-key')!.split('.')[0]).toBe(`${lastV}`);
    expect(lastW.textContent).toContain('סִינָֽי׃');
    // nothing after: no End of Book rule (R-EOB-RULE-HIGHLIGHT: the highlight is off), no line, heading or box after the last
    expect(el.querySelectorAll('.eob').length).toBe(0);
    const lastLine = lastW.closest('.line')!;
    expect(lastLine.nextElementSibling).toBeNull();
    render(null, el);
    el.remove();
  });
});
