import { parseReadings, type ReadingRow, type ReadingsDb } from '../core/readings';
import {
  annualMaftirPart, isMaftirOption, parseSedrot, withAnnualMaftir, specialMaftirPart, tabParts, withSpecialMaftir, type Part, type SedrotOption, type SedrotReading,
} from '../core/catalog/sedrot';
import { torahLabel } from '../core/calendar/picker';
import { expandRange } from '../core/catalog/range';
import { loadTropeNames, type TropeNames } from '../core/tropes/names';
import type { Selection } from './selection';
import { parseTropedefs, type Style } from '../core/melody/tropedef';
import { TROPEDEF_FILES } from '../core/melody/styles';
import { DEFAULT_INSTR_LEVEL, DEFAULT_VOICE_LEVEL, clampLevel } from './volume';
import { DEFAULT_SPEED, clampSpeed } from '../core/speak/speed';
import { DEFAULT_HEAR, cleanHear, type HearPrefs } from './hear';
import { DEFAULT_SEE, cleanSee, type SeePrefs } from './see';
import { DEFAULT_PRINT, cleanPrint, type PrintPrefs } from './print';
import { DEFAULT_TEFILLAH, cleanTefillah, type TefillahPrefs } from './prayers/options';

export type Loaded = { db: ReadingsDb; catalog: SedrotReading[]; names: TropeNames };
/** `voiceLevel`, `instrLevel`: the toolbar's Volume rows, 0..VOL_STEPS (volume.ts). `speed`: the Speed position,
 *  0..13 (core/speak/speed.ts). Voice and Speed go into the speak() string; Instr. is a Web Audio gain. */
/** `styles`: the chosen melody style per tropedef TYPE (TYPE → style NAME); a TYPE absent here has not been set
 *  yet (its first open sets the default and shows the notice). */
/** The HearPrefs keys: the "What you hear" panel (hear.ts). */
/** The SeePrefs keys: the "What you see" panel (see.ts); `lineBreaks` and `tropeColors` are two of them. */
export type Prefs = { showUnknown: boolean;
  /** "Show the About box at start" (OURS; the original always shows it: ui/Splash.tsx) */ showSplash: boolean; voiceLevel: number; instrLevel: number; speed: number; styles: Record<string, string>;
  /** the Print options dialog's settings (print.ts) */ print: PrintPrefs;
  /** Prayers mode (tt-co6, ui/prayers): the service last chosen (services.json Service_Name, '' none yet) and its
   *  selection (Service_Selection_Idx, -1 none yet). Ours: whether the original remembers them is UNVERIFIED. */
  prayerService: string; prayerItem: number;
  /** Prayers mode's own settings (Prayer options, Preferences, Sing: ui/prayers/options.ts) */ tefillah: TefillahPrefs } & HearPrefs & SeePrefs;
// The original's defaults (shots/m4/sliders-default.png): Speed 4 of 13 bars, Voice 3 of 6, Instr. 3 of 6.
export const DEFAULT_PREFS: Prefs = { showUnknown: false, showSplash: true, voiceLevel: DEFAULT_VOICE_LEVEL,
  instrLevel: DEFAULT_INSTR_LEVEL, speed: DEFAULT_SPEED, styles: {}, print: DEFAULT_PRINT,
  prayerService: '', prayerItem: -1, tefillah: DEFAULT_TEFILLAH, ...DEFAULT_HEAR, ...DEFAULT_SEE };

const PREFS_KEY = 'tt.prefs';

/** Prefs from localStorage over the defaults; a missing, unreadable or mistyped entry falls back to its default. */
export function loadPrefs(storage: Pick<Storage, 'getItem'> | null = globalThis.localStorage ?? null): Prefs {
  let raw: unknown = null;
  try { raw = JSON.parse(storage?.getItem(PREFS_KEY) ?? 'null'); } catch { /* corrupt: defaults */ }
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_PREFS };
  for (const k of Object.keys(DEFAULT_PREFS) as (keyof Prefs)[]) {
    if (typeof o[k] === typeof DEFAULT_PREFS[k]) (out as Record<string, unknown>)[k] = o[k];
  }
  // styles: a plain object of string → string; anything else (null, an array, a non-string entry) is dropped.
  const st = o.styles;
  out.styles = {};
  if (st && typeof st === 'object' && !Array.isArray(st)) {
    for (const [k, v] of Object.entries(st)) if (typeof v === 'string') out.styles[k] = v;
  }
  // Pre-M4 prefs (no `speed` key) stored levels on a 0..10 scale with Voice 10 / Instr. 0 as defaults: those were
  // never a user's choice of the original's 7 positions, so they reset to the new defaults (review of m4-controls).
  if (typeof o.speed !== 'number') { out.voiceLevel = DEFAULT_PREFS.voiceLevel; out.instrLevel = DEFAULT_PREFS.instrLevel; }
  out.print = cleanPrint(o.print);
  out.tefillah = cleanTefillah(o.tefillah);
  out.voiceLevel = clampLevel(out.voiceLevel);
  out.instrLevel = clampLevel(out.instrLevel);
  out.speed = clampSpeed(out.speed);
  return cleanSee({ ...out, ...cleanHear(out) });
}

export function savePrefs(p: Prefs, storage: Pick<Storage, 'setItem'> | null = globalThis.localStorage ?? null) {
  try { storage?.setItem(PREFS_KEY, JSON.stringify(p)); } catch { /* storage full or blocked: prefs last the session */ }
}

export async function fetchText(url: string): Promise<string> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch (e) {
    throw new Error(`Could not reach ${url}: ${(e as Error).message}`);
  }
  if (!res.ok) throw new Error(`${url} returned ${res.status} ${res.statusText}`);
  return res.text();
}

/** Fetches and parses all M1 content in parallel. Rejects with a message naming what failed. */
export async function loadAll(): Promise<Loaded> {
  const [jsonl, sedrot, tropes] = await Promise.all([
    fetchText('/content/readings.jsonl'),
    fetchText('/content/encodings/sedrot.xml'),
    fetchText('/content/encodings/tropenames3.xml'),
  ]);
  const wrap = <T,>(what: string, f: () => T): T => {
    try { return f(); } catch (e) { throw new Error(`${what}: ${(e as Error).message}`); }
  };
  return {
    db: wrap('readings.jsonl', () => parseReadings(jsonl)),
    catalog: wrap('sedrot.xml', () => parseSedrot(sedrot)),
    names: wrap('tropenames3.xml', () => loadTropeNames(tropes)),
  };
}

export type Resolved =
  | { ok: true; reading: SedrotReading; option: SedrotOption; part: Part; optionIdx: number }
  | { ok: false; message: string };

/** Which options take a date-specific Maftir: those the Maftir tab applies to (sedrot.ts attachMaftirs). */
const SPECIAL_MAFTIR_TAKERS: ReadonlySet<string> = new Set(['Torah', 'HiHoliday']);

/** The option a selection opens: the catalog's, or (with `maftirIdx`, bead tt-nhr) a copy with that date-specific
 *  Maftir in place of its own (sedrot.ts withSpecialMaftir), named as the picker names the line ("Shabbat Shekalim"). */
function openedOption(reading: SedrotReading, s: Selection): SedrotOption | string {
  const option = reading.options[s.optionIdx];
  if (!option) return `"${s.reading}" has no option ${s.optionIdx}.`;
  if (s.annualMaftir && s.maftirIdx === undefined) {
    const am = annualMaftirPart(reading, option);
    return am ? withAnnualMaftir(option, am) : `"${s.reading}: ${option.name}" has no annual Maftir.`;
  }
  if (s.maftirIdx === undefined) return option;
  const m = reading.options[s.maftirIdx];
  const mp = specialMaftirPart(m);
  if (!m || !mp) return `"${s.reading}" has no date-specific Maftir ${s.maftirIdx}.`;
  if (!SPECIAL_MAFTIR_TAKERS.has(option.type)) return `"${s.reading}: ${option.name}" does not take a Maftir.`;
  return withSpecialMaftir(option, s.maftirIdx, mp, torahLabel(option, m));
}

/** Looks a selection up in the catalog; a message says exactly what did not match. `optionIdx` is the catalog index
 *  of the option (the returned `option` is a copy when the selection carries a special Maftir). */
export function resolveSelection(catalog: SedrotReading[], s: Selection): Resolved {
  const reading = catalog.find((r) => r.name === s.reading);
  if (!reading) return { ok: false, message: `No reading named "${s.reading}".` };
  const option = openedOption(reading, s);
  if (typeof option === 'string') return { ok: false, message: option };
  // An old address naming a megillah repeat section (Eichah R2) opens the tab that now carries it (Part.again).
  const tabs = tabParts(option);
  const part = tabs.find((p) => p.key === s.partKey) ?? tabs.find((p) => p.again?.key === s.partKey);
  if (!part) return { ok: false, message: `"${s.reading}: ${option.name}" has no part ${s.partKey}.` };
  return { ok: true, reading, option, part, optionIdx: s.optionIdx };
}

/** The first tab of the option a selection opens (Rishon; a Recent entry reopens there, m704-1e), or null when the
 *  selection names nothing in the catalog. */
export function firstTabKey(catalog: SedrotReading[], s: Omit<Selection, 'partKey'>): string | null {
  const reading = catalog.find((r) => r.name === s.reading);
  const option = reading && openedOption(reading, { ...s, partKey: '' });
  return option && typeof option !== 'string' ? tabParts(option)[0]?.key ?? null : null;
}

/**
 * The key of the tabs ticked for playback (Manage sections; App's in-memory tick map): the reading and the option's
 * catalog index. OUR CHOICE (tt-nhr, not observed): an option opened with a special Maftir shares its ticks with the
 * plain option. The tab keys are the same (KOHEN … MAFTIR), only the Maftir's range differs, so unticking a tab on
 * Shabbat Shekalim also unticks it on the plain Shabbat.
 */
export const ticksKey = (r: { reading: SedrotReading; optionIdx: number }): string => `${r.reading.name}/${r.optionIdx}`;

/**
 * The canonical form of a selection (old addresses and bookmarks: the selection persists only in the address).
 * - The picker no longer lists TYPE="Maftir" options (their part is the Maftir tab of the Torah option of the same
 *   cycle), so an old address naming one maps to the first Torah option that takes its Maftir, on the MAFTIR tab.
 * - An old address naming a date-specific Maftir option (no CYCLE: Shabbat Shekalim, Chanukah Day n …, which the
 *   pre-M7 picker opened alone, as a one-tab reading) maps to the reading's plain annual Torah option (CYCLE 0, no
 *   SPECIAL) with that Maftir (`maftirIdx`, bead tt-nhr), on the MAFTIR tab.
 * - An old address naming a megillah repeat section (Eichah R2, now folded onto the Ch. 5 tab as Part.again) maps to
 *   the tab that carries it.
 * Anything else is returned unchanged, the same object.
 */
export function canonicalSelection(catalog: SedrotReading[], s: Selection): Selection {
  const reading = catalog.find((r) => r.name === s.reading);
  const option = reading?.options[s.optionIdx];
  if (!reading || !option) return s;
  if (!isMaftirOption(option)) {
    const opened = openedOption(reading, s);
    if (typeof opened === 'string') return s;
    const tabs = tabParts(opened);
    if (tabs.some((p) => p.key === s.partKey)) return s;
    const carrier = tabs.find((p) => p.again?.key === s.partKey);
    return carrier ? { ...s, partKey: carrier.key } : s;
  }
  if (s.maftirIdx !== undefined) return s;
  if (specialMaftirPart(option)) {
    const to = reading.options.findIndex((o) => o.type === 'Torah' && o.cycle === '0' && !o.attr('SPECIAL'));
    return to < 0 ? s : { reading: s.reading, optionIdx: to, partKey: 'MAFTIR', maftirIdx: s.optionIdx };
  }
  const to = reading.options.findIndex((o) => o.maftir?.from === s.optionIdx);
  return to < 0 ? s : { reading: s.reading, optionIdx: to, partKey: 'MAFTIR' };
}

export function partRows(part: Part, db: ReadingsDb): { rows: ReadingRow[] } | { error: string } {
  try {
    return { rows: expandRange(part.range, db) };
  } catch (e) {
    return { error: `${part.raw}: ${(e as Error).message}` };
  }
}

/**
 * The rows the text pane shows for a tab: the tab's own rows, then its folded megillah repeat (Part.again, e.g. Eichah
 * 5:21 after 5:22 on the Ch. 5 tab); `nMain` counts the tab's own. Nothing else: no `~yN` row (bead tt-kwx). A repeat
 * whose range fails to expand is left out (DISPLAY ONLY; the tab's own rows still show).
 */
export function tabRows(part: Part, db: ReadingsDb): { rows: ReadingRow[]; nMain: number } | { error: string } {
  const main = partRows(part, db);
  if ('error' in main) return main;
  const again = part.again ? partRows(part.again, db) : null;
  const extra = again && 'rows' in again ? again.rows : [];
  return { rows: [...main.rows, ...extra], nMain: main.rows.length };
}

/** An English-only row (tt-b16): a readings.jsonl row with no Hebrew and a translation. */
export type EnglishOnly = { chapter: number; verse: number; text: string };

/** The English-only rows right after the tab's last row in readings.jsonl: rows with no Hebrew (empty text) and a real
 *  translation, read past other non-verse rows (`PPP` gaps, empty rows) up to the next real verse. The Torah books'
 *  `PPP` translations are markers, not English. */
function trailingEnglish(part: Part, db: ReadingsDb): EnglishOnly[] {
  const main = partRows(part, db);
  if ('error' in main || !main.rows.length) return [];
  const out: EnglishOnly[] = [];
  const isGap = (r: ReadingRow) => r.text.trim() === '' || /^P+$/.test(r.text.trim());
  for (let j = db.rows.indexOf(main.rows[main.rows.length - 1]) + 1; j > 0 && j < db.rows.length && isGap(db.rows[j]); j++) {
    const r = db.rows[j], x = r.xlat.trim();
    if (r.text === '' && x && !/^P+$/.test(x)) out.push({ chapter: r.chapter, verse: r.verse, text: x.replace(/\s*\^\s*/g, ' ') });
  }
  return out;
}

/**
 * Where the English pane shows the data's English-only rows (tt-b16; reference msg 50887, shots/b4/4a, 4b). The original's
 * text runs on through the reading, and such a row's English joins, inline, the English of the next Hebrew verse shown:
 * - RC haftarah (ISA66:1-66:24, then Section 2 ISA66:23): 66:18's English (the row after 66:24's `PPP` gap) opens the
 *   repeated 66:23's English row: "18: For I know … 23: It shall happen …". Ours: on the tab after the one whose last
 *   row it follows, `before` its first verse's English.
 * - With no verse after it (the reading's last tab), it is appended to the last verse's English: Shir HaShirim 8:13's
 *   English after 8:14's ("14: Flee away … spices! 13: You who dwell …"); no Hebrew, no staff repeat.
 * Neh 8:11 (after the Rosh Hashanah alternative haftarah's NEH8:9-8:10, the last tab) follows the same rule: UNVERIFIED.
 */
export function englishOnly(option: SedrotOption, part: Part, db: ReadingsDb): { before: EnglishOnly[]; after: EnglishOnly[] } {
  const tabs = tabParts(option);
  const i = tabs.findIndex((t) => t.key === part.key);
  if (i < 0) return { before: [], after: [] };
  return { before: i > 0 ? trailingEnglish(tabs[i - 1], db) : [], after: i === tabs.length - 1 ? trailingEnglish(part, db) : [] };
}

/** Every melody style of the three tropedef files (tropedef.xml, megillot, Tehillim), in that order. */
export async function loadStyles(): Promise<Style[]> {
  const xmls = await Promise.all(TROPEDEF_FILES.map((f) => fetchText(`/content/encodings/${encodeURIComponent(f)}`)));
  return xmls.flatMap((x, i) => {
    try { return parseTropedefs(x, TROPEDEF_FILES[i]); } catch (e) { throw new Error(`${TROPEDEF_FILES[i]}: ${(e as Error).message}`); }
  });
}
