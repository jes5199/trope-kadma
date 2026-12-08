// The built-in "Installation and User's Guide" (M10 Help): its table of contents (help/uhtoc.xml), its index
// (help/uhindex.xml) and the links between its pages. Pure.
//
// The data (TT_DATA_DIR/help, verbatim from the original's Help-TT6 folder):
//  - uhtoc.xml: <helpbook name="Default"> → <chapter name> → <page name source key desc>. source is URL-encoded
//    ("Copyright%20notices.html"); key is the page's comma-separated keywords.
//  - uhindex.xml: <helpindex> → <topic name source>, sorted, a keyword once per page it names.
// Observed (shots/melodyhelp/panel-help-button-opens-users-guide.png): the viewer's Contents tab is a tree of the
// chapters (book icons, + / −) and their pages; the panel's Help opens it with "Viewing and Hearing readings" expanded
// and "Adjusting Audio options" selected.
import { parseXml } from '../xml';

export type HelpPage = {
  /** the TOC title, verbatim */
  name: string;
  /** the page's file name, URL-decoded ("Copyright notices.html") */
  source: string;
  keys: string[];
  desc: string;
  /** index into HelpToc.chapters */
  chapter: number;
};
export type HelpChapter = { name: string; pages: number[] };
export type HelpToc = { chapters: HelpChapter[]; /** every page, in TOC order */ pages: HelpPage[] };
export type HelpIndexEntry = { name: string; source: string };
/** An Index row: the keyword and the TOC page it opens. */
export type HelpIndexRow = { name: string; target: number };

/** The viewer's title bar (the shot). */
export const HELP_TITLE = "TropeTrainer(tm) software Installation and User's Guide";

/** The pages the app's Help buttons open (by file name). */
export const HELP_TOPIC = {
  /** the toolbar Help menu's "Help for this window": "TropeTrainer Main Window" (reference batch 17, 5c-help-window.png) */
  main: 'MainWindow-TT6.html',
  /** the What you hear panel's Help (observed: the shot) */
  hear: 'AudioSettings.html',
  /** the What you see panel's Help: "Adjusting Viewing options" (reference batch 17, 5a; confirmed in a FRESH Help window,
   *  reference batch 22 item 5, shots/b22/5c: "Viewing and Hearing readings" expanded, this page selected). */
  see: 'ViewOptions.html',
  /** the Manage sections dialog's Help: "Managing Aliyot and Chapters" (reference batch 17, 5b; the dialog stays open). */
  manage: 'ManageAliyahs-TT6.html',
  /** the Tutor dialog's ("Select a training option") Help: "Opening a tutorial".
   *  UNVERIFIED (R-HELP-TUTOR, tt-fqj): not observed live. */
  tutor: 'OpenTutorial-TT6.html',
  /** the Custom readings form's Help: "Create and Open Custom Readings" (the page's own title).
   *  UNVERIFIED (R-HELP-CUSTOM): not observed live. */
  custom: 'CustomReadings-TT6.html',
  /** the Jewish Calendar dialog's Help: "Using the Jewish Calendar" (keys "Jewish calendar, Finding a reading").
   *  UNVERIFIED (tt-9n3): not observed live. */
  calendar: 'HebrewCalendar-TT6.html',
  /** the Recent dialog's Help: "Open Recent Readings and Tutorials" (keys "Open recent reading, Recent readings …").
   *  UNVERIFIED (tt-ymn): not observed live. */
  recent: 'Navigator-TT6.html',
  /** Select reading's Help: "Selecting a new reading" (keys "Open reading, Select reading, Find reading").
   *  UNVERIFIED (tt-h5l): not observed live. */
  select: 'SelectReading-TT6.html',
  /** the Print options dialog's Help: "Print texts or music". UNVERIFIED (tt-10f): not observed live. */
  print: 'Printing-TT6.html',
  /** Export readings' Help: "Export readings to iTunes" (the only page about the dialog; ours downloads audio instead).
   *  UNVERIFIED (tt-v0n): not observed live. */
  export: 'iTunesExport-TT6.html',
} as const;

const dec = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

export function parseToc(xml: string): HelpToc {
  const doc = parseXml(xml);
  const chapters: HelpChapter[] = [];
  const pages: HelpPage[] = [];
  const chs = doc.getElementsByTagName('chapter');
  for (let c = 0; c < chs.length; c++) {
    const ch = chs[c];
    const ps = ch.getElementsByTagName('page');
    const idx: number[] = [];
    for (let p = 0; p < ps.length; p++) {
      const e = ps[p];
      idx.push(pages.length);
      pages.push({
        name: e.getAttribute('name') ?? '',
        source: dec(e.getAttribute('source') ?? ''),
        keys: (e.getAttribute('key') ?? '').split(',').map((k) => k.trim()).filter(Boolean),
        desc: e.getAttribute('desc') ?? '',
        chapter: chapters.length,
      });
    }
    chapters.push({ name: ch.getAttribute('name') ?? '', pages: idx });
  }
  return { chapters, pages };
}

export function parseIndex(xml: string): HelpIndexEntry[] {
  const doc = parseXml(xml);
  const out: HelpIndexEntry[] = [];
  const ts = doc.getElementsByTagName('topic');
  for (let i = 0; i < ts.length; i++) {
    out.push({ name: (ts[i].getAttribute('name') ?? '').trim(), source: dec(ts[i].getAttribute('source') ?? '') });
  }
  return out;
}

/** The TOC page for a file name, case-insensitively; -1 when none. */
export function pageOf(toc: HelpToc, source: string): number {
  const s = source.toLowerCase();
  return toc.pages.findIndex((p) => p.source.toLowerCase() === s);
}

/**
 * The Index tab's rows: every entry its own row, in file order (the file is sorted), duplicates kept ("Activating" twice:
 * reference batch 17, shots/b17/5-help-index-tab.png); entries naming no TOC page are dropped.
 */
export function indexRows(entries: HelpIndexEntry[], toc: HelpToc): HelpIndexRow[] {
  return entries.flatMap((e) => { const target = pageOf(toc, e.source); return target < 0 ? [] : [{ name: e.name, target }]; });
}

/** A page name compared loosely: lower case, no extension, no spaces. The pages link to two of their siblings by
 *  older names ("Audio%20settings.htm" for AudioSettings.html, "View%20options.htm" for ViewOptions.html: their
 *  image folders still carry the old names, "Audio settings_files"), which this folds together.
 *  UNVERIFIED (R-HELP-OLDLINKS): whether the original follows those links (its viewer is not rendered under Wine yet). */
const loose = (s: string) => s.toLowerCase().replace(/\.html?$/, '').replace(/ /g, '');

/** An <a href> on a help page → the TOC page it opens, or null (a mailto:, a remote URL, a path that climbs, a page
 *  not in the guide such as "MainWindow-TT5.html"). Only a bare file name ending .htm / .html is followed; a #fragment
 *  is ignored. The viewer is handed the page's NUMBER, never the href. */
export function resolveHelpHref(href: string, toc: HelpToc): number | null {
  const h = href.trim();
  if (!h || /[\u0000-\u001F\u007F\\]/.test(h)) return null;
  const noFrag = h.split('#')[0];
  if (!noFrag || noFrag.includes('?')) return null;
  let name: string;
  try { name = decodeURIComponent(noFrag); } catch { return null; }
  // A bare file name: no scheme, no directory, no "..".
  if (!/^[A-Za-z0-9_][A-Za-z0-9_ .()-]*\.html?$/i.test(name) || name.includes('..')) return null;
  const exact = pageOf(toc, name);
  if (exact >= 0) return exact;
  const l = loose(name);
  const hits = toc.pages.map((p, i) => (loose(p.source) === l ? i : -1)).filter((i) => i >= 0);
  return hits.length === 1 ? hits[0] : null;
}
