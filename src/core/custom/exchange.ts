// The custom-reading exchange file (M11, OUR design: docs/CUSTOM-READINGS.md). The original sent a custom reading
// through the vendor's server by email (shots/m553c/c34, c35: From/To addresses); that server is gone, so a teacher
// downloads a `.ttreading` file and the student opens it (file picker, or drops it on the window). Pure.
//
// The file is versioned JSON:
//   { "format": "tropetrainer-reading", "version": 1,
//     "reading": { "name": "…", "type": "torah"|"haftarah"|"megillah"|"hh-torah", "slots": { "KOHEN": "GEN1:1-1:5", … } },
//     "options": { "useMyMelody": bool, "hideMusic": bool, "hebrewInMusic": bool },
//     "melodies": { "<tropedef TYPE>": "<style name>", … } }      // only with useMyMelody
// No licence, lock or edition fields: everything is available (owner request).
import { customType, isCustomTypeId, nameProblem, rangeProblem, totalProblem, type CustomReading } from './custom';
import type { ReadingsDb } from '../readings';

export const FORMAT = 'tropetrainer-reading';
export const VERSION = 1;
export const EXTENSION = '.ttreading';
/** A file larger than this is refused before it is read as text. */
export const MAX_BYTES = 16 * 1024;
const MAX_MELODIES = 8, MAX_STYLE_NAME = 100;

/** "On recipient's computer:" (c34): the three checkboxes. */
export type ExportOptions = { useMyMelody: boolean; hideMusic: boolean; hebrewInMusic: boolean };
export const NO_OPTIONS: ExportOptions = { useMyMelody: false, hideMusic: false, hebrewInMusic: false };
export type Exchange = { reading: CustomReading; options: ExportOptions; melodies: Record<string, string> };

/** The file's text. `melodies` is written only with useMyMelody (the sender's style per tropedef TYPE). */
export function buildExchange(e: Exchange): string {
  const t = customType(e.reading.type);
  const slots: Record<string, string> = {};
  for (const s of t.slots) if (e.reading.slots[s.key]) slots[s.key] = e.reading.slots[s.key];
  const doc = {
    format: FORMAT, version: VERSION,
    reading: { name: e.reading.name, type: e.reading.type, slots },
    options: { useMyMelody: e.options.useMyMelody, hideMusic: e.options.hideMusic, hebrewInMusic: e.options.hebrewInMusic },
    ...(e.options.useMyMelody && { melodies: e.melodies }),
  };
  return JSON.stringify(doc, null, 2) + '\n';
}

/** The download's file name: the reading's name with spaces as underscores, anything outside [A-Za-z0-9_-.] dropped. */
export function exchangeFileName(name: string): string {
  const base = name.trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_.-]/g, '').replace(/^\.+/, '') || 'custom_reading';
  return `${base.slice(0, 80)}${EXTENSION}`;
}

const plainObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
  && Object.getPrototypeOf(x) === Object.prototype;
const onlyKeys = (o: Record<string, unknown>, allowed: readonly string[], where: string): string | null => {
  const extra = Object.keys(o).filter((k) => !allowed.includes(k));
  return extra.length ? `${where} has an unknown field "${extra[0].slice(0, 40)}".` : null;
};

export type ParseResult = { ok: true; value: Exchange } | { ok: false; error: string };

/**
 * Reads an exchange file strictly: size cap, JSON, exact fields, known format and version, a usable name, a known
 * type, slots of that type only and each a range that exists in the data (rangeProblem), at least one slot, boolean
 * options, and at most 8 melodies of short string names. `known(type, name)`, when given, says whether a melody style
 * exists here (an unknown one is refused). Nothing in the file is ever evaluated or written into markup.
 */
export function parseExchange(text: string, db: ReadingsDb, known?: (type: string, name: string) => boolean): ParseResult {
  const fail = (error: string): ParseResult => ({ ok: false, error });
  if (typeof text !== 'string') return fail('The file could not be read.');
  if (text.length > MAX_BYTES) return fail(`The file is larger than ${MAX_BYTES / 1024} KB: not a custom reading file.`);
  let doc: unknown;
  try { doc = JSON.parse(text); } catch { return fail('The file is not a custom reading file (not JSON).'); }
  if (!plainObject(doc)) return fail('The file is not a custom reading file.');
  if (doc.format !== FORMAT) return fail('The file is not a custom reading file (wrong "format").');
  if (doc.version !== VERSION) return fail(`The file is version ${JSON.stringify(doc.version)?.slice(0, 20)}; this app reads version ${VERSION}.`);
  const top = onlyKeys(doc, ['format', 'version', 'reading', 'options', 'melodies'], 'The file');
  if (top) return fail(top);
  const r = doc.reading;
  if (!plainObject(r)) return fail('The file has no "reading".');
  const rk = onlyKeys(r, ['name', 'type', 'slots'], '"reading"');
  if (rk) return fail(rk);
  if (typeof r.name !== 'string') return fail('The reading has no name.');
  const np = nameProblem(r.name);
  if (np) return fail(np);
  if (!isCustomTypeId(r.type)) return fail(`Unknown reading type ${JSON.stringify(r.type)?.slice(0, 40)}.`);
  const type = r.type;
  if (!plainObject(r.slots)) return fail('The reading has no "slots".');
  const keys = customType(type).slots.map((s) => s.key);
  const sk = onlyKeys(r.slots, keys, `A ${customType(type).label} reading`);
  if (sk) return fail(sk);
  const slots: Record<string, string> = {};
  for (const k of keys) {
    const v = r.slots[k];
    if (v === undefined) continue;
    if (typeof v !== 'string') return fail(`Slot ${k} is not a range.`);
    const p = rangeProblem(db, type, v);
    if (p) return fail(`Slot ${k}: ${p}`);
    slots[k] = v;
  }
  if (!Object.keys(slots).length) return fail('The reading has no verses.');
  const tp = totalProblem(db, slots);
  if (tp) return fail(tp);
  const o = doc.options ?? {};
  if (!plainObject(o)) return fail('"options" is not an object.');
  const ok = onlyKeys(o, ['useMyMelody', 'hideMusic', 'hebrewInMusic'], '"options"');
  if (ok) return fail(ok);
  for (const k of ['useMyMelody', 'hideMusic', 'hebrewInMusic'] as const) {
    if (o[k] !== undefined && typeof o[k] !== 'boolean') return fail(`Option ${k} is not true or false.`);
  }
  const options: ExportOptions = { useMyMelody: o.useMyMelody === true, hideMusic: o.hideMusic === true, hebrewInMusic: o.hebrewInMusic === true };
  const m = doc.melodies ?? {};
  if (!plainObject(m)) return fail('"melodies" is not an object.');
  const melodies: Record<string, string> = {};
  const entries = Object.entries(m);
  if (entries.length > MAX_MELODIES) return fail(`More than ${MAX_MELODIES} melodies.`);
  for (const [t, name] of entries) {
    if (t.length > 40 || typeof name !== 'string' || !name || name.length > MAX_STYLE_NAME) return fail('A melody entry is not a style name.');
    if (known && !known(t, name)) return fail(`No melody style "${name.slice(0, MAX_STYLE_NAME)}" for ${t.slice(0, 40)} here.`);
    melodies[t] = name;
  }
  if (!options.useMyMelody && entries.length) return fail('"melodies" without useMyMelody.');
  return { ok: true, value: { reading: { name: r.name, type, slots }, options, melodies } };
}
