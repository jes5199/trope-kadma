// @vitest-environment happy-dom
// The continuous reading, Stage 1 (tt-8hr, docs/CONTINUOUS.md): the text pane draws the reading's ticked tabs as ONE
// document. Reference msg 50887 (shots/b4/1a, 1c, 4b) and 50724 (shots/gv/1c, 2c, 2d).
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseReadings } from '../../src/core/readings';
import { parseSedrot, tabParts, type SedrotOption, type SedrotReading } from '../../src/core/catalog/sedrot';
import { DEFAULT_PREFS, resolveSelection, type Prefs } from '../../src/ui/store';
import { ReadingView, type WordInfo } from '../../src/ui/ReadingView';
import { bookHeading } from '../../src/ui/books';
import { CONTINUES_EARLIER, CONTINUES_LATER } from '../../src/ui/layout';
import { ALIYAH_BOX, docParts, docTab, docWords, localSpan, readingDoc, toDoc, toLocal } from '../../src/ui/doc';
import { arrowSel, playSpan, readerChant, tabGroups, type PlayRequest, type RangeSel } from '../../src/ui/readerPlay';
import { commonMelody } from '../helpers/melody';
import { readData } from '../helpers/data';

const db = parseReadings(readData('readings.jsonl'));
const catalog = parseSedrot(readData('encodings/sedrot.xml'));
const reading = (name: string) => catalog.find((r) => r.name === name)!;
const opt = (r: string, name: string): SedrotOption => reading(r).options.find((o) => o.name === name)!;
const bre = opt("B'reisheet", 'Shabbat');
/** a reading opened with its date-specific Maftir, as the picker opens it (gv) */
const withMaftir = (r: string, option: string, maftir: string) => {
  const rd = reading(r);
  const optionIdx = rd.options.findIndex((o) => o.type === 'Torah' && o.cycle === '0' && o.name === option);
  const maftirIdx = rd.options.findIndex((o) => o.type === 'Maftir' && o.name === maftir);
  const res = resolveSelection(catalog, { reading: r, optionIdx, partKey: 'MAFTIR', maftirIdx });
  if (!res.ok) throw new Error(res.message);
  return res.option;
};
const ref = (d: ReturnType<typeof readingDoc>, v: number) => `${d.rows[v].chapter}:${d.rows[v].verse}`;

describe('the document (ui/doc.ts)', () => {
  it("B'reisheet: every tab, one run Rishon..Sh'vi'i, the Maftir its own run headed \"(Reading continues with an earlier verse:)\"", () => {
    const d = readingDoc(docParts(bre, {}, null), db, tabParts(bre));
    expect(d.tabs.map((t) => t.key)).toEqual(['KOHEN', 'LEVI', 'SHLISHI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
    expect(d.runs.map((r) => [r.tab, r.heading, ref(d, r.from)])).toEqual([['KOHEN', null, '1:1'], ['MAFTIR', CONTINUES_EARLIER, '6:5']]);
    // the boxes: none on Rishon (the document's start), the aliyah names after it (b4/1c שלישי, gv/2c שביעי)
    expect(d.tabs.map((t) => t.box)).toEqual([null, 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'מפטיר']);
    expect(ref(d, docTab(d, 'SHLISHI')!.start)).toBe('2:20');
    // the reading's first tab keeps its own keys
    expect(toLocal(d, '0.3')).toMatchObject({ tab: 'KOHEN', key: '0.3' });
    const s = docTab(d, 'SHLISHI')!.start;
    expect(toLocal(d, `${s}.2`)).toMatchObject({ tab: 'SHLISHI', key: '0.2' });
    expect(toDoc(d, 'SHLISHI', '0.2')).toBe(`${s}.2`);
    expect(toDoc(d, 'SHLISHI', `${docTab(d, 'SHLISHI')!.end - s}.0`)).toBeNull(); // past the tab
  });

  it('one-tab mode: the tab alone, its heading against the option\'s tabs, the box only on the Maftir (as before)', () => {
    const tabs = tabParts(bre);
    const m = readingDoc([tabs.at(-1)!], db, tabs);
    expect([m.runs[0].heading, m.tabs[0].box, m.multi]).toEqual([CONTINUES_EARLIER, ALIYAH_BOX.MAFTIR, false]);
    const l = readingDoc([tabs[2]], db, tabs);
    expect([l.runs[0].heading, l.tabs[0].box]).toEqual([null, null]);
  });

  it('gv/2c, 2d: Mikeitz + Chanukah 6: Sh\'vi\'i in Numbers starts a run under "[Numbers]"; the Maftir after it an earlier verse', () => {
    const o = withMaftir('Mikeitz', 'Shabbat Mikeitz+Rosh Chodesh', 'Chanukah Day 6');
    const d = readingDoc(docParts(o, {}, null), db, tabParts(o));
    expect(d.runs.map((r) => [r.tab, r.bookHead, r.heading])).toEqual([['KOHEN', null, null], ['SHVII', 'num', null], ['MAFTIR', null, CONTINUES_EARLIER]]);
    const w = docWords(d);
    const v = docTab(d, 'SHVII')!.start;
    expect(w.info[v]).toMatchObject({ book: 'num', chapter: 28, verse: 9 });
  });

  it('gv/1c: Mishpatim + Shabbat Shekalim: the Maftir EXO30:11 runs under "(Reading continues with a later verse:)"', () => {
    const o = withMaftir('Mishpatim', 'Shabbat', 'Shabbat Shekalim');
    const d = readingDoc(docParts(o, {}, null), db, tabParts(o));
    expect(d.runs.at(-1)).toMatchObject({ tab: 'MAFTIR', heading: CONTINUES_LATER, bookHead: null });
  });

  it('b4/1a: Esther runs on from Ch. 1 into Ch. 2 (one run, no boxes); Eichah\'s folded repeat is a run of its own', () => {
    const est = reading('Megillat Esther').options[0];
    const d = readingDoc(docParts(est, {}, null), db, tabParts(est));
    expect(d.runs).toHaveLength(1);
    expect(d.tabs.every((t) => t.box === null)).toBe(true);
    const lam = reading('Megillat Eichah (Lamentations)').options[0];
    const e = readingDoc(docParts(lam, {}, null), db, tabParts(lam));
    const ch5 = docTab(e, 'R1.5')!;
    expect(e.runs.map((r) => r.heading)).toEqual([null, CONTINUES_EARLIER]);
    expect(e.runs[1]).toMatchObject({ from: ch5.start + ch5.nMain, again: true });
    // the repeat's words keep the tab's own keys (nMain + i), as the staff and Play take them
    expect(toLocal(e, `${ch5.start + ch5.nMain}.0`)).toMatchObject({ tab: 'R1.5', key: `${ch5.nMain}.0` });
  });

  it('unticked tabs are left out ("Hide sections by unchecking", OBSERVED batch 4); the opened one stays in', () => {
    expect(docParts(bre, { LEVI: false, SHLISHI: false }, null).map((p) => p.key)).toEqual(['KOHEN', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
    expect(docParts(bre, { LEVI: false, SHLISHI: false }, 'LEVI').map((p) => p.key)).toEqual(['KOHEN', 'LEVI', 'REVII', 'CHAMISHI', 'SHISHI', 'SHVII', 'MAFTIR']);
  });
});

describe('selection and Play across tabs', () => {
  const d = readingDoc(docParts(bre, {}, null), db, tabParts(bre));
  const w = docWords(d);
  const lastLevi = w.order.filter((k) => toLocal(d, k)!.tab === 'LEVI').at(-1)!;
  it('the arrow steps from Sheini\'s last word into Shlishi\'s first (b4/4b: stepping crosses tabs), and back', () => {
    const next = arrowSel({ anchor: lastLevi, focus: lastLevi }, w.order, true, false)!;
    expect(toLocal(d, next.anchor)).toMatchObject({ tab: 'SHLISHI', key: '0.0' });
    expect(arrowSel(next, w.order, false, false)!.anchor).toBe(lastLevi);
    // clamped at the document's ends
    expect(arrowSel({ anchor: w.order[0], focus: w.order[0] }, w.order, false, false)!.anchor).toBe(w.order[0]);
  });

  it('a span inside one tab is exactly the old tab-local span, for every request (the byte gates\' path)', () => {
    const t = docTab(d, 'SHLISHI')!;
    const local = tabGroups(d.rows.slice(t.start, t.end), 'gen');
    const reqs: PlayRequest[] = [{ kind: 'play' }, ...(['repeat', 'aliyah', 'verse', 'group', 'word'] as const).map((mode) => ({ kind: 'mode' as const, mode }))];
    for (const [a, f] of [['3.2', '3.2'], ['0.0', '5.4'], ['7.1', '2.0']]) {
      const docSel: RangeSel = { anchor: toDoc(d, 'SHLISHI', a)!, focus: toDoc(d, 'SHLISHI', f)! };
      for (const req of reqs) {
        const got = localSpan(d, playSpan(req, docSel, w.groups, 0), 'SHLISHI');
        expect(got, `${a}-${f} ${JSON.stringify(req)}`).toEqual({ tab: 'SHLISHI', span: playSpan(req, { anchor: a, focus: f }, local, 0) });
      }
    }
  });

  it('a range from Sheini\'s last word into Shlishi plays from Sheini on into Shlishi (the end carries its tab)', () => {
    const toShl = toDoc(d, 'SHLISHI', '0.1')!;
    const sp = localSpan(d, playSpan({ kind: 'play' }, { anchor: lastLevi, focus: toShl }, w.groups, 0), 'LEVI')!;
    expect(sp.tab).toBe('LEVI');
    expect(sp.span.end).toEqual({ verse: 0, word: 1, tab: 'SHLISHI' });
    const rc = readerChant(db, bre, sp.tab, {}, sp.span, commonMelody(), DEFAULT_PREFS);
    if ('error' in rc) throw new Error(rc.error);
    const shl = rc.playing.findIndex((p) => p.key === 'SHLISHI');
    const first = rc.chant.marks.get(rc.chant.first)!, last = rc.chant.marks.get(rc.chant.last)!;
    expect([first.part, last.part, last.verse, last.word]).toEqual([rc.from, shl, 0, 1]);
  });
});

describe('ReadingView: the whole reading as one document', () => {
  const prefs: Prefs = { ...DEFAULT_PREFS, showEnglish: false };
  /** each test's containers, unmounted and removed after it: a whole reading's DOM is large (the suite's peak memory) */
  const mounted: HTMLElement[] = [];
  const mount = () => { const el = document.createElement('div'); document.body.append(el); mounted.push(el); return el; };
  afterEach(() => { for (const el of mounted.splice(0)) { render(null, el); el.remove(); } });
  /** only `keys` ticked (the others unticked): a test that needs no whole reading draws none (happy-dom: ~300 MB a reading) */
  const only = (option: SedrotOption, keys: string[]) => Object.fromEntries(tabParts(option).map((t) => [t.key, keys.includes(t.key)]));
  const draw = async (r: SedrotReading, option: SedrotOption, partKey: string, p: Prefs = prefs, onSelect: (w: WordInfo) => void = () => {}, ticked: Record<string, boolean> = {}) => {
    const el = mount();
    const parts = docParts(option, ticked, null);
    const part = parts.find((t) => t.key === partKey)!;
    await act(() => { render(h(ReadingView, { db, reading: r, option, part, parts, prefs: p, selected: null, onSelect, sung: null }), el); });
    return el;
  };

  it("B'reisheet from Sheini: every tab drawn; Shlishi's boxed שלישי sits just before 2:20's first word, on the line 2:19 ends (b4/1c)", async () => {
    const el = await draw(reading("B'reisheet"), bre, 'LEVI');
    const d = readingDoc(docParts(bre, {}, null), db);
    // positive control: a tab drawn alone (the one-tab mode) holds as many words as the document draws for it. Two
    // tabs, a middle one and the repeated Maftir, not all eight: each drawing costs memory (the suite's peak, tt-8hr)
    const inDoc = (key: string) => {
      const i = d.tabs.findIndex((t) => t.key === key);
      return [...el.querySelectorAll('.hebrew .w')].filter((w) => d.tabOf[Number(w.getAttribute('data-key')!.split('.')[0])] === i).length;
    };
    for (const key of ['SHLISHI', 'MAFTIR']) {
      const one = mount();
      await act(() => { render(h(ReadingView, { db, reading: reading("B'reisheet"), option: bre, part: tabParts(bre).find((t) => t.key === key)!, prefs, selected: null, onSelect: () => {}, sung: null }), one); });
      const alone = one.querySelectorAll('.hebrew .w').length;
      expect(alone, key).toBeGreaterThan(30);
      expect(inDoc(key), key).toBe(alone);
      render(null, one);
    }
    expect(el.querySelectorAll('.hebrew .w').length).toBeGreaterThan(1500);
    const box = [...el.querySelectorAll<HTMLElement>('.section-box')];
    expect(box.every((b) => b.textContent === '')).toBe(true); // drawn by CSS: never in a copy of the text
    expect(box.map((b) => b.dataset.box)).toEqual(['שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'מפטיר']);
    const cell = box[1].closest('.cell')!;
    const s = docTab(d, 'SHLISHI')!.start;
    expect(cell.getAttribute('data-tab-start')).toBe('SHLISHI');
    expect(cell.querySelector('.w')!.getAttribute('data-key')).toBe(`${s}.0`);
    // the same line also holds 2:19's last words (lines run on across the tab end)
    const keys = [...cell.closest('.line')!.querySelectorAll('.w')].map((x) => Number(x.getAttribute('data-key')!.split('.')[0]));
    expect(keys).toContain(s - 1);
    // the Maftir's heading is the scroll target of its tab
    const heads = [...el.querySelectorAll<HTMLElement>('.continues')];
    expect(heads.map((x) => [x.dataset.text, x.getAttribute('data-tab-start')])).toEqual([[CONTINUES_EARLIER, 'MAFTIR']]);
    // drawn by CSS: a copy of the text never holds a heading (a STaM copy is letters and spaces only, m6-part2-e2e)
    expect(heads.map((x) => x.textContent)).toEqual(['']);
  });

  it('the memoised lines draw a moved selection: the box leaves the old word and reaches the new one (and the phrase)', async () => {
    const el = mount();
    const parts = docParts(bre, only(bre, ['LEVI', 'SHVII']), null); // two tabs, apart: the selection moves across tabs
    const d = readingDoc(parts, db);
    const a = `${docTab(d, 'LEVI')!.start}.1`, b = `${docTab(d, 'SHVII')!.start}.2`;
    const props = { db, reading: reading("B'reisheet"), option: bre, part: parts[1], parts, prefs, onSelect: () => {}, sung: null };
    const sel = (key: string) => ({ key, ref: '', trope: null, beforePesik: false });
    await act(() => { render(h(ReadingView, { ...props, selected: sel(a) }), el); });
    expect(el.querySelector(`.w[data-key="${a}"]`)!.classList.contains('sel')).toBe(true);
    await act(() => { render(h(ReadingView, { ...props, selected: sel(b) }), el); });
    expect(el.querySelector(`.w[data-key="${a}"]`)!.classList.contains('sel')).toBe(false);
    expect(el.querySelector(`.w[data-key="${b}"]`)!.classList.contains('sel')).toBe(true);
    expect(el.querySelectorAll('.w.sel').length).toBe(1);
    await act(() => { render(h(ReadingView, { ...props, selected: sel(b), range: new Set([b, `${docTab(d, 'SHVII')!.start}.3`]) }), el); });
    expect(el.querySelectorAll('.w.in-range').length).toBe(2);
  });

  it('gv/2c: "[Numbers]" heads Mikeitz\'s Sh\'vi\'i; a click there reports NUM 28:9 with its document key', async () => {
    const o = withMaftir('Mikeitz', 'Shabbat Mikeitz+Rosh Chodesh', 'Chanukah Day 6');
    const got: WordInfo[] = [];
    const tick = only(o, ['SHISHI', 'SHVII']); // Genesis, then Numbers
    const el = await draw(reading('Mikeitz'), o, 'SHVII', prefs, (w) => got.push(w), tick);
    const head = el.querySelector<HTMLElement>('.continues.book-head')!;
    expect([head.querySelector<HTMLElement>('.book')!.dataset.text, head.textContent, head.getAttribute('data-tab-start')]).toEqual(['[Numbers]', '', 'SHVII']);
    const d = readingDoc(docParts(o, tick, null), db);
    const s = docTab(d, 'SHVII')!.start;
    await act(() => { el.querySelector<HTMLElement>(`.w[data-key="${s}.0"]`)!.click(); });
    expect(got.map((w) => [w.key, w.ref])).toEqual([[`${s}.0`, 'NUM 28:9']]);
    // the tab's own book line above the text: Genesis on Shishi reads "[Genesis ]" (b5 yhk, a Genesis-only quirk)
    const shishi = await draw(reading('Mikeitz'), o, 'SHISHI', prefs, () => {}, tick);
    expect(shishi.querySelector('.book-row .book')!.textContent).toBe('[Genesis ]');
  });
  it('tt-39v, b25/3a-banner.png: a section note opening the reading shares the book line, note first: "(Sing first & last verses …)  [Isaiah]"', async () => {
    const r = reading("D'varim");
    const o = r.options.find((x) => x.type === 'Haftarah' && x.name === 'Haftarah - Eichah Melody')!;
    const el = await draw(r, o, 'R1');
    const row = el.querySelector<HTMLElement>('.book-row')!;
    // one line: the note, then the book, both in .book-row (drawn by CSS, so a copy of the text holds neither)
    expect([...row.children].map((c) => [c.className, (c as HTMLElement).dataset.text ?? c.textContent])).toEqual([
      ['book-note', '(Sing first & last verses using standard Haftarah melody, rest of verses using Eichah melody.)'],
      ['book', '[Isaiah]'],
    ]);
    expect(row.querySelector('.book-note')!.textContent).toBe('');
    // and no second copy of it above the text
    expect(el.querySelectorAll('.hebrew .continues').length).toBe(0);
  });
  it('b5 yhk (door msg 50921): "[Genesis ]" has a space before the bracket; "[Exodus]", "[Isaiah]", "[Joshua]" none', () => {
    expect(['gen', 'exo', 'isa', 'jos', 'num'].map(bookHeading)).toEqual(['[Genesis ]', '[Exodus]', '[Isaiah]', '[Joshua]', '[Numbers]']);
  });

  it('b4/4b: the RC haftarah\'s English: Section 2 opens with "18: …" (not "(66)18:") after a heading', async () => {
    const r = catalog.find((x) => x.options.some((o) => o.type === 'Haftarah' && o.name === 'Shabbat Rosh Chodesh'))!;
    const o = r.options.find((x) => x.type === 'Haftarah' && x.name === 'Shabbat Rosh Chodesh')!;
    const el = await draw(r, o, 'R1', { ...DEFAULT_PREFS, showEnglish: true });
    // the flow layout's English rows come from the drawn lines (happy-dom: every word at top 0, one row)
    const labels = [...el.querySelectorAll('.english .evn')].map((x) => x.textContent);
    expect(labels[0]).toBe('(66)1:');
    // 66:18's English-only row opens Section 2's 66:23 (the last "18:"; the first is Section 1's own 66:18)
    expect(labels).not.toContain('(66)18:');
    expect(labels.slice(labels.lastIndexOf('18:'))).toEqual(['18:', '23:']);
    expect(el.querySelectorAll('.continues').length).toBe(1);
    expect(el.querySelector<HTMLElement>('.continues')!.dataset.text).toBe(CONTINUES_EARLIER);
  });
});
