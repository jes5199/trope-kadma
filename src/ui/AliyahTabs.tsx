import { tabParts, type Part, type SedrotOption } from '../core/catalog/sedrot';
import type { VerseRange } from '../core/catalog/range';
import { bookAbbrev } from './books';

export const rangeLabel = (r: VerseRange) => `${bookAbbrev(r.book)} ${r.from.ch}:${r.from.v}-${r.to.ch}:${r.to.v}`;

/** tt-tzv (shots/b9/tabs-book*.png): the original draws a long row as plain chapter numbers with no tick boxes, the
 *  tabs sharing the row's width (Tehillim Books 1 and 5: 40 and 44 tabs), and a shorter one as ticked "Ch. N" tabs
 *  (Books 3 / 4: 17; Book 2: 32, though that row is wider than its window). Reference batch 13 item 2: the switch is by
 *  count, not width (Book 3 stays ticked and Book 1 plain in a 1000 px window). UNVERIFIED: where between 33 and 40
 *  the switch is; no catalog option has 33-39 tabs and a custom reading cannot be Tehillim (its types are Torah,
 *  Haftarah, Megillah and High Holidays Torah only), so neither ours nor the original can show the cut-off. */
export const PLAIN_TABS_OVER = 32;
export const plainTabs = (tabs: readonly Part[]) => tabs.length > PLAIN_TABS_OVER;
/** A plain tab's label: the chapter number alone ("Ch. 107" → "107"). */
const plainLabel = (label: string) => label.replace(/^Ch\. /, '');

/** `ticked[key]`: the tab is included in playback (absent = ticked). Play chains the shown tab and the following
 *  ticked tabs into one call (App.onPlay, src/core/speak/playFrom.ts). As in the original, a tab's checkbox does not
 *  toggle by itself: it opens the "Manage sections" dialog (`onManage`; ManageSections.tsx). An unticked tab is
 *  greyed out. A plain row has no tick boxes, so Manage sections is not reachable from it and every tab stays
 *  ticked: Play runs through every chapter (reference batch 13 item 3: no other way into Manage sections; a left click
 *  anywhere on a plain tab, its edge included, or a right click jumps to that chapter, and no menu opens). On a ticked
 *  row a right click acts as a left click too (reference b19 4, Tehillim Book 2 "Ch. 50"): on the label it jumps to the
 *  chapter (4a), on the tick box it opens Manage sections (4b), no menu. The Torah aliyah row likewise (reference b30 5,
 *  Mattot+Masei Chamishi: label → NUM 33:50, tick box → Manage sections). UNVERIFIED for the Haftarah row. */
export function AliyahTabs({ option, active, onPick, ticked, onManage }: {
  option: SedrotOption; active: string; onPick(k: string): void; ticked: Record<string, boolean>; onManage(): void;
}) {
  const tabs = tabParts(option);
  const plain = plainTabs(tabs);
  return (
    <nav class={`tabs${plain ? ' plain' : ''}`} aria-label="Aliyot">
      {tabs.map((p) => (
        <div
          key={p.key}
          class={`tab${p.key === active ? ' on' : ''}${(ticked[p.key] ?? true) ? '' : ' off'}`}
          onClick={plain ? () => onPick(p.key) : undefined}
          onContextMenu={plain ? (e) => { e.preventDefault(); onPick(p.key); } : undefined}
        >
          {!plain && (
            <input
              type="checkbox"
              aria-label={`Manage sections (${p.label})`}
              title="Manage sections"
              checked={ticked[p.key] ?? true}
              onClick={(e) => { e.preventDefault(); onManage(); }}
              onContextMenu={(e) => { e.preventDefault(); onManage(); }}
            />
          )}
          <button type="button" onClick={plain ? undefined : () => onPick(p.key)}
            onContextMenu={plain ? undefined : (e) => { e.preventDefault(); onPick(p.key); }} aria-current={p.key === active ? 'page' : undefined}>
            <span class="tab-name">{plain ? plainLabel(p.label) : p.label}</span>
            {!p.hideRange && <span class="tab-range">{rangeLabel(p.range)}</span>}
          </button>
        </div>
      ))}
    </nav>
  );
}
