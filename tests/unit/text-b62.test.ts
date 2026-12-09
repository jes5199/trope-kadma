// @vitest-environment happy-dom
// Reference b62 C, items 15–16 (tt-handoff/shots/b62/README.txt, SHA256SUMS verified): five tutor pages in the melody as
// opened (fresh launch, baseline prefs): Torah "End of Aliyah Phrases" + Lesson Next (13B), Haftarah "End of Reading
// Phrases" + Next (H13B), and the blessing pages as opened: Torah "Blessing before Torah reading" (T18A, after its
// first-open notice), Haftarah "Blessing before Haftarah reading" (H18A), Esther "Blessing after Megillah reading"
// (Es18B). b62-c-LESSON-page-plain.png, then "Color tropes to show pausal power" ticked (b62-c-LESSON-seepanel.png),
// b62-c-LESSON-page-colours.png; b62-c-LESSON-bottom.png the window's bottom 30 px. Read off the shots:
//   - the right pane's heading "<Tutorial>: <the listed lesson>": on the hidden 13B / H13B pages the listed lesson before
//     them ("Torah Tutorial: End of Aliyah Phrases", "Haftarah Tutorial: End of Reading Phrases": parentLesson);
//   - the exercise lines right-aligned, the FIRST word boxed in grey as opened; 13B and H13B: four lines MERCHA TIPCHA
//     MERCHA SOF PASUK / MERCHA TIPCHA SOF PASUK / TIPCHA MERCHA SOF PASUK / SOF PASUK, the name סוֹף־פָּסוּק (Common Melody);
//     T18A's {captions} as their own right-aligned lines;
//   - NO status bar on any of the five: the bottom row is "Lesson Controls: Prev Next" and "Exercise Controls: Play Stop
//     Next exercise" (R-TUTOR-NO-STATUS);
//   - pausal colours (R-TUTOR-PAUSAL): sampled, not by eye (a scratch sampler as pausal-b57: blobs within 45 of MARK_RGB,
//     from 1 px, ClearType fringes dropped (a blob mostly touching dark ink; an orange-ish blob hugging a red stroke), by
//     text-line band, right to left, same colour < 12 px apart one mark); unticked none on all five. Caption lines carry
//     no marks and are left out below.
import fs from 'node:fs';
import path from 'node:path';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseTraining, isWrapped, lessonVerse, parentLesson, type TrainingSet } from '../../src/core/tutor/training';
import { parseExercises, displayLines } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { loadTropeNames } from '../../src/core/tropes/names';
import { DEFAULT_GROUP_COLORS } from '../../src/core/tropes/colors';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, defaultStyle, firstOpenDialog, hasFirstOpenDialog, styleType } from '../../src/core/melody/styles';
import { renderVerse } from '../../src/core/notation/render';
import { prepareLine } from '../../src/ui/tutor/exerciseChant';
import { exerciseMarkWords, rowMarkLetters } from '../../src/ui/tutor/marks';
import { statusBarShown } from '../../src/ui/StatusBar';
import { dataDir, readData } from '../helpers/data';

const file = (dir: string, name: string) => {
  const f = fs.readdirSync(path.join(dataDir, dir)).find((x) => x.toLowerCase() === name.toLowerCase());
  if (!f) throw new Error(`missing ${dir}/${name}`);
  return path.join(dataDir, dir, f);
};
const readDecoded = (dir: string, name: string) => decodeText(new Uint8Array(fs.readFileSync(file(dir, name))));
vi.mock('../../src/ui/tutor/data', () => ({
  loadPage: async (n: string) => readDecoded('tutorials', `${n}.htm`),
  loadExercises: async (n: string) => readDecoded('tutorials', `${n}.txt`),
}));
const { TutorView } = await import('../../src/ui/tutor/TutorView');

const sets = parseTraining(readData('encodings/training.xml'));
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const names = loadTropeNames(readData('encodings/tropenames3.xml'));
const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const letters = (s: string | null) => (s ?? '').replace(/[^א-ת]/g, '');

type Page = { key: string; set: string; lesson: string; heading: string; opened: string; exercises: string;
  /** the shot's mark colours per exercise line (R red, O orange, G green), caption lines left out */ colours: string[] };
const PAGES: Page[] = [
  { key: 't13b', set: 'Torah Tutorial', lesson: 'The melody of End of Aliyah phrases', heading: 'Torah Tutorial: End of Aliyah Phrases',
    opened: 'Ashkenazic - Common Melody', exercises: '13B', colours: ['GOGRR', 'GORR', 'OGRR', 'RR'] },
  { key: 'h13b', set: 'Haftarah Tutorial', lesson: 'The melody of End of Reading phrases', heading: 'Haftarah Tutorial: End of Reading Phrases',
    opened: 'Ashkenazic - Common Melody', exercises: 'H13B', colours: ['GOGRR', 'GORR', 'OGRR', 'RR'] },
  // TorahBlessing: no accents, only the sof pasuk's colon (red) on the lines that end a sentence; three {captions}. The
  // shot shows seven lines; the file's last (בָּרוּךְ אַתָּה יְהוָה נוֹתֵן הַתּוֹרָה׃) is below the pane (its scrollbar thumb short of
  // the track's end)
  { key: 't18a', set: 'Torah Tutorial', lesson: 'Blessing before Torah reading', heading: 'Torah Tutorial: Blessing before Torah reading',
    opened: 'Ashkenazic - Binder', exercises: 'T18A', colours: ['R', 'R', 'R', '', '', '', 'R'] },
  // TYPE="Haftarah": the blessing carries real accents. Sampled from 1 px: the mahpakh's thin `<` (lines 1, 3, 5, 6) and
  // the tiny mark over the boxed first word break into 1-3 px blobs; the orange-ish pixels hugging a red stroke
  // (253,153,81 left of 238,11,22, pink 238,81,166 right of it: lines 4, 5, 8) are its ClearType fringe, not a mark
  { key: 'h18a', set: 'Haftarah Tutorial', lesson: 'Blessing before Haftarah reading', heading: 'Haftarah Tutorial: Blessing before Haftarah reading',
    opened: 'Ashkenazic - Common Melody', exercises: 'H18A', colours: ['GGO', 'OGR', 'GOGR', 'GOGR', 'GOR', 'GOGR', 'GR', 'GORR'] },
  { key: 'es18b', set: 'Esther Tutorial', lesson: 'Blessing after Megillah reading', heading: 'Esther Tutorial: Blessing after Megillah reading',
    opened: 'Ashkenazic - Binder: No detours ', exercises: 'Es18B', colours: ['', '', '', '', '', 'R', '', '', 'R'] },
];
const setOf = (p: Page) => sets.find((s) => s.name === p.set)!;
const idxOf = (p: Page) => setOf(p).lessons.findIndex((l) => l.name === p.lesson);
const lessonOf = (p: Page) => setOf(p).lessons[idxOf(p)];
const openedStyle = (p: Page) => chosenStyle(styles, styleType(lessonOf(p).type), undefined)!;

function ourColours(p: Page, pausal: boolean, style: Style = openedStyle(p)): string[] {
  const l = lessonOf(p);
  const ex = parseExercises(readDecoded('tutorials', `${l.exercises}.txt`), l.twoLine, isWrapped(l))[0];
  const pr = prepareLine(ex.reveal ?? ex.show, heb, style.encoding, l.type, lessonVerse(l));
  const words = pr.rows.map((r) => renderVerse(r.text, { book: r.book }));
  const teh = l.type === 'Tehillim';
  const mws = exerciseMarkWords(words, teh);
  return displayLines(pr.phrases, words).flatMap((ln) => ('caption' in ln ? [] : [rowMarkLetters(ln.words.map((k) => {
    const [a, b] = k.split('.').map(Number);
    return mws[a][b];
  }), teh, pausal)]));
}

let root: HTMLElement | null = null;
const flush = async () => { for (let k = 0; k < 8; k++) await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
if (!(document as { fonts?: unknown }).fonts) Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } });
async function mount(set: TrainingSet, idx: number, style: Style, pausalColors: boolean) {
  const el = document.createElement('div');
  root = el;
  document.body.append(el);
  await act(() => {
    render(h(TutorView, {
      set, idx, onNav: () => {}, heb, names, style, play: 'idle', speakOpts: () => ({}), startChant: () => {}, stopChant: () => {},
      setSungHandler: () => {}, error: () => {}, api: { current: null }, boxColors: { on: false, colors: { ...DEFAULT_GROUP_COLORS } },
      pausalColors,
    }), el);
  });
  await flush();
  return el;
}
beforeAll(() => {
  vi.stubGlobal('fetch', async (url: string) => new Response(fs.readFileSync(file('media/controls', String(url).split('/').pop()!))));
});
afterAll(() => vi.unstubAllGlobals());
afterEach(() => { if (root) { render(null, root); root.remove(); root = null; } });

describe('b62 C: the tutor and blessing pages as opened, and with pausal colours', () => {
  it('positive control: the five lessons exist with their exercise files; the styles as opened', () => {
    for (const p of PAGES) {
      expect(idxOf(p), p.key).toBeGreaterThanOrEqual(0);
      expect([lessonOf(p).exercises, openedStyle(p).name], p.key).toEqual([p.exercises, p.opened]);
    }
  });
  it('the 13B / H13B pages are hidden; their heading is the listed lesson before them, the one the dialog opens', () => {
    for (const p of PAGES.slice(0, 2)) {
      const s = setOf(p), i = idxOf(p), par = parentLesson(s, i);
      expect([lessonOf(p).listed, par.listed, s.lessons.indexOf(par), par.mode]).toEqual([false, true, i - 1, 'LESSON']);
      expect(`${p.set}: ${par.name}`).toBe(p.heading);
    }
  });
  it('the intro page (b62-*-opened.png): the listed LESSON page has no exercise; its Next opens the 13B / H13B page', async () => {
    for (const p of PAGES.slice(0, 2)) {
      const s = setOf(p), i = idxOf(p) - 1, nav: number[] = [];
      expect([s.lessons[i].mode, s.lessons[i].exercises ?? null]).toEqual(['LESSON', null]);
      const el = document.createElement('div');
      root = el;
      document.body.append(el);
      await act(() => {
        render(h(TutorView, {
          set: s, idx: i, onNav: (n: number) => { nav.push(n); }, heb, names, style: openedStyle(p), play: 'idle', speakOpts: () => ({}),
          startChant: () => {}, stopChant: () => {}, setSungHandler: () => {}, error: () => {}, api: { current: null },
          boxColors: { on: false, colors: { ...DEFAULT_GROUP_COLORS } }, pausalColors: false,
        }), el);
      });
      await flush();
      expect(el.querySelectorAll('.tt-row').length, p.key).toBe(0);
      await act(() => { el.querySelector<HTMLButtonElement>('.tt-ctl.next')!.click(); });
      expect(nav, p.key).toEqual([idxOf(p)]);
      render(null, el); el.remove(); root = null;
    }
  });
  it('the T18A first-open notice (b62-c-t18a-notice.png) is ours verbatim; H18A (Haftarah) and Es18B (Esther) open with none', () => {
    const d = defaultStyle(styles, 'TorahBlessing')!;
    expect([d.style.name, d.basis, hasFirstOpenDialog('TorahBlessing')]).toEqual(['Ashkenazic - Binder', 'observed', true]);
    expect(firstOpenDialog('TorahBlessing', d.style.name).join(' ')).toBe('You have not yet set a melody style for TorahBlessing. The '
      + '"Ashkenazic - Binder" style has been set for you. If this is not correct, change the "Melody" setting by moving your mouse '
      + 'cursor over the "What you hear" button.');
    expect([hasFirstOpenDialog('Haftarah'), hasFirstOpenDialog('Esther')]).toEqual([false, false]);
  });
  it('R-TUTOR-NO-STATUS: no status bar in tutorial mode (all five b62-c-*-bottom.png)', () => {
    expect(statusBarShown({ prayers: false, tutor: true })).toBe(false);
    expect(statusBarShown({ prayers: false, tutor: false })).toBe(true);
  });
  for (const p of PAGES) {
    it(`${p.key} as opened: the heading, the first word selected, Lesson and Exercise Controls, no marks coloured`, async () => {
      const root = await mount(setOf(p), idxOf(p), openedStyle(p), false);
      expect(root.querySelector('.tt-heading')!.textContent).toBe(p.heading);
      const rows = [...root.querySelectorAll('.tt-row')];
      if (p.key.endsWith('13b')) {
        const SP = 'סוףפסוק';
        expect(rows.map((r) => [...r.querySelectorAll('.tt-w')].map((w) => letters(w.textContent)))).toEqual([
          ['מרכא', 'טפחא', 'מרכא', SP], ['מרכא', 'טפחא', SP], ['טפחא', 'מרכא', SP], [SP]]);
      } else {
        expect(rows.length, p.key).toBeGreaterThanOrEqual(p.colours.length);
      }
      const sel = [...root.querySelectorAll<HTMLElement>('.tt-w.sel')];
      expect(sel.map((w) => w.dataset.key)).toEqual(['0.0']);
      expect(rows[0].querySelector('.tt-w')).toBe(sel[0]);
      expect([...root.querySelectorAll('.tt-ctl-label')].map((x) => x.textContent)).toEqual(['LessonControls:', 'ExerciseControls:']);
      expect(ourColours(p, false).join(''), p.key).toBe('');
    });
    it(`${p.key} with "Color tropes to show pausal power": the marks' colours line by line as the shot`, () => {
      expect(ourColours(p, true).slice(0, p.colours.length)).toEqual(p.colours);
      expect(ourColours(p, true).length, p.key).toBe(p.colours.length + (p.key === 't18a' ? 1 : 0));
    });
  }
  it('red: one mark recoloured is not the shot; the shots carry all three colours', () => {
    const o = ourColours(PAGES[3], true);
    expect([`R${o[0].slice(1)}`, ...o.slice(1)]).not.toEqual(PAGES[3].colours);
    expect(new Set(PAGES.flatMap((p) => p.colours).join(''))).toEqual(new Set(['R', 'O', 'G']));
  });
});
