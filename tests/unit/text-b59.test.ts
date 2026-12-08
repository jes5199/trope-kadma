// @vitest-environment happy-dom
// Reference b59 item 4 (tt-handoff/shots/b59/text/, SHA256SUMS verified): the Esther, Eichah and Ruth/Koheles/Shir Hashirim
// tutors' "The melody of End of Chapter phrases" (M13B) and the Tehillim tutor's "Melody of Atnach", each opened fresh
// (4-*-dialog.png): NAME-page-plain.png as opened, then "Color tropes to show pausal power" ticked (NAME-seepanel.png),
// NAME-page-colours.png: 4-est-m13b-page-plain.png, 4-est-m13b-page-colours.png, 4-lam-m13b-page-plain.png,
// 4-lam-m13b-page-colours.png, 4-rks-m13b-page-plain.png, 4-rks-m13b-page-colours.png, 4-teh-atnach-page-plain.png,
// 4-teh-atnach-page-colours.png (4-*-seepanel.png: the tick). Read off the shots:
//   - the right pane's heading "<Tutorial>: <lesson>" ("Esther Tutorial: The melody of End of Chapter phrases",
//     "Tehillim Tutorial: Melody of Atnach"); the left pane's page; the exercise lines right-aligned, the FIRST word boxed
//     in grey as opened (every page);
//   - M13B: three lines, MERCHA TIPCHA MERCHA X / MERCHA TIPCHA X / TIPCHA MERCHA X, X the silluq's name in the melody's
//     tradition: סוֹף־פָּסוּק in Esther's as opened (Binder: No detours: the staff's "sof- pa- suk"), סִלּוּק in Eichah's and
//     RKS's (Spiro). The left pane says "the SOF PASUK phrase" / "the SILLUQ phrase" with them (E13B.htm's %SOF_PASUK%);
//   - NO status bar: the window's bottom row is "Lesson Controls: Prev Next" and "Exercise Controls: Play Stop Next
//     exercise" (R-TUTOR-NO-STATUS, ui/StatusBar.tsx statusBarShown);
//   - pausal colours: the exercise lines' marks (R-TUTOR-PAUSAL, ui/tutor/marks.ts); unticked none. Sampled (as
//     pausal-b57: blobs within 45 of MARK_RGB, >= 3 px here at the panel's 30 px font, same colour < 12 px apart one
//     mark, by text line band, right to left): see COLOURS below. The left pane and the staff are the same in both shots.
// (b59 item 3's Esther pages, b59-est-m13b-*-page.png, opened in Spiro instead: סִלּוּק and "SILLUQ phrase"; the
// lesson's melody is the profile's, see docs/OBSERVED.md b59.)
import fs from 'node:fs';
import path from 'node:path';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { parseTraining, isWrapped, lessonVerse, type TrainingSet } from '../../src/core/tutor/training';
import { parseExercises, displayLines } from '../../src/core/tutor/exercises';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { fillPlaceholders, lessonPageNames } from '../../src/core/tutor/page';
import { loadTropeNames } from '../../src/core/tropes/names';
import { DEFAULT_GROUP_COLORS, MARK_RGB } from '../../src/core/tropes/colors';
import { parseTropedefs, type Style } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, styleType } from '../../src/core/melody/styles';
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
const M13B = 'The melody of End of Chapter phrases';

type Page = { key: string; set: string; lesson: string; heading: string; opened: string; silluq: string | null; left: string | null;
  /** the sampled mark colours per exercise line (R red, O orange, G green), as far as the shot shows the lines */ colours: string[] };
const PAGES: Page[] = [
  { key: 'est-m13b', set: 'Esther Tutorial', lesson: M13B, heading: 'Esther Tutorial: The melody of End of Chapter phrases',
    opened: 'Ashkenazic - Binder: No detours ', silluq: 'סוףפסוק', left: 'SOF PASUK', colours: ['GOGRR', 'GORR', 'OGRR'] },
  { key: 'lam-m13b', set: 'Eichah Tutorial', lesson: M13B, heading: 'Eichah Tutorial: The melody of End of Chapter phrases',
    opened: 'Ashkenazic - Spiro', silluq: 'סלוק', left: 'SILLUQ', colours: ['GOGRR', 'GORR', 'OGRR'] },
  { key: 'rks-m13b', set: 'Ruth/Koheles/Shir Hashirim Tutorial', lesson: M13B, heading: 'Ruth/Koheles/Shir Hashirim Tutorial: The melody of End of Chapter phrases',
    opened: 'Ashkenazic - Spiro', silluq: 'סלוק', left: 'SILLUQ', colours: ['GOGRR', 'GORR', 'OGRR'] },
  // the first eleven lines (the pane shows them; the twelfth is cut). Lines 9 and 10 carry a tzinnorit (82), uncoloured in the
  // shot: grey, R-TEH-POSITIONAL-GREY (reference b60, superseding b59's R-TEH-TZINNORIT-PLAIN; core/tropes/colors.ts)
  { key: 'teh-atnach', set: 'Tehillim Tutorial', lesson: 'Melody of Atnach', heading: 'Tehillim Tutorial: Melody of Atnach',
    opened: 'Sephardic - Syrian', silluq: null, left: null, colours: ['GR', 'GR', 'GGR', 'GGR', 'GOR', 'GOR', 'GOGR', 'GOR', 'GGOGR', 'GGOGR', 'GR'] },
];
const setOf = (p: Page) => sets.find((s) => s.name === p.set)!;
const idxOf = (p: Page) => setOf(p).lessons.findIndex((l) => l.name === p.lesson);
const lessonOf = (p: Page) => setOf(p).lessons[idxOf(p)];
const openedStyle = (p: Page) => chosenStyle(styles, styleType(lessonOf(p).type), undefined)!;

/** our colours per displayed line (pure: the marks of each line's words, ui/tutor/marks.ts) */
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

describe('b59 4: the tutor pages as opened, and with pausal colours', () => {
  it('positive control: the four lessons exist; the M13B lessons share the page E13B and the exercises M13B; the styles as opened', () => {
    for (const p of PAGES) {
      expect(idxOf(p), p.key).toBeGreaterThanOrEqual(0);
      expect(openedStyle(p).name, p.key).toBe(p.opened);
    }
    expect(PAGES.slice(0, 3).map((p) => [lessonOf(p).page, lessonOf(p).exercises])).toEqual([['E13B', 'M13B'], ['E13B', 'M13B'], ['E13B', 'M13B']]);
    expect(lessonOf(PAGES[3]).exercises).toBe('Th04');
  });
  it('R-TUTOR-NO-STATUS: no status bar in tutorial mode; the reader keeps it', () => {
    expect(statusBarShown({ prayers: false, tutor: true })).toBe(false);
    expect(statusBarShown({ prayers: false, tutor: false })).toBe(true);
  });
  it('the left pane: E13B\'s %SOF_PASUK% is "SOF PASUK" in Binder: No detours, "SILLUQ" in Spiro (4-est vs 4-lam/4-rks, b59-est-m13b-spiro-page.png)', () => {
    const html = readDecoded('tutorials', 'E13B.htm');
    for (const p of PAGES.slice(0, 3)) {
      const filled = fillPlaceholders(html, lessonPageNames(names, heb, openedStyle(p))).replace(/\s+/g, ' ');
      expect(filled, p.key).toContain(`In the Megillot, the ${p.left} phrase of the last verse in every chapter`);
    }
    const esSpiro = chosenStyle(styles, 'Esther', 'Ashkenazic - Spiro')!;
    expect(fillPlaceholders(html, lessonPageNames(names, heb, esSpiro)).replace(/\s+/g, ' ')).toContain('the SILLUQ phrase');
  });

  for (const p of PAGES) {
    it(`${p.key} as opened: the heading, the lines, the first word selected; Lesson and Exercise Controls; no marks coloured`, async () => {
      const root = await mount(setOf(p), idxOf(p), openedStyle(p), false);
      expect(root.querySelector('.tt-heading')!.textContent).toBe(p.heading);
      const rows = [...root.querySelectorAll('.tt-row')];
      expect(rows.length).toBeGreaterThanOrEqual(p.key === 'teh-atnach' ? 11 : 3);
      if (p.silluq) {
        expect(rows.map((r) => [...r.querySelectorAll('.tt-w')].map((w) => letters(w.textContent)))).toEqual([
          ['מרכא', 'טפחא', 'מרכא', p.silluq], ['מרכא', 'טפחא', p.silluq], ['טפחא', 'מרכא', p.silluq]]);
      }
      const sel = [...root.querySelectorAll<HTMLElement>('.tt-w.sel')];
      expect(sel.map((w) => w.dataset.key)).toEqual(['0.0']);
      expect(rows[0].querySelector('.tt-w')).toBe(sel[0]);
      expect([...root.querySelectorAll('.tt-ctl-label')].map((x) => x.textContent)).toEqual(['LessonControls:', 'ExerciseControls:']);
      // only grey ink with colours off: the Tehillim tzinnorit's two words (lines 9, 10), grey (133,133,133) in
      // text/4-teh-atnach-page-plain.png as in the colours shot (R-TEH-POSITIONAL-GREY, reference b60; b59 read it as black)
      expect(root.querySelectorAll('.tt-layered').length - root.querySelectorAll('.tt-page .tt-layered').length).toBe(p.key === 'teh-atnach' ? 2 : 0);
    });
    it(`${p.key} with "Color tropes to show pausal power": the marks' colours line by line as the shot`, async () => {
      expect(ourColours(p, false).join('')).toBe(''); // the plain shot: none
      expect(ourColours(p, true).slice(0, p.colours.length)).toEqual(p.colours);
      const root = await mount(setOf(p), idxOf(p), openedStyle(p), true);
      const ws = [...root.querySelectorAll<HTMLElement>('.tt-row .tt-w')];
      expect(ws.every((w) => w.classList.contains('tt-layered'))).toBe(true);
      // the word stays whole and selectable (.tt-tx), the inks over it; the selection box unchanged
      expect(ws[0].classList.contains('sel')).toBe(true);
      const first = ws[0];
      expect(letters(first.querySelector('.tt-tx')!.textContent)).toBe(letters(first.querySelector('.tt-ink-marks')!.textContent));
      const used = new Set([...root.querySelectorAll<HTMLElement>('.tt-row .tt-ink-marks span, .tt-row .tt-ink-letters span')]
        .map((s) => s.style.color.replace(/\s/g, '')).filter(Boolean));
      const rgb = (c: readonly number[]) => `rgb(${c.join(',')})`;
      expect(used.has(rgb(MARK_RGB.red)) && used.has(rgb(MARK_RGB.green))).toBe(true);
    });
  }
  it('red: one mark recoloured, or the tzinnorit green (before R-TEH-TZINNORIT-PLAIN), is not the shot', () => {
    const p = PAGES[0], o = ourColours(p, true);
    expect([`R${o[0].slice(1)}`, ...o.slice(1, 3)]).not.toEqual(p.colours);
    const t = PAGES[3], ot = ourColours(t, true);
    // the shot's line 9: mehupach G, munach G, dechi O, munach G, etnachta R; a green tzinnorit adds one G before them
    expect(ot[8]).toBe('GGOGR');
    expect(`G${ot[8]}`).not.toBe(t.colours[8]);
  });
});
