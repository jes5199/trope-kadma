// tropedef*.xml -> Style[]. Everything musical is kept verbatim (attribute spellings, PITCH/DURATION strings
// such as "", "False", "b-", "e/"); interpretation lives in pitch.ts / duration.ts / context.ts.
import { parseXml } from '../xml';

export type Note = {
  pitch: string;
  duration: string;
  upbeat: boolean;
  cont: string | null; // CONTINUE attribute, verbatim
  extra: string | null; // EXTRA attribute, verbatim
  raw: Record<string, string>; // every attribute, verbatim
};
export type Context = {
  attrs: Record<string, string>; // verbatim, incl. DEFAULT
  notes: Note[];
  order: number; // pre-order index among all CONTEXTs of the trope (document order)
  subcontexts: Context[]; // CONTEXT nested inside CONTEXT (2 cases in tropedef.xml: MUNACH in styles 1 and 42)
};
export type Melody = { loc: string; type: string; value: string; startWord: number; endWord: number; tip?: string };
export type TropeDef = { disp?: string; is?: string; attrs: Record<string, string>; contexts: Context[] };
export type Style = {
  name: string;
  type: string;
  encoding: string;
  key: string;
  pitchbend: number;
  audiopitchbend: number; // absent -> 0 (UNVERIFIED: that the app treats absence as 0; 12 of 67 styles omit it)
  flags: Record<string, string>; // every style attribute other than the typed ones above (ASSIMILATE_*, PREFER_FLATS, ...)
  attrs: Record<string, string>; // all style attributes verbatim
  lessonNotes: Record<string, string>; // LESSON_NOTES/NOTE NAME -> prose (not musical)
  tropes: Map<string, TropeDef>;
  melodies: Melody[];
  file: string;
};

const TYPED = new Set(['NAME', 'TYPE', 'ENCODING', 'KEY', 'PITCHBEND', 'AUDIOPITCHBEND', 'DESCRIPTION']);

function attrsOf(el: Element): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < el.attributes.length; i++) {
    const a = el.attributes[i];
    out[a.name] = a.value;
  }
  return out;
}
function kids(el: Element, tag: string): Element[] {
  const out: Element[] = [];
  for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 1 && (n as Element).tagName === tag) out.push(n as Element);
  return out;
}
function num(s: string | undefined): number {
  if (s === undefined || s === '') return 0;
  const v = Number(s.replace(/^\+/, ''));
  return Number.isFinite(v) ? v : 0;
}

function parseContext(el: Element, counter: { n: number }): Context {
  const order = counter.n++;
  const notes: Note[] = [];
  for (const nl of kids(el, 'NOTES')) {
    for (const n of kids(nl, 'NOTE')) {
      const raw = attrsOf(n);
      notes.push({
        pitch: raw.PITCH ?? '',
        duration: raw.DURATION ?? '',
        upbeat: raw.UPBEAT === 'TRUE',
        cont: raw.CONTINUE ?? null,
        extra: raw.EXTRA ?? null,
        raw,
      });
    }
  }
  const subcontexts = kids(el, 'CONTEXT').map((c) => parseContext(c, counter));
  return { attrs: attrsOf(el), notes, order, subcontexts };
}

/**
 * The megillot and Tehillim files are fragments with no single root (several top-level TROPEDEF / Comment
 * nodes), so they are wrapped in <TROPEDEFS>…</TROPEDEFS> in memory. This is an inventory mechanism only and
 * makes no claim about how the original app loads them. A file that already has a TROPEDEFS root is also
 * accepted (the wrap is skipped when the text contains `<TROPEDEFS`).
 */
export function parseTropedefs(xml: string, file: string): Style[] {
  const body = xml.replace(/^﻿/, '').replace(/^\s*<\?xml[^>]*\?>/, '');
  const wrapped = /<TROPEDEFS[\s>]/.test(body) ? xml.replace(/^﻿/, '') : `<TROPEDEFS>${body}</TROPEDEFS>`;
  const doc = parseXml(wrapped);
  const out: Style[] = [];
  for (const root of Array.from(doc.getElementsByTagName('TROPEDEFS'))) {
    for (const td of kids(root as Element, 'TROPEDEF')) out.push(parseStyle(td, file));
  }
  return out;
}

function parseStyle(td: Element, file: string): Style {
  const attrs = attrsOf(td);
  const flags: Record<string, string> = {};
  for (const [k, v] of Object.entries(attrs)) if (!TYPED.has(k)) flags[k] = v;
  const lessonNotes: Record<string, string> = {};
  for (const ln of kids(td, 'LESSON_NOTES')) for (const n of kids(ln, 'NOTE')) lessonNotes[n.getAttribute('NAME') ?? ''] = n.textContent ?? '';
  const melodies: Melody[] = [];
  for (const ms of kids(td, 'MELODIES')) {
    for (const m of kids(ms, 'MELODY')) {
      const a = attrsOf(m);
      melodies.push({
        loc: a.LOC ?? '',
        type: a.TYPE ?? '',
        value: a.VALUE ?? '',
        startWord: num(a.STARTWORD),
        endWord: num(a.ENDWORD),
        ...(a.TIP !== undefined ? { tip: a.TIP } : {}),
      });
    }
  }
  const tropes = new Map<string, TropeDef>();
  for (const t of kids(td, 'TROPE')) {
    const a = attrsOf(t);
    const counter = { n: 0 };
    const contexts = kids(t, 'CONTEXT').map((c) => parseContext(c, counter));
    const def: TropeDef = { attrs: a, contexts, ...(a.DISP !== undefined ? { disp: a.DISP } : {}), ...(a.IS !== undefined ? { is: a.IS } : {}) };
    const name = a.NAME ?? '';
    const prev = tropes.get(name);
    if (prev) prev.contexts.push(...contexts); // duplicate TROPE name inside one style: keep every context (corpus test reports if it ever happens)
    else tropes.set(name, def);
  }
  return {
    name: attrs.NAME ?? '',
    type: attrs.TYPE ?? '',
    encoding: attrs.ENCODING ?? '',
    key: attrs.KEY ?? '',
    pitchbend: num(attrs.PITCHBEND),
    audiopitchbend: num(attrs.AUDIOPITCHBEND),
    flags,
    attrs,
    lessonNotes,
    tropes,
    melodies,
    file,
  };
}
