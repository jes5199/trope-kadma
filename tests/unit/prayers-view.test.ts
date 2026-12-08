// @vitest-environment happy-dom
// Prayers mode's window (tt-co6, src/ui/prayers/PrayerView.tsx) against shots/tef21: the prayer-list drop-down stays on
// "<Select a prayer list>", a service fills the prayer list, a prayer shows with its title and the first syllable
// highlighted, Play hands the reader's player the prayer's chant and the highlight follows the sung syllable.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseServices } from '../../src/core/prayers/catalog';
import { parsePrayer } from '../../src/core/prayers/parse';
import { PrayerView, type PrayerApi } from '../../src/ui/prayers/PrayerView';
import { prayerPlay } from '../../src/ui/prayers/play';
import { serviceItems, type PrayerPick } from '../../src/ui/prayers/picker';
import { DEFAULT_PREFS, type Prefs } from '../../src/ui/store';
import type { Chant, ChantWord } from '../../src/ui/chant';
import { readData, dataDir } from '../helpers/data';
import { Calendar } from '../../src/ui/Calendar';
import type { DayTarget } from '../../src/core/calendar/month';
import { gregorianToAbs } from '../../src/core/calendar/hebrew';
import fs from 'node:fs';
import path from 'node:path';

const services = parseServices(readData('services.json'));
const names = fs.readdirSync(path.join(dataDir, 'prayers'));
const prayerFile = (f: string) => names.find((n) => n.toLowerCase() === f.toLowerCase())!;
const load = { services: async () => services, prayer: async (f: string) => parsePrayer(readData(`prayers/${prayerFile(f)}`)) };

// The music pane is the reader's Staff: it measures with ResizeObserver and waits for document.fonts (not in happy-dom)
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
if (!(document as { fonts?: unknown }).fonts) Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } });

let root: HTMLElement;
const flush = async () => { for (let k = 0; k < 5; k++) await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
type Mounted = { picks: PrayerPick[]; started: Chant[]; sung: { f: ((w: ChantWord | null, m: number | null) => void) | null };
  ended: { f: (() => void) | null }; api: { current: PrayerApi | null }; settings: Prefs };
async function mount(pick: PrayerPick, settings: Prefs = DEFAULT_PREFS): Promise<Mounted> {
  root = document.createElement('div');
  document.body.append(root);
  const m: Mounted = { picks: [], started: [], sung: { f: null }, ended: { f: null }, api: { current: null }, settings };
  await act(() => {
    render(h(PrayerView, {
      pick, onPick: (x) => m.picks.push(x), play: 'idle', settings, setSettings: (f) => { m.settings = f(m.settings); },
      prefs: () => DEFAULT_PREFS, startChant: (c) => m.started.push(c), stopChant: () => {}, setSungHandler: (f) => { m.sung.f = f; }, setEndedHandler: (f) => { m.ended.f = f; },
      error: () => {}, api: m.api, onClose: () => {}, load,
    }), root);
  });
  await flush();
  return m;
}
afterEach(() => { render(null, root); root.remove(); });

const DEMO = '00-0-TfTrDemo-NusachAshk.svc';
const demo = services.find((s) => s.file === DEMO)!;
const item = (name: string) => serviceItems(demo).find((x) => x.item.display === name)!.item;

describe('PrayerView (shots/tef21)', () => {
  it('a fresh start: the prompt, an empty list, the five Prayer options at their defaults (main-default.png)', async () => {
    await mount({ service: '', item: -1 });
    const sel = root.querySelector('.tf-service') as HTMLSelectElement;
    expect(sel.value).toBe('');
    expect(sel.options[0].textContent).toBe('<Select a prayer list>');
    expect(sel.options).toHaveLength(1 + 8); // Traditional Nusach Ashkenaz (Orthodox), 2014 data
    expect(root.querySelectorAll('.tf-item')).toHaveLength(0);
    const opts = [...root.querySelectorAll('.tf-options select')].map((s) => (s as HTMLSelectElement).value);
    expect(opts).toEqual(["Hear Reader's and Congregant's parts", 'No', "Summer: Pesach Day 1 - Sh'mini Atzeret", 'With minyan (10 or more)', 'Male']);
    const tr = [...root.querySelectorAll('.tf-transport select')].map((s) => (s as HTMLSelectElement).value);
    expect(tr).toEqual(['Baritone', '+0 tones', 'Sephardi']);
  });
  it('choosing a service picks its first prayer; the drop-down goes back to the prompt', async () => {
    const m = await mount({ service: '', item: -1 });
    const sel = root.querySelector('.tf-service') as HTMLSelectElement;
    const svc = services.find((s) => s.file === '0111a_Weekday Evening_East European_Orth Ashkenaz.svc')!;
    await act(() => { sel.value = svc.file; sel.dispatchEvent(new Event('change')); });
    expect(m.picks.at(-1)).toEqual({ service: svc.file, item: serviceItems(svc)[0].item.idx });
    expect(sel.value).toBe('');
  });
  it('a prayer: the list with its sections, the title, About and Source, the first syllable highlighted', async () => {
    const ashrei = item('Ashrei');
    await mount({ service: DEMO, item: ashrei.idx });
    expect([...root.querySelectorAll('.tf-sec-head')].map((x) => x.textContent!.replace(/[−+]/, '').trim())).toEqual(['Weekday', 'Shabbat', 'General']);
    expect(root.querySelector('.tf-item[aria-pressed="true"]')?.textContent).toBe('Ashrei');
    expect(root.querySelector('.tf-title-eng')?.textContent).toBe('Ashrei');
    expect(root.querySelector('.tf-about p')?.textContent).toMatch(/^This Psalm is the main paragraph/);
    expect(root.querySelector('.tf-source p')?.textContent).toBe('PSA84:5');
    expect(root.querySelector('.tf-syl.hi')?.closest('.tf-w')?.getAttribute('data-key')).toBe('0.0');
    expect(root.querySelector('.tf-eng .hi')?.textContent).toBe('Fortunate are the dwellers of Your House,');
  });
  it('Prev / Next move through the list', async () => {
    const m = await mount({ service: DEMO, item: item('Ashrei').idx });
    await act(() => { (root.querySelector('.tf-arrow.down') as HTMLButtonElement).click(); });
    expect(m.picks.at(-1)).toEqual({ service: DEMO, item: serviceItems(demo)[2].item.idx });
  });
  it('Play plays on from the selected word to the end of the prayer (b41B, b47 3: Demo Ashrei w1, Instr. off and on), and stops there', async () => {
    const ashrei = item('Ashrei');
    const pr = parsePrayer(readData(`prayers/${prayerFile(ashrei.prayer)}`));
    const m = await mount({ service: DEMO, item: ashrei.idx });
    await act(() => m.api.current!.play()); // the first word when a prayer opens
    expect(m.started).toHaveLength(1);
    const whole = prayerPlay(pr, DEFAULT_PREFS);
    if ('error' in whole) throw new Error(whole.error);
    expect(m.started[0].text).toBe(whole.chant.text);
    const word = prayerPlay(pr, DEFAULT_PREFS, { word: { verse: 0, word: 0 } });
    if ('error' in word) throw new Error(word.error);
    expect(m.started[0].text).not.toBe(word.chant.text); // not the word alone (tef21 play-selected-word-vhu.txt)
    // from a later word: that word to the end (the start mid-prayer as Play svc's, UNVERIFIED)
    const syl = root.querySelector('.tf-w[data-key="1.0"] .tf-syl') as HTMLElement;
    await act(() => syl.click());
    await act(() => m.api.current!.play());
    const later = prayerPlay(pr, DEFAULT_PREFS, { from: { verse: 1, word: 0 } });
    if ('error' in later) throw new Error(later.error);
    expect(m.started[1].text).toBe(later.chant.text);
    // at its end Play does not go on to the next prayer (that is Play svc)
    await act(() => m.ended.f!());
    expect(m.picks).toEqual([]);
  });
  it('Play svc hands the player the whole prayer; the sung syllable lights; at its end the next prayer is picked', async () => {
    const ashrei = item('Ashrei');
    const m = await mount({ service: DEMO, item: ashrei.idx });
    await act(() => (root.querySelector('.tf-tbtn.playsvc') as HTMLButtonElement).click());
    expect(m.started).toHaveLength(1);
    const want = prayerPlay(parsePrayer(readData(`prayers/${prayerFile(ashrei.prayer)}`)), DEFAULT_PREFS);
    if ('error' in want) throw new Error(want.error);
    expect(m.started[0].text).toBe(want.chant.text);
    const [mark, s] = [...want.syl].find(([, k]) => !k.startsWith('0.0.'))!;
    await act(() => m.sung.f!(m.started[0].marks.get(mark)!, mark));
    const [v, w, sy] = s.split('.');
    const lit = root.querySelector('.tf-syl.hi')!;
    expect(lit.closest('.tf-w')?.getAttribute('data-key')).toBe(`${v}.${w}`);
    expect(lit.getAttribute('data-syl')).toBe(sy);
    await act(() => m.ended.f!());
    expect(m.picks.at(-1)).toEqual({ service: DEMO, item: serviceItems(demo)[2].item.idx }); // Weekday Ashrei → Shabbat Avot
  });
  it('a stopped Play svc does not carry on: after Stop, or after a word played on its own, its end picks nothing', async () => {
    const m = await mount({ service: DEMO, item: item('Ashrei').idx });
    const svcBtn = () => root.querySelector('.tf-tbtn.playsvc') as HTMLButtonElement;
    await act(() => svcBtn().click());
    await act(() => m.api.current!.stop()); // F2 / Space in prayers mode (App routes them here)
    await act(() => m.ended.f!());
    expect(m.picks).toEqual([]);
    await act(() => svcBtn().click());
    const w = root.querySelector('.tf-w[data-key="1.0"]')!; // Play svc, then a double-clicked word (no Stop)
    await act(() => { w.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
    expect(m.started).toHaveLength(3);
    await act(() => m.ended.f!());
    expect(m.picks).toEqual([]);
    await act(() => svcBtn().click()); // …and Play after Play svc
    await act(() => m.api.current!.play());
    await act(() => m.ended.f!());
    expect(m.picks).toEqual([]);
  });
  it('the player\'s buffering and blocked states show in prayers mode (the reader\'s toolbar is hidden)', async () => {
    root = document.createElement('div');
    document.body.append(root);
    let cont = 0;
    const base = { pick: { service: DEMO, item: item('Ashrei').idx }, onPick: () => {}, settings: DEFAULT_PREFS, setSettings: () => {},
      prefs: () => DEFAULT_PREFS, startChant: () => {}, stopChant: () => {}, setSungHandler: () => {}, error: () => {},
      api: { current: null }, onClose: () => {}, load, onContinue: () => { cont++; } };
    await act(() => { render(h(PrayerView, { ...base, play: 'playing', buffering: 42, audioBlocked: false }), root); });
    await flush();
    expect(root.querySelector('.buffering-ind')?.textContent).toMatch(/42%/);
    await act(() => { render(h(PrayerView, { ...base, play: 'playing', buffering: 42, audioBlocked: true }), root); });
    (root.querySelector('.tf-tbtn.continue') as HTMLButtonElement).click();
    expect(cont).toBe(1);
  });
  it('the Preferences tab: Show translation off hides the English', async () => {
    const m = await mount({ service: DEMO, item: item('Ashrei').idx });
    const tab = [...root.querySelectorAll('.tf-tab')].find((b) => b.textContent === 'Preferences') as HTMLButtonElement;
    await act(() => tab.click());
    const box = [...root.querySelectorAll('.tf-prefs label')].find((l) => /Show translation/.test(l.textContent!))!.querySelector('input')!;
    await act(() => box.click());
    expect(m.settings.tefillah.showTranslation).toBe(false);
  });
});

describe('the Calendar in prayers mode: view-only as 2.1, with a port-only "Use this day"', () => {
  const WED = gregorianToAbs({ y: 2026, m: 12, d: 2 }); // a weekday with no reading
  const cal = async (anyDay?: { label: string; title?: string }) => {
    root = document.createElement('div');
    document.body.append(root);
    const opened: DayTarget[] = [];
    await act(() => {
      render(h(Calendar, { start: WED, today: WED, locale: 'diaspora', onLocale: () => {}, onOpen: (t: DayTarget) => { opened.push(t); }, onClose: () => {}, anyDay }), root);
    });
    const btn = root.querySelector('.cal-act') as HTMLButtonElement;
    return { opened, btn };
  };
  it("the reader's Calendar cannot open a day with no reading", async () => {
    const { btn } = await cal();
    expect(btn.textContent).toBe('Open reading');
    expect(btn.disabled).toBe(true);
  });
  // b6 rpr/calendar (reference msg 50991): 2.1's Calendar is VIEW-ONLY: a click or double-click on a day only selects it and
  // the Prayer options are unchanged after Close. Ours keeps a port-only button that sets them, nothing else does.
  it('prayers mode: a double-click or Enter on a day changes nothing (view-only, as 2.1)', async () => {
    const { opened } = await cal({ label: 'Use this day (port only)' });
    const cell = root.querySelector(`#cal-d${WED}`) as HTMLElement;
    await act(() => { cell.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
    const grid = root.querySelector('.cal-grid') as HTMLElement;
    await act(() => { grid.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); });
    expect(opened).toEqual([]);
  });
  it("prayers mode: the port-only button sets a plain weekday (any day, not only a reading's)", async () => {
    const { opened, btn } = await cal({ label: 'Use this day (port only)' });
    expect(btn.textContent).toBe('Use this day (port only)');
    expect(btn.disabled).toBe(false);
    await act(() => btn.click());
    expect(opened).toEqual([{ reading: '', rowAbs: WED, day: WED }]);
  });
  it("control: the reader's Calendar still opens on a double-click", async () => {
    const { opened } = await cal();
    const sat = gregorianToAbs({ y: 2026, m: 12, d: 5 });
    await act(() => { (root.querySelector(`#cal-d${sat}`) as HTMLElement).dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
    expect(opened.length).toBe(1);
  });
  it('PrayerView passes it, marked as ours; a double-click leaves the Prayer options alone', async () => {
    const m = await mount({ service: DEMO, item: item('Ashrei').idx });
    const b = [...root.querySelectorAll('.tf-corner button')].find((x) => x.textContent === 'Calendar') as HTMLButtonElement;
    await act(() => b.click());
    const btn = root.querySelector('.cal-act') as HTMLButtonElement;
    expect(btn.textContent).toBe('Use this day (port only)');
    expect(btn.title).toMatch(/not in Tefillah Trainer 2[.]1/i);
    const before = m.settings;
    const cell = root.querySelector('.cal-cell') as HTMLElement;
    await act(() => { cell.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
    expect(m.settings).toBe(before);
    expect(root.querySelector('.cal-act')).not.toBeNull(); // still open
  });
});

// b6 rpr/motifs (reference msg 50991): the Motifs tab's mode name is the motif file's Description split at "|" into two lines
// ("Weekday Amidah Mode" / "(Pentatonic - Amidah L'Chol)"); a prayer with no motif file (Ein Keiloheinu, Kaddish
// Yatom) shows a blank name and no message.
describe('the Motifs tab (b6 rpr/motifs)', () => {
  const motifsTab = async () => {
    const t = [...root.querySelectorAll('.tf-nav .tf-tab')].find((b) => b.textContent === 'Motifs') as HTMLButtonElement;
    await act(() => t.click());
    await flush();
  };
  const nameLines = () => [...root.querySelectorAll('.tf-motif-name > span')].map((x) => x.textContent);
  it.each([
    ['Avot (Patriarchs)', ['Weekday Amidah Mode', "(Pentatonic - Amidah L'Chol)"]],
    ['Ashrei', ['Weekday Minor Mode', '(Study Mode Minor)']],
  ])('%s: the mode name in two lines', async (name, lines) => {
    await mount({ service: DEMO, item: item(name).idx });
    await motifsTab();
    expect(nameLines()).toEqual(lines);
  });
  it.each(['Ein Keiloheinu', "Kaddish Yatom (Mourner's Kaddish)"])('%s: no motif file, a blank name and no message', async (name) => {
    await mount({ service: DEMO, item: item(name).idx });
    await motifsTab();
    expect(root.querySelector('.tf-motif-name')?.textContent).toBe('');
    expect(root.querySelectorAll('.tf-motifs .tf-msg')).toHaveLength(0);
  });
});

// b6 rpr/print (reference msg 50991): the Printing tab's "Print Hebrew font size" 18 and "Print translation font size" 9;
// Print Hebrew (print-hebrew-weekday-avot-p1.png): the title with the English left and the Hebrew right, a rule under
// it; a conditional verse's instruction printed in the verse's colour (red "Recite between Rosh Hashanah and Yom Kippur:").
describe('Printing (b6 rpr/print)', () => {
  it('the font sizes default to 18 and 9', async () => {
    await mount({ service: DEMO, item: item('Avot (Patriarchs)').idx });
    const tab = [...root.querySelectorAll('.tf-tab')].find((b) => b.textContent === 'Printing') as HTMLButtonElement;
    await act(() => tab.click());
    const num = (label: RegExp) => ([...root.querySelectorAll('.tf-printing label')].find((l) => label.test(l.textContent!))!.querySelector('input') as HTMLInputElement).value;
    expect([num(/Print Hebrew font size/), num(/Print translation font size/)]).toEqual(['18', '9']);
  });
  it('Print Hebrew: the title in two parts, English then Hebrew; the conditional rubric carries the verse colour', async () => {
    await mount({ service: DEMO, item: item('Avot (Patriarchs)').idx });
    const tab = [...root.querySelectorAll('.tf-tab')].find((b) => b.textContent === 'Printing') as HTMLButtonElement;
    await act(() => tab.click());
    const btn = [...root.querySelectorAll('.tf-printing button')].find((b) => b.textContent === 'Print Hebrew') as HTMLButtonElement;
    await act(() => btn.click());
    const t = root.querySelector('.tf-print-title')!;
    expect([...t.children].map((c) => c.className)).toEqual(['tf-print-eng', 'tf-print-heb']);
    expect(t.querySelector('.tf-print-eng')!.textContent).toBe('Sh\'moneh Esrei: Avot - The Patriarchs');
    const rec = [...root.querySelectorAll('.tf-rubric')].find((r) => /Recite between Rosh Hashanah/.test(r.textContent!))!;
    expect(rec.classList.contains('opt-o')).toBe(true); // printed maroon #a30052, Zochreinu's lines too (b6)
    const bend = [...root.querySelectorAll('.tf-rubric')].find((r) => /Bend the knees/.test(r.textContent!))!;
    expect(bend.classList.contains('opt-o') || bend.classList.contains('opt-no')).toBe(false);
  });
});

// Reference b30 1 (shots/b30/1-specialday-set.png, 1a/1b staff, 1c-kaddish-btwRHYK-scrolled2.png): an option passage (O
// digits) is maroon and the regular text it replaces (NO digits) teal, whatever the special day; the heading over the
// replacement is its verse's Desc, maroon. Colours sampled from 1c: teal #005b5b, maroon #a40052.
describe('b30 1: option passages maroon, the text they replace teal', () => {
  const BTW: Prefs = { ...DEFAULT_PREFS, tefillah: { ...DEFAULT_PREFS.tefillah, specialDay: 'Btw Rosh Hashanah and Yom Kippur' } };
  const cls = (el: Element | undefined) => (el ? ['opt-o', 'opt-no'].filter((c) => el.classList.contains(c)) : null);
  const wordsOf = (v: number) => [...root.querySelectorAll(`.tf-w[data-key^="${v}."]`)];
  const kinds = (els: Element[]) => [...new Set(els.map((w) => cls(w)!.join()))];
  for (const [day, st] of [['Btw Rosh Hashanah and Yom Kippur', BTW], ['No', DEFAULT_PREFS]] as const) {
    it(`Kaddish Yatom, special day ${day}: V10 teal, the heading and V11 maroon, V9 and V12 plain`, async () => {
      await mount({ service: DEMO, item: item("Kaddish Yatom (Mourner's Kaddish)").idx }, st);
      expect(wordsOf(9).length).toBeGreaterThan(0); // positive control: V10 drawn (0-based 9)
      expect(kinds(wordsOf(9))).toEqual(['opt-no']);
      expect(kinds(wordsOf(10))).toEqual(['opt-o']);
      expect(kinds([...wordsOf(8), ...wordsOf(11)])).toEqual(['']);
      const head = [...root.querySelectorAll('.tf-rubric')].find((r) => r.textContent === 'Between Rosh Hashanah and Yom Kippur replace with:');
      expect(cls(head)).toEqual(['opt-o']);
    });
  }
  // b33 4 (4a/4b staff shots, pixel-identical between the two days): the music pane draws Kaddish's empty staves with
  // the lyrics, V10's teal and V11's maroon, one after the other; no error message, no note heads.
  const staffOf = () => [...root.querySelectorAll('.tf-staff .system .lyric')].map((t) => `${t.textContent}${t.classList.contains('rep') ? '/rep' : t.classList.contains('alt') ? '/alt' : ''}`);
  const drawn: string[][] = [];
  for (const [day, st] of [['No', DEFAULT_PREFS], ['Btw Rosh Hashanah and Yom Kippur', BTW]] as const) {
    it(`b33 4: Kaddish Yatom, special day ${day}: an empty staff with the lyrics, V10 teal then V11 maroon`, async () => {
      // happy-dom lays nothing out: give the staff a width, or it draws no system
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return 1300; } });
      try {
        await mount({ service: DEMO, item: item("Kaddish Yatom (Mourner's Kaddish)").idx }, st);
      } finally {
        delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientWidth;
      }
      expect(root.querySelector('.tf-staff .tf-notyet')).toBeNull();
      expect(root.querySelectorAll('.tf-staff .system').length).toBeGreaterThan(0);
      expect(root.querySelectorAll('.tf-staff .system .head, .tf-staff .system ellipse').length).toBe(0);
      const l = staffOf();
      expect(l.slice(0, 3)).toEqual(['Yit', 'ga', 'dal']);
      const sy = l.filter((x) => !/^-(\/|$)/.test(x)); // the syllables, hyphens left out
      const i = sy.indexOf("L'/rep");
      expect(sy.slice(i, i + 13)).toEqual(["L'/rep", 'ei/rep', 'la/rep', 'min/rep', 'kol/rep', 'bir/rep', 'cha/rep', 'ta/rep',
        "v'/rep", 'shi/rep', 'ra/rep', 'ta,/rep', "L'/alt"]);
      expect(l).toContain('-/alt');
      drawn.push(l);
      if (drawn.length === 2) expect(drawn[1]).toEqual(drawn[0]); // the special day changes nothing on the staff
    });
  }
  it('Avot (Shabbat): Zochreinu maroon with special day "Btw Rosh Hashanah and Yom Kippur" too', async () => {
    await mount({ service: DEMO, item: serviceItems(demo).filter((x) => x.item.display === 'Avot (Patriarchs)')[1].item.idx }, BTW);
    expect(wordsOf(2).length).toBeGreaterThan(0);
    expect(kinds(wordsOf(2))).toEqual(['opt-o']);
  });
  it('the colours (prayers.css): maroon #a40052, teal #005b5b', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../../src/ui/prayers/prayers.css'), 'utf8');
    expect(css).toMatch(/\.tf-w\.opt-o, \.tf-rubric\.opt-o \{ color: #a40052; \}/);
    expect(css).toMatch(/\.tf-w\.opt-no, \.tf-rubric\.opt-no \{ color: #005b5b; \}/);
  });
  // tt-uxo: the original's phrase bar is one dark-red line drawn with ClearType: on white, every bar in b10 tef-staff-scroll
  // and b33 4a/4b is the 4-px run (255,252,211) (192,48,5) (130,48,130) (233,252,255), a symmetric subpixel coverage
  // .18 .5 1 1 | 1 1 .5 .18 of #823005 (fully covered G = 48 in both columns, B = 5 in the left one, R = 130 in the right
  // one). #c03005 (b8 6) was the left column alone. The text pane's bar glyph (b33 4a-kaddish-dayNo-text-leela.png:
  // (190,45,5) (136,96,180)) gives the same dark red within a few levels.
  it('the phrase bars (styles.css, prayers.css): dark red #823005 on the staff and in the text', () => {
    const staff = fs.readFileSync(path.resolve(__dirname, '../../src/ui/styles.css'), 'utf8');
    const text = fs.readFileSync(path.resolve(__dirname, '../../src/ui/prayers/prayers.css'), 'utf8');
    expect(staff).toMatch(/\.system \.phrase-bar \{ stroke: #823005;/);
    expect(text).toMatch(/\.tf-bar \{[^}]*background: #823005;/);
  });
});
