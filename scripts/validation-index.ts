// The validation index behind the mobile UI's badges (slice 2, tt-ri6s.6, owner request): for every catalogue reading ×
// melody style, how many of its verses a capture of the original TropeTrainer 6 matches mark for mark, and whether the
// test matrix has that style's chant checked for the reading's book. Written to src/mobile/generated/validation.json;
// src/mobile/validation.ts reads it (badgeFor: Verified / Partly verified / Not verified).
//
// Usage (no npm script; `scripts/test-matrix.ts --validation` also runs it, after writing its page):
//   nice -n 19 npx tsx scripts/validation-index.ts            # regenerate the JSON, print the counts
//   nice -n 19 npx tsx scripts/validation-index.ts --credits /tmp/c.tsv   # also list each (capture, style, reading, verses) credit
//   nice -n 19 npx tsx scripts/validation-index.ts --check    # regenerate and exit 1 when the committed JSON differs
//   nice -n 19 npx tsx scripts/validation-index.ts --check-inputs  # the cheap check (seconds): exit 1 when an input
//       # changed since the JSON was made, or the JSON was edited (its first line hashes both: inputFiles, checkIndex).
//       # tests/unit/mobile-validation-index.test.ts asserts it; TT_VALIDATION_FULL=1 there also does the full one.
//   nice -n 19 npx tsx scripts/validation-index.ts --list-inputs   # the files the input hash covers
//
// THE COVERAGE RULE. A verse V of reading R counts as matched in style S when all of these hold:
//  1. Declared style and book. A golden capture G (tests/fixtures/golden/*.txt, a DECtalk speak() string) is used only
//     for the styles and matrix rows (books) that a test-matrix-manifest.ts speech entry citing G declares, and only when
//     that entry is a capture entry (status exact or known-diff; not ungated, inferred or todo). Entries naming whole
//     families and no style give no style, so nothing.
//  2. Declared position. The original numbers its index marks from the start of the reading (a play from a later tab
//     keeps the numbers: core/speak/playFrom.ts), so a capture says where it is. G is laid over our call for a candidate
//     reading R0 in style S (every tab from the first, nothing unticked: readerChant, DEFAULT_PREFS, the app's play path)
//     BY MARK NUMBER, never by searching for the text. The call header (speed, voice: everything before mark 0) must be
//     the same, and at least MIN_RUN of G's marks must be identical at their own numbers, or R0 gets nothing from G.
//     Candidates R0 are only a shortlist: readings of a declared book in a style type that has S, containing a verse
//     whose consonants (style-independent) equal a verse of G. Repeated text (Num 7's twelve princes) can put a reading
//     on the shortlist, but only the mark numbers credit it.
//  3. Mark for mark. A verse occurrence of R0 is captured when EVERY one of its marks is in G, at its number, with the
//     identical phoneme group (pitch and duration of every phoneme). Its marks (without numbers) are recorded for (S, V).
//  4. Every reading. In every reading R that reads V in style S, V counts when each of its occurrences in R's call has
//     exactly the marks recorded for (S, V) in 3. So a haftarah read on two Shabbatot, or Gen 1:1 on Simchat Torah,
//     counts only where our call for that reading is the same as the captured one.
// The badge (src/mobile/validation.ts badgeFor): Verified = the matrix has S's speech checked for every row (book) R
// reads (a cell item naming S with status exact or known-diff: test-matrix-model.ts styleCode EX/PA/KD) AND every verse
// of R counts; Partly verified = some verse counts; Not verified = none.
// The badge also says HOW (badge `by`, readings[id].v): 'capture' when every counted verse was matched in a capture laid
// over this very reading (3), 'verses' when some count only by 4 (a capture of another reading whose marks our call
// for this one repeats exactly: the claim that the ORIGINAL sings them the same here too rests on our context model).
//  5. Custom ranges (the app's Go to, e.g. GEN.1.1-1.5) other than the captured ones (3b): each recorded verse is tried at
//     the four places a one-tab range can put it (alone, first, last, inside: our call for V, V+next, prev+V,
//     prev+V+next compared with the recorded marks) and the places that match are written to `verses`; validation.ts
//     rangeBadge reads any range's badge from them in the browser. Position matters: a range's last verse closes with
//     END_OF_ALIYAH (Torah, Haftarah; also a one-verse range, reference b64 row 1) or END_OF_CHAPTER (a megillah at a chapter
//     end), its first verse opens the call,
//     so a verse matched only inside a reading does not count as a range's last verse (scripts/verse-context-study.ts
//     measures which positions change a verse's marks).
//  3b. Captures of a range (a manifest speech entry with `range`: the original's Custom readings, one slot, played
//     whole from its first word, reference b64). Such a capture is laid over that range itself (opened as the mobile range
//     address opens it: mobile/reading.ts openRef, the classic form's customCatalog), by mark number from mark 0, with
//     the same header; MIN_RUN does not apply (the position is declared, not found: a one-verse range has 23 marks).
//     Its verses captured mark for mark are recorded as in 3 (so they feed 4 and 5), and the range is listed in
//     `ranges` with how many of its verses were captured: rangeBadge calls a range whose every verse was captured so
//     Verified BY CAPTURE (not verse by verse).
// Not covered: a date-specific Maftir (no entry: the UI says so), non-default accents and speeds (their captures'
// headers or marks differ, so they credit nothing), Psalms ranges (no custom type opens them; the front page's
// verse count still counts a Psalms verse that counts in some Tehillim reading in step 4: matchedVerseIds, tt-kjd9).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { DOMParser } from '@xmldom/xmldom';
import { setDomParser } from '../src/core/xml';
import { parseSedrot, specialMaftirPart, tabParts, type SedrotOption } from '../src/core/catalog/sedrot';
import { optionKey, UNOFFERED_KEYS } from '../src/core/catalog/unoffered';
import { parseReadings, type ReadingRow, type ReadingsDb } from '../src/core/readings';
import { parseTropedefs, type Style } from '../src/core/melody/tropedef';
import { TROPEDEF_FILES, chosenStyle, melodyOptsFor, styleType, stylesOfType } from '../src/core/melody/styles';
import { melodyRowTypes } from '../src/core/melody/auxMelody';
import { parseGroup } from '../src/core/speak/parse';
import type { PlayPart } from '../src/core/speak/sections';
import { playbackOpts } from '../src/core/speak/speed';
import { DEFAULT_PREFS, partRows, resolveSelection } from '../src/ui/store';
import { hearSpeakOpts } from '../src/ui/hear';
import { playChant } from '../src/ui/chant';
import { readerChant } from '../src/ui/readerPlay';
import { encodeReadingId, slugify } from '../src/mobile/profile';
import { openRef } from '../src/mobile/reading';
import { BOOK_CODES, parseRange, type ChV } from '../src/core/catalog/range';
import { MT_VERSES } from '../src/core/versification';
import { badgeFor, optionRows, type BadgeLevel, type MatrixCode, type ValidationIndex } from '../src/mobile/validation';
import { buildMatrix } from './lib/test-matrix-model';
import { EVIDENCE } from './lib/test-matrix-manifest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const INDEX_PATH = path.join(ROOT, 'src/mobile/generated/validation.json');
const DATA = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
const GOLDEN = path.join(ROOT, 'tests/fixtures/golden');
/** marks of a capture that must be identical at their own numbers before a reading gets anything from it */
export const MIN_RUN = 40;

/** a speak() string: the header before the first mark, and each mark's phoneme group by number */
export type Call = { head: string; seg: Map<number, string> };
function callOf(text: string): Call {
  const seg = new Map<number, string>();
  let head: string | null = null;
  for (const m of text.matchAll(/\[:index mark (\d+)\]\s*\[([^\]]*)\]/g)) {
    head ??= text.slice(0, m.index).trim();
    seg.set(Number(m[1]), m[2]);
  }
  return { head: head ?? '', seg };
}
/** A mark's consonants (its phonemes less the one sung vowel): the same in every style and pitch. Rests: none. */
function consonants(n: number, body: string): string {
  try {
    const g = parseGroup(n, body);
    if (g.kind === 'rest') return '';
    return g.phons.filter((p) => p.ph && !(p.ms > 0 && p.hz !== null)).map((p) => p.ph).join(' ');
  } catch { return body; }
}

export type Occ = { id: string; marks: number[]; /** the call's part and the verse's index in its rows */ part: number; idx: number };
/** Our call's verse occurrences, in order: the marks of each (part, verse) of the call. */
function occurrences(marks: Map<number, { part?: number; verse: number }>, rowsOf: ReadingRow[][]): Occ[] {
  const out: Occ[] = [];
  let last = '';
  for (const [n, w] of [...marks.entries()].sort((a, b) => a[0] - b[0])) {
    const k = `${w.part ?? 0}.${w.verse}`;
    if (k !== last) {
      const r = rowsOf[w.part ?? 0]?.[w.verse];
      out.push({ id: r ? `${r.book} ${r.chapter}:${r.verse}` : `? ${k}`, marks: [], part: w.part ?? 0, idx: w.verse });
      last = k;
    }
    out[out.length - 1].marks.push(n);
  }
  return out;
}

export type Opt = { id: string; option: SedrotOption; type: string; rows: string[]; verses: Set<string>;
  /** the catalogue option's key (`Reading #idx`, unoffered.ts optionKey); a variant has its base option's */ key: string;
  /** the verses that put it on a shortlist or in step 4 (a variant: its Maftir's) */ keyVerses: Set<string>; variant?: true };

export type BuildResult = {
  index: ValidationIndex;
  /** reading × style pairs per badge level, over every catalogue reading (not the date-specific Maftir variants) and every
   *  style of its type */
  counts: Record<BadgeLevel, number>;
  /** Readings (catalogue options, not date variants): how many are Verified in at least one of their melodies. */
  readings: { total: number; verifiedInSomeMelody: number;
    /** of those, Verified in some melody by a capture of that very reading (else only verse by verse, from captures of
     *  other readings: badge `by`) */ byCaptureInSomeMelody: number };
  /** the same, over the readings the original offers (the catalogue less src/core/catalog/unoffered.ts): the front page */
  offered: { total: number; verifiedInSomeMelody: number; byCaptureInSomeMelody: number };
  /** the verses of readings in step 4 that did not count: never captured in that style, or captured but our call for
   *  this reading sings them differently (a position effect: END_OF_ALIYAH, a run-on, a repeat …) */
  gaps: { never: number; differs: number };
  /** goldens that credited at least one verse, with how many (style, verse) records */
  credited: { golden: string; style: string; reading: string; verses: number }[];
  json: string;
  /** the build's inputs and intermediate state (scripts and tests that study it) */
  ctx: { db: ReadingsDb; sedrot: ReturnType<typeof parseSedrot>; styles: Style[]; opts: Opt[]; styleOf: (type: string, name: string) => Style | null;
    build: (o: Pick<Opt, 'option'>, style: Style) => { call: Call; occ: Occ[]; rowsOf: ReadingRow[][]; playing: PlayPart[] } | null;
    rec: Map<string, Map<string, Set<string>>>; captured: Captured[];
    /** verses counted on the front page from a reading, not a range (step 5 cannot place them: Psalms) */ unranged: Set<string> };
};
/** a verse occurrence captured mark for mark (step 3): style key `${type}|${style}`, where, and its marks' content */
export type Captured = { sk: string; golden: string; reading: string; occ: Occ; content: string; rowsOf: ReadingRow[][]; playing: PlayPart[] };

/** Yield to the event loop now and then (a vitest worker must answer its RPC: tests/setup.ts tt-kj1). */
let lastYield = Date.now();
const breathe = async () => { if (Date.now() - lastYield > 200) { await new Promise((r) => setTimeout(r, 0)); lastYield = Date.now(); } };

export async function buildValidationIndex(log: (s: string) => void = () => {}): Promise<BuildResult> {
  setDomParser(new DOMParser() as never);
  const M = buildMatrix();
  if (M.errors.length) throw new Error(`test matrix self-check failed: ${M.errors[0]} (run scripts/test-matrix.ts --check)`);
  const rd = (f: string) => fs.readFileSync(path.join(DATA, f), 'utf8');
  const db: ReadingsDb = parseReadings(rd('readings.jsonl'));
  const sedrot = parseSedrot(rd('encodings/sedrot.xml'));
  const styles: Style[] = TROPEDEF_FILES.flatMap((f) => parseTropedefs(rd(`encodings/${f}`), f));
  const styleOf = (type: string, name: string) => styles.find((s) => s.type === type && s.name === name) ?? null;
  const pb = hearSpeakOpts(DEFAULT_PREFS, playbackOpts(DEFAULT_PREFS.speed, DEFAULT_PREFS.voiceLevel));

  // ── the catalogue's readings (a Maftir-type option is a tab of its Torah option, not a reading of its own), and each
  // Torah option with a date-specific Maftir in place of its own (Shabbat Shekalim, Chanukah Day n …: profile.ts `~m<i>`).
  // A variant is a reading of its own only through its Maftir: it is laid over and indexed only when that Maftir reads
  // a verse in question (its other tabs are the base option's).
  const opts: Opt[] = [];
  const versesOf = (option: SedrotOption, parts = tabParts(option)) => {
    const verses = new Set<string>();
    for (const t of parts) {
      const l = partRows(t, db);
      if ('error' in l) continue;
      for (const row of l.rows) verses.add(`${row.book} ${row.chapter}:${row.verse}`);
    }
    return verses;
  };
  sedrot.forEach((r) => r.options.forEach((option, optionIdx) => {
    if (option.type === 'Maftir') return;
    const verses = versesOf(option);
    const key = optionKey(r.name, optionIdx);
    opts.push({ id: encodeReadingId({ kind: 'catalog', reading: r.name, optionIdx }), key, option, type: styleType(option.type), rows: optionRows(option), verses, keyVerses: verses });
    if (!option.maftir) return;
    r.options.forEach((_m, maftirIdx) => {
      if (!specialMaftirPart(r.options[maftirIdx])) return;
      const first = tabParts(option)[0]?.key ?? '';
      const sel = resolveSelection(sedrot, { reading: r.name, optionIdx, partKey: first, maftirIdx });
      if (!sel.ok || !sel.option.maftir) return;
      opts.push({ id: encodeReadingId({ kind: 'catalog', reading: r.name, optionIdx, maftirIdx }), key, option: sel.option, type: styleType(option.type),
        rows: optionRows(sel.option), verses: versesOf(sel.option), keyVerses: versesOf(sel.option, [sel.option.maftir.part]), variant: true });
    });
  }));
  const optsOfVerse = new Map<string, Opt[]>();
  for (const o of opts) for (const v of o.keyVerses) optsOfVerse.set(v, [...(optsOfVerse.get(v) ?? []), o]);

  /** our call for a reading in a style: the app's play path from the first tab, every tab ticked */
  const build = (o: Pick<Opt, 'option'>, style: Style) => {
    const tabs = tabParts(o.option);
    const aux = melodyRowTypes(o.option).aux;
    const rc = readerChant(db, o.option, tabs[0].key, {}, { start: null, end: null, repeat: false }, style, DEFAULT_PREFS,
      aux ? chosenStyle(styles, aux, undefined) : null);
    if ('error' in rc) return null;
    return { call: callOf(rc.chant.text), occ: occurrences(rc.chant.marks, rc.rowsOf), rowsOf: rc.rowsOf, playing: rc.playing };
  };

  // ── the shortlist's index: each verse's consonants, from a call per chapter of every book a reading reads
  const typeOfBook = new Map<string, string>();
  for (const o of opts) for (const v of o.verses) { const b = v.split(' ')[0]; if (!typeOfBook.has(b) || o.type === 'Torah') typeOfBook.set(b, o.type); }
  const byConsonants = new Map<string, string[]>();
  for (const [book, type] of typeOfBook) {
    const style = chosenStyle(styles, type, undefined);
    if (!style) continue;
    for (const ch of db.chapters(book)) {
      await breathe();
      const rows = db.chapterVerses(book, ch);
      try {
        const c = playChant([rows], null, style, { ...melodyOptsFor({}, type), ...pb });
        const call = callOf(c.text);
        for (const oc of occurrences(c.marks, [rows])) {
          const sig = oc.marks.map((n) => consonants(n, call.seg.get(n) ?? '')).filter(Boolean).join(' ');
          if (sig) byConsonants.set(sig, [...(byConsonants.get(sig) ?? []), oc.id]);
        }
      } catch { /* a chapter the engine cannot chant alone: its verses only miss the shortlist */ }
    }
  }
  log(`consonant index: ${byConsonants.size} distinct verses`);

  // ── 1. the declared styles and rows of each golden capture
  const decl = new Map<string, { styles: Set<string>; rows: Set<string> }>();
  /** 3b: captures of a custom range (the entry's `range`), with the styles they are declared in */
  const rangeCaps: { golden: string; range: string; styles: string[] }[] = [];
  for (const e of M.evidence) {
    if (e.channel !== 'speech' || e.ungated || (e.status !== 'exact' && e.status !== 'known-diff') || !e.styles?.length) continue;
    if (e.range) for (const c of e.captures ?? []) if (!c.includes('/') && c.endsWith('.txt')) rangeCaps.push({ golden: c, range: e.range, styles: e.styles });
    for (const c of e.captures ?? []) {
      if (c.includes('/') || !c.endsWith('.txt')) continue;
      const d = decl.get(c) ?? { styles: new Set<string>(), rows: new Set<string>() };
      e.styles.forEach((s) => d.styles.add(s)); e.rows.forEach((r) => d.rows.add(r));
      decl.set(c, d);
    }
  }

  // ── 2. the shortlist: (reading, style) → the goldens to lay over it
  const goldenCalls = new Map<string, Call[]>();
  const jobs = new Map<string, { o: Opt; style: Style; goldens: string[] }>();
  for (const [g, d] of [...decl].sort((a, b) => a[0].localeCompare(b[0]))) {
    const text = fs.readFileSync(path.join(GOLDEN, g), 'latin1');
    const calls = text.split('\n').filter((l) => !l.startsWith('#') && l.includes('[:index mark')).map(callOf);
    goldenCalls.set(g, calls);
    const ids = new Set<string>();
    for (const call of calls) {
      // the capture's verses: each closed by a sof pasuq note ('.') and its rest
      let sig: string[] = [], closing = false;
      const flush = () => { const s = sig.filter(Boolean).join(' '); for (const id of byConsonants.get(s) ?? []) ids.add(id); sig = []; };
      for (const [n, body] of [...call.seg].sort((a, b) => a[0] - b[0])) {
        const isRest = /^JH<\d+,>-$/.test(body);
        if (closing && !isRest) { flush(); closing = false; }
        sig.push(consonants(n, body));
        if (/\.\s*$/.test(body)) closing = true;
      }
      flush();
    }
    for (const id of ids) for (const o of optsOfVerse.get(id) ?? []) {
      if (!o.rows.some((r) => d.rows.has(r))) continue;
      for (const s of d.styles) {
        const style = styleOf(o.type, s);
        if (!style) continue;
        const k = `${o.id}|${o.type}|${s}`;
        const j = jobs.get(k) ?? { o, style, goldens: [] };
        if (!j.goldens.includes(g)) j.goldens.push(g);
        jobs.set(k, j);
      }
    }
  }
  log(`${decl.size} declared captures; ${jobs.size} (reading, style) candidates`);

  // ── 3. lay each golden over its candidates by mark number; record the verses captured mark for mark
  const gaps = { never: 0, differs: 0 };
  const rec = new Map<string, Map<string, Set<string>>>(); // `${type}|${style}` → verse → its marks (no numbers)
  const credited: BuildResult['credited'] = [];
  const captured: Captured[] = [];
  const direct = new Set<string>(); // `${reading}|${type}|${style}|${verse}`: captured in a capture laid over that reading itself
  for (const { o, style, goldens } of jobs.values()) {
    await breathe();
    const ours = build(o, style);
    if (!ours) continue;
    for (const g of goldens) for (const gc of goldenCalls.get(g)!) {
      if (gc.head !== ours.call.head) continue;
      let same = 0;
      for (const [n, body] of gc.seg) if (ours.call.seg.get(n) === body) same++;
      if (same < MIN_RUN) continue;
      let verses = 0;
      for (const oc of ours.occ) {
        if (!oc.marks.every((n) => gc.seg.has(n) && gc.seg.get(n) === ours.call.seg.get(n))) continue;
        const sk = `${o.type}|${style.name}`;
        const m = rec.get(sk) ?? new Map<string, Set<string>>();
        const set = m.get(oc.id) ?? new Set<string>();
        set.add(oc.marks.map((n) => ours.call.seg.get(n)).join('\n'));
        m.set(oc.id, set); rec.set(sk, m);
        direct.add(`${o.id}|${sk}|${oc.id}`);
        captured.push({ sk, golden: g, reading: o.id, occ: oc, content: oc.marks.map((n) => ours.call.seg.get(n)).join('\n'), rowsOf: ours.rowsOf, playing: ours.playing });
        verses++;
      }
      if (verses) credited.push({ golden: g, style: style.name, reading: o.id, verses });
    }
  }

  // ── 3b. captures of a custom range, laid over that range (the header and every mark from 0 by number; no MIN_RUN)
  const capturedRanges: NonNullable<ValidationIndex['ranges']> = {};
  for (const rc of rangeCaps) {
    await breathe();
    const vr = parseRange(rc.range);
    const code = Object.entries(BOOK_CODES).find(([, v]) => v === vr.book)?.[0];
    const op = code ? openRef({ kind: 'range', code, from: vr.from, to: vr.to }, sedrot, db) : { error: `no book ${vr.book}` };
    if ('error' in op) throw new Error(`${rc.golden}: its range ${rc.range} does not open: ${op.error}`);
    const text = fs.readFileSync(path.join(GOLDEN, rc.golden), 'latin1');
    const gc = callOf(text);
    for (const sname of rc.styles) {
      const style = styleOf(styleType(op.option.type), sname);
      if (!style) continue;
      const ours = build({ option: op.option }, style);
      if (!ours || gc.head !== ours.call.head) continue;
      const sk = `${styleType(op.option.type)}|${style.name}`;
      let verses = 0;
      for (const oc of ours.occ) {
        if (!oc.marks.every((n) => gc.seg.has(n) && gc.seg.get(n) === ours.call.seg.get(n))) continue;
        const content = oc.marks.map((n) => ours.call.seg.get(n)).join('\n');
        const m = rec.get(sk) ?? new Map<string, Set<string>>();
        const set = m.get(oc.id) ?? new Set<string>();
        set.add(content);
        m.set(oc.id, set); rec.set(sk, m);
        captured.push({ sk, golden: rc.golden, reading: rc.range, occ: oc, content, rowsOf: ours.rowsOf, playing: ours.playing });
        verses++;
      }
      if (!verses) continue;
      credited.push({ golden: rc.golden, style: style.name, reading: rc.range, verses });
      // captured whole: every verse, and no mark more or less than our call
      const whole = verses === ours.occ.length && gc.seg.size === ours.call.seg.size;
      (capturedRanges[`${styleType(op.option.type)}|${slugify(style.name)}`] ??= {})[rc.range] = whole ? 'all' : verses;
    }
  }

  // ── 4. every reading that reads a recorded verse in that style
  const readings: ValidationIndex['readings'] = {};
  /** `${type}|${style}` → the verses that count in some reading (step 4): the verse count's source for a verse no
   *  custom range opens (step 5) */
  const inReading = new Map<string, Set<string>>();
  for (const [sk, verses] of [...rec].sort((a, b) => a[0].localeCompare(b[0]))) {
    const [type, name] = [sk.slice(0, sk.indexOf('|')), sk.slice(sk.indexOf('|') + 1)];
    const style = styleOf(type, name)!;
    for (const o of opts) {
      if (o.type !== type || ![...o.keyVerses].some((v) => verses.has(v))) continue;
      await breathe();
      const ours = build(o, style);
      if (!ours) continue;
      const ok = new Map<string, boolean>();
      for (const oc of ours.occ) {
        const content = oc.marks.map((n) => ours.call.seg.get(n)).join('\n');
        ok.set(oc.id, (ok.get(oc.id) ?? true) && !!verses.get(oc.id)?.has(content));
      }
      const n = [...ok.values()].filter(Boolean).length;
      for (const [id, good] of ok) if (!good) gaps[verses.has(id) ? 'differs' : 'never']++;
      for (const [id, good] of ok) if (good) { const s = inReading.get(sk) ?? new Set<string>(); s.add(id); inReading.set(sk, s); }
      if (!n) continue;
      const e = readings[o.id] ?? { m: ok.size, s: {} };
      e.s[slugify(name)] = n;
      const k = [...ok].filter(([id, good]) => good && direct.has(`${o.id}|${sk}|${id}`)).length;
      if (k < n) (e.v ??= {})[slugify(name)] = n - k;
      readings[o.id] = e;
    }
  }

  // ── 5. custom ranges (the app's Go to: GEN.1.1-1.5): a range is one tab, so each verse of it is at one of four
  // positions: the range's only verse (o), its first (f), its last (l), or inside it (i). For every (style, verse)
  // recorded in 3, our call for a range of the verse at each position (V alone, V and the next, the previous and V, the
  // previous to the next) is compared with the recorded marks; a position counts when they are identical. The badge of
  // any range is then read from these letters (validation.ts rangeBadge), with no engine in the browser. This assumes
  // that a verse's chunk depends only on its position letter, not on how far the range runs beyond its neighbours
  // (scripts/verse-context-study.ts checks it: the verse alone, with ±1 and in its whole chapter).
  const rangeKinds: NonNullable<ValidationIndex['verses']> = {};
  /** verses that count in some reading (step 4) but that no custom range of their type opens (Tehillim: no custom type
   *  opens a Psalms range), so step 5 cannot place them; the front page's verse count takes them from step 4 */
  const unranged = new Set<string>();
  const codeOf = Object.fromEntries(Object.entries(BOOK_CODES).map(([k, v]) => [v, k]));
  for (const [sk, verses] of [...rec].sort((a, b) => a[0].localeCompare(b[0]))) {
    const [type, name] = [sk.slice(0, sk.indexOf('|')), sk.slice(sk.indexOf('|') + 1)];
    const style = styleOf(type, name)!;
    for (const [id, contents] of verses) {
      await breathe();
      const m = /^(\S+) (\d+):(\d+)$/.exec(id);
      const code = m && codeOf[m[1]];
      if (!m || !code) { if (inReading.get(sk)?.has(id)) unranged.add(id); continue; }
      const here = { ch: +m[2], v: +m[3] };
      const prev = stepVerse(m[1], here, -1), next = stepVerse(m[1], here, 1);
      const tries: [string, ChV | null, ChV | null][] = [['o', here, here], ['f', here, next], ['l', prev, here], ['i', prev, next]];
      let kinds = '', opened = false;
      for (const [k, from, to] of tries) {
        if (!from || !to) continue;
        const op = openRef({ kind: 'range', code, from, to }, sedrot, db);
        if ('error' in op || styleType(op.option.type) !== type) continue;
        opened = true;
        const ours = build({ option: op.option }, style);
        const oc = ours?.occ.find((x) => x.id === id);
        if (oc && contents.has(oc.marks.map((n) => ours!.call.seg.get(n)).join('\n'))) kinds += k;
      }
      if (!opened && inReading.get(sk)?.has(id)) unranged.add(id);
      if (!kinds) continue;
      const slug = slugify(name);
      const byStyle = (rangeKinds[`${type}|${slug}`] ??= {});
      const chKey = `${m[1]} ${here.ch}`;
      const list = (byStyle[chKey] ?? '').split(',');
      while (list.length < here.v) list.push('');
      list[here.v - 1] = kinds;
      byStyle[chKey] = list.join(',');
    }
  }

  // ── the matrix: which styles are checked per row (speech), and the text colours' status per row
  const checked: ValidationIndex['checked'] = {};
  const textOf: ValidationIndex['text'] = {};
  for (const row of M.ROWS) {
    if (!matrixRowIds.has(row.id)) continue;
    const names = [...new Set(M.STYLES.filter((s) => row.types.includes(s.type)).map((s) => s.name))];
    const ok = names.filter((n) => ['EX', 'PA', 'KD'].includes(M.styleCode('speech', row.id, n) ?? '')).map(slugify).sort();
    if (ok.length) checked[row.id] = [...new Set(ok)];
    const t = M.cellCode('text', row.id, 'colours');
    if (t) textOf[row.id] = t as MatrixCode;
  }

  const sortObj = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
  const index: ValidationIndex = { v: 1, checked: sortObj(checked), text: sortObj(textOf),
    readings: sortObj(Object.fromEntries(Object.entries(readings).map(([k, e]) => [k, { m: e.m, s: sortObj(e.s), ...(e.v && { v: sortObj(e.v) }) }]))),
    verses: sortObj(Object.fromEntries(Object.entries(rangeKinds).map(([k, chs]) => [k, sortObj(chs)]))),
    ranges: sortObj(Object.fromEntries(Object.entries(capturedRanges).map(([k, rs]) => [k, sortObj(rs)]))) };

  const counts: Record<BadgeLevel, number> = { verified: 0, partial: 0, none: 0 };
  // `readingsCount`: the readings the original offers (the front page's {{N}} of {{M}}: tt-sfbi), every catalogue option
  // less the PROVEN unoffered ones (src/core/catalog/unoffered.ts: Demo, the five separate Megillat READINGs, lines no
  // date of the original's calendar lists); `catalogueCount`: every catalogue option, as the page counted until then.
  const readingsCount = { total: 0, verifiedInSomeMelody: 0, byCaptureInSomeMelody: 0 };
  const catalogueCount = { total: 0, verifiedInSomeMelody: 0, byCaptureInSomeMelody: 0 };
  for (const o of opts) {
    if (o.variant) continue;
    let any = false, byCapture = false;
    for (const s of new Set(stylesOfType(styles, o.type).map((x) => slugify(x.name)))) {
      const b = badgeFor(index, o.id, o.rows, s);
      counts[b.level]++;
      if (b.level === 'verified') { any = true; if (b.by === 'capture') byCapture = true; }
    }
    for (const c of UNOFFERED_KEYS.has(o.key) ? [catalogueCount] : [catalogueCount, readingsCount]) {
      c.total++;
      if (any) c.verifiedInSomeMelody++;
      if (byCapture) c.byCaptureInSomeMelody++;
    }
  }
  const missing = [...UNOFFERED_KEYS].filter((k) => !opts.some((o) => !o.variant && o.key === k));
  if (missing.length) throw new Error(`unoffered.ts names options the catalogue does not have: ${missing.join(', ')}`);
  // one line per reading: diffs of the committed file stay readable. The first line carries the inputs' hash and the
  // rest's own hash (the cheap stale check: checkIndex).
  // the info page's count (mobile.html {{N}} of {{M}}: tools/mobile-route-plugin.ts fillInfoStats)
  // and its verse count ({{V}} of {{VT}}): `verses`, the distinct verses (book, chapter, verse) that the `verses` map
  // records matched mark for mark in some style at some position; `verseTotal`, the readings data's Bible verses: its
  // real verse rows (ReadingsDb.verses, not the empty and ~y repeat placeholders) of the books the catalogue reads
  // (BOOK_CODES). That leaves out book 'cls': not Bible text but the lessons' trope-name drills (rows of trope names
  // only, e.g. "tipcha mercha sof-pasuq"; chapters 1-7, 132 rows), which no reading opens.
  // A verse no custom range opens (Tehillim: no custom type opens a Psalms range, so step 5 never places it and the
  // `verses` map has no Tehillim entry) counts instead when it counts in some reading in step 4 (the Tehillim by
  // Chapter / by Book / by Day readings): matched mark for mark in some style at its position there. Without it the
  // numerator left out every Psalms verse while verseTotal includes them (tt-kjd9).
  const bibleBooks = new Set(Object.values(BOOK_CODES));
  const matchedVerses = matchedVerseIds(index.verses, unranged);
  const verseTotal = db.verses.filter((r) => bibleBooks.has(r.book)).length;
  const stats = { verified: readingsCount.verifiedInSomeMelody, total: readingsCount.total, byCapture: readingsCount.byCaptureInSomeMelody,
    verses: matchedVerses.size, verseTotal,
    catalogue: { verified: catalogueCount.verifiedInSomeMelody, total: catalogueCount.total, byCapture: catalogueCount.byCaptureInSomeMelody } };
  const body = `"stats":${JSON.stringify(stats)},\n"checked":${JSON.stringify(index.checked)},\n"text":${JSON.stringify(index.text)},\n"readings":{\n${
    Object.entries(index.readings).map(([k, e]) => `${JSON.stringify(k)}:${JSON.stringify(e)}`).join(',\n')}\n},\n"verses":{\n${
    Object.entries(index.verses ?? {}).map(([k, chs]) => `${JSON.stringify(k)}:${JSON.stringify(chs)}`).join(',\n')}\n},\n"ranges":${JSON.stringify(index.ranges ?? {})}}\n`;
  const json = `{"v":1,"inputs":"${inputHash()}","output":"${sha(body)}",\n${body}`;
  return { index, counts, readings: catalogueCount, offered: readingsCount, gaps, credited, json, ctx: { db, sedrot, styles, opts, styleOf, build, rec, captured, unranged } };
}

/** The front page's matched verses ({{V}}): every verse the `verses` map places at some range position, and the
 *  verses no custom range opens that count in some reading (`unranged`, step 4). Ids are `${book} ${ch}:${v}`. */
export function matchedVerseIds(verses: ValidationIndex['verses'], unranged: Iterable<string>): Set<string> {
  const out = new Set<string>(unranged);
  for (const chs of Object.values(verses ?? {}))
    for (const [bc, list] of Object.entries(chs)) list.split(',').forEach((k, i) => { if (k) out.add(`${bc}:${i + 1}`); });
  return out;
}

/** the verse `d` (±1) away from `at` in `book`, across chapter ends; null past the book's ends */
function stepVerse(book: string, at: ChV, d: 1 | -1): ChV | null {
  const lens = MT_VERSES[book];
  if (!lens) return null;
  if (d === 1) return at.v < lens[at.ch - 1] ? { ch: at.ch, v: at.v + 1 } : at.ch < lens.length ? { ch: at.ch + 1, v: 1 } : null;
  return at.v > 1 ? { ch: at.ch, v: at.v - 1 } : at.ch > 1 ? { ch: at.ch - 1, v: lens[at.ch - 2] } : null;
}

const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');

/** Every file the index is made from, repo-relative (data files as `data/<name>`), sorted:
 *  - the source this script runs: its relative imports, followed recursively (the engine: src/core, src/ui, src/mobile;
 *    the matrix model and manifest);
 *  - the test files the manifest cites (their it.fails and RATCHET titles are pins: the matrix statuses);
 *  - tests/fixtures/golden (the captures and the ratchet JSONs);
 *  - the content data read (readings.jsonl, sedrot.xml, training.xml, the tropedef files). */
export function inputFiles(): { rel: string; abs: string }[] {
  const out = new Map<string, string>();
  const seen = new Set<string>();
  const walk = (abs: string) => {
    if (seen.has(abs)) return;
    seen.add(abs);
    out.set(path.relative(ROOT, abs), abs);
    const src = fs.readFileSync(abs, 'utf8');
    for (const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|^import\s+)['"](\.{1,2}\/[^'"]+)['"]/gm)) {
      const base = path.resolve(path.dirname(abs), m[1]);
      const hit = [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
      if (hit && !hit.endsWith('.json')) walk(hit);
    }
  };
  walk(fileURLToPath(import.meta.url));
  for (const e of EVIDENCE) if (e.file) out.set(e.file, path.join(ROOT, e.file));
  for (const f of fs.readdirSync(GOLDEN, { withFileTypes: true })) if (f.isFile()) out.set(`tests/fixtures/golden/${f.name}`, path.join(GOLDEN, f.name));
  for (const f of ['readings.jsonl', 'encodings/sedrot.xml', 'encodings/training.xml', ...TROPEDEF_FILES.map((t) => `encodings/${t}`)])
    out.set(`data/${f}`, path.join(DATA, f));
  return [...out].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([rel, abs]) => ({ rel, abs }));
}
/** The hash of every input file's name and bytes (inputFiles). */
export function inputHash(): string {
  return sha(inputFiles().map((f) => `${f.rel}\0${fs.existsSync(f.abs) ? sha(fs.readFileSync(f.abs)) : 'missing'}\n`).join(''));
}
/** The cheap stale check (no regeneration): null when the committed index was made from the inputs as they are now and
 *  is unedited since, else why not. A full comparison: `scripts/validation-index.ts --check`. */
export function checkIndex(text = fs.existsSync(INDEX_PATH) ? fs.readFileSync(INDEX_PATH, 'utf8') : ''): string | null {
  const m = /^\{"v":1,"inputs":"([0-9a-f]{64})","output":"([0-9a-f]{64})",\n/.exec(text);
  if (!m) return `${path.relative(ROOT, INDEX_PATH)} has no input and output hashes: regenerate it`;
  if (sha(text.slice(m[0].length)) !== m[2]) return `${path.relative(ROOT, INDEX_PATH)} was edited after it was generated: regenerate it`;
  if (inputHash() !== m[1]) return `${path.relative(ROOT, INDEX_PATH)} is stale: an input changed since it was generated (scripts/validation-index.ts or scripts/test-matrix.ts --validation)`;
  return null;
}
/** the matrix rows a catalogue reading can be on (matrixRow's range) */
const matrixRowIds = new Set(['gen', 'exo', 'lev', 'num', 'deu', 'haftarot', 'esther', 'ruth', 'shir', 'kohelet', 'eichah', 'psa1', 'psa2', 'psa3', 'psa4', 'psa5']);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--check-inputs')) {
    const why = checkIndex();
    console.log(why ? `STALE: ${why}` : 'validation index: inputs unchanged');
    process.exit(why ? 1 : 0);
  }
  if (process.argv.includes('--list-inputs')) { for (const f of inputFiles()) console.log(f.rel); process.exit(0); }
  const check = process.argv.includes('--check');
  const t0 = Date.now();
  const r = await buildValidationIndex((s) => console.log(s));
  const committed = fs.existsSync(INDEX_PATH) ? fs.readFileSync(INDEX_PATH, 'utf8') : '';
  console.log(`credited: ${r.credited.length} (golden, reading, style) overlays from ${new Set(r.credited.map((c) => c.golden)).size} captures`);
  console.log(`reading × style pairs: verified ${r.counts.verified}, partly verified ${r.counts.partial}, not verified ${r.counts.none} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  console.log(`readings verified in at least one melody: ${r.readings.verifiedInSomeMelody} of ${r.readings.total} (${r.readings.byCaptureInSomeMelody} of them by a capture of the reading itself in some melody)`);
  console.log(`front page: ${r.offered.verifiedInSomeMelody} of the ${r.offered.total} readings the original offers (${r.offered.byCaptureInSomeMelody} by capture; ${r.readings.total - r.offered.total} unoffered: src/core/catalog/unoffered.ts)`);
  console.log(`verses of indexed readings not counted: never captured in that style ${r.gaps.never}, captured but sung differently here ${r.gaps.differs}`);
  const vk = Object.values(r.index.verses ?? {}).flatMap((chs) => Object.values(chs).flatMap((l) => l.split(',').filter(Boolean)));
  console.log(`captured ranges: ${Object.entries(r.index.ranges ?? {}).map(([k, rs]) => `${k} ${Object.entries(rs).map(([x, n]) => `${x}=${n}`).join(' ')}`).join('; ') || 'none'}`);
  const ub = new Map<string, number>();
  for (const v of r.ctx.unranged) ub.set(v.split(' ')[0], (ub.get(v.split(' ')[0]) ?? 0) + 1);
  console.log(`verses counted from a reading (no custom range places them): ${[...ub].map(([b, n]) => `${b} ${n}`).join(', ') || 'none'}`);
  console.log(`range positions: ${vk.length} (style, verse) entries; ${['o', 'f', 'l', 'i'].map((k) => `${k} ${vk.filter((x) => x.includes(k)).length}`).join(', ')}`);
  const statsAt = process.argv.indexOf('--stats');
  if (statsAt > 0) fs.writeFileSync(process.argv[statsAt + 1], JSON.stringify({ ...r.readings, pairs: r.counts }) + '\n');
  const credAt = process.argv.indexOf('--credits');
  if (credAt > 0) fs.writeFileSync(process.argv[credAt + 1], r.credited.map((c) => `${c.golden}\t${c.style}\t${c.reading}\t${c.verses}`).join('\n') + '\n');
  if (check) {
    if (committed !== r.json) { console.error(`STALE: ${path.relative(ROOT, INDEX_PATH)} differs from regeneration: run scripts/validation-index.ts`); process.exit(1); }
    console.log('validation index: up to date');
  } else {
    fs.mkdirSync(path.dirname(INDEX_PATH), { recursive: true });
    fs.writeFileSync(INDEX_PATH, r.json);
    console.log(`wrote ${path.relative(ROOT, INDEX_PATH)} (${Buffer.byteLength(r.json)} B, ${Object.keys(r.index.readings).length} readings, ${Object.keys(r.index.readings).filter((k) => /~m\d+$/.test(k)).length} of them with a date-specific Maftir)`);
  }
}
