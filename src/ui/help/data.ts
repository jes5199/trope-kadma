// The user guide's content (M10 Help), fetched on first use: the TOC and index XML, then each page as it is opened
// (bytes decoded by core/tutor/decode.ts: several pages are UTF-16, one windows-1252), sanitised with the pages' links
// mapped to TOC page numbers (core/help/guide.ts resolveHelpHref). Names are asked in lower case: the dev server
// folds case and the static build copies help/ lower-cased (tools/static-assets-plugin.ts).
import { indexRows, parseIndex, parseToc, resolveHelpHref, type HelpIndexRow, type HelpToc } from '../../core/help/guide';
import { fetchDecoded } from '../tutor/data';
import { sanitizeHelpHtml } from '../tutor/sanitize';

export type HelpData = { toc: HelpToc; index: HelpIndexRow[] };

export const helpUrl = (file: string) => `/content/help/${encodeURIComponent(file.toLowerCase())}`;

let data: Promise<HelpData> | null = null;
/** Loaded once; a failure is not cached (the next open retries). */
export function loadHelp(): Promise<HelpData> {
  data ??= Promise.all([fetchDecoded(helpUrl('uhtoc.xml')), fetchDecoded(helpUrl('uhindex.xml'))])
    .then(([t, i]) => { const toc = parseToc(t); return { toc, index: indexRows(parseIndex(i), toc) }; })
    .catch((e: Error) => { data = null; throw e; });
  return data;
}

const pages = new Map<string, Promise<string>>();
/** Page `n` of the TOC as safe HTML. */
export function loadHelpPage(toc: HelpToc, n: number): Promise<string> {
  const file = toc.pages[n].source;
  let p = pages.get(file);
  if (!p) {
    p = fetchDecoded(helpUrl(file)).then((html) => sanitizeHelpHtml(html, (href) => resolveHelpHref(href, toc)));
    pages.set(file, p);
    p.catch(() => pages.delete(file));
  }
  return p;
}
