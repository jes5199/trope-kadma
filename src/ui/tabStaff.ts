// One tab's staff (the workalike's Print Music staff, and the mobile reader's: src/mobile/StaffView.tsx): its rows,
// then its folded repeat's (Eichah 5:21 after 5:22, tt-p91) on the same staff, labelled with the repeat's key. Pure:
// lifted unchanged out of App.tsx's staffOfRows so both UIs draw the same notes.
import type { Part } from '../core/catalog/sedrot';
import type { ReadingRow, ReadingsDb } from '../core/readings';
import type { Style } from '../core/melody/tropedef';
import { melodyFor, type AuxMelody } from '../core/melody/events';
import { melodyOptsFor } from '../core/melody/styles';
import { playParts } from '../core/speak/sections';
import { markNaturals, staffItems, staffSpelling, type StaffItem } from '../core/staff/model';
import { partMarker, staffDecor, type StaffDecor } from '../core/staff/decor';
import { translitLyrics } from '../core/staff/translit';
import { translitMarks, withVerseColon } from '../core/staff/translitTropes';
import { hebrewLyrics } from '../core/staff/hebrewLyrics';
import { CHANT_OPTS, partFlagsFor } from './chant';
import { tabRows } from './store';

export type TabStaff = {
  items: StaffItem[]; decor: StaffDecor;
  /** both the tab's rows and its folded repeat's, as the text pane (tabRows) */ rows: ReadingRow[];
  /** the first event of the repeat (its index marks count on from the tab's) */ againEv: number;
};
export type TabStaffOpts = {
  /** "Shorten trope pauses": the rests as Play sings them (tt-knv) */ shortenPauses?: boolean;
  /** "Use Hebrew under music" */ hebrewUnderMusic?: boolean;
  /** "Show tropes on English transliteration" (already off under Hebrew lyrics) */ translitTropes?: boolean;
  /** TYPEAUX: the option's second melody */ aux?: AuxMelody | null;
  /** the option's tabs (its last one ends the reading: the double bar) */ tabs: readonly Part[];
};

export function tabStaff(p: Part, db: ReadingsDb, style: Style, optType: string, o: TabStaffOpts): TabStaff | { error: string } {
  const shownRows = tabRows(p, db);
  if ('error' in shownRows) return shownRows;
  const { rows: all, nMain } = shownRows;
  const { shortenPauses, hebrewUnderMusic, translitTropes, aux, tabs } = o;
  try {
    // The same closing flags Play gives this tab and its repeat (Esther: END_OF_CHAPTER, no END_OF_ALIYAH; the tab
    // before a repeat plain, the repeat closing as the tab would), so staff == chant.
    const parts = playParts([p]);
    const flags = partFlagsFor(optType, parts, style);
    const base = { ...melodyOptsFor(CHANT_OPTS, optType), ...(shortenPauses && { shortenPauses: true }), ...(aux && { aux }) };
    const itemsOf = (rs: ReadingRow[], i: number) => {
      const events = melodyFor(rs, style, { ...base, ...(flags?.(i, rs) ?? {}) });
      const items = hebrewUnderMusic ? staffItems(events, rs, hebrewLyrics(rs), undefined, staffSpelling(style))
        : translitTropes ? staffItems(events, rs, withVerseColon(rs, translitLyrics(rs)), translitMarks(rs), staffSpelling(style))
        : staffItems(events, rs, translitLyrics(rs), undefined, staffSpelling(style));
      return { events, items };
    };
    const main = itemsOf(all.slice(0, nMain), 0);
    if (!main.events.length) return { error: `the "${style.name.trim()}" melody gives no notes for this passage` };
    const again = parts.length > 1 && all.length > nMain ? itemsOf(all.slice(nMain), 1) : null;
    const n = main.events.length;
    const items = again
      ? markNaturals([...main.items, ...again.items.map((it) => ({ ...it, ev: it.ev + n, verse: it.verse + nMain }))])
      : main.items;
    const f0 = flags?.(0, all.slice(0, nMain));
    const decor = staffDecor(items, all, optType, p, {
      last: tabs.at(-1)?.key === p.key,
      endOfBook: !!f0?.endOfBook,
      ...(again && parts[1] && { again: { at: main.items.length, marker: partMarker(parts[1]) ?? parts[1].key } }),
    });
    return { items, decor, rows: all, againEv: n };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
