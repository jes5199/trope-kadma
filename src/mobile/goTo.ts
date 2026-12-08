// The Readings picker's "Go to" section (tt-ri6s.14 phase 2, owner request): what refparse.ts makes of the search text,
// as lines the picker shows above its lists. Pure: no DOM.
import type { SedrotOption, SedrotReading } from '../core/catalog/sedrot';
import type { ReadingsDb } from '../core/readings';
import { lookupReference, type Candidate } from './refparse';
import { openRef } from './reading';
import { optionRange } from './readingsList';
import type { ReadingRef } from './profile';

export type GoToEntry = {
  kind: 'reading' | 'range'; /** the address id (profile.ts encodeReadingId) */ id: string; ref: ReadingRef;
  title: string; sub: string;
  /** what it opens: its TYPE picks the melody style, its tabs the badge's rows */ option: SedrotOption;
};
export type GoTo = {
  entries: GoToEntry[];
  /** how the reference was read ("Malachi 4:1 (Christian numbering) = Malachi 3:19") */ notes: string[];
  /** why a reference gave nothing ("Genesis has 50 chapters.") */ problems: string[];
};

/** At most this many lines for a reading name (the lists below already search names; this adds spellings they miss). */
const MAX_NAME_LINES = 3;

/** The Go to section for the search text, or null when there is none to show (empty text; a name nothing matches). */
export function goToFor(q: string, catalog: readonly SedrotReading[], db: ReadingsDb): GoTo | null {
  if (!q.trim()) return null;
  const r = lookupReference(q, { catalog, db });
  if (!r.isRef && !r.candidates.length) return null;
  const entries: GoToEntry[] = [];
  for (const c of r.isRef ? r.candidates : r.candidates.slice(0, MAX_NAME_LINES)) {
    const e = entryOf(c, catalog, db);
    if (e) entries.push(e);
  }
  return { entries, notes: r.notes, problems: entries.length ? [] : r.problems };
}

function entryOf(c: Candidate, catalog: readonly SedrotReading[], db: ReadingsDb): GoToEntry | null {
  if (c.kind === 'range') {
    const o = openRef(c.ref, catalog, db);
    if ('error' in o) return null;
    return { kind: 'range', id: c.id, ref: c.ref, title: c.label, sub: 'These verses', option: o.option };
  }
  const option = catalog.find((x) => x.name === c.ref.reading)?.options[c.ref.optionIdx];
  if (!option) return null;
  const range = optionRange(option)?.text ?? '';
  const how = c.match === 'equals' ? 'Exactly these verses' : c.match === 'contains' ? 'Holds these verses' : c.match === 'overlaps' ? 'Shares some of these verses' : '';
  return { kind: 'reading', id: c.id, ref: c.ref, title: c.label, sub: [how, range].filter(Boolean).join(' · '), option };
}

/** The credit the versification tables (src/core/versification.ts, CC BY-SA 4.0) need wherever they ship. */
export const VERSIFICATION_CREDIT = {
  /** the line as shown: `name` links `source`, `licenceName` links `licence` */
  text: 'Verse numbering tables: Copenhagen Alliance versification data, CC BY-SA 4.0',
  name: 'Verse numbering tables: Copenhagen Alliance versification data',
  licenceName: 'CC BY-SA 4.0',
  source: 'https://github.com/Copenhagen-Alliance/versification-specification',
  licence: 'https://creativecommons.org/licenses/by-sa/4.0/',
} as const;
