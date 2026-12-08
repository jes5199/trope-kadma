// training.xml → the Tutor's sets and lessons (M8). Pure.
//
// The data (TT_DATA_DIR/encodings/training.xml): <TRAININGS> holds one <TRAINING NAME="Torah Tutorial"> per set, each a
// list of <OPTION>s in Next order. Observed (the reference, shots/tutor/lessons-all-sets.md and list-*.png):
//  - the lesson dialog lists the OPTIONs without DISPLAY="FALSE" (any case); the hidden ones are reached only with Next;
//  - Prev/Next walk every OPTION of the set in file order, hidden ones included;
//  - TUTORIAL="LESSON" is a full-width text page; TUTORIAL="FLASHCARD" is the text on the left plus an exercise panel;
//  - TWOLINE="TRUE" is a test: the exercise lines come in pairs (trope marks under empty boxes, then the names).
// L1 names the page (an .RTF in the original; the handed-over copy is the same name as .htm) and R1 the exercise lines
// (.TXT). The files' case differs from the attribute's (0A.RTF → 0a.htm): the client asks for the lower-case name and
// the content server and the static build answer case-insensitively (tools/content-plugin.ts, static-assets-plugin.ts).
import { parseXml } from '../xml';
import { BOOK_CODES } from '../catalog/range';

export type LessonMode = 'LESSON' | 'FLASHCARD';

export type Lesson = {
  /** NAME, verbatim */
  name: string;
  /** the tropedef TYPE whose melody chants the exercises (Torah, Haftarah, HaftarahBlessing, TorahBlessing, HiHoliday, …) */
  type: string;
  mode: LessonMode;
  /** TWOLINE="TRUE": a test (boxes first, Play reveals the names) */
  twoLine: boolean;
  /** listed in the lesson dialog (no DISPLAY="FALSE") */
  listed: boolean;
  /** LESSONWINDOW: the text pane's share of the width, in percent (absent → 100) */
  lessonWindow: number;
  /** WRAPPED, verbatim (TRUE / FALSE / MULTI) */
  wrapped: string;
  /** L1 without its extension: the page's base name (e.g. "2B") */
  page: string;
  /** R1 without its extension: the exercise lines' base name, or null */
  exercises: string | null;
  /** CUSTOM (e.g. "REFORM"), FORCEBOOK/FORCECHAPTER/FORCEVERSE: kept verbatim (the FORCE* ones: lessonVerse) */
  attrs: Record<string, string>;
};

export type TrainingSet = { name: string; lessons: Lesson[] };

const base = (file: string | null | undefined) => (file ? file.replace(/\.[^.]*$/, '') : null);

export function parseTraining(xml: string): TrainingSet[] {
  // The file opens with a blank line before its XML declaration (a strict parser refuses that): trimmed off.
  const doc = parseXml(xml.replace(/^[\uFEFF\s]+/, ''));
  const out: TrainingSet[] = [];
  const sets = doc.getElementsByTagName('TRAINING');
  for (let i = 0; i < sets.length; i++) {
    const t = sets[i];
    const lessons: Lesson[] = [];
    for (let n = t.firstChild; n; n = n.nextSibling) {
      if (n.nodeType !== 1 || (n as Element).tagName !== 'OPTION') continue;
      const el = n as Element;
      const attrs: Record<string, string> = {};
      for (let k = 0; k < el.attributes.length; k++) attrs[el.attributes[k].name] = el.attributes[k].value;
      const mode = (attrs.TUTORIAL ?? '').toUpperCase();
      if (mode !== 'LESSON' && mode !== 'FLASHCARD') throw new Error(`training.xml: "${attrs.NAME}" has TUTORIAL="${attrs.TUTORIAL}"`);
      const page = base(attrs.L1);
      if (!page) throw new Error(`training.xml: "${attrs.NAME}" has no L1 page`);
      const win = Number(attrs.LESSONWINDOW);
      lessons.push({
        name: attrs.NAME ?? '',
        type: attrs.TYPE ?? '',
        mode,
        twoLine: (attrs.TWOLINE ?? '').toUpperCase() === 'TRUE',
        listed: (attrs.DISPLAY ?? '').toUpperCase() !== 'FALSE',
        lessonWindow: Number.isFinite(win) && win > 0 ? win : 100,
        wrapped: attrs.WRAPPED ?? '',
        page,
        exercises: base(attrs.R1),
        attrs,
      });
    }
    out.push({ name: t.getAttribute('NAME') ?? '', lessons });
  }
  return out;
}

/** The lessons the dialog lists (indices into set.lessons, in order). */
export function listedIndices(set: TrainingSet): number[] {
  return set.lessons.flatMap((l, i) => (l.listed ? [i] : []));
}

/** The listed lesson a page belongs to: itself if listed, else the nearest listed one before it (the right pane's
 *  heading, "Torah Tutorial: Etnachta Phrases" on the hidden "The melody of Etnachta trope phrases"). */
export function parentLesson(set: TrainingSet, idx: number): Lesson {
  for (let i = idx; i >= 0; i--) if (set.lessons[i].listed) return set.lessons[i];
  return set.lessons[idx];
}

/** The dialog's two columns: column-major, the left one takes the extra entry (list-torah.png: 27 → 14 + 13). */
export function dialogColumns<T>(items: readonly T[]): [T[], T[]] {
  const left = Math.ceil(items.length / 2);
  return [items.slice(0, left), items.slice(left)];
}

/** A page's and an exercise file's URL (lower case; the servers match case-insensitively). */
export const pageUrl = (page: string) => `/content/tutorials/${encodeURIComponent(page.toLowerCase())}.htm`;
export const exercisesUrl = (name: string) => `/content/tutorials/${encodeURIComponent(name.toLowerCase())}.txt`;

/** The mode as lessons-all-sets.md writes it: "lesson", "flashcard" or "flashcard (two-line test)". */
export function modeLabel(l: Lesson): string {
  if (l.mode === 'LESSON') return 'lesson';
  return l.twoLine ? 'flashcard (two-line test)' : 'flashcard';
}

/** WRAPPED="TRUE" (any case): the lesson's exercise file is one exercise (core/tutor/exercises.ts parseExercises). */
export const isWrapped = (l: Pick<Lesson, 'wrapped'>) => l.wrapped.toUpperCase() === 'TRUE';

/**
 * The lesson's verse: FORCEBOOK / FORCECHAPTER / FORCEVERSE (3 lessons: the Esther Tutorial's blessings before and after
 * the Megillah, EST 11:1 and 11:2, and the Eichah Tutorial's blessing before, EST 11:1). The style's MELODY-kind
 * passages for that verse sing the exercise (melody/passages.ts melodyPassages; golden b13-5, Es18B). Null without one.
 */
export function lessonVerse(l: Pick<Lesson, 'attrs'>): { book: string; chapter: number; verse: number } | null {
  const book = BOOK_CODES[(l.attrs.FORCEBOOK ?? '').trim().toUpperCase()];
  const chapter = Number(l.attrs.FORCECHAPTER), verse = Number(l.attrs.FORCEVERSE);
  return book && chapter > 0 && verse > 0 ? { book, chapter, verse } : null;
}

/** The exercise bar's buttons: a LESSON page with exercise lines (Tips, 6B, 6C) has Play and Stop only, a FLASHCARD page
 *  also "Next exercise" (reference msg 50602: torah-tips.png, singing-p1/p2.png against torah-2*.png). */
export const hasNextExercise = (l: Pick<Lesson, 'mode'>) => l.mode === 'FLASHCARD';
