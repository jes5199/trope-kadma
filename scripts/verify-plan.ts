// Reference capture planner (jes: maximise newly Verified catalogue readings per reference-hour). Which captures of the original
// (a reading played whole, in one melody style; or a short custom range, b64) would raise the info page's
// "{N} of {M} readings match it verse by verse" the most, per minute of reference time? A greedy plan, grouped in batches.
//
// Usage: nice -n 19 npx tsx scripts/verify-plan.ts [--all-styles] [--no-ranges] [--out docs/verify-plan.md]
//          [--first-batch 71] [--request bNN | --request PATH] [--request-batch K] [--names-weight W | --no-names]
//          [--pending PATH | --no-pending] [--today YYYY-MM-DD] [--batch-min N] [--batch-max N] [--phase3-style NAME]
//          [--capture-min N | --realtime-playback [--playback X]]
//   --capture-min N (tt-syqu): reference minutes a capture, flat (default 10.5, reference b196; custom ranges +1). --realtime-playback:
//   the old model (4 min + real-time playback; ranges 5), for timed runs. A bad value or both models exits 2.
//   --phase3-style NAME (tt-nqnm; jes: "binder, yes"): phase 3's melody, a tropedef style NAME exactly as the original's
//   melody menu lists it (default "Ashkenazic - Binder"). Its style keys are every reading type with a style of that name
//   (Binder: Torah|Ashkenazic - Binder, Haftarah|Ashkenazic - Binder; the HiHoliday "Binder Hi Holiday (Mod)" and "Binder
//   High Holiday" are other melodies). An unknown name exits 2 before the index is built.
//   --batch-min N / --batch-max N: a batch's reference-time target in minutes (default 60 / 90, BATCH_MIN/BATCH_MAX in
//   scripts/lib/verify-plan-request.ts; both phases), e.g. --batch-min 120 --batch-max 180 for bigger reference batches.
//   Both positive, min <= max, else the script exits non-zero.
//   --pending PATH: the reference's request file (default $TT_HANDOFF/requests/js-verification-batch-6.md, or
//   $TT_PENDING_REQUESTS). Every item of a batch there with no gate yet (no tests/fixtures/golden/bNN-* named in the
//   test-matrix manifest) is IN FLIGHT and never proposed again (tt-qj5p: plan the next batch while the last is gated).
//   Items are matched by their text (label and melody), not the batch number: the reference relabels headers by hand.
//   --request bNN writes batch bNN (the labels start at --first-batch) as the reference request; --request PATH sets the
//   request's file. The old --request-batch K (0-based) still works; with a label too, the two must agree (tt-iwxm).
//   NAME CELLS (default on, weight 0.1; scripts/lib/verify-plan-names.ts): a second credit, each divine-name Layer 2
//   cell ((reading type, trope on a divine name) x melody, scripts/lib/divine-names.ts) still NC that the capture would
//   turn EX counts --names-weight readings. --no-names (= --names-weight 0) plans by readings alone.
//   The per-(reading, style) verse contents are cached under local/verify-plan-cache.ndjson, keyed by the validation
//   index's input hash and the style set (a stale cache is rebuilt). The validation index itself is rebuilt each run
//   (scripts/validation-index.ts buildValidationIndex: ~3-4 min) for its rec, checked rows and captures.
//
// THE MODEL (scripts/validation-index.ts THE COVERAGE RULE, src/mobile/validation.ts badgeFor):
//   reading R is Verified in style S  <=>  S is checked (matrix EX/PA/KD) for every row R reads, AND every verse
//   occurrence of R in our call (readerChant from the first tab, every tab ticked) has a content (its marks without
//   numbers) recorded for (S, verse) by some capture. By capture: every verse was recorded by a capture of R itself.
//   N = catalogue readings (not date variants) Verified in SOME melody; byCapture = of those, by capture in some melody.
// A simulated capture of (R0, S) assumes the original matches our call for R0 mark for mark (the working hypothesis;
// real batches sometimes surface a diff, fixed by a rule): it records every verse content of R0 in S, marks R0's verses
// direct, and makes S checked for R0's rows (a new exact capture entry in the matrix manifest). A simulated range
// capture (a Custom reading, opened as the mobile range address: openRef) records the contents of our call for that
// range (3b); a range is offered only where it reproduces a content some unverified reading needs. What the original's
// Custom dialog can express (reference b64): Torah 1-3 verse ranges (chapter:verse); Haftarah whole chapters only (starting
// and ending chapter, no verses: its last verse closes the reading); no megillah or Psalms customs.
// Also writes the first batch as a reference request (docs/b66-request.md). --sabotage-control: the control's red test.
// Cost (reference minutes, tt-syqu): flat, --capture-min N a capture (default 10.5: from reference b196 on the reference no longer waits
// for the playback, the speak string being complete ~6 s after Play, and every item took ~10.5 min wall clock whatever
// its length); a custom range +1 min for the Custom reading dialog. So the greedy's readings per reference minute is readings
// per capture. --realtime-playback [--playback X] keeps the old model, for timed runs (they wait for the whole Play):
// 4 min overhead + the call's own audio time (phoneme durations + an allowance per consonant) at default speed, real
// time; ranges 5 min overhead; calibrated against the requests docs' estimates (B'reisheet Rishon ~9 min, Isa 54:1-10
// ~8 min). The calibration lines print either model's figure.
// Greedy: pick the candidate with the most N gain per minute (by-capture gain breaks ties), apply it, repeat.
// ALREADY CAPTURED (tt-2lup; scripts/lib/verify-plan-captured.ts): a capture the reference has already made is never proposed
// again, whatever its gate's verdict. Every golden the validation index laid over a catalogue reading (its `credited`
// overlays: declared style and rows, same header, MIN_RUN marks) is laid over our call again by mark number; a verse
// occurrence whose every mark the golden holds is COVERED in that style, for exactly our content. A candidate (reading
// or range, in a style) whose every verse is covered is dropped (control (c): the captured reading of control (b) must
// be among them). A covered verse whose marks differ from ours, with the same text (consonants), is a KNOWN DIFF (m5-gates-known-diffs.json, an it.fails
// byte gate, manifest status 'known-diff'): the original's output is on file, so no capture can verify a reading that
// misses it; such a reading counts for no candidate. A verse whose text differs at its mark numbers (the golden is
// another arrangement past some point) is not covered: it says nothing about that verse. The report lists them as "Blocked on our fix", ranked by the
// (reading, style) pairs each known-diff verse's fix would unlock: our fix queue.
// MADE (tt-h9u2): the coverage rule misses a capture whose reading stays partial: a verse it holds in another text, or
// verses it never reached (b111 1: the original plays tabs 1-3 of 7). So the request file is read for made items too:
// an item of a gated batch whose golden (bNN-n-*) the manifest names is dropped by its (label, melody), never credited.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildValidationIndex, inputHash, MIN_RUN, type Opt } from './validation-index';
import { parseGoldenCalls, overlay, coverageOf, capturedWhole, blockedOn, fixQueue, offeredCands, offeredPaths, reachableCands, type Blocked,
  goldenPrefix, pendingItems, madeIn, notPending, candPendingKeys, itemKey, listedIn, anchorTabs, pendingCredit, parseRangeLabel, rangeLabel, type PendingItem, type RangeSpec } from './lib/verify-plan-captured';
import { stylesOfType, defaultStyle, styleType } from '../src/core/melody/styles';
import type { Style } from '../src/core/melody/tropedef';
import { parseGroup } from '../src/core/speak/parse';
import { encodeReadingId, slugify } from '../src/mobile/profile';
import { openRef, rangeType } from '../src/mobile/reading';
import { BOOK_CODES, type ChV } from '../src/core/catalog/range';
import { MT_VERSES } from '../src/core/versification';
import { optionRows } from '../src/mobile/validation';
import { scanNames, tropeSets, l2Grid, type Validation } from './lib/divine-names';
import { NAME_WEIGHT_DEFAULT, nameIndex, ncCells, cellsGained, planScore } from './lib/verify-plan-names';
import { batchPicks, parseBatchBounds, parseCostModel, captureMinutes, costModelText, itemMinutes, requestBatch, parsePhase3Style, phaseStyleKeys, melodyShort, requestHeading, requestIntro, requestValidation,
  type Batch as PlanBatch, type IntroArgs } from './lib/verify-plan-request';
import { parseTropedefs } from '../src/core/melody/tropedef';
import { TROPEDEF_FILES } from '../src/core/melody/styles';
import { setDomParser } from '../src/core/xml';
import { DOMParser } from '@xmldom/xmldom';
import { tabParts } from '../src/core/catalog/sedrot';
import { melodyRowTypes } from '../src/core/melody/auxMelody';
import { chosenStyle } from '../src/core/melody/styles';
import { readerChant } from '../src/ui/readerPlay';
import { DEFAULT_PREFS } from '../src/ui/store';
import { CYCLE_LABELS } from '../src/core/calendar/picker';
import { absFromIso } from '../src/core/calendar/hebrew';
import type { SedrotOption } from '../src/core/catalog/sedrot';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, 'local/verify-plan-cache.ndjson');
const argv = process.argv.slice(2);
// phase 3's melody (tt-nqnm), checked against the style files first (before every other flag and the 3-4 minute
// index build): an unknown name exits 2
const P3_STYLE = (() => {
  try {
    const name = parsePhase3Style(argv);
    const data = process.env.TT_DATA_DIR ?? '$TT_DATA_DIR';
    setDomParser(new DOMParser() as never); // as buildValidationIndex does (it sets it again)
    const all = TROPEDEF_FILES.flatMap((f) => parseTropedefs(fs.readFileSync(path.join(data, 'encodings', f), 'utf8'), f));
    // the reading types (a blessing is no catalogue reading); the final keys are re-derived from the catalogue below
    phaseStyleKeys(name, all, [...new Set(all.map((s) => s.type))].filter((T) => !/Blessing$/.test(T)));
    return name;
  } catch (e) { console.error(`verify-plan: ${(e as Error).message}`); return process.exit(2); }
})();
/** the reference-time model (tt-syqu; scripts/lib/verify-plan-request.ts parseCostModel): --capture-min N reference minutes a
 *  capture, flat (default 10.5: reference b196, playback not waited for), custom ranges +1 min for the dialog;
 *  --realtime-playback [--playback X] the old model (4 min + X x real-time playback, ranges 5 min) for timed runs */
const COST = (() => { try { return parseCostModel(argv); } catch (e) { console.error(`verify-plan: ${(e as Error).message}`); return process.exit(2); } })();
const ALL_STYLES = argv.includes('--all-styles');
const RANGES = !argv.includes('--no-ranges');
const OUT = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : path.join(ROOT, 'docs/verify-plan.md');
/** the first batch, written as a reference request (the requests docs' format) */
const reqArgs = argv.flatMap((a, i) => (a === '--request' ? [argv[i + 1]] : []));
const REQUEST_LABEL = reqArgs.find((a) => /^b\d+$/.test(a));
const REQUEST = reqArgs.find((a) => !/^b\d+$/.test(a)) ?? path.join(ROOT, 'docs/b66-request.md');
const NAME_WEIGHT = argv.includes('--no-names') ? 0 : argv.includes('--names-weight') ? Number(argv[argv.indexOf('--names-weight') + 1]) : NAME_WEIGHT_DEFAULT;
if (!(NAME_WEIGHT >= 0)) throw new Error('--names-weight: a number >= 0');
// the reference's clock: the picker's ranges follow the capture date, so the rows are searched around today (--today ISO to
// plan for another day). It was pinned at 2026-12-09: by 12-13 the -2 range no longer held Chanukah 2023 (tt-last3).
const TODAY_ISO = argv.includes('--today') ? argv[argv.indexOf('--today') + 1] : new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(TODAY_ISO)) throw new Error(`--today: a date YYYY-MM-DD, not ${TODAY_ISO}`);
const TODAY = absFromIso(TODAY_ISO);
const PENDING = argv.includes('--no-pending') ? null : argv.includes('--pending') ? argv[argv.indexOf('--pending') + 1]
  : process.env.TT_PENDING_REQUESTS ?? '$TT_HANDOFF/requests/js-verification-batch-6.md';
if (PENDING && !fs.existsSync(PENDING)) throw new Error(`--pending: no request file at ${PENDING} (--no-pending to plan without it)`);

/** a candidate in its type's default melody (Common Melody …) wins over another style unless that one is this much
 *  better per minute: the default's matrix cells and captures are the most reused, and its badge is the one most seen */
const PREFER_DEFAULT = 1.15;
/** the curve has flattened from the first batch that verifies fewer readings than this per reference hour */
const FLAT_PER_HOUR = 4;
/** DECtalk time per unpitched consonant (0 ms in the string: the synthesiser's own length), seconds */
const CONSONANT_S = 0.06;
/** the first batch's number, and a batch's reference-time target */
// --first-batch N: the reference batch number of the plan's first batch (b66 when the plan was made)
// the batch target, reference minutes (default 60-90: BATCH_MIN/BATCH_MAX in scripts/lib/verify-plan-request.ts, both
// phases); --batch-min N / --batch-max N override it
const BOUNDS = (() => { try { return parseBatchBounds(argv); } catch (e) { console.error(`verify-plan: ${(e as Error).message}`); return process.exit(2); } })();
const FIRST_BATCH = argv.includes('--first-batch') ? Number(argv[argv.indexOf('--first-batch') + 1]) : 66;
// TT_VERIFY_PLAN_FLAGS_ONLY=1: check the flags and stop (the tests' positive control for the exit-2 gate)
if (process.env.TT_VERIFY_PLAN_FLAGS_ONLY === '1') { console.log(`verify-plan: flags ok; phase 3 melody "${P3_STYLE}"; ${costModelText(COST)}`); process.exit(0); }

const t0 = Date.now();
const log = (s: string) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const h12 = (s: string) => createHash('sha1').update(s).digest('base64').slice(0, 12);

// ── the validation index's machinery
const r = await buildValidationIndex();
const { styles, opts, build, rec, captured, sedrot, db, styleOf } = r.ctx;
log(`validation index built: ${r.readings.verifiedInSomeMelody} of ${r.readings.total} (${r.readings.byCaptureInSomeMelody} by capture)`);

/** seconds of audio of a speak() string's marks (the call's playback at its own speed) */
function audioSeconds(seg: Map<number, string>): number {
  let ms = 0, cons = 0;
  for (const [n, body] of seg) {
    try {
      const g = parseGroup(n, body);
      if (g.kind === 'rest') { ms += g.ms; continue; }
      for (const p of g.phons) { ms += p.ms; if (!p.ms && p.ph) cons++; }
    } catch { /* unparsed: no time */ }
  }
  return ms / 1000 + cons * CONSONANT_S;
}

// ── the styles considered per type: every style checked for some row, every style with a recorded verse, and the
// type's default (Common Melody, Sephardic - Syrian …). --all-styles: every style of the type.
const checkedSlugs = new Set(Object.values(r.index.checked).flat());
const types = [...new Set(opts.map((o) => o.type))].sort();
const stylesFor = new Map<string, Style[]>();
for (const T of types) {
  const def = defaultStyle(styles, T)?.style;
  const seen = new Set<string>();
  stylesFor.set(T, stylesOfType(styles, T).filter((s) => {
    if (seen.has(s.name)) return false;
    seen.add(s.name);
    return ALL_STYLES || s === def || checkedSlugs.has(slugify(s.name)) || rec.has(`${T}|${s.name}`);
  }));
}
// phase 3's melody is always considered (tt-nqnm): its every reading is a phase-3 candidate (Binder already is: checked)
for (const T of types) {
  const st = stylesOfType(styles, T).find((s) => s.name === P3_STYLE), ss = stylesFor.get(T)!;
  if (st && !ss.some((s) => s.name === P3_STYLE)) ss.push(st);
}
const styleList = [...stylesFor].flatMap(([T, ss]) => ss.map((s) => `${T}|${s.name}`)).sort();
log(`styles considered: ${styleList.length} (${[...stylesFor].map(([T, ss]) => `${T} ${ss.length}/${stylesOfType(styles, T).length}`).join(', ')})`);

// ── per (reading, style): our call's verse occurrences as `verse\thash`, and its audio seconds (cached)
type Entry = { pairs: string[]; verses: string[]; sec: number };
const table = new Map<string, Map<string, Entry>>(); // sk → reading id → entry
const cacheKey = h12(`${inputHash()}\n${styleList.join('\n')}\n${CONSONANT_S}`);
const catalogue = opts.filter((o) => !o.variant);
const entryOf = (pairs: string[], sec: number): Entry => ({ pairs, verses: [...new Set(pairs.map((p) => p.slice(0, p.indexOf('\t'))))], sec });
let fromCache = false;
if (fs.existsSync(CACHE)) {
  const lines = fs.readFileSync(CACHE, 'utf8').split('\n');
  if (lines[0] === cacheKey) {
    for (const l of lines.slice(1)) {
      if (!l) continue;
      const [sk, id, sec, ...pairs] = l.split('\u0001');
      const m = table.get(sk) ?? new Map<string, Entry>();
      m.set(id, entryOf(pairs, Number(sec)));
      table.set(sk, m);
    }
    fromCache = true;
    log(`table from cache: ${[...table.values()].reduce((a, m) => a + m.size, 0)} (reading, style) entries`);
  }
}
if (!fromCache) {
  fs.mkdirSync(path.dirname(CACHE), { recursive: true });
  const out = fs.openSync(CACHE + '.tmp', 'w');
  fs.writeSync(out, cacheKey + '\n');
  let k = 0, fail = 0;
  for (const o of catalogue) {
    for (const style of stylesFor.get(o.type) ?? []) {
      const sk = `${o.type}|${style.name}`;
      let ours: ReturnType<typeof build> = null;
      try { ours = build(o, style); } catch { ours = null; }
      if (!ours) { fail++; continue; }
      const pairs = ours.occ.map((oc) => `${oc.id}\t${h12(oc.marks.map((n) => ours!.call.seg.get(n)).join('\n'))}`);
      const sec = Math.round(audioSeconds(ours.call.seg));
      const m = table.get(sk) ?? new Map<string, Entry>();
      m.set(o.id, entryOf(pairs, sec));
      table.set(sk, m);
      fs.writeSync(out, [sk, o.id, sec, ...pairs].join('\u0001') + '\n');
      if (++k % 2000 === 0) log(`built ${k} (reading, style) calls`);
    }
  }
  fs.closeSync(out);
  fs.renameSync(CACHE + '.tmp', CACHE);
  log(`built ${k} calls (${fail} failed to build); cached in ${path.relative(ROOT, CACHE)}`);
}

// ── state: recorded contents (hashed), checked rows, direct verses
const recH = new Map<string, Map<string, Set<string>>>();
for (const [sk, verses] of rec) {
  const m = new Map<string, Set<string>>();
  for (const [v, cs] of verses) m.set(v, new Set([...cs].map(h12)));
  recH.set(sk, m);
}
const checked = new Map<string, Set<string>>(Object.entries(r.index.checked).map(([row, ss]) => [row, new Set(ss)]));
const direct = new Set<string>(); // `${reading}|${sk}|${verse}`
const optById = new Map(opts.map((o) => [o.id, o]));
for (const c of captured) if (optById.has(c.reading)) direct.add(`${c.reading}|${c.sk}|${c.occ.id}`);
// --sabotage-control: the gate's own test. Drop one recorded verse that a Verified reading depends on; the positive
// control below must then fail (exit 1).
if (argv.includes('--sabotage-control')) {
  const { badgeFor } = await import('../src/mobile/validation');
  const o = catalogue.find((x) => (stylesFor.get(x.type) ?? []).some((s) => badgeFor(r.index, x.id, x.rows, slugify(s.name)).level === 'verified'))!;
  const s = (stylesFor.get(o.type) ?? []).find((st) => badgeFor(r.index, o.id, o.rows, slugify(st.name)).level === 'verified')!;
  const sk = `${o.type}|${s.name}`;
  const v = table.get(sk)!.get(o.id)!.verses[0];
  recH.get(sk)!.delete(v);
  log(`SABOTAGE: dropped the recorded verse ${v} in ${sk} (${o.id} is Verified in it)`);
}

const has = (sk: string, pair: string) => { const i = pair.indexOf('\t'); return !!recH.get(sk)?.get(pair.slice(0, i))?.has(pair.slice(i + 1)); };
const slugOf = (sk: string) => slugify(sk.slice(sk.indexOf('|') + 1));
const missRowsOf = (o: Opt, sk: string) => o.rows.filter((row) => !checked.get(row)?.has(slugOf(sk)));
const missPairsOf = (e: Entry, sk: string) => [...new Set(e.pairs.filter((p) => !has(sk, p)))];
const verifiedIn = (o: Opt, sk: string) => { const e = table.get(sk)?.get(o.id); return !!e && e.pairs.length > 0 && o.rows.length > 0 && !missRowsOf(o, sk).length && !missPairsOf(e, sk).length; };
const byCaptureIn = (o: Opt, sk: string) => verifiedIn(o, sk) && table.get(sk)!.get(o.id)!.verses.every((v) => direct.has(`${o.id}|${sk}|${v}`));
const sksOf = (o: Opt) => (stylesFor.get(o.type) ?? []).map((s) => `${o.type}|${s.name}`);
const vAny = new Set<string>(), cAny = new Set<string>();
const refreshReading = (o: Opt) => {
  if (sksOf(o).some((sk) => verifiedIn(o, sk))) vAny.add(o.id); else vAny.delete(o.id);
  if (sksOf(o).some((sk) => byCaptureIn(o, sk))) cAny.add(o.id); else cAny.delete(o.id);
};
for (const o of catalogue) refreshReading(o);

// ── already captured (tt-2lup; scripts/lib/verify-plan-captured.ts): every golden the validation index laid over a
// catalogue reading (its `credited` overlays) is laid over our call again, and each verse occurrence whose every mark
// number the golden holds is COVERED: the original's marks for exactly that content are on file. Covered and never
// identical: a KNOWN-DIFF pair (our side: a fix, not a capture, verifies it). A candidate whose every pair is covered
// is not proposed; a reading missing a known-diff pair counts for no candidate and goes to the fix queue.
const coverage = (() => {
  const GOLDEN_DIR = path.join(ROOT, 'tests/fixtures/golden');
  const gCalls = new Map<string, ReturnType<typeof parseGoldenCalls>>();
  const byPair = new Map<string, Set<string>>(); // `${reading}\u0001${type}\u0001${style}` → goldens
  for (const c of r.credited) {
    const o = optById.get(c.reading);
    if (!o) continue; // a captured custom range (3b): no catalogue candidate to exclude
    const k = `${o.id}\u0001${o.type}\u0001${c.style}`;
    const s = byPair.get(k) ?? new Set<string>(); s.add(c.golden); byPair.set(k, s);
  }
  const ovs: { sk: string; golden: string; same: string[]; differs: string[] }[] = [];
  for (const [k, gs] of byPair) {
    const [id, type, sname] = k.split('\u0001');
    const st = styleOf(type, sname);
    if (!st) continue;
    let ours: ReturnType<typeof build> = null;
    try { ours = build(optById.get(id)!, st); } catch { ours = null; }
    if (!ours) continue;
    for (const g of gs) {
      if (!gCalls.has(g)) gCalls.set(g, parseGoldenCalls(fs.readFileSync(path.join(GOLDEN_DIR, g), 'latin1')));
      for (const gc of gCalls.get(g)!) ovs.push({ sk: `${type}|${sname}`, golden: g, ...overlay(gc, ours.call, ours.occ, MIN_RUN, (x) => h12(x)) });
    }
  }
  return coverageOf(ovs);
})();
log(`already captured: ${[...coverage.covered.values()].reduce((a, s) => a + s.size, 0)} covered (style, verse, content) pairs, ${[...coverage.knownDiff.values()].reduce((a, s) => a + s.size, 0)} of them known diffs (ours to fix)`);
/** known-diff pairs a (reading, style) misses: it waits on our fix */
const kdOf = (o: Opt, sk: string) => { const e = table.get(sk)?.get(o.id); return e ? blockedOn(coverage, sk, missPairsOf(e, sk)) : []; };

// ── (a) positive control: the committed index's stats and every (reading, style) badge level, from our model
const control = { N: vAny.size, byCapture: cAny.size, total: catalogue.length, expected: r.readings, levelMismatch: 0, pairs: 0 };
{
  const { badgeFor } = await import('../src/mobile/validation');
  for (const o of catalogue) for (const sk of sksOf(o)) {
    control.pairs++;
    const b = badgeFor(r.index, o.id, o.rows, slugOf(sk));
    if ((b.level === 'verified') !== verifiedIn(o, sk) || (b.level === 'verified' && (b.by === 'capture') !== byCaptureIn(o, sk))) control.levelMismatch++;
  }
}
log(`CONTROL (a): model N ${control.N}/${control.total}, by capture ${control.byCapture}; index ${r.readings.verifiedInSomeMelody}/${r.readings.total}, ${r.readings.byCaptureInSomeMelody}; badge mismatches ${control.levelMismatch} of ${control.pairs}`);
if (control.N !== r.readings.verifiedInSomeMelody || control.byCapture !== r.readings.byCaptureInSomeMelody || control.total !== r.readings.total || control.levelMismatch)
  throw new Error('positive control failed: the model does not reproduce the validation index');

// ── phase 3's melody today (tt-nqnm), counted as the validation index counts: badgeFor(index, reading, rows, slug) is
// 'verified', over the catalogue readings whose type has the style. CONTROL (h): the model's count (verifiedIn over the
// table) must be the same, else phase 3's counts mean nothing.
const p3Sks = phaseStyleKeys(P3_STYLE, styles, types);
const p3Short = melodyShort(P3_STYLE);
const p3Of = (sk: string) => catalogue.filter((o) => sk === `${o.type}|${P3_STYLE}`);
const p3Today = await (async () => {
  const { badgeFor } = await import('../src/mobile/validation');
  const ofIndex = p3Sks.reduce((a, sk) => a + p3Of(sk).filter((o) => badgeFor(r.index, o.id, o.rows, slugOf(sk)).level === 'verified').length, 0);
  const totalIndex = p3Sks.reduce((a, sk) => a + p3Of(sk).length, 0);
  const model = p3Sks.reduce((a, sk) => a + [...(table.get(sk) ?? new Map()).keys()].filter((id) => verifiedIn(optById.get(id)!, sk)).length, 0);
  const totalModel = p3Sks.reduce((a, sk) => a + (table.get(sk)?.size ?? 0), 0);
  log(`CONTROL (h): readings Verified in ${p3Short} today (${p3Sks.join(', ')}): index ${ofIndex} of ${totalIndex}, model ${model} of ${totalModel}`);
  if (ofIndex !== model) throw new Error(`control (h) failed: the model counts ${model} readings Verified in ${P3_STYLE}, the index's badges ${ofIndex}`);
  return { n: ofIndex, total: totalIndex, built: totalModel };
})();

// ── blocked on our fix (tt-2lup), today's state: (reading, style) pairs a known-diff pair keeps unverified
const blocked: Blocked[] = [];
for (const o of catalogue) for (const sk of sksOf(o)) {
  if (verifiedIn(o, sk)) continue;
  const kd = kdOf(o, sk);
  if (!kd.length) continue;
  const e = table.get(sk)!.get(o.id)!;
  blocked.push({ reading: o.id, sk, kdVerses: [...new Set(kd.map((p) => p.slice(0, p.indexOf('\t'))))], otherMissing: missPairsOf(e, sk).length - kd.length, rowsMissing: missRowsOf(o, sk).length });
}
const fixRows = fixQueue(blocked);
log(`blocked on our fix: ${blocked.length} (reading, style) pairs, ${fixRows.length} known-diff (style, verse)s; fixing all would unlock ${blocked.filter((b) => !b.otherMissing && !b.rowsMissing).length}`);

// ── categories (the report's split)
const readingOf = new Map<object, string>();
const parashot = new Set<string>();
{
  let inP = false;
  for (const rd of sedrot) {
    if (rd.name === "B'reisheet") inP = true;
    if (inP) parashot.add(rd.name);
    if (rd.name === "V'zot Hab'rachah") inP = false;
    for (const op of rd.options) readingOf.set(op, rd.name);
  }
}
const nameOf = (o: Opt) => `${readingOf.get(o.option) ?? o.id} / ${o.option.name}${o.option.type === 'Haftarah' ? ' (haftarah)' : ''}`;
function category(o: Opt): string {
  const c = o.option.category;
  if (c === 'Haftarah') return 'Haftarot';
  if (c === 'Megillot' || c === 'Tehillim' || c === 'Demo') return c;
  if (c === 'Holidays') return 'Holidays';
  const rd = readingOf.get(o.option) ?? '';
  if (!parashot.has(rd)) return 'Holidays';
  return /^Shabbat/.test(o.option.name) && !/afternoon/.test(o.option.name) ? 'Shabbat' : 'Weekday/Minchah';
}
const CATS = ['Shabbat', 'Weekday/Minchah', 'Holidays', 'Haftarot', 'Megillot', 'Tehillim', 'Demo'];
const catCount = () => Object.fromEntries(CATS.map((c) => [c, catalogue.filter((o) => category(o) === c && vAny.has(o.id)).length]));
const catTotal = Object.fromEntries(CATS.map((c) => [c, catalogue.filter((o) => category(o) === c).length]));

// ── the second credit: divine-name Layer 2 cells (scripts/lib/verify-plan-names.ts). NC per the index just built.
const nameScan = scanNames(db.verses, tropeSets(styles));
const nameIdx = nameIndex(nameScan.occurrences);
const nameNc = ncCells(l2Grid(nameScan.occurrences, styles, r.index as unknown as Validation, slugify));
const nameNc0 = nameNc.size;
// an already captured reading must gain no name cell either: checked by CONTROL (b) whatever the weight
log(`name cells: ${nameScan.occurrences.length} divine-name occurrences, ${nameNc0} Layer 2 cells NC; weight ${NAME_WEIGHT}${NAME_WEIGHT ? '' : ' (--no-names: off)'}`);
const versesOfCand = new Map<string, Set<string>>();

// ── cost: reference minutes from the call's audio; calibration against the requests docs
const minutesOf = (sec: number, range = false) => captureMinutes(COST, sec, range);
const calib: string[] = [];
for (const [label, code, from, to, est] of [["B'reisheet Rishon (Gen 1:1-2:3)", 'GEN', { ch: 1, v: 1 }, { ch: 2, v: 3 }, 9], ['Isa 54:1-10', 'ISA', { ch: 54, v: 1 }, { ch: 54, v: 10 }, 8]] as const) {
  const op = openRef({ kind: 'range', code, from, to }, sedrot, db);
  if ('error' in op) { calib.push(`${label}: ${op.error}`); continue; }
  const st = defaultStyle(styles, styleType(op.option.type))!.style;
  const ours = build({ option: op.option }, st);
  const sec = ours ? audioSeconds(ours.call.seg) : NaN;
  calib.push(`${label}, ${st.name}: audio ${(sec / 60).toFixed(1)} min -> model ${minutesOf(sec).toFixed(1)} min (requests doc estimate ~${est} min)`);
}
calib.forEach((c) => log(`calibration: ${c}`));

// ── candidates
type Cand = { key: string; kind: 'reading' | 'range'; range?: RangeSpec; sk: string; label: string; pairs: Set<string>; rows: string[]; reading?: Opt; min: number; cat: string;
  /** a reading's tab list as its request item writes it (tt-vuv1: a made or pending item names the reading with these tabs) */ tabs?: string };
/** an option's tab list, as the request item writes it ("(8 tabs: ...)", below) */
const tabsOf = (o: Opt) => tabParts(o.option).map((t) => t.raw).join(', ');
const cands: Cand[] = [];
for (const [sk, m] of table) for (const [id, e] of m) {
  const o = optById.get(id)!;
  cands.push({ key: `${id}|${sk}`, kind: 'reading', sk, label: nameOf(o), pairs: new Set(e.pairs), rows: o.rows, reading: o, min: minutesOf(e.sec), cat: category(o), tabs: tabsOf(o) });
}
// the Demo readings: in no list of the activated original (reference b80 item 4), never proposed (offeredCands)
{
  const offered = offeredCands(cands), dropped = cands.length - offered.length;
  if (!dropped) throw new Error('control (d) failed: no Demo candidate to drop (the category is gone, or the filter is blind)');
  cands.splice(0, cands.length, ...offered);
  log(`CONTROL (d): ${dropped} Demo (reading, style) candidates dropped (no list of the original offers them); ${cands.length} left`);
}
// a reading no picker row in the searchable span offers (reference b81 item 3: plain Vayakhel+P'kudei "Shabbat"; tt-7zw8: the
// Rosh Chodesh Tazria) is never proposed: the reference cannot open it, and opens a neighbour instead (reachableCands)
const offered = offeredPaths(sedrot, TODAY);
{
  // controls: plain V+P "Shabbat" (b81 3) must be dropped; Noach "Shabbat" and V+P "Shabbat HaChodesh" (its ~m Maftir,
  // the b81 capture) kept
  const idOf = (rd: string, name: string) => { const r = sedrot.find((x) => x.name === rd)!; return encodeReadingId({ kind: 'catalog', reading: rd, optionIdx: r.options.findIndex((o) => o.name === name && o.cycle === '0') }); };
  const vp = idOf("Vayakhel+P'kudei", 'Shabbat'), noach = idOf('Noach', 'Shabbat');
  if (offered.has(vp)) throw new Error('control (e) failed: plain Vayakhel+P\'kudei "Shabbat" is offered (the filter is blind)');
  if (!offered.has(noach)) throw new Error('control (e) failed: Noach "Shabbat" is not offered (the row search is empty)');
  if (![...offered].some(([k, p]) => k.startsWith(`${vp}~0~m`) && p.line === 'Shabbat HaChodesh'))
    throw new Error('control (e) failed: V+P "Shabbat HaChodesh" (a date-specific Maftir line) is not offered');
  const kept = reachableCands(cands, offered), dropped = cands.length - kept.length;
  if (!dropped) throw new Error('control (e) failed: no unreachable candidate dropped (V+P Shabbat should be one)');
  cands.splice(0, cands.length, ...kept);
  log(`CONTROL (e): ${dropped} (reading, style) candidates dropped (no picker row in the searchable span offers them); ${offered.size} readings offered; ${cands.length} left`);
}
const familyOf = (sk: string) => [...table.keys()].filter((k) => slugOf(k) === slugOf(sk));

/** per sk: pair → unverified readings missing it; row → unverified readings missing it */
const missIdx = new Map<string, { byPair: Map<string, Set<string>>; byRow: Map<string, Set<string>>; miss: Map<string, { pairs: string[]; rows: string[] }> }>();
/** phase 1: the readings not Verified in any melody; phases 2 and 3: every (reading, style) pair not yet Verified */
let phase: 1 | 2 | 3 = 1;
function reindex(sk: string) {
  const byPair = new Map<string, Set<string>>(), byRow = new Map<string, Set<string>>(), miss = new Map<string, { pairs: string[]; rows: string[] }>();
  for (const [id, e] of table.get(sk) ?? []) {
    if (phase === 1 ? vAny.has(id) : verifiedIn(optById.get(id)!, sk)) continue;
    const o = optById.get(id)!;
    const pairs = missPairsOf(e, sk), rows = missRowsOf(o, sk);
    if (!o.rows.length || !e.pairs.length) continue;
    if (blockedOn(coverage, sk, pairs).length) continue; // waits on our fix (tt-2lup): no capture verifies it
    miss.set(id, { pairs, rows });
    for (const p of pairs) { const s = byPair.get(p) ?? new Set<string>(); s.add(id); byPair.set(p, s); }
    for (const row of rows) { const s = byRow.get(row) ?? new Set<string>(); s.add(id); byRow.set(row, s); }
  }
  missIdx.set(sk, { byPair, byRow, miss });
}
for (const sk of table.keys()) reindex(sk);

/** the readings a candidate would newly verify (in no melody before), and its by-capture gain */
function gainOf(c: Cand): { n: string[]; cap: number; names: string[] } {
  const ix = missIdx.get(c.sk);
  if (!ix) return { n: [], cap: 0, names: namesOf(c) };
  const slug = slugOf(c.sk);
  const newRows = c.rows.filter((row) => !checked.get(row)?.has(slug));
  const touched = new Set<string>();
  for (const p of c.pairs) for (const id of ix.byPair.get(p) ?? []) touched.add(id);
  for (const row of newRows) for (const id of ix.byRow.get(row) ?? []) touched.add(id);
  const n: string[] = [];
  for (const id of touched) {
    if (phase === 1 && vAny.has(id)) continue;
    const ms = ix.miss.get(id)!;
    if (ms.pairs.every((p) => c.pairs.has(p)) && ms.rows.every((row) => newRows.includes(row))) n.push(id);
  }
  const cap = c.kind === 'reading' && !cAny.has(c.reading!.id) ? 1 : 0;
  return { n, cap, names: namesOf(c) };
}
/** the NC name cells the candidate would turn EX */
// (counted with --no-names too, unweighted, so the report shows what a readings-only plan gains incidentally)
function namesOf(c: Cand): string[] {
  let vs = versesOfCand.get(c.key);
  if (!vs) { vs = new Set([...c.pairs].map((p) => p.slice(0, p.indexOf('\t')))); versesOfCand.set(c.key, vs); }
  return cellsGained(vs, c.sk.slice(0, c.sk.indexOf('|')), slugOf(c.sk), nameIdx, nameNc);
}
const defaultSks = new Set(types.map((T) => `${T}|${defaultStyle(styles, T)?.style.name}`));
const score = (g: { n: string[]; cap: number; names: string[] }, c: Cand) =>
  planScore({ n: g.n.length, cap: g.cap, names: g.names.length }, c.min, defaultSks.has(c.sk) ? PREFER_DEFAULT : 1, NAME_WEIGHT);

// ── range candidates (b64 Custom readings): for a missing (style, verse, content) of an unverified reading with few
// missing verses, the 1-3 verse ranges around the verse (alone, first, last, inside: step 5's four places) whose call
// gives the verse exactly that content
const RANGE_MAX_MISSING = 3;
const codeOf = Object.fromEntries(Object.entries(BOOK_CODES).map(([k, v]) => [v, k]));
function stepVerse(book: string, at: ChV, d: 1 | -1): ChV | null {
  const lens = MT_VERSES[book];
  if (!lens) return null;
  if (d === 1) return at.v < lens[at.ch - 1] ? { ch: at.ch, v: at.v + 1 } : at.ch < lens.length ? { ch: at.ch + 1, v: 1 } : null;
  return at.v > 1 ? { ch: at.ch, v: at.v - 1 } : at.ch > 1 ? { ch: at.ch - 1, v: lens[at.ch - 2] } : null;
}
const tried = new Set<string>(), rangeBuilt = new Map<string, Cand | null>();
const styleByKey = new Map(styleList.map((sk) => [sk, styles.find((s) => `${s.type}|${s.name}` === sk)!]));
let rangeBuilds = 0;
/** the candidate of a custom range in style sk (memoised), or null: the range opens as another type, or builds no call */
function rangeCand(sk: string, rg: RangeSpec): Cand | null {
  const { code, from, to } = rg;
  const rk = `${sk}|${code}${from.ch}:${from.v}-${to.ch}:${to.v}`;
  if (rangeBuilt.has(rk)) return rangeBuilt.get(rk)!;
  let c: Cand | null = null;
  const op = openRef({ kind: 'range', code, from, to }, sedrot, db);
  if (!('error' in op) && styleByKey.get(sk) && `${styleType(op.option.type)}|${styleByKey.get(sk)!.name}` === sk) {
    rangeBuilds++;
    const ours = build({ option: op.option }, styleByKey.get(sk)!);
    if (ours) c = { key: rk, kind: 'range', sk, range: rg, label: rangeLabel(rg), rows: optionRows(op.option),
      pairs: new Set(ours.occ.map((oc) => `${oc.id}\t${h12(oc.marks.map((n) => ours.call.seg.get(n)).join('\n'))}`)), min: minutesOf(audioSeconds(ours.call.seg), true), cat: 'Range' };
  }
  rangeBuilt.set(rk, c);
  return c;
}
/** a pending item's custom range (its request label, in melody `melody`) as a candidate, or null (tt-fy5f) */
function rangeFromLabel(label: string, melody: string): Cand | null {
  const rg = parseRangeLabel(label, (code, ch) => MT_VERSES[BOOK_CODES[code]]?.[ch - 1]);
  if (!rg) return null;
  const op = openRef({ kind: 'range', code: rg.code, from: rg.from, to: rg.to }, sedrot, db);
  return 'error' in op ? null : rangeCand(`${styleType(op.option.type)}|${melody}`, rg);
}
function rangeCandsFor(sk: string, pair: string): Cand[] {
  if (tried.has(`${sk}\u0001${pair}`)) return [];
  tried.add(`${sk}\u0001${pair}`);
  const vid = pair.slice(0, pair.indexOf('\t'));
  const m = /^(\S+) (\d+):(\d+)$/.exec(vid);
  const code = m && codeOf[m[1]];
  if (!m || !code) return [];
  const here = { ch: +m[2], v: +m[3] };
  const out: Cand[] = [];
  // What the original's Custom readings can express (reference b64): type Torah takes chapter:verse ranges; type Haftarah
  // lists only the prophets and takes a starting and an ending chapter, no verses (whole chapters); megillah and
  // Psalms customs: none assumed.
  const windows: (readonly [ChV | null, ChV | null])[] = [];
  const kind = rangeType(code);
  if (kind === 'torah') {
    const prev = stepVerse(m[1], here, -1), next = stepVerse(m[1], here, 1);
    windows.push([here, here], [here, next], [prev, here], [prev, next]);
  } else if (kind === 'haftarah') {
    const lens = MT_VERSES[m[1]] ?? [];
    const ch = (c: number, end: boolean): ChV | null => (c >= 1 && c <= lens.length ? { ch: c, v: end ? lens[c - 1] : 1 } : null);
    windows.push([ch(here.ch, false), ch(here.ch, true)], [ch(here.ch - 1, false), ch(here.ch, true)], [ch(here.ch, false), ch(here.ch + 1, true)]);
  }
  for (const [from, to] of windows) {
    if (!from || !to) continue;
    const c = rangeCand(sk, { code, from, to, type: kind as RangeSpec['type'] });
    if (c?.pairs.has(pair)) out.push(c);
  }
  return out;
}
function addRangeCands(sks: Iterable<string>) {
  if (!RANGES) return;
  for (const sk of sks) {
    if (!styleByKey.get(sk)) continue;
    for (const [, ms] of missIdx.get(sk)?.miss ?? []) {
      if (ms.pairs.length === 0 || ms.pairs.length > RANGE_MAX_MISSING) continue;
      for (const p of ms.pairs) for (const c of rangeCandsFor(sk, p)) {
        if (candKeys.has(c.key)) continue;
        candKeys.add(c.key);
        if (capturedWhole(coverage, c.sk, c.pairs)) continue; // a range already captured (tt-2lup)
        if (listedIn(pendingKeys, c)) continue; // a range requested, in flight (tt-qj5p; credited as made above, tt-fy5f)
        if (listedIn(madeKeys, c)) continue; // a range the reference has made (tt-h9u2)
        cands.push(c); scores.set(c.key, score(gainOf(c), c));
      }
    }
  }
}

// ── (b) negative control: an already captured reading, simulated as a new capture, gains nothing for N (or by capture)
const already = cands.find((c) => c.kind === 'reading' && byCaptureIn(c.reading!, c.sk));
const negControl = already ? { label: `${already.label} in ${already.sk}`, ...gainOf(already) } : null;
log(`CONTROL (b): ${negControl ? `${negControl.label}: N gain ${negControl.n.length}, by-capture gain ${negControl.cap}, name cells ${negControl.names.length}` : 'no captured reading found'}`);
if (negControl && (negControl.n.length || negControl.cap || negControl.names.length)) throw new Error(`negative control failed: an already captured reading gains${negControl.names.length ? ` (name cells ${negControl.names.slice(0, 3).join(', ')})` : ''}`);

/** every candidate's (label, style) before control (c): control (g)'s instrument */
const allCandKeys = new Set(cands.flatMap(candPendingKeys));
// ── (c) already captured (tt-2lup): drop every candidate whose pairs a golden already covers. Its control: the
// captured reading of (b) must be among them (else the coverage instrument is blind); and not every candidate may be.
const capturedCands = cands.filter((c) => capturedWhole(coverage, c.sk, c.pairs));
if (already && !capturedCands.includes(already)) throw new Error(`control (c) failed: ${already.label} in ${already.sk} is captured, yet not covered by any golden overlay`);
if (capturedCands.length === cands.length) throw new Error('control (c) failed: every candidate counts as captured');
for (const c of capturedCands) cands.splice(cands.indexOf(c), 1);
log(`CONTROL (c): ${capturedCands.length} (reading, style) candidates already captured whole, not proposed${already ? ` (incl. ${already.label} in ${already.sk})` : ''}; ${cands.length} left`);

// ── (f) already requested (tt-qj5p): a batch in the request file with no gate yet is in flight; its items are never
// proposed again, AND each counts as captured byte-exact (as the greedy assumes of its own earlier batches): its verses
// are recorded and its rows checked before the greedy starts, so a neighbour that sings the same verses (b82 item 2's
// T'tzaveh / Weekday) is not proposed in its place. A pending custom range is credited too, built from its label (tt-fy5f:
// it was not, so b129 started at 339 where b128 ended at 352, and the next window around its verses crept one verse wider:
// EXO33:19 -> 18-19, NUM29:25-26 -> 24-26); a planner-shaped range that builds nothing fails control (f). Gated = some golden named for the batch (bNN-*, qaN-*) that the
// test-matrix manifest names too. Its controls: if items are pending, at least one must match a candidate (else the
// matcher is blind: the planner's item format changed); an applied item must gain nothing more (as control (b)); and
// after the plan, no pick of any batch may be a pending item (checked below the batches).
// MADE (tt-h9u2): an item of a gated batch whose golden is in (bNN-n-*, named by the manifest) is a capture the reference
// has made. It is never proposed again, whatever its gate's verdict (a pinned known diff, or the original playing less
// than ours: b106 3, b111 1, re-proposed in b112 and b116-b118), and it is not credited (the index already holds what
// it recorded). Its control: the made items in the planner's format must match some candidate (else the matcher is blind).
let pendingList: PendingItem[] = [], madeList: PendingItem[] = [], staleTabs: PendingItem[] = [], pendingRanges = 0, pendingDropped = 0, madeDropped = 0;
const N_TODAY = vAny.size, C_TODAY = cAny.size;
const pendingKeys = new Set<string>(), madeKeys = new Set<string>();
{
  if (PENDING) {
    const GOLDEN_DIR = path.join(ROOT, 'tests/fixtures/golden');
    const goldens = fs.readdirSync(GOLDEN_DIR);
    const manifest = fs.readFileSync(path.join(ROOT, 'scripts/lib/test-matrix-manifest.ts'), 'utf8');
    const gated = (label: string) => { const p = goldenPrefix(label); return goldens.some((f) => f.startsWith(`${p}-`)) && manifest.includes(`'${p}-`); };
    // tt-vuv1: an item names the reading with its tab list; one whose tabs no option of its label has now matches by label
    const tabsByLabel = new Map<string, string[]>();
    for (const o of opts) if (!o.variant) tabsByLabel.set(nameOf(o), [...(tabsByLabel.get(nameOf(o)) ?? []), tabsOf(o)]);
    const anchored = anchorTabs(pendingItems(fs.readFileSync(PENDING, 'utf8'), gated, madeIn(goldens, manifest)), (l) => tabsByLabel.get(l) ?? []);
    const listed = anchored.items;
    staleTabs = anchored.stale;
    if (!listed.some((p) => p.tabs)) throw new Error('control (g) failed: no request item kept a tab list (the tabs parser or tabsOf is blind)');
    pendingList = listed.filter((p) => !p.made);
    madeList = listed.filter((p) => p.made);
    for (const p of pendingList) pendingKeys.add(itemKey(p));
    for (const p of madeList) madeKeys.add(itemKey(p));
    const shaped = madeList.filter((p) => p.label.includes(' / '));
    if (shaped.length && !shaped.some((p) => allCandKeys.has(itemKey(p))))
      throw new Error(`control (g) failed: ${shaped.length} made items in the planner's format, yet none matches a candidate (the item matcher is blind)`);
  }
  {
    const kept = notPending(cands, madeList);
    madeDropped = cands.length - kept.length;
    cands.splice(0, cands.length, ...kept);
    log(`CONTROL (g): ${madeList.length} items the door has made (gated batches, golden in); ${madeDropped} more (reading, style) candidates dropped as made (control (c) did not see them: a known diff, or the original plays less); ${cands.length} left; items matched by their tab list ${[...madeList, ...pendingList].filter((p) => p.tabs).length}, by label alone (no tab list, or a stale one: ${staleTabs.map((p) => `b${p.batch} ${p.label}`).join('; ') || 'none'}) ${[...madeList, ...pendingList].filter((p) => !p.tabs).length}`);
  }
  const kept = notPending(cands, pendingList), dropped = cands.length - kept.length;
  pendingDropped = dropped;
  const batchesIn = [...new Set(pendingList.map((p) => p.batch))];
  // planner-shaped items (a catalogue reading "R / option", or a custom range) that match no candidate at all
  const keysAll = new Set(cands.flatMap(candPendingKeys));
  const unmatched = pendingList.filter((p) => !keysAll.has(itemKey(p)) && p.label.includes(' / '));
  if (pendingList.some((p) => p.label.includes(' / ')) && !pendingList.some((p) => allCandKeys.has(itemKey(p))))
    throw new Error(`control (f) failed: ${pendingList.length} items pending (batch ${batchesIn.join(', ')}), yet none matches a candidate (the item matcher is blind)`);
  // count each pending capture as made (applyCand: hoisted; it reads only the model's state, built above)
  // tt-fy5f: a pending custom range too (built from its label: the range candidates come later), else the plan starts
  // short of the batch before's end and proposes the next window around the same verses, one verse wider
  const { credit: pendingCands, unbuilt } = pendingCredit(cands, pendingList, rangeFromLabel);
  if (unbuilt.length) throw new Error(`control (f) failed: pending custom range${unbuilt.length > 1 ? 's' : ''} not credited (no candidate built from the label): ${unbuilt.map((p) => `${p.label} in ${p.melody}`).join('; ')}`);
  pendingRanges = pendingCands.filter((c) => c.kind === 'range').length;
  for (const c of pendingCands) { const g = gainOf(c); applyCand(c, g.n); for (const sk of familyOf(c.sk)) reindex(sk); }
  const still = pendingCands.filter((c) => gainOf(c).n.length);
  if (still.length) throw new Error(`control (f) failed: a pending capture, counted as made, still gains: ${still.map((c) => `${c.label} in ${c.sk}`).join('; ')}`);
  cands.splice(0, cands.length, ...kept);
  log(`CONTROL (f): pending captures counted as made (byte-exact): N ${N_TODAY} -> ${vAny.size}, by capture ${C_TODAY} -> ${cAny.size}; ${pendingRanges} of them custom ranges (${pendingCands.filter((c) => c.kind === 'range').map((c) => `${c.label} in ${c.sk}`).join('; ') || 'none'})`);
  log(`CONTROL (f): ${PENDING ? `${pendingList.length} items requested and not yet gated (batch ${batchesIn.join(', ') || 'none'}, ${path.basename(PENDING)})` : 'no request file (--no-pending)'}; ${dropped} (reading, style) candidates dropped as requested; ${cands.length} left${unmatched.length ? `; matching no candidate (captured, unreachable or another style set): ${unmatched.map((p) => `${p.label} in ${p.melody}`).join('; ')}` : ''}`);
}

// ── the greedy plan (lazy: after a pick, the picked style's family is re-scored; other scores only fall)
const scores = new Map<string, number>(cands.map((c) => [c.key, score(gainOf(c), c)]));
const candKeys = new Set(cands.map((c) => c.key));
addRangeCands(table.keys());
log(`candidates: ${cands.filter((c) => c.kind === 'reading').length} readings x styles, ${cands.filter((c) => c.kind === 'range').length} ranges (${rangeBuilds} range calls built)`);
function applyCand(c: Cand, newly: string[]) {
  const rm = recH.get(c.sk) ?? new Map<string, Set<string>>();
  for (const p of c.pairs) { const [v, h] = p.split('\t'); const s = rm.get(v) ?? new Set<string>(); s.add(h); rm.set(v, s); }
  recH.set(c.sk, rm);
  for (const row of c.rows) { const s = checked.get(row) ?? new Set<string>(); s.add(slugOf(c.sk)); checked.set(row, s); }
  if (c.reading) for (const p of c.pairs) direct.add(`${c.reading.id}|${c.sk}|${p.slice(0, p.indexOf('\t'))}`);
  for (const k of namesOf(c)) nameNc.delete(k);
  const touched = new Set<Opt>(newly.map((id) => optById.get(id)!));
  if (c.reading) touched.add(c.reading);
  for (const o of touched) refreshReading(o);
}
type Pick = { c: Cand; n: string[]; cap: number; names: number; N: number; byCap: number; cum: number };
const plan: Pick[] = [];
const picked = new Set<string>();
let cum = 0;
const N0 = vAny.size, C0 = cAny.size, cats0 = catCount();
const STOP_N = catalogue.length;
while (vAny.size < STOP_N) {
  let best: Cand | null = null, bestG: ReturnType<typeof gainOf> | null = null;
  const order = cands.filter((c) => !picked.has(c.key)).sort((a, b) => scores.get(b.key)! - scores.get(a.key)!);
  for (const c of order) {
    if (best && scores.get(c.key)! <= score(bestG!, best)) break;
    const g = gainOf(c);
    scores.set(c.key, score(g, c));
    if (!best || score(g, c) > score(bestG!, best)) { best = c; bestG = g; }
  }
  if (!best || !bestG || (bestG.n.length === 0 && (NAME_WEIGHT === 0 || bestG.names.length === 0))) break;
  // apply
  picked.add(best.key);
  applyCand(best, bestG.n);
  cum += best.min;
  plan.push({ c: best, n: bestG.n, cap: bestG.cap, names: bestG.names.length, N: vAny.size, byCap: cAny.size, cum });
  const fam = familyOf(best.sk);
  for (const sk of fam) reindex(sk); // other styles: only vAny changed, which gainOf reads directly
  for (const c of cands) if (fam.includes(c.sk)) scores.set(c.key, score(gainOf(c), c));
  addRangeCands(fam);
  if (plan.length % 50 === 0) log(`plan: ${plan.length} captures, N ${vAny.size}, ${cum.toFixed(0)} door min`);
}
log(`plan done: ${plan.length} captures, N ${N0} -> ${vAny.size} of ${catalogue.length}, by capture ${C0} -> ${cAny.size}, ${(cum / 60).toFixed(1)} door h`);

// ── phase 2 (owner request: full coverage, every reading in every melody, Common Melody first): after N saturates,
// rank captures by (reading, melody) pairs newly Verified, in Common Melody (every type that has it)
const CM = 'Ashkenazic - Common Melody';
const cmSks = [...table.keys()].filter((sk) => sk.endsWith(`|${CM}`));
const coverOf = (sks: string[]) => sks.reduce((a, sk) => a + [...table.get(sk)!.keys()].filter((id) => verifiedIn(optById.get(id)!, sk)).length, 0);
const cmCover = () => coverOf(cmSks);
const cmTotal = cmSks.reduce((a, sk) => a + table.get(sk)!.size, 0);
type Pick2 = { c: Cand; n: number; ids: string[]; cover: number; cum: number };
/** phases 2 and 3: greedy by readings newly Verified in the melody's style keys `sks` per reference minute, until no candidate
 *  in them gains (the same picked/pending/made exclusions: those candidates are gone from `cands`) */
function coveragePhase(sks: string[]): { plan: Pick2[]; cum: number } {
  const out: Pick2[] = [];
  let cum = 0;
  for (;;) {
    let best: Cand | null = null, bestN = 0, bestIds: string[] = [];
    for (const c of cands) {
      if (picked.has(c.key) || !sks.includes(c.sk)) continue;
      const ids = gainOf(c).n, n = ids.length;
      if (n && (!best || n / c.min > bestN / best.min)) { best = c; bestN = n; bestIds = ids; }
    }
    if (!best) break;
    picked.add(best.key);
    applyCand(best, []);
    for (const sk of familyOf(best.sk)) reindex(sk);
    addRangeCands([best.sk]);
    cum += best.min;
    out.push({ c: best, n: bestN, ids: bestIds, cover: coverOf(sks), cum });
  }
  return { plan: out, cum };
}
phase = 2;
for (const sk of cmSks) reindex(sk);
addRangeCands(cmSks);
const cm0 = cmCover();
const { plan: plan2, cum: cum2 } = coveragePhase(cmSks);
log(`phase 2 (Common Melody): ${plan2.length} captures, ${(cum2 / 60).toFixed(1)} door h, readings Verified in Common Melody ${cm0} -> ${cmCover()} of ${cmTotal}`);
/** where phase 2 ended (phase 3's request says so) */
const cmEnd = cmCover();
/** the name cells after phases 1 and 2 (the report's "after the whole plan" line, as before phase 3) */
const nameNcAfter2 = nameNc.size;

// ── phase 3 (tt-nqnm; jes: "binder, yes"): full coverage in one named melody (--phase3-style, Binder by default), once
// phase 2 proposes nothing: the same greedy over its style keys, the same exclusions, the same batch bounds
phase = 3;
const p3Total = p3Sks.reduce((a, sk) => a + (table.get(sk)?.size ?? 0), 0);
for (const sk of p3Sks) reindex(sk);
addRangeCands(p3Sks);
const p30 = coverOf(p3Sks);
const { plan: plan3, cum: cum3 } = coveragePhase(p3Sks);
const p3End = coverOf(p3Sks);
log(`phase 3 (${p3Short}): ${plan3.length} captures, ${(cum3 / 60).toFixed(1)} door h, readings Verified in ${p3Short} ${p30} -> ${p3End} of ${p3Total} (today ${p3Today.n} of ${p3Today.total})`);
/** why each reading left unverified in phase 3's melody at the plan's end stays so (first reason that holds) */
const p3Left = (() => {
  const why = new Map<string, string[]>();
  const add = (k: string, s: string) => { const a = why.get(k) ?? []; a.push(s); why.set(k, a); };
  const candReading = new Set(cands.filter((c) => c.kind === 'reading').map((c) => c.key));
  for (const sk of p3Sks) for (const o of p3Of(sk)) {
    const e = table.get(sk)?.get(o.id);
    if (e && verifiedIn(o, sk)) continue;
    const label = `${nameOf(o)} [${sk.slice(0, sk.indexOf('|'))}]`;
    if (!e || !e.pairs.length) { add('no call: our engine builds none for it in this melody', label); continue; }
    if (!o.rows.length) { add('no matrix row', label); continue; }
    const kd = kdOf(o, sk);
    if (kd.length) { add('a known diff: a golden holds a verse we sing differently (ours to fix; blocked on our fix below)', `${label}: ${[...new Set(kd.map((p) => p.slice(0, p.indexOf('\t'))))].join(', ')}`); continue; }
    const key = { label: nameOf(o), sk, tabs: tabsOf(o) };
    if (listedIn(madeKeys, key)) { add('made: the door captured it, and it stays partial (the original played less, or another text)', label); continue; }
    if (listedIn(pendingKeys, key)) { add('requested and in flight, yet counted as made it still misses a verse', label); continue; }
    if (category(o) === 'Demo') { add('Demo: in no list of the activated original (door b80 4)', label); continue; }
    if (!offered.has(o.id)) { add('no picker row in the searchable span offers it, and no other capture sings its missing verses so', label); continue; }
    if (!candReading.has(`${o.id}|${sk}`)) { add('captured already (a golden covers it), yet a verse stays unrecorded', label); continue; }
    add('other: no capture supplies its missing verses', label);
  }
  return [...why].sort((a, b) => b[1].length - a[1].length);
})();
for (const [k, ls] of p3Left) log(`phase 3 left (${ls.length}): ${k}: ${ls.slice(0, 6).join('; ')}${ls.length > 6 ? ' …' : ''}`);

// ── batches of ~60-90 reference minutes (--batch-min/--batch-max), while the curve is steep; the tail summarised
type Batch = PlanBatch<Pick>;
const batches: Batch[] = batchPicks(plan, (p) => p.c.min, FIRST_BATCH, BOUNDS);
// phase 2's batches (the same reference-time target), labelled after phase 1's: once phase 1 is done they start at FIRST_BATCH
const batches2 = batchPicks(plan2, (p) => p.c.min, FIRST_BATCH + batches.length, BOUNDS);
// phase 3's, labelled after phase 2's (tt-nqnm): once phases 1 and 2 are done they start at FIRST_BATCH
const batches3 = batchPicks(plan3, (p) => p.c.min, FIRST_BATCH + batches.length + batches2.length, BOUNDS);
// control (f), the gate: no batch of the plan proposes an item already requested (incl. a range added mid-greedy)
{
  const bad = [...batches, ...batches2, ...batches3].flatMap((b: PlanBatch<{ c: Cand }>) => b.picks.filter((p) => listedIn(pendingKeys, p.c) || listedIn(madeKeys, p.c)).map((p) => `${b.name}: ${p.c.label} in ${p.c.sk}`));
  if (bad.length) throw new Error(`control (f) failed: a pending or made item is proposed again: ${bad.join('; ')}`);
  log(`CONTROL (f): no batch proposes a pending item (${pendingKeys.size} pending; ${pendingRanges} custom-range candidates dropped as requested)`);
}
const nGain = (b: Batch) => b.picks.reduce((a, p) => a + p.n.length, 0);
const namesGain = (b: Batch) => b.picks.reduce((a, p) => a + p.names, 0);

// flat: under FLAT_PER_HOUR reading-equivalents an hour (name cells at their weight)
const flatAt = batches.findIndex((b) => (nGain(b) + NAME_WEIGHT * namesGain(b)) / (b.min / 60) < FLAT_PER_HOUR);
const steep = flatAt < 0 ? batches : batches.slice(0, flatAt);
const tail = flatAt < 0 ? [] : batches.slice(flatAt);

// ── blockers at the flattening point: replay the plan to it and describe what stays unverified, in each reading's
// default style (and in its nearest style: the fewest missing verses)
const catEnd = catCount();
const unreached = catalogue.filter((o) => !vAny.has(o.id));
recH.clear();
for (const [sk, verses] of rec) recH.set(sk, new Map([...verses].map(([v, cs]) => [v, new Set([...cs].map(h12))])));
checked.clear();
for (const [row, ss] of Object.entries(r.index.checked)) checked.set(row, new Set(ss));
for (const o of catalogue) refreshReading(o);
for (const b of steep) for (const p of b.picks) applyCand(p.c, p.n);
type Why = { cat: string; rowsUnchecked: boolean; never: number; differs: number; m: number };
const whyOf = (o: Opt, sk: string): Why | null => {
  const e = table.get(sk)?.get(o.id);
  if (!e) return null;
  const miss = missPairsOf(e, sk);
  const verses = recH.get(sk);
  const differs = miss.filter((p) => verses?.has(p.slice(0, p.indexOf('\t')))).length;
  return { cat: category(o), rowsUnchecked: missRowsOf(o, sk).length > 0, never: miss.length - differs, differs, m: e.verses.length };
};
const blockRows: string[] = [];
{
  const left = catalogue.filter((o) => !vAny.has(o.id));
  const agg = new Map<string, { n: number; unchecked: number; onlyDiffers: number; few: number; never: number; differs: number; nearOther: number }>();
  for (const o of left) {
    const def = defaultStyle(styles, o.type)?.style;
    const dsk = def ? `${o.type}|${def.name}` : '';
    const w = whyOf(o, dsk);
    let best: Why | null = null, bestSk = '';
    for (const sk of sksOf(o)) { const x = whyOf(o, sk); if (x && (!best || x.never + x.differs < best.never + best.differs)) { best = x; bestSk = sk; } }
    const a = agg.get(category(o)) ?? { n: 0, unchecked: 0, onlyDiffers: 0, few: 0, never: 0, differs: 0, nearOther: 0 };
    a.n++;
    if (w) {
      if (w.rowsUnchecked) a.unchecked++;
      if (w.never === 0 && w.differs > 0) a.onlyDiffers++;
      if (w.never + w.differs <= 3) a.few++;
      a.never += w.never; a.differs += w.differs;
    }
    if (best && bestSk !== dsk && (!w || best.never + best.differs < w.never + w.differs)) a.nearOther++;
    agg.set(category(o), a);
  }
  blockRows.push('At the flattening point (after the steep part), the readings still unverified, by why they fail in their type\'s default melody (Common Melody; Tehillim Sephardic - Syrian; megillot their observed default):');
  blockRows.push('');
  blockRows.push('| category | unverified | default style unchecked for a row | only position diffs (every verse recorded, some sung differently here) | <= 3 verses missing | verses never recorded | verses recorded but sung differently | nearer in another style |');
  blockRows.push('|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const c of CATS) { const a = agg.get(c); if (a) blockRows.push(`| ${c} | ${a.n} | ${a.unchecked} | ${a.onlyDiffers} | ${a.few} | ${a.never} | ${a.differs} | ${a.nearOther} |`); }
}
const tailPicks = tail.flatMap((b) => b.picks);
const tailBy = (f: (p: Pick) => string) => { const m = new Map<string, { n: number; min: number }>(); for (const p of tailPicks) { const k = f(p); const e = m.get(k) ?? { n: 0, min: 0 }; e.n += p.n.length; e.min += p.c.min; m.set(k, e); } return [...m].sort((a, b) => b[1].n - a[1].n); };
const tailCats = tailBy((p) => p.c.cat);
const unbuildable = catalogue.filter((o) => !sksOf(o).some((sk) => table.get(sk)?.get(o.id)?.pairs.length) || !o.rows.length);

// ── report
const fmtN = (n: number) => `${n}/${catalogue.length}`;
const L: string[] = [];
L.push('# Door capture plan: newly Verified readings per door-hour');
L.push('');
L.push(`Generated by \`nice -n 19 npx tsx scripts/verify-plan.ts\` (${new Date().toISOString().slice(0, 10)}). The model and the cost are in the script's header.`);
L.push(`Styles considered: ${styleList.length} (${[...stylesFor].map(([T, ss]) => `${T} ${ss.length}/${stylesOfType(styles, T).length}`).join(', ')}): every style checked for some matrix row, every style with a recorded verse, and each type's default${ALL_STYLES ? ' (--all-styles: every style)' : ''}.`);
L.push('');
L.push('## Goal');
L.push('');
L.push('jes: the long-term goal is full coverage, every catalogue reading Verified in every melody, Common Melody included. Phase 1 (below, the greedy order kept) maximises N, readings Verified in SOME melody, per door-hour. Once N saturates, the plan moves to per-melody coverage, Common Melody first: phase 2 ranks captures by (reading, melody) pairs newly Verified in Common Melody.');
L.push('');
L.push('## Controls');
L.push('');
L.push(`- (a) Positive control: from the existing captures the model gives N = ${control.N} of ${control.total}, ${control.byCapture} by capture; the validation index says ${r.readings.verifiedInSomeMelody} of ${r.readings.total}, ${r.readings.byCaptureInSomeMelody}. Every (reading, style) badge (${control.pairs} pairs) agrees on Verified and on by-capture: ${control.levelMismatch} mismatches.`);
L.push(`- (b) Negative control: ${negControl ? `${negControl.label}, already captured, simulated as a new capture: N gain ${negControl.n.length}, by-capture gain ${negControl.cap}.` : 'none found'}`);
L.push(`- Cost calibration (${costModelText(COST)}):`);
for (const c of calib) L.push(`  - ${c}`);
L.push('');
L.push('## Batches');
L.push('');
L.push(`Today: N = ${fmtN(N0)}, by capture ${C0}. The greedy's steep part: ${steep.length} batches, ${steep.reduce((a, b) => a + b.min, 0).toFixed(0)} door minutes, N ${N0} -> ${steep.length ? steep[steep.length - 1].picks.at(-1)!.N : N0}.`);
L.push('');
L.push(`Name cells (divine-name Layer 2 cells turned EX, weight ${NAME_WEIGHT} reading each${NAME_WEIGHT ? '' : ': off'}): ${nameNc0} NC today, ${nameNcAfter2} after the whole plan.`);
L.push('');
L.push('| batch | captures | door min | N gain | name cells | N after | by capture after |');
L.push('|---|---:|---:|---:|---:|---:|---:|');
for (const b of batches) { const last = b.picks.at(-1)!; L.push(`| ${b.name}${tail[0] === b ? ' (flat from here)' : ''} | ${b.picks.length} | ${b.min.toFixed(0)} | ${nGain(b)} | ${namesGain(b)} | ${fmtN(last.N)} | ${last.byCap} |`); }
L.push('');
L.push('## Ranked captures');
L.push('');
L.push('Each row: what to play whole in the original (every tab ticked, from the first word; a range: a Custom reading of exactly that range), the melody, the estimated door minutes, readings newly Verified in some melody (N gain), by-capture gain, cumulative N.');
for (const b of batches) {
  L.push('');
  L.push(`### ${b.name}${tail[0] === b ? ' (the curve has flattened)' : ''} (~${b.min.toFixed(0)} door min, N gain ${nGain(b)} -> ${fmtN(b.picks.at(-1)!.N)}, by capture ${b.picks.at(-1)!.byCap})`);
  L.push('');
  L.push('| # | capture | category | style | min | N gain | by-capture gain | name cells | N | newly verified (first few) |');
  L.push('|---:|---|---|---|---:|---:|---:|---:|---:|---|');
  for (const p of b.picks) {
    const i = plan.indexOf(p) + 1;
    const ex = p.n.filter((id) => id !== p.c.reading?.id).slice(0, 4).map((id) => nameOf(optById.get(id)!)).join('; ');
    L.push(`| ${i} | ${p.c.label} | ${p.c.cat} | ${p.c.sk.slice(p.c.sk.indexOf('|') + 1)} | ${p.c.min.toFixed(1)} | ${p.n.length} | ${p.cap} | ${p.names} | ${p.N} | ${ex}${p.n.length - (p.c.reading && p.n.includes(p.c.reading.id) ? 1 : 0) > 4 ? ' …' : ''} |`);
  }
}
L.push('');
L.push('## Phase 2: Common Melody coverage');
L.push('');
L.push(`After phase 1 (every reading Verified in some melody, with the captures it made), readings Verified in Common Melody: ${cm0} of ${cmTotal} (${cmSks.join(', ')}). Greedy by readings newly Verified in Common Melody per door minute: ${plan2.length} captures, ${(cum2 / 60).toFixed(1)} door hours, to ${plan2.at(-1)?.cover ?? cm0} of ${cmTotal}. (From today's state instead, without phase 1, the count would differ: phase 1 already makes some Common Melody captures.)`);
L.push('');
{
  const steps = [0.5, 0.8, 0.9, 0.95, 1];
  const gainTotal = (plan2.at(-1)?.cover ?? cm0) - cm0;
  L.push('| share of the phase-2 gain | captures | door h |');
  L.push('|---:|---:|---:|');
  for (const f of steps) { const i = plan2.findIndex((p) => p.cover - cm0 >= f * gainTotal); if (i >= 0) L.push(`| ${Math.round(f * 100)}% | ${i + 1} | ${(plan2[i].cum / 60).toFixed(1)} |`); }
  L.push('');
  L.push('First phase-2 captures: ' + plan2.slice(0, 10).map((p) => `${p.c.label} (+${p.n}, ${p.c.min.toFixed(0)} min)`).join('; ') + '.');
  L.push('');
  L.push(`Phase-2 batches (${batches2.length}; the same ~${BOUNDS.min}-${BOUNDS.max} door minutes as phase 1's; --request writes the first once phase 1 proposes none): ` +
    batches2.slice(0, 10).map((b) => `${b.name} ${b.picks.length} captures, ${b.min.toFixed(0)} min, to ${b.picks.at(-1)!.cover}`).join('; ') + (batches2.length > 10 ? ' …' : '') + '.');
}
L.push('');
L.push(`## Phase 3: ${p3Short} coverage`);
L.push('');
{
  const p3Blocked = blocked.filter((b) => p3Sks.includes(b.sk));
  const p3Fix = fixRows.filter((f) => p3Sks.includes(f.sk));
  L.push(`Phase 3 (tt-nqnm), once phase 2 proposes nothing: full coverage in "${P3_STYLE}" (${p3Sks.join(', ')}), greedy by readings newly Verified in ${p3Short} per door minute, the same exclusions (already captured, requested, made) and batch bounds as phase 2. Readings Verified in ${p3Short}, counted as the validation index counts them (CONTROL (h)): today ${p3Today.n} of ${p3Today.total}${p3Today.built !== p3Today.total ? ` (${p3Today.total - p3Today.built} build no call in it)` : ''}; after the batches in flight and phases 1-2: ${p30}. Phase 3: ${plan3.length} captures, ${(cum3 / 60).toFixed(1)} door hours, Verified in ${p3Short} ${p30} -> ${p3End} of ${p3Total}.`);
  L.push('');
  const gainTotal = p3End - p30;
  L.push('| share of the phase-3 gain | captures | door h |');
  L.push('|---:|---:|---:|');
  for (const f of [0.5, 0.8, 0.9, 0.95, 1]) { const i = plan3.findIndex((p) => p.cover - p30 >= f * gainTotal); if (i >= 0 && gainTotal > 0) L.push(`| ${Math.round(f * 100)}% | ${i + 1} | ${(plan3[i].cum / 60).toFixed(1)} |`); }
  L.push('');
  L.push('First phase-3 captures: ' + (plan3.slice(0, 10).map((p) => `${p.c.label} (+${p.n}, ${p.c.min.toFixed(0)} min)`).join('; ') || 'none') + '.');
  L.push('');
  L.push(`Phase-3 batches (${batches3.length}; ~${BOUNDS.min}-${BOUNDS.max} door minutes; --request writes the first once phases 1 and 2 propose none): ` +
    (batches3.slice(0, 12).map((b) => `${b.name} ${b.picks.length} captures, ${b.min.toFixed(0)} min, to ${b.picks.at(-1)!.cover}`).join('; ') || 'none') + (batches3.length > 12 ? ' …' : '') + '.');
  L.push('');
  L.push(`Name cells after phase 3: ${nameNc.size} NC (${nameNcAfter2} after phases 1-2).`);
  L.push('');
  L.push(`Why the other ${p3Total - p3End}${p3Today.total !== p3Total ? ` (+${p3Today.total - p3Total} with no call)` : ''} stay unverified in ${p3Short} at the plan's end (the first reason that holds):`);
  L.push('');
  for (const [k, ls] of p3Left) L.push(`- ${k}: ${ls.length} (${ls.slice(0, 8).join('; ')}${ls.length > 8 ? ' …' : ''})`);
  if (!p3Left.length) L.push('- none: every reading is Verified in it');
  L.push('');
  L.push(`Blocked on our fix in ${p3Short} (today's state): ${p3Blocked.length} (reading, style) pairs wait on a known-diff fix, ${p3Blocked.filter((b) => !b.otherMissing && !b.rowsMissing).length} of them need nothing else; ${p3Fix.length} known-diff verses.`);
  L.push('');
  L.push('| # | style | known-diff verse | unlocks | alone | needs | readings (first few) |');
  L.push('|---:|---|---|---:|---:|---:|---|');
  p3Fix.slice(0, 40).forEach((f, i) => L.push(`| ${i + 1} | ${f.sk} | ${f.verse} | ${f.unlocks.length} | ${f.sole.length} | ${f.needs.length} | ${(f.unlocks.length ? f.unlocks : f.needs).slice(0, 4).map((id) => nameOf(optById.get(id)!)).join('; ')}${(f.unlocks.length || f.needs.length) > 4 ? ' …' : ''} |`));
  if (p3Fix.length > 40) L.push(`| | | … ${p3Fix.length - 40} more | | | | |`);
}
L.push('');
L.push('## Blocked on our fix (not proposed)');
L.push('');
L.push(`Readings the door has already captured in a style (a golden covers every verse: scripts/lib/verify-plan-captured.ts) are not proposed again: ${capturedCands.length} (reading, style) candidates dropped. Where a covered verse differs from our call (a known diff, ours to fix), the reading counts for no capture. ${blocked.length} (reading, style) pairs wait on such a fix; ${blocked.filter((b) => !b.otherMissing && !b.rowsMissing).length} of them need nothing else.`);
L.push('');
L.push(`Readings already requested from the door and not yet gated (tt-qj5p: a batch in the request file with no goldens yet) are not proposed again: ${pendingList.length} items pending${pendingList.length ? ` (batch ${[...new Set(pendingList.map((p) => p.batch))].join(', ')})` : ''}, ${pendingDropped} (reading, style) candidates and ${pendingRanges} custom ranges dropped. They count as captured byte-exact: the plan starts from N ${N0} (today ${N_TODAY}), by capture ${C0} (today ${C_TODAY}).`);
L.push(`Captures the door has already made (tt-h9u2: an item of a gated batch whose golden is in) are not proposed again either, whatever their gate's verdict: ${madeList.length} items made, ${madeDropped} (reading, style) candidates dropped that the coverage rule did not (a pinned known diff, or the original playing less than ours).`);
L.push('');
L.push('The fix queue, by (reading, style) pairs unlocked: "unlocks" = pairs that the fix of every known-diff verse they list makes Verified (nothing else missing), "alone" = of those, the ones this verse alone blocks; "needs" = every blocked pair that lists it.');
L.push('');
L.push('| # | style | known-diff verse | unlocks | alone | needs | readings (first few) |');
L.push('|---:|---|---|---:|---:|---:|---|');
fixRows.slice(0, 60).forEach((f, i) => L.push(`| ${i + 1} | ${f.sk.slice(f.sk.indexOf('|') + 1)} | ${f.verse} | ${f.unlocks.length} | ${f.sole.length} | ${f.needs.length} | ${(f.unlocks.length ? f.unlocks : f.needs).slice(0, 4).map((id) => nameOf(optById.get(id)!)).join('; ')}${(f.unlocks.length || f.needs.length) > 4 ? ' …' : ''} |`));
if (fixRows.length > 60) L.push(`| | | … ${fixRows.length - 60} more | | | | |`);
L.push('');
L.push('Per blocked reading (nothing else missing), its known-diff verses:');
L.push('');
for (const b of blocked.filter((x) => !x.otherMissing && !x.rowsMissing).sort((a, b) => a.kdVerses.length - b.kdVerses.length || (a.reading < b.reading ? -1 : 1)).slice(0, 80))
  L.push(`- ${nameOf(optById.get(b.reading)!)} [${b.sk.slice(b.sk.indexOf('|') + 1)}]: ${b.kdVerses.join(', ')}`);
L.push('');
L.push('## By category');
L.push('');
const catSteep = (() => { const m: Record<string, number> = {}; for (const b of steep) for (const p of b.picks) for (const id of p.n) { const c = category(optById.get(id)!); m[c] = (m[c] ?? 0) + 1; } return m; })();
L.push('| category | readings | Verified today | after the steep part | after the whole plan |');
L.push('|---|---:|---:|---:|---:|');
for (const c of CATS) L.push(`| ${c} | ${catTotal[c]} | ${cats0[c]} | ${cats0[c] + (catSteep[c] ?? 0)} | ${catEnd[c]} |`);
L.push('');
L.push('## Where the curve flattens, and what blocks the rest');
L.push('');
if (tail.length) {
  L.push(`From ${tail[0].name} on, a batch verifies fewer than ${FLAT_PER_HOUR} readings per door hour: ${tailPicks.length} captures, ${(tail.reduce((a, b) => a + b.min, 0) / 60).toFixed(1)} door hours for ${tail.reduce((a, b) => a + nGain(b), 0)} readings. By category of the capture:`);
  L.push('');
  for (const [k, e] of tailCats) L.push(`- ${k}: ${e.n} readings, ${(e.min / 60).toFixed(1)} door h (${(e.min / Math.max(1, e.n)).toFixed(1)} min each)`);
}
L.push(`- Never verifiable in this model: ${unreached.length} readings (${unbuildable.length} with no call in any considered style or no matrix row: e.g. ${unbuildable.slice(0, 5).map(nameOf).join('; ')}).`);
L.push('');
L.push(...blockRows);
L.push('');
L.push('### Position sensitivity per style (why some melodies spread further)');
L.push('');
L.push('Of the verses read by two or more catalogue readings, the share our call sings differently in different readings (END_OF_ALIYAH, a reading\'s first verse, run-ons …). A style at 0% has no position effect in our engine: one capture of a verse credits every reading that reads it, which is why the greedy prefers such a style for N even where the type\'s default is checked. It rests on our engine\'s claim that the original has no position effect there either (for Moroccan (Idelsohn), b45\'s Rishon to the end of the aliyah is byte-exact).');
L.push('');
L.push('| style | verses sung differently by position | share |');
L.push('|---|---:|---:|');
for (const [sk, m] of [...table].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const by = new Map<string, { h: Set<string>; n: number }>();
  for (const e of m.values()) for (const p of new Set(e.pairs)) { const i = p.indexOf('\t'); const x = by.get(p.slice(0, i)) ?? { h: new Set<string>(), n: 0 }; x.h.add(p.slice(i + 1)); x.n++; by.set(p.slice(0, i), x); }
  const multi = [...by.values()].filter((x) => x.n > 1), d = multi.filter((x) => x.h.size > 1).length;
  L.push(`| ${sk} | ${d}/${multi.length} | ${(100 * d / Math.max(1, multi.length)).toFixed(1)}% |`);
}
L.push('');
const report = L.join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'local/verify-plan-plan.tsv'), plan.map((p, i) => [i + 1, p.c.kind, p.c.label, p.c.cat, p.c.sk, p.c.min.toFixed(1), p.n.length, p.cap, p.N, p.byCap, p.cum.toFixed(0)].join('\t')).join('\n') + '\n');
fs.writeFileSync(OUT, report);
log(`wrote ${path.relative(ROOT, OUT)} and local/verify-plan-plan.tsv`);
for (const b of batches) { const last = b.picks.at(-1)!; console.log(`${b.name}\t${b.picks.length} captures\t${b.min.toFixed(0)} min\tN +${nGain(b)} -> ${last.N}\tname cells +${namesGain(b)}\tby capture ${last.byCap}\t${b.picks.map((p) => `${p.c.label} [${p.c.sk.slice(p.c.sk.indexOf('|') + 1)}] +${p.n.length}${p.names ? `/${p.names}nc` : ''}`).join(' | ')}`); }

console.log(`blocked on our fix (top): ${fixRows.slice(0, 10).map((f) => `${f.verse} [${f.sk.slice(f.sk.indexOf('|') + 1)}] unlocks ${f.unlocks.length} (alone ${f.sole.length}, needs ${f.needs.length})`).join(' | ')}`);

// ── the first batch as a reference request
/** our speak() string for an option played from its first tab, every tab ticked (validation-index build's path) */
function speakText(option: SedrotOption, style: Style): string | null {
  const tabs = tabParts(option);
  const aux = melodyRowTypes(option).aux;
  const rc = readerChant(db, option, tabs[0].key, {}, { start: null, end: null, repeat: false }, style, DEFAULT_PREFS,
    aux ? chosenStyle(styles, aux, undefined) : null);
  return 'error' in rc ? null : rc.chant.text;
}
/** a picker row (Diaspora first, the default range around TODAY first) whose option list offers this very reading */
function pickerPath(o: Opt): string | null {
  const p = offered.get(o.id);
  if (!p) return null;
  const where = [p.locale === 'diaspora' ? 'Diaspora' : 'In Israel', p.filter === 'all' ? 'All Readings' : p.filter === 'megillot' ? 'Megillot only' : 'Tehillim only',
    p.off === 0 ? 'the default range' : Math.abs(p.off) === 1 ? `the range ${p.off > 0 ? '+' : ''}${p.off} year`
      : `the range ${p.off > 0 ? '+' : ''}${p.off} years (press ${p.off > 0 ? '+year' : '-year'} ${Math.abs(p.off)} times from the default range)`].join(', ');
  const cycle = p.cycle ? `, cycle dropdown "${CYCLE_LABELS.find(([c]) => c === p.cycle)![1]}"` : '';
  return `Select reading (${where}${cycle}): row "${p.row}${p.dates ? ` | ${p.dates}` : ''}", list "${p.list}", option "${p.line}"`;
}
{
  // --request-batch K: write the plan's K-th batch (0 = the first) as the request, e.g. the next batch while the reference
  // still has the first (the greedy assumes each earlier batch matches; its counts start from the earlier batches' N)
  // --request bNN names the batch by its label (tt-iwxm); --request-batch K, 0-based, still works and must agree with it
  const choice = requestBatch(batches, batches2, { label: REQUEST_LABEL, index: argv.includes('--request-batch') ? argv[argv.indexOf('--request-batch') + 1] : undefined },
    FIRST_BATCH, batches3);
  if (!choice) {
    log(`no request written: phase 1 proposes no capture (N ${N0} of ${catalogue.length}), neither does phase 2 (Common Melody ${cm0} of ${cmTotal}) nor phase 3 (${p3Short} ${p30} of ${p3Total}); nothing for the door from this plan`);
    process.exit(0);
  }
  const K = choice.K, P2 = choice.phase === 2, P3 = choice.phase === 3;
  // the items, every phase: the readings each newly Verifies (phase 1: in any melody; phase 2: in Common Melody; phase 3:
  // in its melody)
  const items: { c: Cand; ids: string[]; names: number }[] = choice.phase === 1
    ? choice.batch.picks.map((p) => ({ c: p.c, ids: p.n, names: p.names }))
    : choice.batch.picks.map((p) => ({ c: p.c, ids: p.ids, names: 0 }));
  const b = { picks: items, min: choice.batch.min };
  const last1 = choice.phase === 1 ? choice.batch.picks.at(-1)! : null;
  // each count before the chosen batch: its own phase's batch K-1 (a later phase's K indexes its own batches, not phase 1's)
  const nBefore = K && choice.phase === 1 ? batches[K - 1].picks.at(-1)!.N : N0, cBefore = K && choice.phase === 1 ? batches[K - 1].picks.at(-1)!.byCap : C0;
  const cmBefore = K && choice.phase === 2 ? batches2[K - 1].picks.at(-1)!.cover : cm0, cmAfter = choice.phase === 2 ? choice.batch.picks.at(-1)!.cover : cm0;
  const p3Before = K && choice.phase === 3 ? batches3[K - 1].picks.at(-1)!.cover : p30, p3After = choice.phase === 3 ? choice.batch.picks.at(-1)!.cover : p30;
  const matrix = [...new Set(items.flatMap((p) => p.c.rows.filter((row) => !r.index.checked[row]?.includes(slugOf(p.c.sk))).map((row) => `${row} x ${p.c.sk.slice(p.c.sk.indexOf('|') + 1)}`)))];
  const R: string[] = [];
  const intro: IntroArgs = { phase: choice.phase, K, n: b.picks.length, min: b.min, matrix: matrix.length, total: catalogue.length, N0, nToday: N_TODAY,
    nBefore, nAfter: last1?.N, cBefore, cAfter: last1?.byCap,
    ...(P3 ? { before: p3Before, after: p3After, of: p3Total, melody: P3_STYLE, cm: cmEnd, cmOf: cmTotal } : { before: cmBefore, after: cmAfter, of: cmTotal }), cost: COST };
  R.push(requestHeading(FIRST_BATCH + K, new Date().toISOString().slice(0, 10), choice.phase, P3_STYLE));
  R.push('');
  R.push(requestIntro(intro));
  R.push('');
  R.push('Fresh launch per speech capture; full speak strings + .times + SHA256SUMS; a style shot per capture (the What you hear melody, as set); Diaspora; defaults otherwise (speed, voice, accent, nothing unticked). For a catalogue reading: open it from the picker row given, start from the FIRST tab\'s first word with every tab ticked, one Play to the end of the reading. For a custom range: as b64 (Custom reading dialog, the range as Reading 1 and nothing else; say which fields you set), open it, toolbar Play from w1 to the end. Set the melody named in the item (for its reading type) before the Play. The expected size is our call\'s: the string\'s index marks run 0..N-1, and its length in characters (one byte each, Latin-1); a different count is worth a note, not a stop.');
  R.push('');
  items.forEach((p, i) => {
    const c = p.c, sname = c.sk.slice(c.sk.indexOf('|') + 1), style = styleByKey.get(c.sk)!;
    let where: string, text: string | null, what: string;
    if (c.kind === 'reading') {
      // every candidate left is offered by a row in the searchable span (CONTROL (e), reachableCands): a reading with no
      // path here is a bug in the filter, not a request to the reference ("say how you reached it", b81 item 3)
      const o = c.reading!, path = pickerPath(o);
      if (!path) throw new Error(`no picker row offers ${nameOf(o)}, yet it was proposed: reachableCands and pickerPath disagree`);
      const tabs = tabParts(o.option);
      where = `${path}. Start from the first tab "${tabs[0].label}" (${tabs.length} tab${tabs.length > 1 ? 's' : ''}: ${tabsOf(o)}), every tab ticked`; // tabsOf: the made/pending match reads it back (tt-vuv1)
      text = speakText(o.option, style);
      what = nameOf(o);
    } else {
      const rg = c.range!;
      const op = openRef({ kind: 'range', code: rg.code, from: rg.from, to: rg.to }, sedrot, db);
      text = 'error' in op ? null : speakText(op.option, style);
      where = rg.type === 'haftarah'
        ? `Custom reading, TYPE HAFTARAH, book ${rg.code}, Starting chapter ${rg.from.ch}, To chapter ${rg.to.ch} (whole chapters; ${rg.code} ${rg.from.ch}:${rg.from.v}-${rg.to.ch}:${rg.to.v})`
        : `Custom reading, TYPE TORAH, Reading 1 exactly ${rg.code}${rg.from.ch}:${rg.from.v}-${rg.to.ch}:${rg.to.v} (as b64)`;
      what = c.label;
    }
    const marks = text ? [...text.matchAll(/\[:index mark (\d+)\]/g)].length : 0;
    const others = p.ids.filter((id) => id !== c.reading?.id).map((id) => nameOf(optById.get(id)!));
    R.push(`${i + 1}. ${what}, melody "${sname}" (~${itemMinutes(COST, c.min)} min). ${where}; speak capture. Style shot. Expected: ${marks} marks (0..${marks - 1}), ${text?.length ?? '?'} characters.${others.length ? ` Unlocks ${p.ids.length} readings${P2 ? ' in Common Melody' : P3 ? ` in ${p3Short}` : ''}, e.g. ${others.slice(0, 3).join('; ')}${others.length > 3 ? ' …' : ''}.` : ''}${p.names ? ` Divine-name melody cells newly checked: ${p.names}.` : ''}`);
  });
  R.push('');
  R.push(`Matrix: speech cells gained where a melody was not yet checked for the reading's book: ${matrix.join(', ') || 'none'}. Validation: ${requestValidation(intro)} if every capture is byte-exact.`);
  fs.writeFileSync(REQUEST, R.join('\n') + '\n');
  log(`wrote ${path.relative(ROOT, REQUEST)}`);
}
