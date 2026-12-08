/** What the reader is showing. Canonical hash form: `#<reading>/<optionIdx>/<partKey>`, each component
 *  encodeURIComponent'd; with a date-specific Maftir, a fourth component `/<maftirIdx>` (bead tt-nhr).
 *  `maftirIdx`: the index in reading.options of a TYPE="Maftir" option (Shabbat Shekalim, Chanukah Day n, Shabbat
 *  Rosh Chodesh …) whose Maftir replaces the option's own, as the picker's preselected Torah line carries it
 *  (core/calendar/picker.ts OptionItem.maftir). Absent: the option's own Maftir.
 *  `annualMaftir` (bead tt-j9w, "Use annual maftir"): a triennial option opened with its year's STDMAFTIR (the annual
 *  Maftir) in place of its own; written as the fourth component `annual`. Never with `maftirIdx` (a date-specific
 *  Maftir wins). Pure: no DOM access. */
export type Selection = { reading: string; optionIdx: number; partKey: string; maftirIdx?: number; annualMaftir?: true };

const ANNUAL_MAFTIR = 'annual';

export const DEFAULT_SELECTION: Selection = { reading: "B'reisheet", optionIdx: 0, partKey: 'KOHEN' };

export function encodeSelection(s: Selection): string {
  const parts = [s.reading, String(s.optionIdx), s.partKey];
  if (s.maftirIdx !== undefined) parts.push(String(s.maftirIdx));
  else if (s.annualMaftir) parts.push(ANNUAL_MAFTIR);
  return `#${parts.map(encodeURIComponent).join('/')}`;
}

/** Parses a hash (with or without the leading `#`). Returns null for anything malformed. A three-part hash (every
 *  address before tt-nhr) has no Maftir override. */
export function decodeSelection(hash: string): Selection | null {
  const h = hash.startsWith('#') ? hash.slice(1) : hash;
  const parts = h.split('/');
  if (parts.length !== 3 && parts.length !== 4) return null;
  let dec: string[];
  try {
    dec = parts.map(decodeURIComponent);
  } catch {
    return null;
  }
  const [reading, idx, partKey, maftir] = dec;
  const index = (x: string) => (/^\d+$/.test(x) && Number.isSafeInteger(Number(x)) ? Number(x) : null);
  const optionIdx = index(idx);
  if (maftir === ANNUAL_MAFTIR) return reading && partKey && optionIdx !== null ? { reading, optionIdx, partKey, annualMaftir: true } : null;
  const maftirIdx = maftir === undefined ? undefined : index(maftir);
  if (!reading || !partKey || optionIdx === null || maftirIdx === null) return null;
  return { reading, optionIdx, partKey, ...(maftirIdx !== undefined && { maftirIdx }) };
}

/** The canonical address for a readable hash written another way (leading zeros: `#Mishpatim/00/KOHEN/015` →
 *  `#Mishpatim/0/KOHEN/15`; other escapes), so the address bar can be rewritten; null when it is already canonical
 *  or cannot be read (an unreadable one stays as typed, with its notice). */
export function hashRewrite(hash: string): string | null {
  const s = decodeSelection(hash);
  if (!s) return null;
  const canon = encodeSelection(s);
  return canon === (hash.startsWith('#') ? hash : `#${hash}`) ? null : canon;
}

/** Selection for the current location hash. A hash that cannot be read yields the default plus a
 *  notice (`bad`). Never throws: the raw hash text is shown as-is. */
export function selectionFromHash(hash: string): { sel: Selection; bad?: string } {
  if (!hash || hash === '#') return { sel: DEFAULT_SELECTION };
  const s = decodeSelection(hash);
  if (s) return { sel: s };
  let shown = hash;
  try { shown = decodeURI(hash); } catch { /* malformed escape: show the raw text */ }
  return { sel: DEFAULT_SELECTION, bad: `Ignored unreadable address "${shown}".` };
}
