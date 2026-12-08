// The "Manage sections" dialog's state (tt-nhw; docs/OBSERVED.md batch 4, shots/m4/m4-manage-sections-dialog.png).
// Observed for B'reisheet / Shabbat: the tree is headed "B'reisheet: Shabbat:" and lists one checkbox per section,
// "Kohen: GEN1:1-2:3" … "Maftir: GEN6:5-6:8": the sedrot attribute name in title case, then the raw range string.
// UNVERIFIED: chapter-tab readings (Esther, Tehillim …) list one row per tab here, "Ch. N: EST2:1-2:23"; the
// clipboard text's exact format; whether a double-click closes the dialog (here it stays open).
import { tabParts, type Part, type SedrotOption } from '../core/catalog/sedrot';

export type SectionRow = { key: string; label: string };
/** tab key → ticked; absent = ticked (App's per-reading tick map). */
export type Ticks = Record<string, boolean>;

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/** The raw range's book prefix ("GEN" of "GEN1:1-2:3", "1KI" of "1KI1:1-1:31"). */
const bookPrefix = (raw: string) => /^(\d?[A-Za-z]+)/.exec(raw)?.[1] ?? '';

/** One row per tab of the option, labelled as the original's tree. */
export function sectionRow(p: Part): SectionRow {
  const [base, ch] = p.key.split('.');
  if (p.label.startsWith('Ch. ') || ch !== undefined) {
    const { from, to } = p.range;
    return { key: p.key, label: `${p.label}: ${bookPrefix(p.raw)}${from.ch}:${from.v}-${to.ch}:${to.v}` };
  }
  return { key: p.key, label: `${titleCase(base)}: ${p.raw}` };
}

export const sectionRows = (o: SedrotOption): SectionRow[] => tabParts(o).map(sectionRow);

/** The tree's heading: "<Reading>: <Option>:". */
export const treeHeading = (reading: string, option: string) => (option ? `${reading}: ${option}:` : `${reading}:`);

/** The dialog's working copy: every row explicit (absent in App's map = ticked). */
export const initialChecks = (rows: readonly SectionRow[], ticked: Ticks): Ticks =>
  Object.fromEntries(rows.map((r) => [r.key, ticked[r.key] ?? true]));

export const toggle = (c: Ticks, key: string): Ticks => ({ ...c, [key]: !c[key] });
export const checkAll = (c: Ticks): Ticks => Object.fromEntries(Object.keys(c).map((k) => [k, true]));
export const clearAll = (c: Ticks): Ticks => Object.fromEntries(Object.keys(c).map((k) => [k, false]));

/** Ctrl-C / Command-C: the tree as text, one section per line, "[x]" ticked, "[ ]" hidden. */
export function copyText(heading: string, rows: readonly SectionRow[], c: Ticks): string {
  return [heading, ...rows.map((r) => `  [${c[r.key] ? 'x' : ' '}] ${r.label}`)].join('\n') + '\n';
}

/** OK: the tab to show afterwards, the first section's (the reading jumps back to its first verse). */
export const firstSection = (rows: readonly SectionRow[]): string | null => rows[0]?.key ?? null;
