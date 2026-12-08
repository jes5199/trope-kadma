// A tutorial page (Word "filtered HTML", placeholders already filled: core/tutor/page.ts) → safe HTML for the lesson
// pane. Browser only (DOMParser). An ALLOWLIST rebuild: the parsed page is walked and a NEW tree is built from it, so
// nothing the walk did not look at can survive.
//  - Tags in TAGS are rebuilt with only the attributes in ATTRS (values checked); tags in REMOVE go with everything in
//    them; any other tag (Word's <o:p>, <w:…>, <a>, <font>-likes we do not know …) is unwrapped: dropped, its children
//    kept AND walked. <a> is unwrapped rather than removed: Word wraps headings in <a name=…> anchors.
//  - style: parsed into declarations; only the properties in STYLE_PROPS are kept, and only values made of plain
//    characters (no "(", "\", "@", "<", ">", quotes other than in font-family, no "url", "expression", "image-set").
//  - img src: data:image/(png|jpe?g|gif|bmp) base64, or a relative path inside the page's own folder (→
//    /content/tutorials/ or /content/help/, lower case: the base is one of IMG_BASES, never taken from the page);
//    anything else drops the image.
//  - links (M10 Help only): an <a href> that the caller's resolver maps to a page NUMBER becomes
//    <span class="tt-help-link" data-help-page="N" role="link" tabindex="0">; the viewer opens page N on a click. The
//    href itself never reaches the output. A link the resolver refuses is unwrapped (text kept), as in the tutorials.
//  - our own filled-in spans keep class tt-heb, dir and lang.
//  - runs set in the legacy trope fonts "TGBTfT"/"TGBTrope" (16 pages): each group of adjacent such runs is one
//    visual-order string, decoded by core/tutor/tgbt.ts into Unicode Hebrew in logical order, drawn in our Hebrew font
//    in <span class="tt-tgbt" dir="rtl" lang="he">, each piece keeping its run's colour and size (2A: the red
//    etnachta under a black box). A code the table does not know is drawn ◌ (class tt-tgbt-unknown). R-TUTOR-TGBT.
import { decodeTgbt, type TgbtOut } from '../../core/tutor/tgbt';

const TAGS = new Set(['p', 'div', 'span', 'br', 'b', 'i', 'u', 'em', 'strong', 'font', 'table', 'tr', 'td', 'th', 'tbody',
  'thead', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img', 'sup', 'sub', 'center', 'hr']);
const REMOVE = new Set(['area', 'map', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'video', 'audio',
  'source', 'track', 'picture', 'canvas', 'svg', 'math', 'form', 'input', 'button', 'textarea', 'select', 'option', 'base',
  'meta', 'link', 'script', 'noscript', 'template', 'style', 'title', 'head', 'xml']);
const ATTRS = new Set(['align', 'valign', 'colspan', 'rowspan', 'width', 'height', 'size', 'color', 'face', 'dir', 'style',
  'class', 'lang', 'title']);
const STYLE_PROPS = new Set(['color', 'background-color', 'font', 'font-family', 'font-size', 'font-weight', 'font-style',
  'font-variant', 'text-align', 'text-decoration', 'text-indent', 'text-transform', 'line-height', 'letter-spacing',
  'word-spacing', 'white-space', 'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'width', 'height', 'border', 'border-top', 'border-right',
  'border-bottom', 'border-left', 'border-width', 'border-style', 'border-color', 'border-collapse', 'vertical-align',
  'direction']);

export const TGBT_UNKNOWN_TITLE = 'A symbol of the original\'s own trope font that is not converted yet';
const TGBT_FONT = /font-family:\s*["']?TGBT(fT|rope)\b/i;
/** Accents (drawn by TT Ink Marks) and meteg (TT Ink Marks and TT Ink Meteg); everything else is TT Ink Letters'. */
const ACCENT = /[\u0591-\u05AF]/, METEG = '\u05BD';
const isTgbt = (n: Node | null): boolean => n?.nodeType === 1 && TGBT_FONT.test((n as Element).getAttribute('style') ?? '');

/** C0 controls, DEL and whitespace out: what a URL or CSS parser would skip over. */
const squash = (s: string) => s.replace(/[\u0000-\u0020\u007F-\u009F\u00AD\u200B-\u200F\u2028\u2029\uFEFF]/g, '');

const PLAIN_ATTR = /^[\w.%#\- ,]{0,60}$/;
function cleanAttr(tag: string, name: string, value: string): string | null {
  switch (name) {
    case 'style': return cleanStyle(value);
    // tt-help-link is reserved for the links this file makes (sanitizeHelpHtml).
    case 'class': return /^tt-[a-z-]+$/.test(value) && value !== 'tt-help-link' ? value : null;
    case 'dir': return /^(rtl|ltr|auto)$/i.test(value) ? value.toLowerCase() : null;
    case 'lang': return /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(value) ? value : null;
    case 'title': return value.length <= 200 ? value : null;
    case 'face': return /^[\w ,"'-]{0,80}$/.test(value) ? value : null;
    default: return tag !== 'img' || name === 'width' || name === 'height' || name === 'align' ? (PLAIN_ATTR.test(value) ? value : null) : null;
  }
}

const BAD_VALUE = /[()\\@<>{};]|url|expression|image-set|javascript|behavior|binding/i;
export function cleanStyle(style: string): string | null {
  const out: string[] = [];
  for (const decl of style.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim().toLowerCase();
    let value = decl.slice(i + 1).trim();
    if (!STYLE_PROPS.has(prop) || !value || BAD_VALUE.test(squash(value))) continue;
    // Quotes only around font names.
    if (/["']/.test(value) && prop !== 'font-family' && prop !== 'font') continue;
    if (/["']/.test(value) && !/^(\s*("[\w -]*"|'[\w -]*'|[\w -]+)\s*,?)+$/.test(value)) continue;
    value = value.replace(/\s+/g, ' ');
    out.push(`${prop}: ${value}`);
  }
  return out.length ? out.join('; ') : null;
}

/** The folders a page's relative image may resolve under. */
export const IMG_BASES = { tutorials: '/content/tutorials/', help: '/content/help/' } as const;
export type ImgBase = keyof typeof IMG_BASES;

const DATA_IMG = /^data:image\/(png|jpe?g|gif|bmp);base64,[A-Za-z0-9+/=]+$/i;
const REL_IMG = /^[A-Za-z0-9_][A-Za-z0-9_. -]*(\/[A-Za-z0-9_][A-Za-z0-9_. -]*)*$/;
export function cleanImgSrc(src: string, base: ImgBase = 'tutorials'): string | null {
  const prefix = Object.prototype.hasOwnProperty.call(IMG_BASES, base) ? IMG_BASES[base] : null;
  if (prefix === null) return null;
  const s = src.trim();
  const flat = squash(s);
  if (DATA_IMG.test(flat)) return flat;
  if (/[\u0000-\u001F\u007F]/.test(s)) return null;
  let rel: string;
  try { rel = decodeURIComponent(s); } catch { return null; }
  if (!REL_IMG.test(rel) || rel.split('/').some((seg) => seg === '.' || seg === '..' || /^\.+$/.test(seg))) return null;
  return `${prefix}${rel.split('/').map((seg) => encodeURIComponent(seg.toLowerCase())).join('/')}`;
}

export function sanitizeTutorialHtml(html: string): string {
  return sanitizeHtml(html, 'tutorials', null);
}

/** A help page (M10): images under /content/help/, and links between pages through `link` (href → page number, or
 *  null to drop the link and keep its text). */
export function sanitizeHelpHtml(html: string, link: (href: string) => number | null): string {
  return sanitizeHtml(html, 'help', link);
}

function sanitizeHtml(html: string, base: ImgBase, link: ((href: string) => number | null) | null): string {
  const src = new DOMParser().parseFromString(html, 'text/html');
  const out = document.implementation.createHTMLDocument('');
  const root = out.createElement('div');

  // A word with a mark coloured apart from its letter (2A: the green mercha under a black kaf). A span around one mark
  // does not colour it in Chromium (docs/UNICODE-DISPLAY.md G2), so, as the reader (ui/paint.ts inkLayers): the word
  // whole in flow and transparent (.tt-tx, selectable), and aria-hidden ink layers over it, coloured per cluster. Every
  // layer is the COMPLETE word, set in an ink font (Ezra SIL with some outlines removed, its shaping tables unchanged:
  // scripts/build-ink-fonts.py, docs/UNICODE-DISPLAY.md "Ink fonts"), so each glyph is where the word has it (tt-u0s;
  // until then a 'letters' layer was the word minus its coloured marks, and Ezra sets a vowel beside an accent below,
  // so that layer's vowels and clusters drifted):
  //  - tt-ink-letters (TT Ink Letters: all but the accents U+0591-05AF and meteg): each cluster in its letter's colour;
  //  - tt-ink-marks (TT Ink Marks: the accents and meteg): each cluster in its accent's colour (its meteg's when that is
  //    its only accent), else its letter's;
  //  - tt-ink-meteg (TT Ink Meteg), only when a cluster's meteg is coloured apart from its other accent.
  // A vowel, dagesh or dot from another run takes the letter's colour (in the 16 pages they always share it:
  // tests/unit/tgbt.test.ts). The font size goes on the word, so every layer's line box matches the word's.
  const inkWord = (clusters: TgbtOut[][], styles: (string | null)[]) => {
    const decl = (st: string | null) => new Map((st ?? '').split(';').map((x) => x.split(':').map((y) => y.trim()) as [string, string]).filter(([k, v]) => k && v));
    const sizes = clusters.flat().map((p) => decl(styles[p.src]).get('font-size')).filter(Boolean);
    const size = sizes[0];
    const style = (src: number, color?: string) => {
      const m = decl(styles[src]);
      if (size && m.get('font-size') === size) m.delete('font-size');
      if (color) m.set('color', color);
      return m.size ? [...m].map(([k, v]) => `${k}: ${v}`).join('; ') : null;
    };
    const colorOf = (src: number) => decl(styles[src]).get('color') ?? 'black';
    const word = out.createElement('span');
    word.setAttribute('class', 'tt-tgbt tt-layered');
    word.setAttribute('dir', 'rtl');
    word.setAttribute('lang', 'he');
    if (size) word.setAttribute('style', `font-size: ${size}`);
    const layer = (cls: string, segs: { text: string; style: string | null }[]) => {
      const l = out.createElement('span');
      l.setAttribute('class', cls);
      if (cls !== 'tt-tx') l.setAttribute('aria-hidden', 'true');
      for (const g of segs) {
        const s = out.createElement('span');
        if (g.style) s.setAttribute('style', g.style);
        s.textContent = g.text;
        l.appendChild(s);
      }
      word.appendChild(l);
    };
    const full = (c: TgbtOut[]) => c.map((p) => p.text).join('');
    const ink = clusters.map((c) => {
      const letter = colorOf(c[0].src);
      const of = (kind: (p: TgbtOut) => boolean) => c.find(kind) && colorOf(c.find(kind)!.src);
      const acc = of((p) => ACCENT.test(p.text)), met = of((p) => p.text.includes(METEG));
      const marks = acc ?? met ?? letter;
      return { letter, marks, meteg: met && met !== marks ? met : null };
    });
    layer('tt-tx', clusters.map((c) => ({ text: full(c), style: style(c[0].src) })));
    layer('tt-ink tt-ink-letters', clusters.map((c, i) => ({ text: full(c), style: style(c[0].src, ink[i].letter) })));
    layer('tt-ink tt-ink-marks', clusters.map((c, i) => ({ text: full(c), style: style(c[0].src, ink[i].marks) })));
    if (ink.some((k) => k.meteg)) {
      layer('tt-ink tt-ink-meteg', clusters.map((c, i) => ({ text: full(c), style: style(c[0].src, ink[i].meteg ?? 'transparent') })));
    }
    return word;
  };

  // A group of adjacent trope-font runs → decoded Hebrew; each piece styled as the run it came from (minus the font).
  const tgbtGroup = (group: Element[], into: Element) => {
    const styles: (string | null)[] = [];
    const chars: { ch: string; src: number }[] = [];
    const walk = (node: Node, decls: Map<string, string>) => {
      if (node.nodeType === 3) {
        const st = cleanStyle([...decls].map(([k, v]) => `${k}:${v}`).join(';'));
        let src = styles.indexOf(st);
        if (src < 0) { src = styles.length; styles.push(st); }
        for (const ch of node.nodeValue ?? '') chars.push({ ch, src });
        return;
      }
      if (node.nodeType !== 1 || REMOVE.has((node as Element).tagName.toLowerCase())) return;
      const mine = new Map(decls);
      for (const d of ((node as Element).getAttribute('style') ?? '').split(';')) {
        const i = d.indexOf(':');
        const prop = d.slice(0, i).trim().toLowerCase();
        if (i > 0 && prop !== 'font-family' && prop !== 'font') mine.set(prop, d.slice(i + 1).trim());
      }
      for (let c = node.firstChild; c; c = c.nextSibling) walk(c, mine);
    };
    for (const g of group) walk(g, new Map());
    const d = decodeTgbt(chars);
    const put = (o: TgbtOut, to: Element) => {
      const st = styles[o.src];
      if (!st && !o.unknown) { to.appendChild(out.createTextNode(o.text)); return; }
      const span = out.createElement('span');
      if (st) span.setAttribute('style', st);
      if (o.unknown) { span.setAttribute('class', 'tt-tgbt-unknown'); span.setAttribute('title', TGBT_UNKNOWN_TITLE); }
      span.textContent = o.text;
      to.appendChild(span);
    };
    d.before.forEach((o) => put(o, into));
    // (a mark on the place-holder box or a dotted circle is a run of its own, so its span colours it: no layers)
    const layered = d.clusters.some((c) => !/^[\u25A1\u25CC]/.test(c[0].text) && c.some((p) => p.src !== c[0].src));
    if (d.heb.length && !layered) {
      const heb = out.createElement('span');
      heb.setAttribute('class', 'tt-tgbt');
      heb.setAttribute('dir', 'rtl');
      heb.setAttribute('lang', 'he');
      d.heb.forEach((o) => put(o, heb));
      into.appendChild(heb);
    } else if (d.heb.length) into.appendChild(inkWord(d.clusters, styles));
    d.after.forEach((o) => put(o, into));
  };

  const build = (from: Node, into: Element) => {
    for (let n: Node | null = from.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { into.appendChild(out.createTextNode(n.nodeValue ?? '')); continue; }
      if (n.nodeType !== 1) continue; // comments, processing instructions …
      const el = n as Element;
      const tag = el.tagName.toLowerCase();
      if (REMOVE.has(tag)) continue;
      if (isTgbt(el)) {
        const group: Element[] = [el];
        while (isTgbt(group[group.length - 1].nextSibling)) group.push(group[group.length - 1].nextSibling as Element);
        tgbtGroup(group, into);
        n = group[group.length - 1];
        continue;
      }
      if (tag === 'a' && link && el.hasAttribute('href')) {
        const n = link(el.getAttribute('href') ?? '');
        if (n !== null && Number.isSafeInteger(n) && n >= 0) {
          const span = out.createElement('span');
          span.setAttribute('class', 'tt-help-link');
          span.setAttribute('data-help-page', String(n));
          span.setAttribute('role', 'link');
          span.setAttribute('tabindex', '0');
          build(el, span);
          into.appendChild(span);
          continue;
        }
      }
      if (!TAGS.has(tag)) { build(el, into); continue; } // unwrap: children kept and walked
      const copy = out.createElement(tag);
      for (const a of Array.from(el.attributes)) {
        const name = a.name.toLowerCase();
        if (!ATTRS.has(name)) continue;
        const v = cleanAttr(tag, name, a.value);
        if (v !== null) copy.setAttribute(name, v);
      }
      if (tag === 'img') {
        const s = cleanImgSrc(el.getAttribute('src') ?? '', base);
        if (s === null) continue;
        copy.setAttribute('src', s);
        copy.setAttribute('alt', '');
        into.appendChild(copy);
        continue;
      }
      build(el, copy);
      into.appendChild(copy);
    }
  };
  if (src.body) build(src.body, root);
  return root.innerHTML;
}
