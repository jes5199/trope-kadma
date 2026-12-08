// Staff decorations by reading type: barlines, the end bar and the red section marker. Pure.
//
// Evidence (docs/OBSERVED.md batch 3; screenshots in tt-handoff/shots, read at 2x):
//
// BARLINES (R-BAR). m3c-psalm150-staff.png (Psa 150, "Sephardic - Syrian") has a barline exactly where the data's
// line-break marker `?` falls, i.e. at the end of each stichographic row of the Hebrew pane:
//   150:1 "HA71L:LW. YF63H.05? = HA75L:LW.-)"71L B.:/QFD:]-$/O92W? = = … (UZ./O75W00?"
//   staff: "Ha-l'-lu-yah __ 𝄾 | ha-l'-lu-eil b'-kod-sho __ __ 𝄽 | ha-l'-lu-hu 𝅀 bir-ki-a u-zo 𝄼 | 150:2 …"
// The bar comes after the rest that ends the row, before the next verse label. Disjunctives that do NOT end a row
// get a rest and no bar: every revia "hal'luhu" (150:1–5) and the dechi "Ha-l'-lu-hu" of 150:3/4. In 150:6 the row
// ends at the revia "yah" (no etnachta in that verse) and the bar is there. So the rule is the row break, not a
// trope class and not the rest length (ours and the original's rests differ in Psalms anyway). When a row ends at a
// system break, the bar is drawn at the start of the next system, right after the clef (row 2 of the shot).
// Torah (m3a, lyrics p01–p23) has no barlines although its rows carry `?` too (Gen 1:1 ends "00?").
// Esther (m3d, Est 1:1–1:4, "Ashkenazic - Binder: No detours ") and the haftarah (m3e, Isa 54:1–54:4, Common
// Melody) show NO barline either: not at the etnachta, not at the verse end, not at their mid-verse `?` (Est 1:1
// after "mei-ho-du", Isa 54:1 after "lo-cha-lah"). The two short vertical strokes in their last, clipped system are
// stems of notes whose heads are cut off by the pane, not bars. This contradicted the reference's early summary ("Psalms,
// Esther and Haftarah draw barlines"). VERIFIED (reference batch 49, 2026-12-07, shots/b49/1-3a, 2): rows deep in Esther
// (5:14 into 6:1–6:3) and mid-haftarah (D'varim, Isa 1:13–14) have NO barline anywhere: not at the etnachta, a verse
// end, the chapter boundary, nor at either end of a row (no line before the clef; the staff lines just stop at the
// right edge). Tests: tests/corpus/staff-b49.test.ts. UNVERIFIED: the other megillot (Ruth, Shir, Kohelet, Eichah)
// mid-text, by analogy with Esther.
//
// END BAR (tt-c57, reference msg 50887, shots/b4/1a-1c, 3, 4a, 4b). The original's staff (and text) run on past a tab's
// end into the rest of the reading, so a tab's end gets no bar: Esther 1:22 (dotted quarter rest) → 2:1 on the same
// system; B'reisheet Sheini's 2:19 → red "Shlishi" → 2:20 on the same system. Only the end of the WHOLE reading gets a
// double bar, with the rest of that system empty: Noach haftarah 55:5, Eichah's repeated 5:21, Shir 8:14, the Rosh
// Chodesh haftarah's Section 2 (66:23). Psalm 150 (a one-tab reading) ends the same way. R-EOB-NO-BAR (reference b55,
// staff-end/e55-*-staff0.png, 8 Torah styles): a Torah book's end INSIDE the reading gets no bar: B'har+B'chukotai
// Sh'vi'i ends Leviticus at 27:34 with its dotted quarter rest, then the red "Maftir" over 27:32 on the same row, no
// bar (Common, J.Jacobson, Chabad, Landau, Halab show it); the double bar is at the Maftir's 27:34, the reading's end.
// (Ours drew one there until b55, read off batch 7's Vaychi "the staff ends with a final double barline", which is the
// end of that whole reading too.) VERIFIED (reference b57, staff-end/g57-deu34-*-staff*.png, 8 Torah styles): Simchat Torah's
// Chatan HaTorah, Deut 34:12 ends with its dotted quarter rest, no bar, then "ChatanBereisheetBara" over Gen 1:1 runs on.
// VERIFIED (reference batch 49, shots/b49/3b, 3c, 3d): the end of Esther (10:3) and of a haftarah (D'varim, Isa 1:27) is a
// dotted quarter rest, then at once a thin-thin double bar (no thick stroke), then empty staff to the edge; an Esther
// chapter's end (5:14) and an ordinary aliyah's end (Rishon, Gen 2:3: a dotted quarter rest, then "Sheini" over 2:4 on
// the same row) have none. VERIFIED (reference b55): Leviticus's end (the B'har+B'chukotai Maftir, 27:34) in 8 Torah styles,
// a dotted quarter rest then the thin-thin double bar, the staves below empty. UNVERIFIED: the end of Ruth and Kohelet.
// Our staff draws one tab (and its folded repeat), so the tab that ends the reading is the one with the double bar.
//
// REPEAT (tt-p91, shots/b4/3-eichah-ch5-end.png). Eichah's folded repeat 5:21 is on the Ch. 5 staff: 5:22 ends its
// system with its quarter rest (no bar), the repeat starts a NEW system with "R2" over its verse label (bold maroon,
// like "R1"), and ends with a dotted quarter rest and the double bar.
//
// SECTION MARKER (R-MARK). A small red label over the first verse label of the part: "R1" on Psalm 150, Esther 1:1
// and Isa 54:1 (the sedrot part key: their tabs say "Ch. 150", "Ch. 1", "Section 1" but the marker says R1);
// "Sheini" over Gen 2:4 (lyrics p23). Gen 1:1 (Rishon, m3a) has NO marker at the same spot. So: an R section shows
// its key on its first verse (a "Ch. N" tab past the section's first chapter starts mid-section: no marker); an
// aliyah shows its name, except Rishon. Observed since: "Shlishi" over 2:20 (b4/1c), "Maftir" over 6:5 and 50:23
// (OBSERVED.md), "Sheini" over 2:4 run on from Rishon's 2:3 on the same row (b49 3d); a later Esther chapter, none
// ("6:1" bare, b49 1). UNVERIFIED (R-MARK): R'vi'i..Sh'vi'i, by analogy (bead tt-c57).
import { tokenizeVerse } from '../notation/tokenize';
import type { ReadingRow } from '../readings';
import type { StaffItem } from './model';

/** `phrase`: the prayers' phrase barline, a short stroke from the staff's 2nd line to its 4th (b19 2, 3: 2.1 draws it
 *  so in free and metred music alike; a measure's barline is full). `phrase-double`: that stroke, then a double bar (a
 *  prayer's metre starting or ending at a phrase: b19 2 "b'-a-ha-vah. 𝄾 | ‖ 4/4 Zoch-"). */
export type Bar = 'single' | 'double' | 'phrase' | 'phrase-double';
export type StaffDecor = {
  /** item index → a bar drawn BEFORE that item (between it and the previous item) */ bars: Map<number, Bar>;
  /** the bar after the last item, or null */ end: Bar | null;
  /** the red label over the first verse label, or null */ marker: string | null;
  /** item index → that item starts a new system, with this label over its verse label (a folded repeat: "R2") */
  breaks?: Map<number, string>;
  /** item index → the red label over that item's verse label, on the same system (a later tab's start in the
   *  continuous reading: "Shlishi" over 2:20, b4/1c; ui/docStaff.ts) */
  markers?: Map<number, string>;
  /** false: no verse labels ("1:1") at all (prayers mode: 2.1's staff has none, shots/tef21/demo-shabbat-avot.png) */
  labels?: boolean;
  /** a rest moves to the next system with the item after it, when they do not fit together: no line ends on a rest
   *  (prayers mode: 2.1 starts a phrase's line with clef, the phrase-end rest, the barline: b8 7-tef-line-start-zoom.png;
   *  b10 4: no line of Avot or Ashrei ends on a rest) */
  restWithNext?: boolean;
  /** item index → a time signature [num, den] drawn before that item, after its bar (prayers: a metred prayer's
   *  "4/4", b14 2a: Ein Keiloheinu after the clef) */
  timeSigs?: Map<number, readonly [number, number]>;
  /** item index → a small label above the staff over the bar before that item (prayers: "[Free]" where a metre ends,
   *  b19 2-free-label-zoom.png) */
  barLabels?: Map<number, string>;
};
export const NO_DECOR: StaffDecor = { bars: new Map(), end: null, marker: null };

/** How the drawn tab closes the reading: `last`, it is the reading's last tab (its folded repeat included); `endOfBook`,
 *  its chant closes a Torah book (ui/chant partFlagsFor): no bar by itself (R-EOB-NO-BAR, reference b55). `again`: the first
 *  item of a folded repeat, and its marker. */
export type StaffClose = { last: boolean; endOfBook?: boolean; again?: { at: number; marker: string } };

/** The reading types whose staff has barlines at the text's line breaks. The tutor's staff follows it (R-TUTOR-BARS,
 *  ui/tutor/exerciseChant.ts tutorDecor: a bar between phrases in a Tehillim lesson only; reference b43 6, b40 4c). */
export const BARRED_TYPES: ReadonlySet<string> = new Set(['Tehillim']);

const wordOf = (it: StaffItem) => (it.kind === 'note' ? it.word : it.afterWord);

/**
 * Item indices i (> 0) where a text row ends between item i-1 and item i: a raw word from item i-1's word up to
 * (not including) item i's word, across a verse end, carries the line-break marker `?`.
 */
export function lineBreakBars(items: StaffItem[], rows: ReadingRow[]): Set<number> {
  const breaks = rows.map((r) => tokenizeVerse(r.text).map((w) => w.some((t) => t.t === 'linebreak')));
  const out = new Set<number>();
  for (let i = 1; i < items.length; i++) {
    const a = items[i - 1], b = items[i];
    const wa = wordOf(a), wb = wordOf(b);
    if (a.verse === b.verse && wa === wb) continue;
    let brk = false;
    for (let v = a.verse; v <= b.verse && !brk; v++) {
      const ws = breaks[v] ?? [];
      const from = v === a.verse ? wa : 0, to = v === b.verse ? wb : ws.length;
      for (let w = from; w < to; w++) if (ws[w]) { brk = true; break; }
    }
    if (brk) out.add(i);
  }
  return out;
}

/** The section marker of a part: an R section's key on its first chapter; an aliyah's name, except Rishon, without
 *  spaces (the original's staff writes "ChatanHaTorah", "ChatanBereisheetBara": docs/OBSERVED.md batch 7). */
export function partMarker(part: { key: string; label: string }): string | null {
  if (/^R\d+$/.test(part.key)) return part.key;
  if (/^R\d+\./.test(part.key)) return null; // a later "Ch. N" tab of an R section
  if (part.key === 'KOHEN') return null;
  return part.label.replace(/ /g, '');
}

/** Everything the staff draws besides the notes, for a part of an option of sedrot TYPE `optionType`. */
export function staffDecor(items: StaffItem[], rows: ReadingRow[], optionType: string,
  part: { key: string; label: string }, close: StaffClose): StaffDecor {
  const barred = BARRED_TYPES.has(optionType);
  const bars = new Map<number, Bar>();
  if (barred) for (const i of lineBreakBars(items, rows)) if (i !== close.again?.at) bars.set(i, 'single');
  const end = items.length && close.last ? 'double' : null;
  // R-REPEAT-RUN-ON (reference b58, ui/docStaff.ts): the folded repeat's marker sits on the same system, no forced break
  const markers = close.again && close.again.at > 0 && close.again.at < items.length
    ? new Map([[close.again.at, close.again.marker]]) : undefined;
  return { bars, end, marker: partMarker(part), ...(markers && { markers }) };
}
