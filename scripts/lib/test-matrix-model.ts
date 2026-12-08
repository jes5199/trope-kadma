// The test matrix's model (scripts/test-matrix.ts renders it as a page; scripts/validation-index.ts reads its speech and
// text cells for the mobile UI's badges): the styles, rows and tutorial sets read from the data, the evidence entries of
// scripts/lib/test-matrix-manifest.ts checked against the test files and captures, the pins, and every cell's status.
// Moved here unchanged from scripts/test-matrix.ts (tt-ri6s.6) so both callers share one set of rules.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVIDENCE, type Evidence, type FamilyId, type Channel } from './test-matrix-manifest';
import { parseSpeak } from '../../src/core/speak/parse';
import { verseSegments } from '../../src/core/speak/golden';

export type StyleRec = { name: string; type: string; family: FamilyId };
export type Row = { id: string; label: string; group: string; types: string[] };
export type Col = { id: string; label: string };
export type ColMark = { channel: Channel; col: string; code: 'NC' | 'IG'; from?: string; why: string };
export type Title = { line: number; kind: string; text: string };
export type Pin = { source: string; detail: string };
export type Item = { ev: number; status: 'exact' | 'partial' | 'known-diff' | 'inferred' | 'todo'; partial?: string };
export type Code = 'EX' | 'IG' | 'PA' | 'IN' | 'KD' | 'TD' | 'NC';
export type Cell = { code: Code | null; items: Item[]; styles: string[]; capturedStyles: string[]; exactCaps: number; caps: number; note?: string; fromItems?: Item[]; fromWhere?: string; fromCode?: Code };

export type MatrixOpts = {
  /** plant one dangling citation (--check-red): the self-check must fail */ checkRed?: boolean;
  /** declare a non-instrument column NC (--check-red-mark): the self-check must fail */ checkRedMark?: boolean;
};

/** The whole matrix. `errors` non-empty: the self-check failed (the caller reports and exits). */
export function buildMatrix(opts: MatrixOpts = {}) {
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const DATA = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
  const HANDOFF = '$TT_HANDOFF';
  const GOLDEN = path.join(ROOT, 'tests/fixtures/golden');

  const errors: string[] = [];
  const warnings: string[] = [];
  const fail = (m: string) => errors.push(m);
  const rel = (p: string) => path.relative(ROOT, p);
  const read = (p: string) => fs.readFileSync(p, 'utf8');

  // ───────────── the data: styles, tutorial sets, High Holiday books
  const attr = (tag: string, k: string) => new RegExp(`\\s${k}="([^"]*)"`).exec(tag)?.[1];
  const familyOf = (name: string, type: string): FamilyId => {
    if (type === 'HiHoliday') return 'hh';
    if (type === 'Tehillim') return 'psalms';
    if (type === 'TorahBlessing' || type === 'HaftarahBlessing') return 'blessing';
    if (/Common Melody/.test(name)) return 'common';
    if (/Binder|Avery/.test(name)) return 'binder';
    if (/Weisberg/.test(name)) return 'weisberg';
    if (/Spiro/.test(name)) return 'spiro';
    if (/Jacobson/.test(name)) return 'jacobson';
    if (/Chabad/.test(name)) return 'chabad';
    if (/^Sephardic/.test(name)) return 'sephardic';
    return 'other';
  };
  const STYLES: StyleRec[] = [];
  for (const f of ['tropedef.xml', 'tropedef megillot.xml', 'tropedef Tehillim.xml']) {
    const xml = read(path.join(DATA, 'encodings', f));
    for (const m of xml.matchAll(/<TROPEDEF\b[^>]*>/g)) {
      const name = attr(m[0], 'NAME'), type = attr(m[0], 'TYPE');
      if (name !== undefined && type) STYLES.push({ name, type, family: familyOf(name, type) });
    }
  }
  if (STYLES.length < 50) fail(`data: only ${STYLES.length} styles read from ${DATA}/encodings (expected ~80): wrong TT_DATA_DIR?`);
  const sedrot = read(path.join(DATA, 'encodings/sedrot.xml'));
  const HH_BOOKS = new Set<string>();
  for (const m of sedrot.matchAll(/<OPTION\b[^>]*TYPE="HiHoliday"[^>]*>/g)) for (const b of m[0].matchAll(/="([A-Z]{3})\d/g)) HH_BOOKS.add(b[1].toLowerCase());
  const training = read(path.join(DATA, 'encodings/training.xml'));
  // A tutorial's style types come only from its pages that have an exercise (an R1 file): a lesson page with no exercise
  // plays nothing, so its TYPE adds no (row, style) cell. (The Haftarah set's one Torah-typed page is such a lesson.)
  const SETS: { name: string; types: Set<string> }[] = [];
  for (const blk of training.split(/<TRAINING\b/).slice(1)) {
    const name = /^\s*NAME="([^"]*)"/.exec(blk)?.[1] ?? '?';
    const opts = [...blk.matchAll(/<OPTION\b[^>]*>/g)].map((m) => ({ type: attr(m[0], 'TYPE'), ex: attr(m[0], 'R1') !== undefined }));
    const types = new Set(opts.filter((o) => o.ex && o.type).map((o) => o.type!));
    if (!opts.length || !types.size) fail(`data: training.xml set "${name}" has no page with an exercise (R1): parse wrong?`);
    SETS.push({ name, types });
  }
  // positive control on the rule's input: some pages have no exercise (else the rule is idle and the check proves nothing)
  if (![...training.matchAll(/<OPTION\b[^>]*>/g)].some((m) => attr(m[0], 'R1') === undefined)) fail('data: training.xml has no lesson page without R1: the exercise-pages rule reads nothing');

  // ───────────── rows (content) and their style TYPEs
  const torahTypes = (b: string) => (HH_BOOKS.has(b) ? ['Torah', 'HiHoliday'] : ['Torah']);
  const ROWS: Row[] = [
    ...[['gen', 'Genesis'], ['exo', 'Exodus'], ['lev', 'Leviticus'], ['num', 'Numbers'], ['deu', 'Deuteronomy']]
      .map(([id, l]) => ({ id, label: l, group: 'Torah', types: torahTypes(id) })),
    { id: 'haftarot', label: 'Haftarot', group: 'Haftarot', types: ['Haftarah'] },
    { id: 'esther', label: 'Esther', group: 'Megillot', types: ['Esther'] },
    { id: 'ruth', label: 'Ruth', group: 'Megillot', types: ['Ruth-Koheles-ShirHashirim'] },
    { id: 'shir', label: 'Shir haShirim', group: 'Megillot', types: ['Ruth-Koheles-ShirHashirim'] },
    { id: 'kohelet', label: 'Kohelet', group: 'Megillot', types: ['Ruth-Koheles-ShirHashirim'] },
    { id: 'eichah', label: 'Eichah', group: 'Megillot', types: ['Eichah'] },
    ...[[1, '1–41'], [2, '42–72'], [3, '73–89'], [4, '90–106'], [5, '107–150']]
      .map(([n, r]) => ({ id: `psa${n}`, label: `Book ${n} (Ps ${r})`, group: 'Psalms', types: ['Tehillim'] })),
    { id: 'prayers', label: 'Prayers and services', group: 'Prayers', types: ['prayer'] },
  ];
  const TUTOR_ID: Record<string, string> = {
    'Torah Tutorial': 'tutor-torah', 'Haftarah Tutorial': 'tutor-haftarah', 'Esther Tutorial': 'tutor-esther',
    'Eichah Tutorial': 'tutor-eichah', 'Ruth/Koheles/Shir Hashirim Tutorial': 'tutor-rks', 'Tehillim Tutorial': 'tutor-tehillim',
  };
  const BLESS = new Set(['TorahBlessing', 'HaftarahBlessing']);
  for (const s of SETS) {
    const id = TUTOR_ID[s.name];
    if (!id) { fail(`data: training.xml has a set "${s.name}" with no row (add it to TUTOR_ID)`); continue; }
    ROWS.push({ id, label: s.name.replace(' Tutorial', ''), group: 'Tutor lessons', types: [...s.types].filter((t) => !BLESS.has(t)) });
  }
  for (const id of Object.values(TUTOR_ID)) if (!ROWS.some((r) => r.id === id)) fail(`data: no training set for row ${id}`);
  ROWS.push(
    { id: 'bless-torah', label: 'Torah (aliyah)', group: 'Blessings', types: ['TorahBlessing'] },
    { id: 'bless-haftarah', label: 'Haftarah', group: 'Blessings', types: ['HaftarahBlessing'] },
    { id: 'bless-megillah', label: 'Megillah (Esther lessons)', group: 'Blessings', types: ['Esther'] },
  );
  const PICKER_ROWS: Row[] = [
    ['pk-rows', 'Picker rows, annual cycle (the default range)'], ['pk-options', 'Option lists and Details'],
    ['pk-triennial', 'Triennial cycle, years 1–3'], ['pk-annual-maftir', '"Use annual maftir"'],
    ['pk-calendar', 'Calendar month view'], ['pk-schedule', 'Parasha schedule'], ['pk-holidays', 'Holidays and fasts'],
    ['pk-reopen', 'Which row the dialog opens on'], ['pk-range', 'Range and ±year'],
  ].map(([id, label]) => ({ id, label, group: 'Calendar and picker', types: [] }));

  // ───────────── columns
  const FAMILIES: { id: FamilyId; label: string }[] = [
    { id: 'common', label: 'Common Melody' }, { id: 'binder', label: 'Binder / Avery' }, { id: 'weisberg', label: 'Weisberg' },
    { id: 'spiro', label: 'Spiro' }, { id: 'jacobson', label: 'Jacobson' }, { id: 'chabad', label: 'Chabad' },
    { id: 'other', label: 'Other Ashkenazic' }, { id: 'sephardic', label: 'Sephardic' }, { id: 'hh', label: 'High Holiday' },
    { id: 'psalms', label: 'Psalms (Syrian)' }, { id: 'blessing', label: 'Blessing melodies' }, { id: 'prayer', label: 'Prayer nusach (2.1 data)' },
  ];
  const famStyles = (fam: FamilyId, row: Row) => (fam === 'prayer' ? (row.types.includes('prayer') ? ['the prayer files'] : [])
    : STYLES.filter((s) => s.family === fam && row.types.includes(s.type)).map((s) => s.name));
  const TABLES: { channel: Channel; title: string; intro: string; rows: Row[]; cols: Col[]; applies: (r: Row, c: Col) => boolean; styleCols: boolean }[] = [
    { channel: 'speech', title: 'Speech and marks', styleCols: true, rows: ROWS, cols: FAMILIES,
      intro: 'What Play speaks: the DECtalk speak() string with its index marks, against strings captured from the original. A column is a family of melody styles; a cell exists only where the family has a style for that content.',
      applies: (r, c) => famStyles(c.id as FamilyId, r).length > 0 },
    { channel: 'staff', title: 'Staff notation', styleCols: true, rows: ROWS, cols: FAMILIES,
      intro: 'The staff: notes, lyrics, barlines and markers, against values read off screenshots of the original.',
      applies: (r, c) => famStyles(c.id as FamilyId, r).length > 0 },
    { channel: 'text', title: 'Text display and colours', styleCols: false, rows: ROWS,
      cols: [{ id: 'render', label: 'Hebrew rendering' }, { id: 'colours', label: 'Trope and mark colours' }, { id: 'status', label: 'Status bar and notes' }, { id: 'layout', label: 'Layout' }],
      intro: 'The text pane does not depend on the melody style, except the status bar’s special-melody notes (each cited test names its style). Columns are display features.',
      applies: () => true },
    { channel: 'instrument', title: 'Instrument accompaniment', styleCols: false, rows: ROWS,
      cols: [{ id: 'midi', label: 'Note stream' }, { id: 'sound', label: 'SoundFont sound' }, { id: 'levels', label: 'Levels and options' }],
      intro: 'The instrument plays the sung pitches, so its notes follow the speech table; these cells are the instrument’s own evidence.',
      applies: () => true },
    { channel: 'picker', title: 'Calendar and readings picker, by edition', styleCols: false, rows: PICKER_ROWS,
      cols: [{ id: 'diaspora', label: 'Diaspora' }, { id: 'israel', label: 'Israel' }],
      intro: 'Annual and triennial cycles are rows; the edition (Diaspora or Israel) is the column.',
      applies: () => true },
  ];

  // ───────────── whole instrument columns with a status of their own (owner request). Only instrument columns may be
  // declared here (checked below). NC: the original's sound cannot be observed (the reference runs TT6 under Wine with no
  // audio device; docs/OBSERVED.md b47). IG: reading-independent settings, covered by the Genesis cell's evidence: IG
  // when that cell is EX, else its status.
  const COL_MARKS: ColMark[] = [
    { channel: 'instrument', col: 'sound', code: 'NC',
      why: 'The original’s sound cannot be observed: the door runs TT6 under Wine with no audio device (docs/OBSERVED.md, door batch 47). Our own tests of it, where there are any, are listed below; no capture can confirm them.' },
    { channel: 'instrument', col: 'levels', code: 'IG', from: 'gen',
      why: 'Instrument levels and options do not depend on the reading, so the Genesis cell’s evidence covers this one.' },
  ];
  if (opts.checkRedMark) COL_MARKS.push({ channel: 'speech', col: 'common', code: 'NC', why: 'PLANTED: a non-instrument column declared NC (--check-red-mark)' });
  const INSTRUMENT_COLS = new Set(TABLES.find((t) => t.channel === 'instrument')!.cols.map((c) => c.id));

  // ───────────── test files: titles, kinds, source
  const parsed = new Map<string, { src: string; titles: Title[] }>();
  const parseTests = (file: string) => {
    if (parsed.has(file)) return parsed.get(file)!;
    const src = read(path.join(ROOT, file));
    const titles: Title[] = [];
    // vitest: it/test/describe[.fails|.skip|.todo|.each(…)]( 'title' ; also `(cond ? it : it.fails)(` ; e2e: check(cond, 'title' …
    const re = /\b(it|test|describe)(\.(fails|skip|todo|only|each\([^]*?\)))?\s*\)?\s*\(\s*(['"`])|(?:\(c\.[a-z]+ === 0 \? it : it\.fails\))\s*\(\s*(['"`])|\bcheck\([^,]+,\s*(['"`])/g;
    for (let m = re.exec(src); m; m = re.exec(src)) {
      const q = m[4] ?? m[5] ?? m[6];
      let i = re.lastIndex, s = '';
      while (i < src.length && src[i] !== q) { if (src[i] === '\\' && q !== '`') { s += src[i + 1]; i += 2; continue; } s += src[i++]; }
      const kind = m[5] ? 'it (conditional it.fails)' : m[6] ? 'check' : `${m[1]}${m[2] ?? ''}`.replace(/\.each\(.*$/s, '.each');
      titles.push({ line: src.slice(0, m.index).split('\n').length, kind, text: s });
    }
    const r = { src, titles };
    parsed.set(file, r);
    return r;
  };
  const allTestFiles = (() => {
    const out: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.ts$/.test(e.name)) out.push(rel(p)); } };
    walk(path.join(ROOT, 'tests'));
    for (const f of fs.readdirSync(path.join(ROOT, 'scripts'))) if (/-e2e\.ts$/.test(f)) out.push(`scripts/${f}`);
    return out.filter((f) => !f.startsWith('tests/fixtures/'));
  })();

  // ───────────── ratchets (pins), from the JSON files
  const pins = new Map<string, Pin[]>();
  const addPin = (cap: string, p: Pin) => pins.set(cap, [...(pins.get(cap) ?? []), p]);
  const versesDiff = new Map<string, number>(); // capture → verses that differ (verse ratchets)
  const m5 = JSON.parse(read(path.join(GOLDEN, 'm5-gates-known-diffs.json'))) as Record<string, { offset: { reason?: string } | null; verses: { ref: string; reason?: string }[] }>;
  for (const [f, e] of Object.entries(m5)) {
    if (e.offset) addPin(f, { source: 'm5-gates-known-diffs.json (offset)', detail: e.offset.reason ?? 'mark offset' });
    for (const v of e.verses) addPin(f, { source: `m5-gates-known-diffs.json ${v.ref}`, detail: v.reason ?? '' });
    if (e.verses.length) versesDiff.set(f, e.verses.length);
  }
  const est = JSON.parse(read(path.join(GOLDEN, 'm5-2-esther-known-diffs.json'))) as { esther: { ref: string; reason?: string }[] };
  for (const v of est.esther) addPin('m5-2-esther-default.txt', { source: `m5-2-esther-known-diffs.json ${v.ref}`, detail: v.reason ?? '' });
  if (est.esther.length) versesDiff.set('m5-2-esther-default.txt', est.esther.length);
  const m2 = JSON.parse(read(path.join(GOLDEN, 'm2-known-diffs.json'))) as Record<string, unknown>;
  for (const k of ['syllables', 'melody', 'speak']) for (const v of (m2[k] as { ref: string; reason?: string }[]) ?? [])
    for (const f of ['dectalk-speak-breisheet-rishon-207.txt', 'dectalk-speak-breisheet-rishon.txt']) addPin(f, { source: `m2-known-diffs.json#${k} ${v.ref}`, detail: v.reason ?? '' });
  const sl = JSON.parse(read(path.join(GOLDEN, 'staff-lyrics-known-diffs.json'))) as { diffs: { ref: string; reason?: string }[] };
  for (const v of sl.diffs) addPin('staff-lyrics-gen1_1-2_3.txt', { source: `staff-lyrics-known-diffs.json ${v.ref}`, detail: v.reason ?? '' });

  /** verse segments of a speak string (the m5 gates' count: marks renumbered from the first) */
  const verseCount = (cap: string): number | null => {
    try {
      const line = read(path.join(GOLDEN, cap)).split('\n').filter((l) => l.trim() && !l.startsWith('#')).pop()!;
      const f = Number(/\[:index mark (\d+)\]/.exec(line)![1]);
      return verseSegments(parseSpeak(line.replace(/\[:index mark (\d+)\]/g, (_m, n) => `[:index mark ${Number(n) - f}]`))).length;
    } catch (e) { warnings.push(`${cap}: verse segments not countable (${(e as Error).message})`); return null; }
  };

  // ───────────── the self-check of every evidence entry
  const evidence: Evidence[] = [...EVIDENCE];
  if (opts.checkRed) evidence.push({
    channel: 'speech', file: 'tests/corpus/speak-b31.test.ts', test: ['PLANTED: a test title that does not exist'], captures: ['b31-9z-planted-capture.txt'],
    rows: ['exo'], styles: ['Ashkenazic - Common Melody'], status: 'exact', what: 'a deliberately dangling citation (--check-red)',
  });
  const capPath = (c: string) => (c.startsWith('shots/') || c.startsWith('midi/') ? path.join(HANDOFF, c)
    : c.startsWith('fixtures/') ? path.join(ROOT, 'tests', c) : path.join(GOLDEN, c));
  const isGolden = (c: string) => !c.includes('/');
  const styleByName = new Map<string, StyleRec[]>();
  for (const s of STYLES) styleByName.set(s.name, [...(styleByName.get(s.name) ?? []), s]);
  const rowById = new Map([...ROWS, ...PICKER_ROWS].map((r) => [r.id, r]));

  const evInfo: { what: string; file: string; tests: string[]; captures: string[]; pins: Pin[]; partial: string[]; status: string; styles: string[] }[] = [];
  const cellItems = new Map<string, Item[]>(); // `${channel}|${row}|${col}` → items
  const cited = new Set<string>();

  evidence.forEach((e, ei) => {
    const where = `manifest #${ei} (${e.file || 'no test'}: ${e.what.slice(0, 50)})`;
    const testsShown: string[] = [];
    let src = '';
    if (e.ungated) {
      if (e.file) fail(`${where}: an ungated entry names a test file`);
    } else {
      if (!fs.existsSync(path.join(ROOT, e.file))) { fail(`${where}: test file ${e.file} does not exist`); }
      else {
        const t = parseTests(e.file);
        src = t.src;
        for (const want of e.test) {
          const hit = t.titles.filter((x) => x.text.includes(want));
          if (!hit.length) { fail(`${where}: no test title in ${e.file} contains "${want}"`); continue; }
          for (const h of hit) {
            testsShown.push(`${e.file}:${h.line} ${h.kind}('${h.text.length > 160 ? h.text.slice(0, 157) + '…' : h.text}')`);
            if (/\.(skip|todo)$/.test(h.kind)) fail(`${where}: "${want}" is ${h.kind}: it gates nothing (cite it as todo)`);
            if (h.kind === 'it.fails' && e.status === 'exact') fail(`${where}: "${want}" is it.fails, but the entry says exact`);
          }
        }
        if (!e.test.length) fail(`${where}: no test title cited`);
        for (const n of e.needles ?? []) if (!src.includes(n)) fail(`${where}: ${e.file} does not contain the needle "${n}"`);
      }
    }
    const caps = e.captures ?? [];
    for (const c of caps) {
      if (!fs.existsSync(capPath(c))) fail(`${where}: capture ${c} does not exist (${capPath(c)})`);
      if (isGolden(c)) {
        cited.add(c);
        if (e.ungated) {
          const by = allTestFiles.filter((f) => read(path.join(ROOT, f)).includes(c));
          if (by.length) fail(`${where}: ${c} is listed as having no gate, but ${by.join(', ')} names it: update the manifest`);
        } else if (src && !src.includes(c) && !(e.needles ?? []).some((n) => c.includes(n.replace(/\$\{.*$/, '')))) {
          fail(`${where}: ${e.file} does not name the capture ${c}`);
        }
      }
    }
    for (const s of e.styles ?? []) if (!styleByName.has(s)) fail(`${where}: style "${s}" is not in the data`);
    for (const r of e.rows) if (!rowById.has(r)) fail(`${where}: unknown row ${r}`);

    // the declared status against the pins
    const capPins = caps.flatMap((c) => (pins.get(c) ?? []).map((p) => ({ ...p, source: `${c}: ${p.source}` })));
    const testPins = testsShown.filter((t) => / it\.fails\(|RATCHET/.test(t) && !/RATCHET: ours \$\{c\.offset\}/.test(t));
    const partial: string[] = [];
    let status: Item['status'] = e.status;
    if (e.status === 'exact') {
      if (capPins.length) fail(`${where}: declared exact, but pinned: ${capPins.map((p) => p.source).join('; ').slice(0, 300)}`);
      if (testPins.length) fail(`${where}: declared exact, but a cited test is a pin: ${testPins[0]}`);
    }
    if (e.status === 'known-diff') {
      const via = e.pinnedBy ? (pins.get(e.pinnedBy) ?? []) : [];
      if (e.pinnedBy && !via.length) fail(`${where}: pinned by ${e.pinnedBy}, whose ratchet is empty: fixed? update the manifest`);
      if (!capPins.length && !testPins.length && !via.length) fail(`${where}: declared known-diff, but no pin found (ratchet entry, it.fails or RATCHET test): fixed? update the manifest`);
      for (const c of caps) {
        const d = versesDiff.get(c);
        if (d === undefined) continue;
        const m = verseCount(c);
        if (m) partial.push(`${c}: ${(m - d).toLocaleString('en-US')}/${m.toLocaleString('en-US')} verses exact`);
      }
      if (partial.length) status = 'partial';
    }
    evInfo.push({ what: e.what, file: e.file, tests: testsShown, captures: caps, pins: [...capPins, ...(e.pinnedBy ? (pins.get(e.pinnedBy) ?? []).map((p) => ({ ...p, source: `${e.pinnedBy}: ${p.source}` })) : [])],
      partial, status, styles: e.styles ?? [] });

    // place the item in its cells
    const table = TABLES.find((t) => t.channel === e.channel)!;
    for (const rid of e.rows) {
      const row = rowById.get(rid);
      if (!row) continue;
      const targets: { col: string; strict: boolean }[] = [];
      if (table.styleCols) {
        for (const s of e.styles ?? []) {
          const recs = (styleByName.get(s) ?? []).filter((x) => row.types.includes(x.type));
          if (!recs.length && styleByName.has(s)) fail(`${where}: style "${s}" has no TYPE that row ${rid} uses (${row.types.join(', ')})`);
          for (const x of recs) targets.push({ col: x.family, strict: true });
        }
        for (const f of e.families ?? []) targets.push({ col: f, strict: false });
        if (!e.styles?.length && !e.families?.length) fail(`${where}: a ${e.channel} entry needs styles or families`);
      } else {
        for (const c of e.cols ?? []) targets.push({ col: c, strict: true });
        if (!e.cols?.length) fail(`${where}: a ${e.channel} entry needs cols`);
      }
      for (const t of new Set(targets.map((x) => JSON.stringify(x)))) {
        const { col, strict } = JSON.parse(t) as { col: string; strict: boolean };
        const c = table.cols.find((x) => x.id === col);
        if (!c) { fail(`${where}: unknown column ${col} in ${e.channel}`); continue; }
        if (!table.applies(row, c)) { if (strict) fail(`${where}: ${rid} × ${col} is not a combination in the data`); continue; }
        const k = `${e.channel}|${rid}|${col}`;
        cellItems.set(k, [...(cellItems.get(k) ?? []), { ev: ei, status }]);
      }
    }
  });

  // ───────────── captures: no gate, and gated but not in the matrix
  const goldenFiles = fs.readdirSync(GOLDEN).filter((f) => /\.(txt|json)$/.test(f) && !/known-diffs|SHA256SUMS/.test(f));
  const testSrc = allTestFiles.map((f) => read(path.join(ROOT, f))).join('\n');
  // names a test builds at run time: the file pattern, and the template the test source must hold for it
  const DYNAMIC: [RegExp, string][] = [
    [/^m4-1-speed-bars\d\d/, 'm4-1-speed-bars${'], [/^b17-2-speakhead-/, 'b17-2-speakhead-${'],
    [/^m428-voice-\d\.txt$/, 'm428-voice-${'], [/^m428-accent-\d\.txt$/, 'm428-accent-${'],
    [/^b35-(wei|bin)-[a-z0-9]+-base\.txt$/, 'b35-${c.id}-base.txt'], [/^b35-(wei|bin)-[a-z0-9]+-PROBE\.txt$/, 'b35-${c.id}-PROBE.txt'],
    [/^b39-[a-z]+-[a-z0-9]+-base\.txt$/, 'b39-${c.id}-base.txt'], [/^b39-[a-z]+-[a-z0-9]+-PROBE\.txt$/, 'b39-${c.id}-PROBE.txt'],
    [/^b34-[a-z]+-bsh4-base\.txt$/, 'b34-${c.id}-bsh4-base.txt'], [/^b34-[a-z]+-bsh4-PROBE\.txt$/, 'b34-${c.id}-bsh4-PROBE.txt'],
  ];
  const readByTest = (f: string) => testSrc.includes(f) || DYNAMIC.some(([re, tpl]) => re.test(f) && testSrc.includes(tpl));
  const ungatedEv = new Set(evidence.filter((e) => e.ungated).flatMap((e) => e.captures ?? []));
  const NO_GATE = goldenFiles.filter((f) => !readByTest(f));
  const NOT_IN_MATRIX = goldenFiles.filter((f) => !cited.has(f) && !NO_GATE.includes(f));
  for (const f of NO_GATE) if (!ungatedEv.has(f)) warnings.push(`capture with no gate, not on a matrix row: ${f}`);

  // ───────────── cells
  const STATUS: Record<Code, { label: string; cls: string; desc: string }> = {
    EX: { label: 'Confirmed exact', cls: 'ex', desc: 'Byte-exact against a capture of the original (speech), or equal to the values read off a cited capture (other channels).' },
    IG: { label: 'Inherits Genesis', cls: 'ig', desc: 'Instrument levels and options: reading-independent settings, covered by the Genesis cell’s exact evidence (shown with the cell). Not counted as to do.' },
    PA: { label: 'Partial', cls: 'pa', desc: 'Some captures or verses exact, the rest pinned as known differences (n/m shown).' },
    IN: { label: 'Inferred', cls: 'in', desc: 'A rule-checked test or corpus sweep covers it, but no capture of the original does.' },
    KD: { label: 'Known difference', cls: 'kd', desc: 'Compared with a capture and pinned as different (ratchet entry or it.fails), with a reason.' },
    TD: { label: 'To do', cls: 'td', desc: 'Nothing covers it (or only a capture that no test reads).' },
    NC: { label: 'Not capturable', cls: 'nc', desc: 'Instrument SoundFont sound: the original’s sound cannot be observed (TT6 runs under Wine with no audio device). Not counted as to do.' },
  };
  const CODES = Object.keys(STATUS) as Code[];
  const zero = () => Object.fromEntries(CODES.map((k) => [k, 0])) as Record<Code, number>;
  const cellOf = (ch: Channel, row: Row, col: Col, styleCols: boolean, applies: boolean): Cell => {
    const items = cellItems.get(`${ch}|${row.id}|${col.id}`) ?? [];
    const styles = styleCols ? famStyles(col.id as FamilyId, row) : [];
    if (!applies) return { code: null, items, styles, capturedStyles: [], exactCaps: 0, caps: 0 };
    const captured = items.filter((i) => i.status === 'exact' || i.status === 'partial' || i.status === 'known-diff');
    const exactCaps = captured.filter((i) => i.status === 'exact').length;
    let code: Code;
    if (captured.length) code = exactCaps === captured.length ? 'EX' : captured.some((i) => i.status !== 'known-diff') ? 'PA' : 'KD';
    else if (items.some((i) => i.status === 'inferred')) code = 'IN';
    else code = 'TD';
    const capturedStyles = [...new Set(captured.flatMap((i) => evInfo[i.ev].styles).filter((s) => styles.includes(s)))];
    if (styleCols && col.id === 'prayer' && captured.length) capturedStyles.push(...styles);
    return { code, items, styles, capturedStyles, exactCaps, caps: captured.length };
  };
  // the column marks: checked first (instrument columns only; IG's source row exists and is not itself marked)
  for (const m of COL_MARKS) {
    const where = `column mark ${m.code} ${m.channel}|${m.col}`;
    if (m.channel !== 'instrument') fail(`${where}: only instrument columns may be ${m.code} (this is the ${m.channel} table)`);
    if (!INSTRUMENT_COLS.has(m.col)) fail(`${where}: ${m.col} is not an instrument column (${[...INSTRUMENT_COLS].join(', ')})`);
    if (m.code === 'IG' && (!m.from || !ROWS.some((r) => r.id === m.from))) fail(`${where}: inherits from unknown row ${m.from}`);
    if (m.code === 'NC' && m.from) fail(`${where}: an NC column inherits from nothing`);
  }
  const markOf = (ch: Channel, col: string) => COL_MARKS.find((m) => m.channel === ch && m.col === col);
  const counts = zero();
  const perTable = TABLES.map((t) => {
    const c = zero();
    const grid = t.rows.map((r) => t.cols.map((col) => {
      const applies = t.applies(r, col);
      const cell = cellOf(t.channel, r, col, t.styleCols, applies);
      const mk = markOf(t.channel, col.id);
      if (mk && cell.code) {
        if (mk.code === 'NC') { cell.code = 'NC'; cell.note = mk.why; }
        else if (r.id !== mk.from) {
          const fromRow = rowById.get(mk.from!)!;
          const src = cellOf(t.channel, fromRow, col, t.styleCols, t.applies(fromRow, col));
          cell.code = src.code === 'EX' ? 'IG' : src.code;
          cell.fromItems = src.items; cell.fromCode = src.code ?? undefined;
          cell.fromWhere = `${fromRow.group} · ${fromRow.label} × ${col.label}`;
          cell.note = `${mk.why} Covered by ${cell.fromWhere} (${src.code}); its evidence follows.`;
          cell.exactCaps = src.exactCaps; cell.caps = src.caps;
        }
      }
      if (cell.code) { c[cell.code]++; counts[cell.code]++; }
      return cell;
    }));
    return { t, grid, c };
  });
  // every NC/IG cell lies in a declared instrument column, and every declared column's cells are marked
  for (const { t, grid } of perTable) grid.forEach((cells, ri) => cells.forEach((cell, ci) => {
    const col = t.cols[ci], mk = markOf(t.channel, col.id), k = `${t.channel}|${t.rows[ri].id}|${col.id}`;
    if (cell.code === 'NC' || cell.code === 'IG') {
      if (!mk || mk.code !== cell.code) fail(`cell ${k} is ${cell.code}, but its column is not declared ${cell.code}`);
      if (t.channel !== 'instrument' || !INSTRUMENT_COLS.has(col.id)) fail(`cell ${k} is ${cell.code}, but is not in an instrument column`);
    } else if (mk && cell.code && !(mk.code === 'IG' && (t.rows[ri].id === mk.from || cell.fromCode !== 'EX'))) {
      fail(`cell ${k} is ${cell.code}, but its column is declared ${mk.code}`);
    }
  }));
  if (COL_MARKS.length && !perTable.some((p) => p.c.NC + p.c.IG > 0)) fail('column marks declared, but no cell is NC or IG: the marks reach nothing');
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  /** The status of one style (not its whole family) in a style-column table cell: the cell's items that name the style,
   *  coded by the cell's own rule (EX: every capture item exact; PA: some; KD: all pinned; IN: only rule-checked; TD).
   *  null: the row does not use the style. */
  const styleCode = (channel: Channel, rowId: string, styleName: string): Code | null => {
    const row = rowById.get(rowId);
    const rec = (styleByName.get(styleName) ?? []).find((s) => row?.types.includes(s.type));
    if (!row || !rec) return null;
    const items = (cellItems.get(`${channel}|${rowId}|${rec.family}`) ?? []).filter((i) => evInfo[i.ev].styles.includes(styleName));
    const captured = items.filter((i) => i.status === 'exact' || i.status === 'partial' || i.status === 'known-diff');
    if (captured.length) return captured.every((i) => i.status === 'exact') ? 'EX' : captured.some((i) => i.status !== 'known-diff') ? 'PA' : 'KD';
    return items.some((i) => i.status === 'inferred') ? 'IN' : 'TD';
  };
  /** A row x column cell's status in a table (null: no such combination). */
  const cellCode = (channel: Channel, rowId: string, colId: string): Code | null => {
    const pt = perTable.find((p) => p.t.channel === channel);
    const ri = pt ? pt.t.rows.findIndex((r) => r.id === rowId) : -1;
    const ci = pt ? pt.t.cols.findIndex((c) => c.id === colId) : -1;
    return pt && ri >= 0 && ci >= 0 ? pt.grid[ri][ci].code : null;
  };

  return { ROOT, GOLDEN, errors, warnings, STYLES, SETS, HH_BOOKS, ROWS, PICKER_ROWS, FAMILIES, TABLES, COL_MARKS, evidence, evInfo, parsed,
    cited, NO_GATE, NOT_IN_MATRIX, STATUS, CODES, perTable, counts, total, rowById, styleByName, styleCode, cellCode };
}
export type Matrix = ReturnType<typeof buildMatrix>;
