// @vitest-environment happy-dom
// Reference b63 C, item 19 (tt-handoff/shots/b63/README.txt, SHA256SUMS verified): Tefillah Trainer 2.1 in DEMO mode (the
// start dialog's Demo button; no activation, no serial), the Demo list's Weekday Ashrei. Text and status only: 2.1 has NO
// status bar; the nearest thing is the "Source" box (bottom left), which shows the verse of the selected word.
//   b63-19-ashrei-opened-full.png  as opened: w1 of Ps 84:5 selected (its first syllable, "Ash-" on the staff), Source
//                                  PSA84:5; the first five lines and their English lines; the motif symbols
//   b63-19-ashrei-145_1-w1.png     click on תְּהִלָּה (Ps 145:1 w1): Source PSA145:1; the staff's "lah" selected; the
//                                  English line "A Praise Psalm by David." lit
//   b63-19-ashrei-midline.png      click on אֱלוֹהַי (145:1, mid-line): Source PSA145:1; "hai" selected; the English line
//                                  "I will extol You, my God, the King;" highlighted too
//   b63-19-ashrei-lastword.png     click on the last word הַלְלוּיָהּ: Source PSA115:18; "lu" selected; "HaleluYah." lit
// (b63-19-ashrei-scrolled-end.png is the end before the click.) A click selects the clicked syllable's note, not the word.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import fs from 'node:fs';
import path from 'node:path';
import { parseServices } from '../../src/core/prayers/catalog';
import { parsePrayer } from '../../src/core/prayers/parse';
import { PrayerView, type PrayerApi } from '../../src/ui/prayers/PrayerView';
import { serviceItems } from '../../src/ui/prayers/picker';
import { DEFAULT_PREFS } from '../../src/ui/store';
import { readData, dataDir } from '../helpers/data';

const services = parseServices(readData('services.json'));
const names = fs.readdirSync(path.join(dataDir, 'prayers'));
const prayerFile = (f: string) => names.find((n) => n.toLowerCase() === f.toLowerCase())!;
const load = { services: async () => services, prayer: async (f: string) => parsePrayer(readData(`prayers/${prayerFile(f)}`)) };
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
if (!(document as { fonts?: unknown }).fonts) Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } });
const flush = async () => { for (let k = 0; k < 5; k++) await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };

const DEMO = '00-0-TfTrDemo-NusachAshk.svc';
let root: HTMLElement;
async function mountAshrei() {
  root = document.createElement('div');
  document.body.append(root);
  const demo = services.find((s) => s.file === DEMO)!;
  const ashrei = serviceItems(demo).find((x) => x.item.display === 'Ashrei')!.item;
  const api: { current: PrayerApi | null } = { current: null };
  await act(() => {
    render(h(PrayerView, {
      pick: { service: DEMO, item: ashrei.idx }, onPick: () => {}, play: 'idle', settings: DEFAULT_PREFS, setSettings: () => {},
      prefs: () => DEFAULT_PREFS, startChant: () => {}, stopChant: () => {}, setSungHandler: () => {}, setEndedHandler: () => {},
      error: () => {}, api, onClose: () => {}, load,
    }), root);
  });
  await flush();
}
afterEach(() => { render(null, root); root.remove(); });

const SYMBOLS = /[◀●←∪■]|\|\|/g;
/** letters, maqaf and punctuation: the points are below what the shot resolves reliably */
const letters = (s: string) => s.replace(SYMBOLS, '').replace(/[֑-ׇ]/g, '').replace(/\s+/g, ' ').trim();
const source = () => root.querySelector('.tf-source p')?.textContent;
const lit = () => [...root.querySelectorAll('.tf-syl.hi')].map((s) => `${s.closest('.tf-w')!.getAttribute('data-key')}.${s.getAttribute('data-syl')}`);
const engLit = () => [...root.querySelectorAll('.tf-eng .hi')].map((s) => s.textContent);
const click = async (key: string, syl: number) => {
  const s = root.querySelector(`.tf-w[data-key="${key}"] .tf-syl[data-syl="${syl}"]`) as HTMLElement;
  await act(() => s.click());
};
const sylText = (key: string, syl: number) => root.querySelector(`.tf-w[data-key="${key}"] .tf-syl[data-syl="${syl}"]`)!.textContent!;

describe('b63 19: Tefillah Trainer 2.1 Demo, Weekday Ashrei (text and the Source box)', () => {
  it('as opened (b63-19-ashrei-opened-full.png): the first five lines, their English, the motif symbols; w1\'s first syllable selected; Source PSA84:5', async () => {
    await mountAshrei();
    const rows = [...root.querySelectorAll('.tf-row')].slice(0, 5);
    expect(rows.map((r) => letters(r.querySelector('.tf-heb')!.textContent!))).toEqual([
      'אשרי יושבי ביתך,', 'עוד יהללוך סלה.', 'אשרי העם שככה לו,', 'אשרי העם שיהוה אלהיו.', 'תהלה לדוד,',
    ]);
    expect(rows.map((r) => r.querySelector('.tf-eng')!.textContent)).toEqual([
      'Fortunate are the dwellers of Your House,', 'they who will continue to praise You forever.', 'Fortunate is the people that has it so;',
      'fortunate is the people, that the LORD is its God.', 'A Praise Psalm by David.',
    ]);
    // the motif symbols over the words, as the shot has them (teal triangle, dot, arrow, double bar, breve, square)
    expect(rows.map((r) => (r.querySelector('.tf-heb')!.textContent!.match(SYMBOLS) ?? []).join(' '))).toEqual(['◀', '●', '← ||', '∪ ■', '']);
    expect(lit()).toEqual(['0.0.0']); // "Ash-": the first syllable, not the word
    // the staff's "Ash-" (our syllable אַשְׁ); 2.1's text box is narrower (the aleph): the box's extent is not gated
    expect(letters(sylText('0.0', 0))).toBe('אש');
    expect(source()).toBe('PSA84:5');
    expect(engLit()).toEqual(['Fortunate are the dwellers of Your House,']);
  });
  it('a click on Ps 145:1 w1 (b63-19-ashrei-145_1-w1.png): Source PSA145:1; its "lah" syllable selected, not the word', async () => {
    await mountAshrei();
    expect(letters(root.querySelector('.tf-w[data-key="2.0"]')!.textContent!)).toBe('תהלה');
    await click('2.0', 2);
    expect(letters(sylText('2.0', 2))).toBe('לה');
    expect(lit()).toEqual(['2.0.2']);
    expect(source()).toBe('PSA145:1');
    expect(engLit()).toEqual(['A Praise Psalm by David.']);
  });
  it('a click mid-line on אֱלוֹהַי (b63-19-ashrei-midline.png): Source PSA145:1; "hai" selected; its English line lit', async () => {
    await mountAshrei();
    expect(letters(root.querySelector('.tf-w[data-key="2.3"]')!.textContent!)).toBe('אלוהי');
    await click('2.3', 2);
    expect(letters(sylText('2.3', 2))).toBe('הי');
    expect(lit()).toEqual(['2.3.2']);
    expect(source()).toBe('PSA145:1');
    expect(engLit()).toEqual(['I will extol You, my God, the King;']);
  });
  it('a click on the last word הַלְלוּיָהּ (b63-19-ashrei-lastword.png): Source PSA115:18; "lu" selected; "HaleluYah." lit', async () => {
    await mountAshrei();
    const words = [...root.querySelectorAll('.tf-w')];
    const last = words[words.length - 1].getAttribute('data-key')!;
    expect(letters(words[words.length - 1].textContent!)).toBe('הללויה.');
    await click(last, 2);
    expect(letters(sylText(last, 2))).toBe('לו');
    expect(lit()).toEqual([`${last}.2`]);
    expect(source()).toBe('PSA115:18');
    expect(engLit()).toEqual(['HaleluYah.']);
  });
  it('red: the Source box follows the selection (a click back on w1 gives PSA84:5 again; another verse\'s word, its own verse)', async () => {
    await mountAshrei();
    await click('2.3', 2);
    expect(source()).toBe('PSA145:1');
    await click('3.0', 0);
    expect(source()).toBe('PSA145:2');
    await click('0.0', 0);
    expect(source()).toBe('PSA84:5');
  });
  it('R-TUTOR-NO-STATUS\'s like: the prayer window has no status bar (2.1 has none)', async () => {
    await mountAshrei();
    expect(root.querySelector('.status-bar, .statusbar, [role="status"]')).toBeNull();
  });
});
