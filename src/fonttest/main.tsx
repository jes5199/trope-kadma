// Private font test page (fonts.html): hard te'amim cases × candidate fonts, side by side, plus
// programmatic checks (fallback, mark advance/dotted circle, detached span marks). Screenshotted by
// scripts/fonttest-shots.ts in Chromium, Firefox and WebKit. URL params: ?fonts=noto,ezra
// ?cases=1a,4-gen1_1 ?sections=1,2 ?w=300 (column width px) ?px=30 (Hebrew size).
import { render } from 'preact';
import '../ui/styles.css';
import './fonttest.css';
import { renderVerse, type RenderedWord } from '../core/notation/render';
import { layoutLines, type Piece } from '../ui/layout';
import { Seg } from '../ui/ReadingView';
import { CANDIDATES, familyOf, fontFaceCss, type Candidate } from './fonts';
import { CASES, SECTIONS, type Case, type Item } from './cases';

type Row = { book: string; chapter: number; verse: number; text: string };
type Lined = { lines: Piece[][]; words: RenderedWord[]; note?: string; plain?: string };

export type CellCheck = {
  caseId: string; fontId: string;
  /** document.fonts.check for the face (null: no web font). */
  fontsCheck: boolean | null;
  clusters: number;
  /** Clusters whose metrics change with the fallback font: some char came from fallback. */
  fallback: string[];
  /** Clusters the fallback detector cannot see (both probe fonts draw them identically). */
  blind: string[];
  /** Clusters wider than their base letter by > 0.15em: a spacing mark or a dotted circle. */
  advance: string[];
};
export type FontTestState = { ready: boolean; error?: string; checks: CellCheck[]; userAgent: string };
declare global { interface Window { __fonttest?: FontTestState } }

const params = new URLSearchParams(location.search);
const list = (k: string) => params.get(k)?.split(',').filter(Boolean) ?? null;
const fontIds = list('fonts');
const caseIds = list('cases');
const sections = list('sections')?.map(Number) ?? null;
const colW = Number(params.get('w') ?? 300);
/** Hebrew size in px (the app uses 30; ?px=48 for legible screenshots: GPOS offsets scale with the size). */
const px = Number(params.get('px') ?? 30);
const fonts = CANDIDATES.filter((c) => !fontIds || fontIds.includes(c.id));
const cases = CASES.filter((c) => (!caseIds || caseIds.includes(c.id)) && (!sections || sections.includes(c.section)));

const style = document.createElement('style');
style.textContent = fontFaceCss() + '\n@font-face { font-family: "FT NotDef"; src: url("/fonttest/AND-Regular.ttf") format("truetype"); font-display: block; }';
document.head.appendChild(style);

const cps = (s: string) => [...s].map((ch) => ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')).join(' ');

function linesOf(raw: string, book: string | undefined, chapter = 0, verse = 0): Lined {
  const words = renderVerse(raw, { book });
  return { lines: layoutLines([{ chapter, verse, words }], true), words };
}

function itemLined(it: Item): Lined {
  if ('u' in it) return { lines: [], words: [], plain: it.u, note: it.note };
  return { ...linesOf(it.k, it.book), note: it.note };
}

function caseContent(c: Case, rows: Map<string, Row>): { blocks: Lined[]; text: string; showVn: boolean } {
  if (c.verses) {
    const { book, chapter, verses } = c.verses;
    const blocks = verses.map((v) => {
      const r = rows.get(`${book}|${chapter}|${v}`);
      if (!r) throw new Error(`no row ${book} ${chapter}:${v}`);
      return linesOf(r.text, book, chapter, v);
    });
    return { blocks, text: blocks.flatMap((b) => b.words.map((w) => w.hebrew)).join(' '), showVn: true };
  }
  if (c.splitMark) {
    const s = c.splitMark;
    return { blocks: [], text: s.before + s.mark + s.after, showVn: false };
  }
  const blocks = (c.items ?? []).map(itemLined);
  return { blocks, text: blocks.map((b) => b.plain ?? b.words.map((w) => w.hebrew).join(' ')).join(' '), showVn: false };
}

function Pieces({ lines, showVn }: { lines: Piece[][]; showVn: boolean }) {
  return <>{lines.map((line, li) => (
    <div class="line" key={li}>
      {line.map((p) => (
        <span class="cell" key={`${p.key}@${li}`}>
          {showVn && p.vn && <sup class="vn" dir="ltr">{p.vn}</sup>}
          <span class="w">
            {p.ketiv && <sup class="ketiv">{p.ketiv.map((s, i) => <Seg key={i} s={s} />)}</sup>}
            {p.segments.map((s, i) => <Seg key={i} s={s} />)}
          </span>
        </span>
      )).flatMap((cell) => [cell, ' '])}
    </div>
  ))}</>;
}

function Cell({ c, font, content }: { c: Case; font: Candidate; content: ReturnType<typeof caseContent> }) {
  const s = c.splitMark;
  return (
    <td class="ft-cell" data-case={c.id} data-font={font.id}>
      <div class="hebrew lined" dir="rtl" lang="he" style={{ '--hebrew': familyOf(font) }}>
        {s ? (
          <div class="line"><span class="cell"><span class="w">{s.before}<span class="ft-mark" style={{ color: '#9a9a9a', ...(s.breakRun && { display: 'inline-block' }) }}>{s.mark}</span>{s.after}</span></span></div>
        ) : content.blocks.map((b, i) => b.plain !== undefined
          ? <div class="line" key={i}><span class="cell"><span class="w">{b.plain}</span></span></div>
          : <Pieces key={i} lines={b.lines} showVn={content.showVn} />)}
      </div>
      <div class="ft-verdict" data-verdict-for={`${c.id}|${font.id}`} />
    </td>
  );
}

function Page({ rows }: { rows: Map<string, Row> }) {
  let lastSection = -1;
  return (
    <main class="ft" style={{ '--colw': `${colW}px`, '--ftpx': `${px}px` }}>
      <h1>Font test: te'amim placement (M6 pre-work)</h1>
      <p class="ft-intro">Private test page. Each row is one hard case, each column one candidate face (served locally,
        aliased "FT …" so an installed copy can't stand in). Hebrew is drawn with the app's own classes (.hebrew, .w, .ketiv,
        .qere, .big, .small, .susp); Kinnor cases go through our renderer. Verdict lines are the programmatic checks.</p>
      <table class="ft-table">
        <thead>
          <tr><th class="ft-label">case</th>{fonts.map((f) => <th key={f.id} class="ft-fonthead" title={`${f.licence}; ${f.source}`}>{f.label}<br /><small>{f.licence}</small></th>)}</tr>
        </thead>
        {cases.map((c) => {
          const content = caseContent(c, rows);
          const head = c.section !== lastSection ? (lastSection = c.section, SECTIONS[c.section]) : null;
          return (
            <tbody key={c.id} class="ft-case" data-case={c.id}>
              {head && <tr class="ft-section"><th colSpan={fonts.length + 1}>{head}</th></tr>}
              {c.orig && <tr class="ft-orig"><td colSpan={fonts.length + 1}>{c.orig.map((o) => (
                <figure key={o.src}><img src={o.src} alt={o.caption} /><figcaption>{o.caption}</figcaption></figure>
              ))}</td></tr>}
              <tr class="ft-row">
                <th class="ft-label" scope="row">
                  <div class="ft-id">{c.id}</div>
                  <div>{c.label}</div>
                  {c.expect && <div class="ft-expect">Expect: {c.expect}</div>}
                  {content.blocks.some((b) => b.note) && <div class="ft-notes">{content.blocks.map((b) => b.note ?? '·').join(' | ')}</div>}
                  <div class="ft-cps" dir="ltr">{content.text.split(' ').map(cps).join(' · ')}</div>
                </th>
                {fonts.map((f) => <Cell key={f.id} c={c} font={f} content={content} />)}
              </tr>
            </tbody>
          );
        })}
      </table>
    </main>
  );
}

// ---- programmatic checks ----
const SPACING = new Set([0x05be, 0x05c0, 0x05c3, 0x05c6, 0x20, 0x2003]);
const isMark = (cp: number) => (cp >= 0x0591 && cp <= 0x05c7 && !SPACING.has(cp));
function clustersOf(text: string): string[] {
  const out: string[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (isMark(cp) && out.length && !SPACING.has(out[out.length - 1].codePointAt(0)!)) out[out.length - 1] += ch;
    else if (!/\s/u.test(ch)) out.push(ch); // spaces (incl. the em-space gap) are not glyph clusters
  }
  return out;
}

const ctx = document.createElement('canvas').getContext('2d')!;
const PX = 48;
function metrics(font: string, s: string): number[] {
  ctx.font = font;
  const m = ctx.measureText(s);
  return [m.width, m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
}
const differ = (a: number[], b: number[]) => a.some((x, i) => Math.abs(x - b[i]) > 0.5);
/** Fallback probe: the face, then either Adobe NotDef (every codepoint is a .notdef box) or another real
 *  Hebrew face. A cluster drawn wholly by the face measures the same both ways; any char that falls
 *  through measures differently. Blind only if NotDef and the probe draw the cluster identically. */
const NOTDEF = 'FT NotDef';
const probeFor = (f: Candidate) => (f.id === 'ezra' || f.id === 'ezrasr' ? 'FT Taamey Frank CLM' : 'FT Ezra SIL');

function checkCell(c: Case, f: Candidate, text: string): CellCheck {
  const clusters = [...new Set(clustersOf(text))];
  const out: CellCheck = { caseId: c.id, fontId: f.id, fontsCheck: f.alias ? document.fonts.check(`30px "${f.alias}"`, text) : null,
    clusters: clusters.length, fallback: [], blind: [], advance: [] };
  const fam = f.alias ? `"${f.alias}"` : 'serif';
  const p = probeFor(f);
  for (const cl of clusters) {
    const base = [...cl][0];
    // The system column has no face of its own to test (and canvas resolves generic "serif" without lang="he").
    if (!f.alias) { /* n/a */ } else if (!differ(metrics(`${PX}px "${NOTDEF}"`, cl), metrics(`${PX}px "${p}"`, cl))) out.blind.push(cl);
    else if (differ(metrics(`${PX}px ${fam}, "${NOTDEF}"`, cl), metrics(`${PX}px ${fam}, "${p}"`, cl))) out.fallback.push(cl);
    if (cl.length > base.length && !SPACING.has(base.codePointAt(0)!)) {
      const extra = metrics(`${PX}px ${fam}`, cl)[0] - metrics(`${PX}px ${fam}`, base)[0];
      if (extra > 0.15 * PX) out.advance.push(cl);
    }
  }
  return out;
}

const show = (cl: string) => `${cl} (${cps(cl)})`;
function verdictText(k: CellCheck): { text: string; bad: boolean } {
  const parts: string[] = [];
  if (k.fontsCheck === false) parts.push('face not loaded');
  if (k.fallback.length) parts.push(`fallback: ${k.fallback.map(show).join(', ')}`);
  if (k.advance.length) parts.push(`mark advance/dotted circle: ${k.advance.map(show).join(', ')}`);
  const bad = parts.length > 0;
  if (k.blind.length) parts.push(`(${k.blind.length} cluster(s) not checkable for fallback)`);
  return { text: parts.length ? parts.join('; ') : `ok (${k.clusters} clusters)`, bad };
}

async function main() {
  window.__fonttest = { ready: false, checks: [], userAgent: navigator.userAgent };
  try {
    const res = await fetch('/content/readings.jsonl');
    if (!res.ok) throw new Error(`/content/readings.jsonl ${res.status}`);
    const want = new Set(cases.flatMap((c) => c.verses ? c.verses.verses.map((v) => `${c.verses!.book}|${c.verses!.chapter}|${v}`) : []));
    const rows = new Map<string, Row>();
    for (const line of (await res.text()).split('\n')) {
      if (!line) continue;
      const r = JSON.parse(line) as Row & { alt_idx: number | null };
      const key = `${r.book}|${r.chapter}|${r.verse}`;
      if (want.has(key) && (r.alt_idx === -1 || r.alt_idx === null) && !rows.has(key)) rows.set(key, r);
    }
    await Promise.all([...CANDIDATES.filter((c) => c.alias).map((c) => c.alias!), 'FT NotDef'].map((a) => document.fonts.load(`30px "${a}"`, '\u05D0\u0591')));
    render(<Page rows={rows} />, document.getElementById('app')!);
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const checks: CellCheck[] = [];
    for (const c of cases) {
      const { text } = caseContent(c, rows);
      for (const f of fonts) {
        const td = document.querySelector(`td.ft-cell[data-case="${c.id}"][data-font="${f.id}"]`)!;
        const k = checkCell(c, f, text);
        checks.push(k);
        const v = verdictText(k);
        const el = td.querySelector('.ft-verdict')!;
        el.textContent = v.text;
        el.classList.toggle('bad', v.bad);
      }
    }
    window.__fonttest = { ready: true, checks, userAgent: navigator.userAgent };
  } catch (e) {
    window.__fonttest = { ready: true, error: (e as Error).message, checks: [], userAgent: navigator.userAgent };
    document.getElementById('app')!.textContent = `Font test failed: ${(e as Error).message}`;
  }
  document.body.dataset.ready = '1';
}
void main();
