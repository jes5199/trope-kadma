// How a tab of the mobile reader closes: its last trope group's colour (End of Aliyah / End of Book), as the workalike's
// ReadingView colours it (ui/docStaff.ts docClosings: the flags of a call over every tab, ui/chant.ts partFlagsFor, so
// the colours are what Play sings: a haftarah's non-last sections close plain, the tab before a repeat is plain, a tab
// with a folded repeat closes in the repeat). Then the tab's groups, closed (ReadingView's per-block colorGroups).
// White words finding, owner request: tabWords alone never closes a tab. Pure.
import { tabParts, type SedrotOption } from '../core/catalog/sedrot';
import { playParts, type PlayPart } from '../core/speak/sections';
import { colorGroups, type WordGroup } from '../core/tropes/colors';
import type { Style } from '../core/melody/tropedef';
import type { ReadingRow, ReadingsDb } from '../core/readings';
import { partFlagsFor } from '../ui/chant';
import { tabRows } from '../ui/store';
import type { InfoVerse } from '../ui/wordInfo';

export type Closing = { endOfAliyah: boolean; endOfBook: boolean };

/** The closing of tab `tabKey` of `option` (undefined: none known, e.g. a range that does not expand). */
export function tabClosing(option: SedrotOption, tabKey: string, db: ReadingsDb, style: Style | null | undefined): Closing | undefined {
  const segs: { part: PlayPart; rows: ReadingRow[]; key: string }[] = [];
  for (const t of tabParts(option)) {
    const tr = tabRows(t, db);
    if ('error' in tr) { if (t.key === tabKey) return undefined; continue; }
    const pp = playParts([t]);
    segs.push({ part: pp[0], rows: tr.rows.slice(0, tr.nMain), key: t.key });
    if (pp[1] && tr.rows.length > tr.nMain) segs.push({ part: pp[1], rows: tr.rows.slice(tr.nMain), key: t.key });
  }
  try {
    const flags = partFlagsFor(option.type, segs.map((s) => s.part), style ?? undefined);
    let out: Closing | undefined;
    segs.forEach((s, i) => {
      if (s.key !== tabKey) return;
      const f = flags?.(i, s.rows);
      if (f) out = { endOfAliyah: !!f.endOfAliyah, endOfBook: !!f.endOfBook }; // the repeat's, when the tab has one
    });
    return out;
  } catch { return undefined; }
}

/** The tab's trope groups with its closing (ReadingView: its own rows, then a folded repeat's, which closes instead). */
export function closedGroups(info: readonly InfoVerse[], nMain: number, tehillim: boolean, close: Closing | undefined): (WordGroup | null)[][] {
  const c = close ?? {};
  const again = info.slice(nMain);
  return [...colorGroups(info.slice(0, nMain), { tehillim, ...(again.length ? {} : c) }), ...(again.length ? colorGroups(again, { tehillim, ...c }) : [])];
}
