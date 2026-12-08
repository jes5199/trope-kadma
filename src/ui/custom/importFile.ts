// Importing a .ttreading file (M11, OUR design: docs/CUSTOM-READINGS.md): validate it (core/custom/exchange.ts
// parseExchange), save the reading under its name, and apply the sender's options. Pure: the caller stores the
// returned list and prefs.
import { MAX_READINGS, optionType, upsert, type CustomReading } from '../../core/custom/custom';
import { MAX_BYTES, parseExchange } from '../../core/custom/exchange';
import { styleType } from '../../core/melody/styles';
import type { Style } from '../../core/melody/tropedef';
import type { ReadingsDb } from '../../core/readings';
import type { Prefs } from '../store';

export type Imported =
  | { ok: true; reading: CustomReading; list: CustomReading[]; prefs: Prefs; message: string; /** a saved reading has its name */ replaces: boolean }
  | { ok: false; message: string };

/**
 * The options apply only when ticked (an unticked box leaves the student's own setting): "Use my melody setting" sets
 * the sender's style for the reading's TYPE, "Hide music" turns the staff off, "Use Hebrew text in music" turns Hebrew
 * lyrics on. A melody the student's app does not have is refused (with the styles loaded; without them it is skipped).
 */
export function importReading(text: string, ctx: { db: ReadingsDb; list: readonly CustomReading[]; prefs: Prefs; styles: readonly Style[] | null }): Imported {
  const known = ctx.styles ? (t: string, n: string) => ctx.styles!.some((s) => s.type === t && s.name === n) : undefined;
  const r = parseExchange(text, ctx.db, known);
  if (!r.ok) return { ok: false, message: `Could not import the custom reading: ${r.error}` };
  const { reading, options, melodies } = r.value;
  const exists = ctx.list.some((x) => x.name === reading.name);
  if (!exists && ctx.list.length >= MAX_READINGS) {
    return { ok: false, message: `Could not import the custom reading: there are already ${MAX_READINGS} custom readings. Delete one first.` };
  }
  let prefs = ctx.prefs;
  if (options.useMyMelody) {
    const td = styleType(optionType(reading));
    const want = melodies[td];
    if (want && ctx.styles) prefs = { ...prefs, styles: { ...prefs.styles, [td]: want } };
  }
  if (options.hideMusic) prefs = { ...prefs, showMusic: false };
  if (options.hebrewInMusic) prefs = { ...prefs, hebrewUnderMusic: true };
  return {
    ok: true, reading, list: upsert(ctx.list, reading), prefs, replaces: exists,
    message: `Custom reading ${reading.name} was imported${exists ? ' (it replaced the one saved under that name)' : ''}.`,
  };
}

/** Reads a dropped or picked file, refusing a large one before reading it. */
export async function readImportFile(f: File): Promise<string | { error: string }> {
  if (f.size > MAX_BYTES) return { error: `Could not import the custom reading: the file is larger than ${MAX_BYTES / 1024} KB.` };
  try { return await f.text(); } catch { return { error: 'Could not import the custom reading: the file could not be read.' }; }
}
