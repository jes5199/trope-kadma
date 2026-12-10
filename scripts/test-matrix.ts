// The test matrix: which (content × melody style × output channel) combinations are confirmed exact against a capture of
// the original, which are pinned differences, which only rule-checked, and which nobody covers. One self-contained HTML
// page, GENERATED from the repo's evidence every time (never from memory).
//
// Usage (no npm script):
//   nice -n 19 npx tsx scripts/test-matrix.ts                      # self-check, then write local/out/test-matrix.html
//   nice -n 19 npx tsx scripts/test-matrix.ts --out /tmp/m.html    # another output path
//   nice -n 19 npx tsx scripts/test-matrix.ts --check              # the self-check alone (no page); exit 1 on a dangling citation
//   nice -n 19 npx tsx scripts/test-matrix.ts --check-red          # the same with one deliberately bad citation planted: must exit 1
//   nice -n 19 npx tsx scripts/test-matrix.ts --check-red-mark     # the same with a non-instrument column declared NC: must exit 1
//   nice -n 19 npx tsx scripts/test-matrix.ts --validation         # also regenerate the mobile UI's validation index (~3 min:
//                                                                  # scripts/validation-index.ts, src/mobile/generated/validation.json)
//
// Inputs: the test files (tests/**, scripts/*-e2e.ts), tests/fixtures/golden (captures and the ratchet JSONs
// m5-gates-known-diffs.json, m5-2-esther-known-diffs.json, m2-known-diffs.json, staff-lyrics-known-diffs.json), the content
// data in TT_DATA_DIR (the styles in the three tropedef files, training.xml's tutorials, sedrot.xml's High Holiday books),
// $TT_HANDOFF/shots and midi (existence only), and the hand map scripts/lib/test-matrix-manifest.ts.
//
// The self-check (exit 1 on any failure): every cited test file exists and has each cited test title (and needle); every
// cited capture exists and is named by its test file; every style is in the data; a declared status agrees with the pins
// (an 'exact' capture has no ratchet entry and no it.fails; a 'known-diff' one has a pin); a capture listed as having no
// gate is named by no test. Rows, styles, families and tutorial sets come from the data, not from this file.
// Docs: docs/M5-GATES.md "Test matrix".
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { buildMatrix, type Cell, type Item, type Row, type Col } from './lib/test-matrix-model';
import { ACCENTS, TYPES, accentLabel, classLabel, divineNamesReport, type L1Cell } from './lib/divine-names';
import { typeLabel } from '../src/core/melody/styles';
{

  const args = process.argv.slice(2);
  const argOf = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const CHECK_ONLY = args.includes('--check') || args.includes('--check-red') || args.includes('--check-red-mark');
  const M = buildMatrix({ checkRed: args.includes('--check-red'), checkRedMark: args.includes('--check-red-mark') });
  const { ROOT, errors, warnings, STYLES, SETS, HH_BOOKS, ROWS, PICKER_ROWS, TABLES, evidence, evInfo, parsed, cited, NO_GATE, NOT_IN_MATRIX,
    STATUS, CODES, perTable, counts, total } = M;
  const OUT = path.resolve(ROOT, argOf('--out') ?? 'local/out/test-matrix.html');
  const rel = (p: string) => path.relative(ROOT, p);

  // ───────────── what only an activated Tefillah 2.1 can check (owner request): docs/NEEDS-ACTIVATION.md, shown as its own
  // section. Its numbered items are counted; the "## The list (N items)" heading must agree with the count.
  const NA_FILE = path.join(ROOT, 'docs/NEEDS-ACTIVATION.md');
  const naText = fs.existsSync(NA_FILE) ? fs.readFileSync(NA_FILE, 'utf8') : '';
  if (!naText) errors.push('docs/NEEDS-ACTIVATION.md is missing or empty');
  const naItems = naText.split('\n').filter((l) => /^\d+\. /.test(l)).length;
  const naClaim = /^## The list \((\d+) items\)/m.exec(naText);
  if (naText && (!naClaim || Number(naClaim[1]) !== naItems))
    errors.push(`docs/NEEDS-ACTIVATION.md: heading says ${naClaim ? naClaim[1] : 'no count'} items, the list has ${naItems}`);

  // ───────────── self-check verdict
  for (const w of warnings) console.error(`warning: ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`FAIL ${e}`);
    console.error(`test-matrix self-check: ${errors.length} failure(s); no page written.`);
    process.exit(1);
  }
  console.log(`test-matrix self-check: OK (${evidence.length} entries, ${parsed.size} test files, ${cited.size} golden captures cited, ${STYLES.length} styles, ${ROWS.length + PICKER_ROWS.length} rows)`);
  if (CHECK_ONLY) process.exit(0);

  // ───────────── the page
  const esc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const git = (c: string) => { try { return execSync(`git ${c}`, { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return '?'; } };
  const commit = git('rev-parse --short HEAD'), branch = git('rev-parse --abbrev-ref HEAD'), dirty = git('status --porcelain --untracked-files=no') ? ' (with uncommitted changes)' : '';
  const generated = new Date().toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
  const n = (x: number) => x.toLocaleString('en-US');
  /** docs/NEEDS-ACTIVATION.md → HTML: ### headings, numbered and "-" items (with indented continuation lines),
   *  paragraphs, **bold** and `code`. Everything is escaped first; the file's own "# title" is replaced by the h2. */
  const naHtml = (() => {
    const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
    const out: string[] = [];
    let list: 'ol' | 'ul' | null = null, item: string[] | null = null, para: string[] = [];
    const flushItem = () => { if (item) { out.push(`<li>${inline(item.join(' '))}</li>`); item = null; } };
    const closeList = () => { flushItem(); if (list) { out.push(`</${list}>`); list = null; } };
    const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
    for (const raw of naText.split('\n')) {
      const l = raw.trimEnd();
      let m: RegExpExecArray | null;
      if (/^# /.test(l)) continue;
      if ((m = /^(#{2,3}) (.*)$/.exec(l))) { flushPara(); closeList(); out.push(`<h3>${inline(m[2])}</h3>`); continue; }
      if ((m = /^(\d+)\. (.*)$/.exec(l))) { flushPara(); if (list !== 'ol') { closeList(); out.push(`<ol class="na-list" start="${m[1]}">`); list = 'ol'; } flushItem(); item = [m[2]]; continue; }
      if ((m = /^- (.*)$/.exec(l))) { flushPara(); if (list !== 'ul') { closeList(); out.push('<ul>'); list = 'ul'; } flushItem(); item = [m[1]]; continue; }
      if (item && /^\s+\S/.test(l)) { item.push(l.trim()); continue; }
      if (!l.trim()) { flushPara(); closeList(); continue; }
      closeList(); para.push(l.trim());
    }
    flushPara(); closeList();
    return out.join('\n');
  })();
  const speechT = perTable[0];
  const speechTotal = Object.values(speechT.c).reduce((a, b) => a + b, 0);

  /** Test titles sometimes quote a word of the reading (Hebrew, or the data's encoding): the page shows coverage metadata
   *  only, so Hebrew runs and encoded-word tokens (an upper-case letter, two digits and the encoding's punctuation) become […]. */
  const clean = (s: string) => s.replace(/[֐-׿יִ-ﭏ]+(?:[\s־][֐-׿יִ-ﭏ]+)*/g, '[…]')
    .replace(/\S+/g, (tok) => (/[A-Z]/.test(tok) && !/[a-z]/.test(tok) && /\d.*\d/.test(tok) && /[)(&$*\/=?]|[.:][A-Z]/.test(tok)
      && !/^["(]?[A-Z]{2,4}\d+:\d+/.test(tok) ? '[…]' : tok));
  const detail: unknown[] = []; // cell index → evidence (rendered by the page script with textContent)
  const itemOut = (i: Item) => ({ ...evInfo[i.ev], status: i.status, what: clean(evInfo[i.ev].what), tests: evInfo[i.ev].tests.map(clean),
    pins: evInfo[i.ev].pins.slice(0, 12).map((p) => p.source), morePins: Math.max(0, evInfo[i.ev].pins.length - 12) });
  const cellHtml = (cell: Cell, row: Row, col: Col, t: (typeof TABLES)[number]) => {
    if (!cell.code) return `<td class="na"><span aria-label="no such combination">–</span></td>`;
    const s = STATUS[cell.code];
    const sub = t.styleCols
      ? (cell.styles.length ? `${cell.capturedStyles.length}/${cell.styles.length}` : '')
      : (cell.caps ? `${cell.exactCaps}/${cell.caps}` : '');
    const idx = detail.length;
    detail.push({
      where: `${t.title}: ${row.group} · ${row.label} × ${col.label}`, status: s.label, code: cell.code,
      styles: t.styleCols ? { captured: cell.capturedStyles, all: cell.styles } : null,
      // pins by source and verse only: their reasons quote the reading text, which stays out of the page
      items: cell.items.map(itemOut),
      note: cell.note ?? null, from: cell.fromWhere ? { where: cell.fromWhere, code: cell.fromCode ?? null, items: (cell.fromItems ?? []).map(itemOut) } : null,
    });
    const tip = `${s.label}.${cell.fromWhere ? ` Covered by ${cell.fromWhere} (${cell.fromCode}).` : ''} ${cell.items.length} evidence item${cell.items.length === 1 ? '' : 's'}${t.styleCols ? `; styles with a capture: ${cell.capturedStyles.length} of ${cell.styles.length}` : ''}`;
    const hover = [tip, ...cell.items.slice(0, 5).map((i) => `${i.status}: ${clean(evInfo[i.ev].what)} (${evInfo[i.ev].file || 'no test'})`),
      ...(cell.items.length > 5 ? [`… ${cell.items.length - 5} more; select the cell for all`] : [])].join('\n');
    return `<td><button type="button" class="c ${s.cls}" data-i="${idx}" data-t="${t.channel}" title="${esc(hover)}" aria-label="${esc(`${row.label}, ${col.label}: ${tip}`)}"><span class="code">${cell.code}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</button></td>`;
  };
  const tableHtml = (pt: (typeof perTable)[number]) => {
    const { t, grid, c } = pt;
    let lastGroup = '';
    const body = t.rows.map((r, ri) => {
      const g = r.group !== lastGroup ? `<tr class="grp"><th colspan="${t.cols.length + 1}" scope="rowgroup">${esc(r.group)}</th></tr>` : '';
      lastGroup = r.group;
      return `${g}<tr><th scope="row">${esc(r.label)}</th>${grid[ri].map((cell, ci) => cellHtml(cell, r, t.cols[ci], t)).join('')}</tr>`;
    }).join('\n');
    const tot = Object.values(c).reduce((a, b) => a + b, 0);
    const summary = CODES.filter((k) => c[k] || (k !== 'NC' && k !== 'IG')).map((k) => `<span class="pill ${STATUS[k].cls}"><span class="code">${k}</span> ${n(c[k])}</span>`).join(' ');
    return `<section class="tbl" id="t-${t.channel}">
<h2>${esc(t.title)}</h2>
<p class="intro">${esc(t.intro)}</p>
<p class="tsum">${n(tot)} combinations: ${summary}</p>
<div class="scroll" tabindex="0" role="region" aria-label="${esc(t.title)} table, scrolls sideways"><table>
<thead><tr><th scope="col" class="corner">${t.channel === 'picker' ? 'Feature' : 'Content'}</th>${t.cols.map((c) => `<th scope="col">${esc(c.label)}</th>`).join('')}</tr></thead>
<tbody>
${body}
</tbody></table></div>
${t.styleCols ? '<p class="note">The small number in a cell: styles with a capture / styles of that family for that content.</p>' : '<p class="note">The small number in a cell: captures exact / captures cited.</p>'}
<div class="detail" id="d-${t.channel}" aria-live="polite"><p class="hint">Select a cell to see its evidence: test file and title, captures, pins.</p></div>
</section>`;
  };
  const bar = CODES.map((k) => `<span class="seg ${STATUS[k].cls}" style="flex-grow:${counts[k]}" title="${esc(`${STATUS[k].label}: ${counts[k]}`)}"></span>`).join('');
  const legend = CODES.map((k) => `<li><span class="chip ${STATUS[k].cls}"><span class="code">${k}</span></span><span class="ln"><b>${esc(STATUS[k].label)}</b> <span class="num">${n(counts[k])}</span><br><span class="muted">${esc(STATUS[k].desc)}</span></span></li>`).join('');
  const todoSpeech = speechT.t.rows.flatMap((r, ri) => speechT.grid[ri].map((cell, ci) => ({ r, col: speechT.t.cols[ci], cell }))).filter((x) => x.cell.code === 'TD');
  const listCaps = (xs: string[]) => xs.length ? `<ul class="caps">${xs.map((x) => `<li><code>${esc(x)}</code></li>`).join('')}</ul>` : '<p class="muted">None.</p>';
  const tablesHtml = perTable.map(tableHtml).join('\n'); // fills `detail`: before the JSON is made

  // ───────────── Divine names (scripts/lib/divine-names.ts): Layer 1, the YHWH pronunciation classes × Accent (EX: a gated
  // golden in that accent sings an occurrence of the class as we do; KD: a golden sings it otherwise; NC: no capture), and
  // Layer 2, (reading type, trope on a divine name) × melody (EX: an occurrence sits in a verse validation.json has matched
  // in that melody; NC otherwise). Not in the counts above.
  const DN = await divineNamesReport();
  const dnCode = (c: L1Cell) => (c.exact ? 'EX' : c.diff ? 'KD' : 'NC');
  const dnRef = (o: { book: string; chapter: number; verse: number; word: number }) => `${o.book} ${o.chapter}:${o.verse} w${o.word}`;
  const dnCell = (code: string, where: string, note: string, label: string) => {
    const idx = detail.length;
    const st = STATUS[code as keyof typeof STATUS];
    detail.push({ where, status: st.label, code, styles: null, items: [], note, from: null, dn: true });
    return `<td><button type="button" class="c ${st.cls}" data-i="${idx}" data-t="divine" title="${esc(`${st.label}. ${note}`)}" aria-label="${esc(`${label}: ${st.label}`)}"><span class="code">${code}</span></button></td>`;
  };
  const dnCount = (codes: string[]) => CODES.filter((k) => codes.includes(k)).map((k) => `<span class="pill ${STATUS[k].cls}"><span class="code">${k}</span> ${n(codes.filter((x) => x === k).length)}</span>`).join(' ');
  const l1Codes: string[] = DN.grid.map(dnCode);
  const l1Rows = DN.classes.map((c) => `<tr><th scope="row">${esc(classLabel(c.cls))} <span class="muted">(${n(c.n)})</span></th>${ACCENTS.map((a) => {
    const g = DN.grid.find((x) => x.key === c.key && x.accent === a)!;
    const note = g.exact ? `Sung as ours in ${g.goldens.slice(0, 6).join(', ')}${g.goldens.length > 6 ? ` and ${g.goldens.length - 6} more` : ''} (e.g. ${dnRef(g.example!)}).`
      : g.diff ? `${g.diff.golden} sings ${dnRef(g.diff.o)} otherwise: ours ${g.diff.ours}; the capture ${g.diff.theirs}.`
      : `No gated capture in this accent sings this class. Shortest verse: ${dnRef(c.shortest)}.`;
    return dnCell(dnCode(g), `Divine names, Layer 1: ${classLabel(c.cls)} × ${accentLabel(a)}`, note, `${classLabel(c.cls)}, ${accentLabel(a)}`);
  }).join('')}</tr>`).join('\n');
  const l2Codes: string[] = DN.l2.flatMap((r) => r.cells.map((c) => (c.exact ? 'EX' : 'NC')));
  const l2Tables = TYPES.filter((T) => DN.l2.some((r) => r.type === T)).map((T) => {
    const rs = DN.l2.filter((r) => r.type === T);
    const codes = rs.flatMap((r) => r.cells.map((c) => (c.exact ? 'EX' : 'NC')));
    const body = rs.map((r) => `<tr><th scope="row" title="${esc(r.trope)}">${esc(DN.display(T, r.trope))} <span class="muted">(${n(r.n)})</span></th>${r.cells.map((c) =>
      dnCell(c.exact ? 'EX' : 'NC', `Divine names, Layer 2: ${typeLabel(T)} · ${DN.display(T, r.trope)} × ${c.melody.trim()}`,
        c.exact ? `A divine name sung ${r.trope} in ${dnRef(c.example!)}, a verse matched in this melody (validation.json).` : `None of the ${n(r.verses)} verses with a divine name sung ${r.trope} is matched in this melody.`,
        `${DN.display(T, r.trope)}, ${c.melody.trim()}`)).join('')}</tr>`).join('\n');
    return `<h3>${esc(typeLabel(T))} <span class="muted">(${dnCount(codes)})</span></h3>
<div class="scroll" tabindex="0" role="region" aria-label="${esc(`Divine names, ${typeLabel(T)}`)} table, scrolls sideways"><table>
<thead><tr><th scope="col" class="corner">Trope on the name</th>${rs[0].cells.map((c) => `<th scope="col">${esc(c.melody.trim())}</th>`).join('')}</tr></thead>
<tbody>
${body}
</tbody></table></div>`;
  }).join('\n');
  const occN = DN.scan.occurrences.length, occV = new Set(DN.scan.occurrences.map((o) => `${o.book} ${o.chapter}:${o.verse}`)).size;
  const divineHtml = `<section class="tbl" id="t-divine">
<h2>Divine names</h2>
<p class="intro">${n(occN)} divine-name occurrences in ${n(occV)} verses (YHWH, the Elohim family, El, Adonai written, Shaddai, Yah), found with the engine's own parse by <code>scripts/lib/divine-names.ts</code>. Not in the counts above.</p>
<h3>Layer 1: pronouncing YHWH, class × Accent</h3>
<p class="intro">A class is a combination of the conditions the engine's divine-name rules decide on (Adonai or Elohim; the AL onset and why; a prefix bet sung plosive); the number is its occurrences. EX: a gated golden captured in that Accent sings an occurrence of the class phoneme for phoneme as we do. KD: a golden sings it otherwise. NC: no capture yet.</p>
<p class="tsum">${n(l1Codes.length)} combinations: ${dnCount(l1Codes)}</p>
<div class="scroll" tabindex="0" role="region" aria-label="Divine names Layer 1 table, scrolls sideways"><table>
<thead><tr><th scope="col" class="corner">Class</th>${ACCENTS.map((a) => `<th scope="col">${esc(accentLabel(a))}</th>`).join('')}</tr></thead>
<tbody>
${l1Rows}
</tbody></table></div>
<h3>Layer 2: the melody on a divine name, (reading type, trope) × melody</h3>
<p class="intro">Each row is a trope sung on a divine name in that reading type (the number: occurrences). EX: some occurrence sits in a verse the validation index has matched in that melody (Tehillim: a whole chapter matched). NC: none yet.</p>
<p class="tsum">${n(l2Codes.length)} combinations: ${dnCount(l2Codes)}</p>
${l2Tables}
<div class="detail" id="d-divine" aria-live="polite"><p class="hint">Select a cell to see its evidence.</p></div>
</section>`;
  const json = JSON.stringify(detail).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TropeTrainer test matrix</title>
<style>
:root{color-scheme:light dark;
  --bg:light-dark(#fbfaf7,#141618);--fg:light-dark(#1b1d1f,#e7e5e0);--muted:light-dark(#5b5f64,#a6aaae);--rule:light-dark(#d8d5ce,#383b3f);
  --panel:light-dark(#f2f0ea,#1d2023);
  --ex:light-dark(#00645c,#35b3a4);--ex-fg:light-dark(#ffffff,#06201c);
  --pa:light-dark(#9fd6cd,#1e5a53);--pa-fg:light-dark(#05302a,#dff5f1);
  --in:light-dark(#00645c,#35b3a4);--in-fg:light-dark(#00544d,#7fd8cc);
  --kd:light-dark(#e9a215,#d29514);--kd-fg:#1c1300;
  --td:light-dark(#eceae4,#24272a);--td-fg:light-dark(#6a6e73,#8d9195);--td-border:light-dark(#b9b6ae,#4a4e53);
  --ig:light-dark(#d5ece8,#173c38);--ig-fg:light-dark(#00544d,#7fd8cc);
  --nc:light-dark(#5d5a8c,#9d99d6);--nc-fg:light-dark(#ffffff,#141320)}
:root[data-theme=light]{color-scheme:light}
:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
main{max-width:1180px;margin:0 auto;padding:20px 16px 48px}
h1{font-size:1.75rem;line-height:1.2;margin:0 0 6px;font-weight:700;letter-spacing:0}
h2{font-size:1.25rem;margin:36px 0 4px;padding-top:12px;border-top:2px solid var(--fg)}
h3{font-size:1rem;margin:20px 0 6px}
p{margin:6px 0}
.dek{color:var(--muted);margin:0 0 14px}
.muted{color:var(--muted)}
.num,.code,.sub,td,th{font-variant-numeric:tabular-nums}
.bar{display:flex;height:22px;border:1px solid var(--rule);border-radius:3px;overflow:hidden;margin:10px 0 6px}
.seg{min-width:2px}
.seg.ex{background:var(--ex)}.seg.pa{background:var(--pa)}.seg.kd{background:var(--kd)}
.seg.in{background:repeating-linear-gradient(135deg,var(--bg) 0 4px,var(--in) 4px 6px)}
.seg.td{background:var(--td)}
.seg.ig{background:repeating-linear-gradient(90deg,var(--ig) 0 6px,var(--ex) 6px 8px)}
.seg.nc{background:var(--nc)}
.counts{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0 0 4px;font-size:.9375rem}
.counts span b{font-weight:700}
.meta{font-size:.875rem;color:var(--muted);margin:2px 0 18px}
.legend{list-style:none;padding:0;margin:8px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px 18px}
.legend li{display:flex;gap:10px;align-items:flex-start;font-size:.875rem}
.chip{flex:none;display:inline-flex;align-items:center;justify-content:center;width:40px;height:28px;border-radius:3px;font-size:.8125rem;font-weight:700}
.ex{background:var(--ex);color:var(--ex-fg)}
.pa{background:var(--pa);color:var(--pa-fg)}
.in{background:transparent;color:var(--in-fg);box-shadow:inset 0 0 0 2px var(--in)}
.kd{background:var(--kd);color:var(--kd-fg)}
.td{background:var(--td);color:var(--td-fg);box-shadow:inset 0 0 0 1px var(--td-border)}
.ig{background:var(--ig);color:var(--ig-fg);outline:2px dashed var(--ex);outline-offset:-2px}
.nc{background:var(--nc);color:var(--nc-fg)}
.intro{max-width:72ch}
.tsum{font-size:.875rem}
.pill{display:inline-block;padding:0 6px;border-radius:3px;font-size:.8125rem;margin:2px 0}
.scroll{overflow-x:auto;max-width:100%;border:1px solid var(--rule);border-radius:3px;margin:8px 0 4px}
.scroll:focus-visible{outline:2px solid var(--ex);outline-offset:2px}
table{border-collapse:collapse;font-size:.875rem}
th,td{border-bottom:1px solid var(--rule);padding:3px;text-align:center;vertical-align:middle}
thead th{font-weight:600;font-size:.8125rem;line-height:1.2;min-width:64px;max-width:92px;padding:6px 4px;vertical-align:bottom;background:var(--bg)}
th[scope=row],.corner{text-align:left;font-weight:500;white-space:nowrap;padding:3px 10px 3px 8px;position:sticky;left:0;background:var(--bg);z-index:1}
.corner{z-index:2}
tr.grp th{text-align:left;font-weight:700;font-size:.8125rem;color:var(--muted);padding:10px 8px 2px;background:var(--panel)}
td.na{color:var(--muted)}
button.c{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;width:60px;min-height:36px;border-radius:3px;line-height:1.1;padding:3px 0}
button.c .code{font-weight:700;font-size:.8125rem}
button.c .sub{font-size:.8125rem;opacity:.9}
button.c:focus-visible{outline:2px solid var(--fg);outline-offset:1px}
button.c[aria-pressed=true]{outline:3px solid var(--fg);outline-offset:1px}
.note{font-size:.8125rem;color:var(--muted)}
.detail{background:var(--panel);border-left:3px solid var(--rule);padding:8px 12px;margin:10px 0;font-size:.875rem;overflow-wrap:anywhere}
.detail h3{margin:2px 0 6px}
.detail ol{padding-left:20px;margin:6px 0}
.detail li{margin:0 0 10px}
.detail code,.caps code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.8125rem}
.detail .tag{display:inline-block;padding:0 5px;border-radius:3px;font-size:.8125rem;font-weight:700;margin-right:6px}
.caps{columns:2 260px;padding-left:18px;font-size:.875rem}
.gaps li{margin:2px 0}
footer{margin-top:40px;font-size:.8125rem;color:var(--muted);border-top:1px solid var(--rule);padding-top:10px}
@media (max-width:520px){h1{font-size:1.4rem}button.c{width:52px}thead th{min-width:56px}}
</style>
</head>
<body>
<main>
<h1>${n(counts.EX)} of ${n(total - counts.NC)} capturable test-matrix combinations are confirmed exact against the original, and ${n(counts.IG)} more inherit Genesis’s exact evidence</h1>
<p class="dek">${n(counts.NC)} instrument-sound combinations cannot be captured from the original and are left out of that count; neither they nor the inherited ones count as to do. Speech and marks: ${n(speechT.c.EX)} of ${n(speechTotal)} content × style-family combinations byte-exact, ${n(speechT.c.PA)} partial, ${n(speechT.c.TD)} with no coverage at all.</p>
<div class="bar" role="img" aria-label="${esc(CODES.map((k) => `${STATUS[k].label} ${counts[k]}`).join(', '))}">${bar}</div>
<div class="counts">${CODES.map((k) => `<span><span class="chip ${STATUS[k].cls}" style="width:34px;height:22px"><span class="code">${k}</span></span> <b class="num">${n(counts[k])}</b> ${esc(STATUS[k].label.toLowerCase())}</span>`).join('')}</div>
<p class="meta">Generated ${esc(generated)} from commit <code>${esc(commit)}</code> on ${esc(branch)}${esc(dirty)} by <code>scripts/test-matrix.ts</code>. Status is what the tests declare at that commit; <code>scripts/full-suite.sh</code> is what says they pass.</p>
<ul class="legend">${legend}</ul>
${tablesHtml}
${divineHtml}
<section id="needs-activation">
<h2>Needs an activated Tefillah Trainer 2.1 (${n(naItems)} items)</h2>
<p class="muted">Not in the counts above. Source: <code>docs/NEEDS-ACTIVATION.md</code> (bead tt-rpr). Activation is not authorized, so these stay unverified.</p>
${naHtml}
</section>
<section>
<h2>Gaps and notes</h2>
<h3>Speech cells with no coverage (${n(todoSpeech.length)})</h3>
<ul class="gaps">${todoSpeech.map((x) => `<li>${esc(x.r.group)} · ${esc(x.r.label)} × ${esc(x.col.label)} <span class="muted">(${n(x.cell.styles.length)} style${x.cell.styles.length === 1 ? '' : 's'})</span></li>`).join('')}</ul>
<h3>Captures in tests/fixtures/golden that no test reads (${n(NO_GATE.length)})</h3>
${listCaps(NO_GATE)}
<h3>Captures read by tests but not placed in the matrix (${n(NOT_IN_MATRIX.length)})</h3>
<p class="muted">Option and engine captures (speed, voice, header) or second copies; each is read by a test listed in the cited files.</p>
${listCaps(NOT_IN_MATRIX)}
<h3>How a cell gets its status</h3>
<p>Each evidence item names a test file and title and, where it compares with the original, the capture: a speak string in <code>tests/fixtures/golden</code>, a screenshot set under <code>tt-handoff/shots</code>, or a trace. Ratchet entries (<code>m5-gates-known-diffs.json</code>, <code>m5-2-esther-known-diffs.json</code>, <code>m2-known-diffs.json</code>, <code>staff-lyrics-known-diffs.json</code>), <code>it.fails</code> and RATCHET tests are pins. A cell is EX when every capture item is exact, PA when some are, KD when all are pinned, IN when only rule-checked tests cover it, TD otherwise. Speech partial counts are verses: verse segments of the capture less the ratchet's differing verses.</p>
<p>The row, style and tutorial lists come from the data (${n(STYLES.length)} styles in the three tropedef files; ${n(SETS.length)} tutorial sets in training.xml; High Holiday readings in ${esc([...HH_BOOKS].sort().join(', '))}). Which test covers which cell is a hand map, <code>scripts/lib/test-matrix-manifest.ts</code>, checked on every run: each cited file, title, needle and capture must exist, and a declared status must agree with the pins.</p>
</section>
<footer>Regenerate: <code>nice -n 19 npx tsx scripts/test-matrix.ts</code> (docs/M5-GATES.md, "Test matrix"). ${n(evidence.length)} evidence items from ${n(parsed.size)} test files; ${n(cited.size)} golden captures cited.</footer>
</main>
<script type="application/json" id="cells">${json}</script>
<script>
{
  const data = JSON.parse(document.getElementById('cells').textContent);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const codeOf = { exact: 'EX', partial: 'PA', 'known-diff': 'KD', inferred: 'IN', todo: 'TD' };
  const clsOf = { exact: 'ex', partial: 'pa', 'known-diff': 'kd', inferred: 'in', todo: 'td' };
  let pressed = null;
  const show = (btn) => {
    const d = data[Number(btn.dataset.i)];
    const box = document.getElementById('d-' + btn.dataset.t);
    if (pressed) pressed.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-pressed', 'true'); pressed = btn;
    box.replaceChildren();
    box.append(el('h3', '', d.where));
    const st = el('p'); st.append(el('b', '', d.status));
    if (d.styles) st.append(document.createTextNode(' · styles with a capture: ' + d.styles.captured.length + ' of ' + d.styles.all.length));
    box.append(st);
    if (d.note) box.append(el('p', '', d.note));
    if (d.styles && d.styles.all.length) box.append(el('p', 'muted', 'Styles: ' + d.styles.all.map((s) => s.trim() + (d.styles.captured.includes(s) ? ' (captured)' : '')).join('; ')));
    const list = (items) => {
    const ol = el('ol');
    for (const it of items) {
      const li = el('li');
      const head = el('p'); head.append(el('span', 'tag ' + clsOf[it.status], codeOf[it.status]), document.createTextNode(it.what)); li.append(head);
      for (const p of it.partial) li.append(el('p', '', p));
      for (const t of it.tests) { const p = el('p'); p.append(el('code', '', t)); li.append(p); }
      if (!it.tests.length) li.append(el('p', 'muted', 'No test reads this capture.'));
      if (it.captures.length) { const p = el('p', '', 'Captures: '); it.captures.forEach((c, i) => { if (i) p.append(document.createTextNode(', ')); p.append(el('code', '', c)); }); li.append(p); }
      if (it.styles.length) li.append(el('p', 'muted', 'Style: ' + it.styles.map((s) => s.trim()).join('; ')));
      for (const p of it.pins) li.append(el('p', 'muted', 'Pin: ' + p));
      if (it.morePins) li.append(el('p', 'muted', '… and ' + it.morePins + ' more pins'));
      ol.append(li);
    }
    return ol;
    };
    if (d.items.length) box.append(list(d.items));
    else if (!d.from && !d.dn) box.append(el('p', '', 'No test covers this combination.'));
    if (d.from) {
      box.append(el('h3', '', 'Inherited from ' + d.from.where + ' (' + d.from.code + ')'));
      box.append(d.from.items.length ? list(d.from.items) : el('p', '', 'No test covers that combination either.'));
    }
  };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button.c'); if (b) show(b); });
}
</script>
</body>
</html>
`;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, html);
  console.log(`wrote ${rel(OUT)} (${n(Buffer.byteLength(html))} B): ${CODES.map((k) => `${k} ${counts[k]}`).join(', ')} of ${total}`);
  for (const pt of perTable) console.log(`  ${pt.t.channel}: ${CODES.map((k) => `${k} ${pt.c[k]}`).join(', ')}`);
  console.log(`  captures with no gate: ${NO_GATE.join(', ') || 'none'}`);
  console.log(`  divine names, Layer 1 (class x accent): ${CODES.filter((k) => l1Codes.includes(k)).map((k) => `${k} ${l1Codes.filter((x) => x === k).length}`).join(', ')} of ${l1Codes.length}`);
  console.log(`  divine names, Layer 2 ((type, trope) x melody): ${CODES.filter((k) => l2Codes.includes(k)).map((k) => `${k} ${l2Codes.filter((x) => x === k).length}`).join(', ')} of ${l2Codes.length} (${DN.l2.length} (type, trope) rows)`);
  if (args.includes('--validation')) {
    const { buildValidationIndex, INDEX_PATH } = await import('./validation-index');
    const v = await buildValidationIndex();
    fs.writeFileSync(INDEX_PATH, v.json);
    console.log(`wrote ${rel(INDEX_PATH)}: verified ${v.counts.verified}, partly verified ${v.counts.partial}, not verified ${v.counts.none}`);
  } else console.log('  (the mobile validation index is not regenerated: --validation, or scripts/validation-index.ts)');
}
