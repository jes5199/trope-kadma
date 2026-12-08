// @vitest-environment happy-dom
// Tutorial `%NOTE_X%` placeholders render as NOTHING, in every style: the original never shows the tropedef
// LESSON_NOTES/NOTE prose (reference batch 25 item 5: 3B's %NOTE_SOF_PASUK_MELODY% is blank in Common Melody AND in
// J.Jacobson, whose data has that note; batch 28 item 3: 4B under Common Melody shows neither
// %NOTE_BASIC_ZAKEF_KATON_MELODY% nor %NOTE_DOUBLE_PASHTA%, and its "Note that the … trope looks just like the …"
// sentence is nowhere on the page). The placeholder's paragraph stays, blank, as in the shots.
// For every tutorial lesson whose page has a %NOTE_ placeholder (55 lessons, 18 pages, 17 names, all 5 tutorial sets)
// and every style of the lesson's TYPE, the page is filled as TutorView fills it (lessonPageNames), and
//   - no %NOTE_ placeholder and no raw NOTE_ name survives;
//   - no LESSON_NOTES text of that style is on the page.
import fs from 'node:fs';
import path from 'node:path';
import { parseTraining } from '../../src/core/tutor/training';
import { loadHebNames } from '../../src/core/tutor/hebNames';
import { decodeText } from '../../src/core/tutor/decode';
import { fillPlaceholders, lessonPageNames } from '../../src/core/tutor/page';
import { loadTropeNames } from '../../src/core/tropes/names';
import { parseTropedefs } from '../../src/core/melody/tropedef';
import { TROPEDEF_FILES, stylesOfType, styleType, chosenStyle } from '../../src/core/melody/styles';
import { sanitizeTutorialHtml } from '../../src/ui/tutor/sanitize';
import { dataDir, readData } from '../helpers/data';

const styles = TROPEDEF_FILES.flatMap((f) => parseTropedefs(readData(`encodings/${f}`), f));
const sets = parseTraining(readData('encodings/training.xml'));
const heb = loadHebNames(readData('encodings/tropenames3.xml'));
const names = loadTropeNames(readData('encodings/tropenames3.xml'));
const files = fs.readdirSync(path.join(dataDir, 'tutorials'));
const page = (p: string) => {
  const f = files.find((x) => x.toLowerCase() === `${p.toLowerCase()}.htm`);
  if (!f) throw new Error(`no page ${p}`);
  return decodeText(new Uint8Array(fs.readFileSync(path.join(dataDir, 'tutorials', f))));
};
const lessonsWithNotes = sets.flatMap((s) => s.lessons).filter((l) => /%NOTE_/.test(page(l.page)));
/** A note's prose, split at its %X% names into the runs of plain text a filled note would put on the page. */
const runs = (prose: string) => prose.split(/%[A-Z][A-Z0-9_-]*%/).map((t) => t.trim()).filter((t) => t.length >= 12);
/** The placeholder's own paragraph, emptied (3B, 4B: `<span style='…color:black'>%NOTE_X%</span></p>`). */
const BLANK = /color:black'><\/span><\/p>/g;

describe('tutorial %NOTE_X%: the original shows nothing (b25 5, b28 3)', () => {
  it('the corpus was read: 55 lessons in 5 sets, 18 pages, 17 names; 514 notes in 75 styles', () => {
    expect(lessonsWithNotes.length).toBe(55);
    expect(sets.filter((s) => s.lessons.some((l) => lessonsWithNotes.includes(l))).length).toBe(5);
    expect(new Set(lessonsWithNotes.map((l) => l.page)).size).toBe(18);
    expect(new Set(lessonsWithNotes.flatMap((l) => [...page(l.page).matchAll(/%NOTE_([A-Z0-9_]+)%/g)].map((m) => m[1]))).size).toBe(17);
    const withNotes = styles.filter((s) => Object.keys(s.lessonNotes).length);
    expect([withNotes.length, withNotes.reduce((a, s) => a + Object.keys(s.lessonNotes).length, 0)]).toEqual([75, 514]);
  });

  it('every lesson page × every style of its TYPE: no %NOTE_ or NOTE_ name survives, and no LESSON_NOTES text', () => {
    let pairs = 0, probes = 0;
    for (const s of sets) for (const l of s.lessons) {
      const raw = page(l.page);
      if (!/%NOTE_/.test(raw)) continue;
      for (const st of stylesOfType(styles, styleType(l.type))) {
        const out = fillPlaceholders(raw, lessonPageNames(names, heb, st));
        const where = `${s.name} ${l.page} / ${st.name}`;
        expect(out, where).not.toMatch(/NOTE_/);
        // a run the page itself already holds (7A: "is followed by") is the page's text, not the note's
        for (const prose of Object.values(st.lessonNotes)) for (const r of runs(prose).filter((t) => !raw.includes(t))) {
          expect(out, where).not.toContain(r);
          probes++;
        }
        pairs++;
      }
    }
    expect(pairs).toBeGreaterThan(400);
    expect(probes).toBeGreaterThan(pairs); // the probe is not empty: most styles have notes to look for
  });

  it('b28 3: 4B under Common Melody, through the sanitiser: no "Note that the" sentence; both paragraphs stay, blank', () => {
    const st = chosenStyle(styles, 'Torah', undefined)!;
    expect(st.name).toBe('Ashkenazic - Common Melody');
    expect(st.lessonNotes.BASIC_ZAKEF_KATON_MELODY).toMatch(/^Note that the/); // control: the data has the note
    const raw = page('4B');
    const out = fillPlaceholders(raw, lessonPageNames(names, heb, st));
    const text = sanitizeTutorialHtml(out).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');
    expect(text).not.toContain('Note that the');
    expect(text).toContain('learn the melody of this phrase.');
    expect(text).toContain('Special note about PASHTA');
    expect((out.match(BLANK) ?? []).length - (raw.match(BLANK) ?? []).length).toBe(2);
  });

  it('tt-6ui, b28 3-4B-text-full.png: the הַמָּיִם example is ONE word on the page; its other two copies are its ink layers', () => {
    const st = chosenStyle(styles, 'Torah', undefined)!;
    const el = document.createElement('div');
    el.innerHTML = sanitizeTutorialHtml(fillPlaceholders(page('4B'), lessonPageNames(names, heb, st)));
    const letters = (s: string) => s.replace(/[֑-ׇ]/g, '');
    const count = (s: string) => (letters(s).match(/המים/g) ?? []).length;
    // the cause of the report: the page's text holds the word three times (the transparent word and two ink layers)
    expect(count(el.textContent!)).toBe(3);
    // what is drawn: one layered word; the transparent .tt-tx is its text, the ink layers are aria-hidden copies laid
    // over it (tutor.css: position absolute, inset 0), so the eye and a screen reader see it once
    const words = [...el.querySelectorAll<HTMLElement>('.tt-layered')].filter((w) => count(w.textContent!) > 0);
    expect(words.length).toBe(1);
    expect([...words[0].children].map((c) => [c.className, c.getAttribute('aria-hidden')])).toEqual([
      ['tt-tx', null], ['tt-ink tt-ink-letters', 'true'], ['tt-ink tt-ink-marks', 'true']]);
    const visible = (n: Node): string => n.nodeType === 3 ? n.textContent! : (n as Element).getAttribute('aria-hidden') === 'true' ? '' : [...n.childNodes].map(visible).join('');
    expect(count(visible(el))).toBe(1);
  });

  it('b25 5: 3B\'s %NOTE_SOF_PASUK_MELODY% is blank in Common Melody and in J.Jacobson (which has the note)', () => {
    const jj = stylesOfType(styles, 'Torah').find((s) => s.name === 'Ashkenazic - J.Jacobson')!;
    expect(Object.hasOwn(jj.lessonNotes, 'SOF_PASUK_MELODY')).toBe(true);
    const raw = page('3B');
    for (const st of [chosenStyle(styles, 'Torah', undefined)!, jj]) {
      const out = fillPlaceholders(raw, lessonPageNames(names, heb, st));
      expect((out.match(BLANK) ?? []).length - (raw.match(BLANK) ?? []).length, st.name).toBe(1);
      for (const r of runs(jj.lessonNotes.SOF_PASUK_MELODY)) expect(out, st.name).not.toContain(r);
    }
  });

  it('b28 1: Haftarah 10B under Haftarah Common Melody (SEGOL_MELODY note, no SEGOL_PHRASES): the slot draws nothing (1-segol-p2-text.png)', () => {
    const st = chosenStyle(styles, 'Haftarah', undefined)!;
    expect(st.name).toBe('Ashkenazic - Common Melody');
    expect(Object.hasOwn(st.lessonNotes, 'SEGOL_MELODY')).toBe(true); // control: the style has a segol note...
    expect(Object.hasOwn(st.lessonNotes, 'SEGOL_PHRASES')).toBe(false); // ...but not the one the page names
    const l = sets.find((s) => s.name === 'Haftarah Tutorial')!.lessons.find((x) => x.page.toUpperCase() === '10B')!;
    expect(l.type).toBe('Haftarah');
    const raw = page(l.page);
    expect(raw).toContain('%NOTE_SEGOL_PHRASES%');
    const out = fillPlaceholders(raw, lessonPageNames(names, heb, st));
    expect((out.match(BLANK) ?? []).length - (raw.match(BLANK) ?? []).length).toBe(1);
    // the shot: "...learn the melody of this phrase." then an empty line, then "Press the "Play" button..."; no note text
    const text = sanitizeTutorialHtml(out).replace(/<[^>]*>/g, '').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');
    expect(text).toMatch(/learn the melody of this phrase\. +Press the "Play" button/);
    for (const r of runs(st.lessonNotes.SEGOL_MELODY)) expect(out).not.toContain(r);
  });

  it('a page without a filler for notes still blanks them (8 names have no NOTE in any style)', () => {
    expect(fillPlaceholders('<p>%NOTE_TEVIR_PHRASES%</p><p>%MUNACH%</p>', { name: (x) => x, hebChars: () => null }))
      .toBe('<p></p><p>MUNACH</p>');
  });
});
