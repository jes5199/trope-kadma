// The continuous reading's staff (tt-8hr Stage 2, docs/CONTINUOUS.md): one staff for the document's tabs, as the
// original's runs on (reference msg 50887, shots/b4/1a, 1c, 3, 4b): Esther 1:22 → 2:1 on one system; B'reisheet 2:19 → the
// maroon "Shlishi" over 2:20 on the same system; a repeat (Eichah's folded 5:21, the Rosh Chodesh haftarah's Section 2)
// under "R2" on the same system (R-REPEAT-RUN-ON, reference b58); the double bar at the reading's end only, not at a Torah
// book's end with more of the reading after it (R-EOB-NO-BAR, reference b55; core/staff/decor.ts).
// Each part is melodised with the flags Play gives it in a call over the document (playParts + readingFlags), so
// staff == chant. Pure: the melody and lyrics come in through `itemsOf`.
import type { Part } from '../core/catalog/sedrot';
import type { ReadingRow } from '../core/readings';
import { isRepeatAt, playParts, type PlayPart } from '../core/speak/sections';
import type { PartFlags } from '../core/speak/playFrom';
import { markNaturals, type StaffItem } from '../core/staff/model';
import { BARRED_TYPES, lineBreakBars, partMarker, type Bar, type StaffDecor } from '../core/staff/decor';
import type { ReadingDoc } from './doc';

export type DocStaff = {
  items: StaffItem[]; decor: StaffDecor; rows: ReadingRow[];
  /** `${tab}#${verse offset}` (App's playKeys: a folded repeat's offset is its tab's nMain) → the part's first event */
  evStart: Map<string, number>;
};
/** A part's closing flags, as the call gives them. */
export type Flags = ReturnType<PartFlags>;

/** The document's played parts in order (each tab, then its folded repeat), with their rows and doc verse start. */
type Seg = { part: PlayPart; rows: ReadingRow[]; start: number; key: string; offset: number };
function segsOf(doc: ReadingDoc): Seg[] {
  const segs: Seg[] = [];
  for (const t of doc.tabs) {
    const pp = playParts([t.part]);
    segs.push({ part: pp[0], rows: doc.rows.slice(t.start, t.start + t.nMain), start: t.start, key: t.key, offset: 0 });
    if (pp[1] && t.end > t.start + t.nMain) segs.push({ part: pp[1], rows: doc.rows.slice(t.start + t.nMain, t.end), start: t.start + t.nMain, key: t.key, offset: t.nMain });
  }
  return segs;
}

/**
 * Each drawn tab's closing (its last trope group's colour: End of Aliyah, End of Book), from the flags of a call over
 * the whole document, so the colours are what Play sings: a haftarah's non-last sections close plain (HS1), the tab
 * before a repeat section is plain (RP1). A tab with a folded repeat takes the repeat's flags (it closes there).
 */
export function docClosings(doc: ReadingDoc, flagsFor: (parts: PlayPart[]) => PartFlags | undefined): Map<string, { endOfAliyah: boolean; endOfBook: boolean }> {
  const m = new Map<string, { endOfAliyah: boolean; endOfBook: boolean }>();
  const segs = segsOf(doc);
  try {
    const flags = flagsFor(segs.map((s) => s.part));
    segs.forEach((s, i) => {
      const f = flags?.(i, s.rows);
      // a tab with a folded repeat closes in the repeat (ReadingView colours the repeat's last group with it)
      if (f && !doc.tabs.find((t) => t.key === s.key)?.error) m.set(s.key, { endOfAliyah: !!f.endOfAliyah, endOfBook: !!f.endOfBook });
    });
  } catch { /* none: no colours for a closing */ }
  return m;
}

/**
 * The staff of `doc`. `optionTabs`: the option's tabs (its last one ends the reading: the double bar). `flagsFor`: the
 * call's flags over the played parts (ui/chant partFlagsFor). `itemsOf`: a part's events and staff items, verses
 * counted from its own first row.
 */
export function docStaff(doc: ReadingDoc, optionTabs: readonly Part[], flagsFor: (parts: PlayPart[]) => PartFlags | undefined,
  itemsOf: (rows: ReadingRow[], flags: Flags | undefined) => { events: unknown[]; items: StaffItem[] }, optionType: string): DocStaff | { error: string } {
  const segs = segsOf(doc);
  const parts = segs.map((s) => s.part);
  const flags = flagsFor(parts);
  const all: StaffItem[] = [];
  const evStart = new Map<string, number>();
  const at: number[] = []; // each segment's first item
  const closes: (Flags | undefined)[] = [];
  let evN = 0;
  segs.forEach((s, i) => {
    const f = flags?.(i, s.rows);
    closes.push(f);
    at.push(all.length);
    evStart.set(`${s.key}#${s.offset}`, evN);
    if (!s.rows.length) return;
    const { events, items } = itemsOf(s.rows, f);
    for (const it of items) all.push({ ...it, ev: it.ev + evN, verse: it.verse + s.start });
    evN += events.length;
  });
  if (!evN) return { error: 'the melody gives no notes for this passage' };
  const items = segs.length > 1 ? markNaturals(all) : all;
  // every tab start carries its marker on the same system. R-REPEAT-RUN-ON (reference b58): so does a repeat (Eichah's
  // folded 5:21, keyed "R2"): staff/f58-lam5-rosenjts-staff35.png has 5:22's "ad m'od", a dotted quarter rest, then
  // the purple "R2" over "5:21 Ha-shi-vei-nu" on the SAME system. The b4/3 shot once read as "a new system" has 5:22
  // end at the right margin (that row was full), so it agrees. UNVERIFIED for a repeat that is a tab of its own (the
  // Rosh Chodesh haftarah's Section 2: b4/4b shows only its end).
  const markers = new Map<number, string>();
  const bars = new Map<number, Bar>();
  segs.forEach((s, i) => {
    if (i === 0 || at[i] >= items.length) return;
    const m = s.part.shownAs || isRepeatAt(parts, i) ? partMarker(s.part) ?? s.part.key : partMarker(s.part);
    if (m) markers.set(at[i], m);
    // R-EOB-NO-BAR (reference b55): a Torah book's end before more of the reading (B'har+B'chukotai Sh'vi'i 27:34, then the
    // Maftir) has no bar, only its rest
  });
  if (BARRED_TYPES.has(optionType)) for (const i of lineBreakBars(items, doc.rows)) if (!bars.has(i)) bars.set(i, 'single');
  const lastTab = doc.tabs.at(-1);
  // UNVERIFIED: a document that stops at a book's end before the reading's (its later tabs unticked) ends with the bar
  const end = lastTab && (optionTabs.at(-1)?.key === lastTab.key || closes.at(-1)?.endOfBook) ? 'double' : null;
  return {
    items, rows: doc.rows, evStart,
    decor: { bars, end, marker: partMarker(segs[0].part), ...(markers.size && { markers }) },
  };
}
